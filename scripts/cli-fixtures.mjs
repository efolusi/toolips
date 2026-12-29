// The command line as the page sees it: `toolips schema`, `toolips --help`, the
// README and the agent skill of the release the page names (CHECKED_RELEASE in
// src/lib/cli.ts).
// install.sh is not in a release: src/lib/cli-fixtures/install.txt is
// `git show <CHECKED_COMMIT>:install.sh` of sgnd/toolips.
//
//   node scripts/cli-fixtures.mjs <folder>   writes src/lib/cli-fixtures/ from the
//                                            binary in <folder> (an unpacked release)
//
// src/lib/__tests__/cli-commands.test.ts checks every command and flag on the
// page against these two files, and, where TOOLIPS_CLI_DIR names an unpacked
// release (CI does), checks that the files are what that binary prints.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const FIXTURES = join(HERE, "..", "src", "lib", "cli-fixtures");
/** The QR code the page shows, as the release wrote it. */
export const SAMPLE_QR = join(HERE, "..", "public", "samples", "toolips-qr.png");

function run(dir, args) {
  return execFileSync(join(dir, "toolips"), args, { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });
}

/** What the unpacked release in `dir` prints. The time a run took is not part of it. */
export function liveCli(dir) {
  const schema = JSON.parse(run(dir, ["schema"]));
  delete schema.meta.duration_ms;
  return {
    schema,
    help: run(dir, ["--help"]),
    readme: readFileSync(join(dir, "README.md"), "utf8"),
  };
}

/**
 * The agent skill the release installs: `toolips agent skill install --project` in a new private folder, which writes
 * the SKILL.md built into the binary. The site serves it under /.well-known/agent-skills/ (src/lib/agent-skills.ts).
 */
export function liveSkill(dir) {
  const work = mkdtempSync(join(tmpdir(), "toolips-skill-"));
  try {
    execFileSync(join(resolve(dir), "toolips"), ["agent", "skill", "install", "--project", "-o", "json"], { cwd: work, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });
    return readFileSync(join(work, ".agents", "skills", "toolips", "SKILL.md"), "utf8");
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/**
 * The README as the fixture keeps it: up to its licence section, which names
 * the author and an address the page has no use for.
 */
export function readmeUpToLicense(text) {
  const end = text.indexOf("\n## License\n");
  if (end < 0) throw new Error("the README has no License section");
  return text.slice(0, end + 1);
}

/**
 * The runs the site shows whose text is the same on every computer, in order, in one private folder. Each run is
 * `{ id, args, show, env }`: `show: false` makes an input the site does not show; `env` adds to the environment
 * (the skill install's dry run names the home folder, so it runs with HOME=/Users/you, as the site shows it).
 * The site prints `toolips <args>` and the output below it, as typed and as printed (src/lib/cli.ts, RUNS).
 */
export const RUNS = [
  { id: "pageA", show: false, args: ["image", "qr", "create", "page a", "--to", "a.png"] },
  { id: "pageB", show: false, args: ["image", "qr", "create", "page b", "--to", "b.png"] },
  { id: "pdfA", show: false, args: ["image", "merge", "a.png", "--to", "a.pdf"] },
  { id: "pdfB", show: false, args: ["image", "merge", "b.png", "--to", "b.pdf"] },
  { id: "photo", show: false, args: ["image", "convert", "a.png", "--to", "photo.jpg"] },
  { id: "qr", args: ["image", "qr", "create", "https://toolips.efolusi.com", "--to", "toolips.png"] },
  { id: "merge", args: ["document", "pdf", "merge", "a.pdf", "b.pdf", "--to", "out.pdf"] },
  { id: "again", args: ["document", "pdf", "merge", "a.pdf", "b.pdf", "--to", "out.pdf"] },
  { id: "dry", args: ["document", "pdf", "merge", "a.pdf", "b.pdf", "--to", "merged.pdf", "--dry-run"] },
  { id: "strip", args: ["image", "strip", "photo.jpg", "--to", "clean.jpg"] },
  { id: "stripAgain", args: ["image", "strip", "photo.jpg", "--to", "clean.jpg"] },
  { id: "stripJson", args: ["image", "strip", "photo.jpg", "--to", "clean.jpg", "-o", "json", "--pretty"] },
  { id: "skill", args: ["agent", "skill", "install", "--dry-run"], env: { HOME: "/Users/you" } },
];

/** A run's printed text, with the time it took left out (it differs on every run). */
export function printed(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\n?\s*"duration_ms": \d+/g, "")
    .replace(/,(\n\s*\})/g, "$1")
    .replace(/\s+$/, "");
}

// A run at a terminal, as a person sees it: `-o auto` prints text to a terminal and JSON to a pipe,
// so each run gets a pseudo-terminal (Python's pty module, on macOS and Linux). Both streams land on it.
export const AT_A_TERMINAL = "import os, pty, sys; sys.exit(os.waitstatus_to_exitcode(pty.spawn(sys.argv[1:])))";

/**
 * Run RUNS with the binary in `dir`, at a terminal, in a new private folder.
 * Returns the outputs and the bytes of the QR code the page shows.
 */
export function liveSamples(dir) {
  const work = mkdtempSync(join(tmpdir(), "toolips-samples-"));
  try {
    const outputs = {};
    for (const run of RUNS) {
      const result = spawnSync("python3", ["-c", AT_A_TERMINAL, join(resolve(dir), "toolips"), ...run.args], {
        cwd: work,
        encoding: "utf8",
        env: { ...process.env, NO_COLOR: "1", TERM: "dumb", ...(run.env ?? {}) },
      });
      if (run.show === false) continue;
      const command = `toolips ${run.args.map((a) => (a.includes(" ") ? `"${a}"` : a)).join(" ")}`;
      outputs[run.id] = { command, exit: result.status, output: printed(result.stdout) };
    }
    return { outputs, qr: readFileSync(join(work, "toolips.png")) };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage: node scripts/cli-fixtures.mjs <folder with an unpacked toolips release>");
    process.exit(2);
  }
  const { schema, help, readme } = liveCli(dir);
  mkdirSync(FIXTURES, { recursive: true });
  writeFileSync(join(FIXTURES, "schema.json"), `${JSON.stringify(schema, null, 2)}\n`);
  writeFileSync(join(FIXTURES, "help.txt"), help);
  writeFileSync(join(FIXTURES, "readme.md"), readmeUpToLicense(readme));
  const skill = liveSkill(dir);
  const sha256 = createHash("sha256").update(skill, "utf8").digest("hex");
  writeFileSync(join(FIXTURES, "skill.json"), `${JSON.stringify({ version: schema.meta.version, sha256, text: skill }, null, 2)}\n`);
  const { outputs, qr } = liveSamples(dir);
  writeFileSync(join(FIXTURES, "samples.json"), `${JSON.stringify(outputs, null, 2)}\n`);
  mkdirSync(dirname(SAMPLE_QR), { recursive: true });
  writeFileSync(SAMPLE_QR, qr);
  console.log(`wrote ${FIXTURES} for Toolips ${schema.meta.version}`);
}
