// The reference pages of the docs, made from the command line itself at a release tag.
//
//   node scripts/docs-gen.mjs <tag> <toolips checkout>
//
// It reads the checkout at <tag> without changing it (`git archive`), builds the binary into a private folder with
// the `go` on PATH, and writes src/lib/docs/reference.json from what that binary prints:
//   - `toolips schema` (envelope {ok, command, data}): every command, its flags and the key its result sits under;
//   - `toolips list`: the commands as the command line groups them;
//   - one example per command, run at a terminal on the CLI's own e2e fixtures (EXAMPLES below);
//   - the error codes and their exit codes: `schema` does not carry them, so they are read from
//     internal/out/codes.go at the same tag. A reserved code (no command answers with it yet) is left out, as the
//     README leaves it out.
// The tag, its commit and the commit's date (the pages' dateModified and lastmod) are recorded in the file. src/__tests__/docs.test.tsx fails when the file was
// not made from the release the site names (CHECKED_RELEASE in src/lib/cli.ts).

import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { AT_A_TERMINAL, printed } from "./cli-fixtures.mjs";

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

/**
 * One example per command, run in this order in one private folder at a terminal, as a person sees it. The input
 * files are the fixtures of the CLI's own end-to-end check at the tag (scripts/e2e/testdata: photo.png, token.jwt);
 * the rest are made by earlier runs. `show: false` makes an input the page does not show. A command that also has a
 * run in src/lib/cli-fixtures/samples.json uses that run's command, so the two agree (a test compares them).
 * Network commands are never run here, so the generator reaches no host: their page shows the command and says it
 * has no output. `env` adds to the environment (the skill's dry run names the home folder as the site shows it).
 */
export const EXAMPLES = [
  { args: ["image", "merge", "photo.png", "photo.png", "photo.png", "photo.png", "--to", "four.pdf"] },
  { show: false, args: ["image", "merge", "photo.png", "--to", "a.pdf"] },
  { show: false, args: ["image", "merge", "photo.png", "photo.png", "--to", "b.pdf"] },
  { args: ["image", "convert", "photo.png", "--to", "photo.jpg"] },
  { args: ["image", "compress", "photo.jpg", "--to", "small.jpg"] },
  { args: ["image", "crop", "photo.png", "--width", "40", "--height", "30", "--to", "cropped.png"] },
  { args: ["image", "edit", "photo.png", "--grayscale", "--to", "gray.png"] },
  { args: ["image", "resize", "photo.png", "--width", "48", "--to", "resized.png"] },
  { args: ["image", "rotate", "photo.png", "--degrees", "90", "--to", "rotated.png"] },
  { args: ["image", "strip", "photo.jpg", "--to", "clean.jpg"] },
  { args: ["image", "qr", "create", "https://toolips.efolusi.com", "--to", "toolips.png"] },
  { args: ["document", "pdf", "show", "four.pdf"] },
  { args: ["document", "pdf", "page", "list", "four.pdf"] },
  { args: ["document", "pdf", "compress", "four.pdf", "--to", "compressed.pdf"] },
  { args: ["document", "pdf", "encrypt", "four.pdf", "--password-file", "password.txt", "--to", "locked.pdf"] },
  { args: ["document", "pdf", "decrypt", "locked.pdf", "--password-file", "password.txt", "--to", "unlocked.pdf"] },
  { args: ["document", "pdf", "edit", "four.pdf", "--number", "--to", "numbered.pdf"] },
  { args: ["document", "pdf", "image", "extract", "four.pdf", "--to-dir", "pictures"] },
  { args: ["document", "pdf", "merge", "a.pdf", "b.pdf", "--to", "out.pdf"] },
  { args: ["document", "pdf", "page", "delete", "four.pdf", "--pages", "2", "--to", "deleted.pdf"] },
  { args: ["document", "pdf", "page", "extract", "four.pdf", "--pages", "1-2", "--to", "extracted.pdf"] },
  { args: ["document", "pdf", "page", "move", "four.pdf", "--pages", "1", "--after", "4", "--to", "moved.pdf"] },
  { args: ["document", "pdf", "rotate", "four.pdf", "--degrees", "90", "--to", "turned.pdf"] },
  { args: ["document", "pdf", "split", "four.pdf", "--to-dir", "parts"] },
  { args: ["file", "hash", "photo.png"] },
  { args: ["file", "check", "photo.png", "--sum-file", "sums.txt"] },
  { args: ["security", "jwt", "show", "token.jwt"] },
  { args: ["agent", "skill", "install", "--dry-run"], env: { HOME: "/Users/you" } },
  { args: ["text", "encode", "hello world"] },
  { args: ["text", "decode", "aGVsbG8gd29ybGQ="] },
  { args: ["text", "hash", "abc"] },
  { args: ["security", "uuid", "create", "--version", "7"] },
  { args: ["security", "secret", "create", "--bytes", "16"] },
  { args: ["data", "json", "format", "data.json", "--sort-keys"] },
  { args: ["data", "json", "check", "data.json"] },
  { args: ["data", "json", "convert", "data.json", "--to", "data.yaml"] },
  { args: ["data", "yaml", "convert", "data.yaml", "--to", "data-again.json"] },
  { args: ["data", "csv", "convert", "data.csv", "--to", "data-csv.json"] },
  { args: ["list"] },
  { args: ["schema"] },
  { args: ["version"] },
  { network: true, args: ["network", "dns", "show", "efolusi.com"] },
  { network: true, args: ["network", "domain", "list", "efolusi.com"] },
  { network: true, args: ["network", "email", "check", "efolusi.com"] },
  { network: true, args: ["network", "http", "show", "https://toolips.efolusi.com"] },
  { network: true, args: ["network", "tls", "check", "toolips.efolusi.com"] },
];

