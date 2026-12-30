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

/** What stands in an output where a second run would print something else: the time a PDF was made, and its size. */
export const RUN_TIME = "<time of the run>";
export const RUN_SIZE = "<size of the run>";

/**
 * `document pdf show` of a PDF the runs made prints when it was made, which is the time of the run, and its size,
 * which differs by a few bytes from run to run: each time is RUN_TIME and the size is RUN_SIZE.
 */
export function maskPdfShow(output) {
  return output.replace(/^(\s+(?:created|modified)\s+)\S+$/gm, `$1${RUN_TIME}`).replace(/^(\S+ {2}PDF [\d.]+, \d+ pages?, \d+x\d+, )\d+( bytes)$/m, `$1${RUN_SIZE}$2`);
}

/** What stands where `config show` names the settings folder, which is the private home folder of the run. */
export const SETTINGS_FOLDER = "<the settings folder of your system>";

/** `config show` names its file in the settings folder of the computer: the line reads SETTINGS_FOLDER instead. */
export function maskSettingsFolder(output) {
  return output.replace(/^file: .+$/gm, `file: ${SETTINGS_FOLDER}`);
}

/**
 * A JPEG with a location in it: `jpeg` with an Exif block put after its start marker, which holds only a GPS
 * latitude and longitude (6°10'S, 106°49'E). `image strip` then has a location to remove, as the site says it does.
 */
export function withLocation(jpeg) {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error("not a JPEG");
  const entry = (tag, type, count, value) => {
    const b = Buffer.alloc(12);
    b.writeUInt16BE(tag, 0);
    b.writeUInt16BE(type, 2);
    b.writeUInt32BE(count, 4);
    value.copy(b, 8);
    return b;
  };
  const u32 = (n) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const u16 = (n) => {
    const b = Buffer.alloc(2);
    b.writeUInt16BE(n);
    return b;
  };
  const rationals = (pairs) => Buffer.concat(pairs.flatMap(([a, b]) => [u32(a), u32(b)]));
  // TIFF header (8 bytes), IFD0 with one entry: the offset of the GPS IFD (18 bytes), the GPS IFD with four entries
  // (54 bytes), then the two values of three rationals each.
  const gpsAt = 8 + 18;
  const valuesAt = gpsAt + 2 + 4 * 12 + 4;
  const ifd0 = Buffer.concat([u16(1), entry(0x8825, 4, 1, u32(gpsAt)), u32(0)]);
  const gps = Buffer.concat([
    u16(4),
    entry(1, 2, 2, Buffer.from("S\0\0\0", "latin1")),
    entry(2, 5, 3, u32(valuesAt)),
    entry(3, 2, 2, Buffer.from("E\0\0\0", "latin1")),
    entry(4, 5, 3, u32(valuesAt + 24)),
    u32(0),
  ]);
  const tiff = Buffer.concat([Buffer.from("MM\0*", "latin1"), u32(8), ifd0, gps, rationals([[6, 1], [10, 1], [0, 1]]), rationals([[106, 1], [49, 1], [0, 1]])]);
  const app1 = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff]);
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1]), u16(app1.length + 2), app1, jpeg.subarray(2)]);
}

/**
 * The runs the site shows whose text is the same on every computer, in order, in one private folder. Each run is
 * `{ id, args, show, env, home }`: `show: false` makes an input the site does not show; `env` adds to the environment
 * (the skill install's dry run names the home folder, so it runs with HOME=/Users/you, as the site shows it);
 * `home: true` gives the run a private home folder, for the commands that write their settings there.
 * After the run `photo`, photo.jpg gets a location (withLocation), so the strip runs have one to remove.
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
  { id: "show", args: ["document", "pdf", "show", "out.pdf"] },
  { id: "pages", args: ["document", "pdf", "page", "list", "out.pdf"] },
  { id: "pagesJson", args: ["document", "pdf", "page", "list", "out.pdf", "-o", "json", "--pretty"] },
  { id: "list", args: ["list"] },
  { id: "configSet", home: true, args: ["config", "set", "pretty", "true"] },
  { id: "configSetAgain", home: true, args: ["config", "set", "pretty", "true"] },
  { id: "configSetDefault", home: true, args: ["config", "set", "pretty", "false"] },
  { id: "configShow", home: true, args: ["config", "show"] },
  { id: "configSetUnknown", home: true, args: ["config", "set", "color", "red"] },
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
 * Returns the outputs, the bytes of the QR code the page shows, and each output before its markers (`raw`).
 */
export function liveSamples(dir) {
  const work = mkdtempSync(join(tmpdir(), "toolips-samples-"));
  const home = mkdtempSync(join(tmpdir(), "toolips-samples-home-"));
  try {
    const outputs = {};
    const raw = {};
    for (const run of RUNS) {
      const result = spawnSync("python3", ["-c", AT_A_TERMINAL, join(resolve(dir), "toolips"), ...run.args], {
        cwd: work,
        encoding: "utf8",
        env: { ...process.env, NO_COLOR: "1", TERM: "dumb", ...(run.home ? { HOME: home, XDG_CONFIG_HOME: join(home, ".config") } : {}), ...(run.env ?? {}) },
      });
      if (run.id === "photo") writeFileSync(join(work, "photo.jpg"), withLocation(readFileSync(join(work, "photo.jpg"))));
      if (run.show === false) continue;
      const command = `toolips ${run.args.map((a) => (a.includes(" ") ? `"${a}"` : a)).join(" ")}`;
      const text = printed(result.stdout);
      raw[run.id] = text;
      outputs[run.id] = { command, exit: result.status, output: run.id === "show" ? maskPdfShow(text) : run.home ? maskSettingsFolder(text) : text };
    }
    return { outputs, raw, qr: readFileSync(join(work, "toolips.png")) };
  } finally {
    rmSync(work, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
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
