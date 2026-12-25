// The reference pages of the docs, made from the command line itself at a release tag.
//
//   node scripts/docs-gen.mjs <tag> <toolips checkout>
//
// It reads the checkout at <tag> without changing it (`git archive`), builds the binary into a private folder with
// the `go` on PATH, and writes src/lib/docs/reference.json from what that binary prints:
//   - `toolips schema` (envelope {ok, command, data}): every command, its flags and the key its result sits under;
//   - `toolips list`: the commands as the command line groups them;
//   - the error codes and their exit codes: `schema` does not carry them, so they are read from
//     internal/out/codes.go at the same tag. A reserved code (no command answers with it yet) is left out, as the
//     README leaves it out.
// The tag, its commit and the commit's date (the pages' dateModified and lastmod) are recorded in the file. src/lib/__tests__/docs-reference.test.ts fails when the file was
// not made from the release the site names (CHECKED_RELEASE in src/lib/cli.ts).

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const REFERENCE = join(HERE, "..", "src", "lib", "docs", "reference.json");

const EXIT_NAMES = {
  ExitOK: 0,
  ExitFailed: 1,
  ExitInvalid: 2,
  ExitNotFound: 3,
  ExitUnreachable: 4,
  ExitDenied: 5,
  ExitRequired: 6,
  ExitTimeout: 7,
  ExitExists: 8,
};

/** The error codes of codes.go, in the order they are defined, without the reserved ones. */
export function parseCodes(source) {
  const codes = [];
  for (const m of source.matchAll(/=\s*(def|reserved)\("([A-Z_]+)",\s*(Exit[A-Za-z]+)\)/g)) {
    const exit = EXIT_NAMES[m[3]];
    if (exit === undefined) throw new Error(`codes.go: unknown exit name ${m[3]}`);
    if (m[1] === "def") codes.push({ code: m[2], exit });
  }
  if (!codes.length) throw new Error("codes.go: no error codes found");
  return codes;
}

/** The `data` of a JSON envelope, after checking that the command answered ok. */
export function envelopeData(text, command) {
  const env = JSON.parse(text);
  if (env.ok !== true || env.command !== command) throw new Error(`toolips ${command}: not an ok envelope`);
  return { data: env.data, version: env.meta?.version };
}

/** The reference file from what the binary printed and codes.go held. */
export function buildReference({ tag, commit, date, schemaText, listText, codesSource }) {
  const schema = envelopeData(schemaText, "schema");
  const list = envelopeData(listText, "list");
  if (schema.version !== tag) throw new Error(`the binary says ${schema.version}, not ${tag}`);
  return {
    tag,
    commit,
    date,
    global_flags: schema.data.global_flags,
    commands: schema.data.commands,
    list: list.data,
    codes: parseCodes(codesSource),
  };
}

function main() {
  const [tag, repo] = process.argv.slice(2);
  if (!tag || !repo) {
    console.error("usage: node scripts/docs-gen.mjs <tag> <toolips checkout>");
    process.exit(2);
  }
  const git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" });
  const commit = git("rev-parse", `${tag}^{commit}`).trim();
  const date = git("log", "-1", "--format=%cs", commit).trim();
  const work = mkdtempSync(join(tmpdir(), "toolips-docs-"));
  try {
    const src = join(work, "src");
    mkdirSync(src);
    execFileSync("sh", ["-c", 'git -C "$1" archive "$2" | tar -x -C "$3"', "sh", repo, tag, src]);
    const bin = join(work, "toolips");
    execFileSync("go", ["build", "-trimpath", "-ldflags", `-s -w -X github.com/sgnd/toolips/internal/cli.Version=${tag}`, "-o", bin, "./cmd/toolips"], {
      cwd: src,
      env: { ...process.env, CGO_ENABLED: "0" },
      stdio: ["ignore", "inherit", "inherit"],
    });
    const run = (...args) => execFileSync(bin, [...args, "-o", "json"], { encoding: "utf8", cwd: work, env: { ...process.env, NO_COLOR: "1" } });
    const reference = buildReference({
      tag,
      commit,
      date,
      schemaText: run("schema"),
      listText: run("list"),
      codesSource: readFileSync(join(src, "internal", "out", "codes.go"), "utf8"),
    });
    mkdirSync(dirname(REFERENCE), { recursive: true });
    writeFileSync(REFERENCE, `${JSON.stringify(reference, null, 2)}\n`);
    console.log(`wrote ${REFERENCE}: ${reference.commands.length} commands, ${reference.codes.length} error codes, ${tag}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