/** What stands in an output where a second run would print something else. */
export const RUN_TIME = "<time of the run>";
export const GO_BUILD = "<Go version and system of the build>";
export const RANDOM = "<a new random value>";

/**
 * An output as the reference keeps it: the parts that differ between two runs of the same tag replaced by a fixed
 * marker, so the same tag always gives the same file. `document pdf show` prints when the PDF was made, `version`
 * the Go version and system of the computer that built it, `security uuid create` and `security secret create` a new
 * random value.
 */
export function maskRun(path, output) {
  if (path === "document pdf show") return output.replace(/^(\s+(?:created|modified)\s+)\S+$/gm, `$1${RUN_TIME}`);
  // A new UUID or secret is random on every run: each value line is the marker.
  if (path === "security uuid create" || path === "security secret create") return output.replace(/^\S+$/gm, RANDOM);
  if (path === "version") return output.replace(/\(go[^)]*\)/, `(${GO_BUILD})`);
  return output;
}

/** A command line as a person types it: an argument with a space is quoted. */
export function commandLine(args) {
  return `toolips ${args.map((a) => (a.includes(" ") ? `"${a}"` : a)).join(" ")}`;
}

/** The command an example runs: the longest command path its arguments start with. */
export function examplePath(args, paths) {
  return paths.filter((p) => args.slice(0, p.split(" ").length).join(" ") === p).sort((a, b) => b.length - a.length)[0];
}

/** Run the examples with the binary `bin` in the folder `work`, which holds the fixtures. Returns path to example. */
function runExamples(bin, work, paths) {
  const examples = {};
  writeFileSync(join(work, "password.txt"), "toolips-docs\n");
  // The data files of the CLI's own end-to-end check at v1.1.1 (scripts/e2e.sh), byte for byte.
  writeFileSync(join(work, "data.json"), '{"id":12345678901234567890,"name":"a, b","tags":["x"]}\n');
  writeFileSync(join(work, "data.csv"), 'name,city\nann,"New\nYork"\n');
  for (const ex of EXAMPLES) {
    const path = examplePath(ex.args, paths);
    if (!path) throw new Error(`example names no command: ${ex.args.join(" ")}`);
    if (ex.network) {
      examples[path] = { command: commandLine(ex.args), output: null };
      continue;
    }
    // file check reads the checksum list file hash writes, made before its run.
    if (path === "file check") writeFileSync(join(work, "sums.txt"), execFileSync(bin, ["file", "hash", "photo.png", "-o", "text"], { cwd: work, encoding: "utf8" }));
    const result = spawnSync("python3", ["-c", AT_A_TERMINAL, bin, ...ex.args], {
      cwd: work,
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1", TERM: "dumb", ...(ex.env ?? {}) },
    });
    if (result.status !== 0) throw new Error(`example failed (exit ${result.status}): ${commandLine(ex.args)}\n${result.stdout}`);
    if (ex.show !== false) examples[path] = { command: commandLine(ex.args), output: maskRun(path, printed(result.stdout)) };
  }
  const missing = paths.filter((p) => !(p in examples));
  if (missing.length) throw new Error(`no example for: ${missing.join(", ")}`);
  return examples;
}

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
export function buildReference({ tag, commit, date, schemaText, listText, codesSource, examples = {} }) {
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
    examples,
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
    const fixtures = join(work, "run");
    mkdirSync(fixtures);
    for (const name of ["photo.png", "token.jwt"]) copyFileSync(join(src, "scripts", "e2e", "testdata", name), join(fixtures, name));
    const paths = JSON.parse(run("schema")).data.commands.map((c) => c.path);
    const reference = buildReference({
      examples: runExamples(bin, fixtures, paths),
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
