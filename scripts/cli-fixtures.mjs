// The command line as the page sees it: `toolips schema` and `toolips --help` of
// the release the page names (CHECKED_RELEASE in src/lib/cli.ts).
//
//   node scripts/cli-fixtures.mjs <folder>   writes src/lib/cli-fixtures/ from the
//                                            binary in <folder> (an unpacked release)
//
// src/lib/__tests__/cli-commands.test.ts checks every command and flag on the
// page against these two files, and, where TOOLIPS_CLI_DIR names an unpacked
// release (CI does), checks that the files are what that binary prints.

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const FIXTURES = join(HERE, "..", "src", "lib", "cli-fixtures");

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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage: node scripts/cli-fixtures.mjs <folder with an unpacked toolips release>");
    process.exit(2);
  }
  const { schema, help } = liveCli(dir);
  mkdirSync(FIXTURES, { recursive: true });
  writeFileSync(join(FIXTURES, "schema.json"), `${JSON.stringify(schema, null, 2)}\n`);
  writeFileSync(join(FIXTURES, "help.txt"), help);
  console.log(`wrote ${FIXTURES} for toolips ${schema.meta.version}`);
}
