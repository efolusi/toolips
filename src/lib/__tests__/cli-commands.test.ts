import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { liveCli, liveSamples, liveSkill, maskPdfShow } from "../../../scripts/cli-fixtures.mjs";
import { CHECKED_COMMIT, CHECKED_RELEASE, COMMAND_TYPES, COMMANDS, HERO_CALLS, INSTALL_LINE, LINUX_ARCHIVE_SHA256, PDF_SHOW, PDF_SHOW_RUN_DATE, RUNS, TLS_RUN_DATE, type RunLine } from "../cli";
import { NETWORK_RUNS, REFERENCE } from "../docs/docs";
import { AVAILABLE_TOOLS, groupCommands } from "../facts";
import { dictionaries, LOCALES } from "../i18n";
import samples from "../cli-fixtures/samples.json";
import skill from "../cli-fixtures/skill.json";

// What the site may say about the command line, checked against the command line itself: `toolips schema` and
// `toolips --help` of the release the site names (src/lib/cli-fixtures, written by scripts/cli-fixtures.mjs), and,
// where TOOLIPS_CLI_DIR names an unpacked release, the release itself.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

type Flag = { name: string; shorthand?: string };
type Command = { path: string; type?: string; use: string; flags: Flag[] };
const schema = JSON.parse(read("../cli-fixtures/schema.json")) as { data: { global_flags: Flag[]; commands: Command[] }; meta: { version: string } };
const help = read("../cli-fixtures/help.txt");
const commands = schema.data.commands;
const globalFlags = schema.data.global_flags;
const types = new Set(commands.map((c) => c.type).filter(Boolean));

/** Every string leaf of a value. */
function leaves(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(leaves);
  if (value && typeof value === "object") return Object.values(value).flatMap(leaves);
  return [];
}

/** The command of a line `toolips ...`, found by its longest path. */
function commandOf(line: string): { command: Command; rest: string[] } | null {
  const words = line.trim().split(/\s+/);
  if (words[0] !== "toolips") return null;
  const rest = words.slice(1);
  const matches = commands.filter((c) => c.path.split(" ").every((word, i) => rest[i] === word)).sort((a, b) => b.path.length - a.path.length);
  const command = matches[0];
  return command ? { command, rest: rest.slice(command.path.split(" ").length) } : null;
}

/** What is wrong with one command line of the site, as a list of sentences. Empty when nothing is. */
function problems(line: string): string[] {
  const found = commandOf(line);
  if (!found) return [`no such command: ${line}`];
  const { command, rest } = found;
  const known = [...command.flags, ...globalFlags];
  const used = rest.filter((word) => /^--?[a-zA-Z]/.test(word));
  const out = used.filter((word) => !known.some((f) => f.name === word.replace(/^--?/, "") || f.shorthand === word.replace(/^--?/, ""))).map((word) => `${command.path} has no flag ${word}`);
  // A flag in the usage line of a command is one the command needs: the example must name it.
  for (const needed of command.use.match(/--[a-z][a-z-]*/g) ?? []) if (!used.includes(needed)) out.push(`${command.path} needs ${needed}`);
  return out;
}

/** Every command line the site shows in a terminal, or names in the hero's thread. */
const LINES = [
  ...Object.values(RUNS).flatMap((run) => (run as readonly RunLine[]).filter(([type]) => type === "c").map(([, text]) => text)),
  ...HERO_CALLS.map((call) => `toolips ${call.summary}`),
  ...Object.values(NETWORK_RUNS).map((run) => run.command),
];

describe("the fixtures", () => {
  it("are those of the release the site names", () => {
    expect(schema.meta.version).toBe(CHECKED_RELEASE);
    expect(CHECKED_RELEASE).toMatch(/^v\d+\.\d+\.\d+$/);
    expect(CHECKED_COMMIT).toMatch(/^[0-9a-f]{40}$/);
    expect(COMMANDS).toHaveLength(commands.length);
  });
});

describe("the command lines on the site", () => {
  it.each(LINES)("exist in the command line and use only its flags: %s", (line) => {
    expect(problems(line)).toEqual([]);
  });

  it("start with the program name and have no prompt, redirect or pipe", () => {
    for (const line of LINES) {
      expect(line.startsWith("toolips "), line).toBe(true);
      expect(line, line).not.toMatch(/[|>]|^\$/);
    }
  });

  it("name where the result goes: --to or --to-dir for every command that writes", () => {
    for (const line of LINES) {
      const found = commandOf(line);
      if (!found || found.command.flags.every((f) => f.name !== "to" && f.name !== "to-dir")) continue;
      expect(line, line).toMatch(/ --to(-dir)? /);
    }
  });

  it("in the catalog and the docs groups are commands of the release", () => {
    for (const tool of AVAILABLE_TOOLS) expect(commands.some((c) => c.path === tool.cmd), tool.cmd).toBe(true);
    for (const type of COMMAND_TYPES) {
      expect(groupCommands(type).map((sub) => `${type} ${sub}`).sort(), type).toEqual(commands.filter((c) => c.type === type).map((c) => c.path).sort());
    }
  });
});

describe("the output on the site", () => {
  /** The site's lines of a run as the release prints them: the command, then the output. */
  const shown = (run: readonly RunLine[]) => run.map(([, text]) => text);
  /** What the release printed for a run, as samples.json holds it (the time a run took left out). */
  const printed = (id: keyof typeof samples) => [samples[id].command, ...samples[id].output.split("\n")];

  it("is what the release printed, for every run whose text is the same on every computer", () => {
    expect(shown(RUNS.qr)).toEqual(printed("qr"));
    expect(shown(RUNS.merge).slice(0, 2)).toEqual(printed("merge"));
    expect(shown(RUNS.again)).toEqual(printed("again"));
    expect(shown(RUNS.dry)).toEqual(printed("dry"));
    expect(shown(RUNS.strip)).toEqual([...printed("strip"), ...printed("stripAgain")]);
    // The JSON beside the text is the docs' example to the field: no `duration_ms` here that the docs leave out.
    expect(shown(RUNS.stripJson)).toEqual(printed("stripJson"));
    expect(shown(RUNS.pages)).toEqual(printed("pages"));
    expect(shown(RUNS.skill)).toEqual(printed("skill"));
    expect(HERO_CALLS.map((call) => call.result)).toEqual([samples.merge.output, samples.strip.output]);
    // The hero shows one dated run with its real time and size; samples.json the same run with markers.
    expect(maskPdfShow(PDF_SHOW)).toBe(samples.show.output);
    expect(PDF_SHOW).not.toMatch(/<[^>]+>/);
    for (const time of PDF_SHOW.match(/\d{4}-\d\d-\d\dT\S+/g)!) expect(time.slice(0, 10)).toBe(PDF_SHOW_RUN_DATE);
  });

  it("shows the hero doing what its words ask: the photo has a location, and strip removes it", () => {
    expect(samples.strip.output).not.toContain("no metadata found");
    expect(samples.strip.output).toMatch(/^ok {6}photo\.jpg {2}clean\.jpg {2}\(removed exif\)$/);
  });

  it("shows document pdf show as the release prints it, a marker only where a run differs", () => {
    expect(samples.show.output.split("\n")).toEqual([
      "out.pdf  PDF 1.7, 2 pages, 232x232, <size of the run> bytes",
      "  producer  pdfcpu v0.16.4",
      "  created   <time of the run>",
      "  modified  <time of the run>",
      "  encrypted false, form false, signatures false",
    ]);
    // The page count is the one the page list beside it prints.
    expect(samples.pages.output.split("\n")[0]).toBe("out.pdf: 2 pages");
  });

  it("dates a run no earlier than the release its caption names", () => {
    // The home page writes the release beside the day of these two runs, so an older run would claim a release that was not out yet.
    expect(REFERENCE.tag).toBe(CHECKED_RELEASE);
    for (const day of [PDF_SHOW_RUN_DATE, TLS_RUN_DATE]) {
      expect(day).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(day >= REFERENCE.date, `${day} is before ${REFERENCE.tag} (${REFERENCE.date})`).toBe(true);
    }
  });

  it("counts the days of the TLS run from the day it ran, which the site names beside it", () => {
    const [, expires, days] = /expires (\S+) \((\d+) days\)/.exec(RUNS.tls[1][1])!;
    const day = 86_400_000;
    const start = Date.parse(`${TLS_RUN_DATE}T00:00:00Z`);
    const left = (from: number) => Math.floor((Date.parse(expires!) - from) / day);
    // A run at any time of that day counts between these two.
    expect(Number(days)).toBeGreaterThanOrEqual(left(start + day - 1));
    expect(Number(days)).toBeLessThanOrEqual(left(start));
  });

  it("stops a second run with exit 8 and names the command that replaces the result", () => {
    expect(samples.again.exit).toBe(8);
    expect(samples.again.output).toContain(`${samples.merge.command} --overwrite`);
    const answer = JSON.parse(samples.stripJson.output) as { ok: boolean; error: { code: string; hint: string }; meta: { version: string } };
    expect(answer.error.code).toBe("OUTPUT_EXISTS");
    expect(answer.meta.version).toBe(CHECKED_RELEASE);
  });

  it("prints a SHA-256 checksum for the hash run, and real lines for the runs of a computer and a network", () => {
    expect(RUNS.merge[3][1]).toMatch(/^[0-9a-f]{64} {2}out\.pdf$/);
    expect(RUNS.tls[1][1]).toMatch(/^toolips\.efolusi\.com:443 {2}OK {2}TLS1\.3 {2}expires \d{4}-\d\d-\d\dT[\d:]+Z \(\d+ days\) {2}CN=efolusi\.com$/);
    expect(RUNS.pages[1][1]).toBe("out.pdf: 2 pages");
    expect(RUNS.fileCheck[2][1]).toBe("1 ok, 0 failed");
  });
});

/** The fields of a JSON answer the docs name (README of the release, "Stability"), and a command id as `command` holds it; `duration_ms` from the release's printed JSON (the README does not name it). */
const JSON_NAMES = ["ok", "command", "data", "error", "meta", "code", "message", "hint", "contract", "version", "duration_ms", "data.results", "error.code", "image.strip"];
/** The settings and their values, as the README's row "config get / set / show" names them, and the word a run prints for a default. */
const SETTING_NAMES = ["output", "pretty", "auto", "text", "json", "true", "false", "(default)"];
/** The system's own tools the install by hand names (src/lib/cli.ts, HAND_LINES), and the PATH line it gives. */
const HAND_NAMES = ["shasum -a 256", "sha256sum", 'export PATH="$HOME/.local/bin:$PATH"'];
/** Every error code of the release (src/lib/docs/reference.json, from internal/out/codes.go at the tag). */
const ERROR_CODES = REFERENCE.codes.map((c) => c.code);

describe("the inline code of the words", () => {
  // Words that are neither a command nor a flag.
  const NAMES = new Set(["checksums.txt", "NEEDS_PERSON", "make build", "scoop update toolips", "scoop uninstall toolips", "rm -rf .claude/skills/toolips .agents/skills/toolips", ...JSON_NAMES, ...SETTING_NAMES, ...HAND_NAMES, ...ERROR_CODES, ...REFERENCE.commands.map((c) => c.tier)]);
  const inlineCode = (lang: (typeof LOCALES)[number]) => leaves(dictionaries[lang]).flatMap((text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1] ?? ""));

  it("takes the settings' names from the README and the default word from a real run", () => {
    const row = read("../cli-fixtures/readme.md").split("\n").find((line) => line.startsWith("| `config get / set / show` |"))!;
    for (const name of SETTING_NAMES.filter((n) => n !== "(default)")) expect(row, name).toContain(`\`${name}\``);
    expect(samples.configSetDefault.output).toContain("(default)");
  });

  it.each(LOCALES)("is a real command, type, command path, flag or a known name (%s)", (lang) => {
    const code = inlineCode(lang);
    expect(code.length).toBeGreaterThan(5);
    for (const text of code) {
      if (text.startsWith("toolips ")) expect(problems(text), text).toEqual([]);
      else if (types.has(text) || commands.some((c) => c.path === text)) continue;
      else if (/^--?[a-zA-Z]/.test(text)) {
        const name = (text.split(" ")[0] ?? "").replace(/^--?/, "");
        const everyFlag = [...globalFlags, ...commands.flatMap((c) => c.flags)];
        expect(everyFlag.some((f) => f.name === name || f.shorthand === name), text).toBe(true);
        if (text.startsWith("-o ")) expect(text.split(" ")[1]).toMatch(/^(text|json|auto)$/);
      } else expect(NAMES.has(text), `unknown inline code: ${text}`).toBe(true);
    }
  });

  it("is the same set of commands in both languages", () => {
    const commandsOf = (lang: (typeof LOCALES)[number]) => inlineCode(lang).filter((text) => text.startsWith("toolips ")).sort();
    expect(commandsOf("id")).toEqual(commandsOf("en"));
  });
});

// In GitHub Actions the workflow named CI checks the site against the released binary. A person who runs
// `pnpm test` without it skips these tests. The Deploy workflow also runs `pnpm test` and has no checkout of the
// release, so the guard keys on the name of ci.yml and not on GITHUB_ACTIONS.
const CI_WORKFLOW_NAME = "CI";
const CLI_DIR = process.env.TOOLIPS_CLI_DIR;

describe("the guard that makes CI check the released binary", () => {
  it("is tied to the name of ci.yml, and not to the name of deploy.yml", () => {
    const name = (file: string) => /^name:\s*(.+)$/m.exec(read(`../../../.github/workflows/${file}`))?.[1]?.trim();
    expect(name("ci.yml")).toBe(CI_WORKFLOW_NAME);
    expect(name("deploy.yml")).not.toBe(CI_WORKFLOW_NAME);
  });

  it("holds in the CI workflow: the release is unpacked and named", () => {
    if (process.env.GITHUB_WORKFLOW !== CI_WORKFLOW_NAME) return;
    expect(CLI_DIR, "ci.yml must set TOOLIPS_CLI_DIR to the unpacked release").toBeTruthy();
  });

  it("makes ci.yml fetch the release the site names, by commit and by checksum", () => {
    const ci = read("../../../.github/workflows/ci.yml");
    expect(ci).toContain(`releases/download/${CHECKED_RELEASE}/toolips_linux_amd64.tar.gz`);
    expect(ci).toContain(CHECKED_COMMIT);
    expect(LINUX_ARCHIVE_SHA256).toMatch(/^[0-9a-f]{64}$/);
    expect(ci).toContain(`${LINUX_ARCHIVE_SHA256}  `);
    expect(ci).toContain("TOOLIPS_CLI_DIR");
  });
});

describe.skipIf(!CLI_DIR)("against the released command line", () => {
  const run = () => liveCli(CLI_DIR ?? "");

  it("has the schema and the help the fixtures hold", () => {
    const live = run();
    expect(live.schema).toEqual(schema);
    expect(live.help).toBe(help);
  });

  it("prints, for the runs the site shows, the output the site shows, and writes the same QR code", () => {
    const { outputs, qr } = liveSamples(CLI_DIR ?? "");
    expect(outputs).toEqual(samples);
    expect(Buffer.compare(qr, readFileSync(fileURLToPath(new URL("../../../public/samples/toolips-qr.png", import.meta.url))))).toBe(0);
  });

  it("installs the agent skill the site serves, byte for byte", () => {
    expect(liveSkill(CLI_DIR ?? "")).toBe(skill.text);
    expect(skill.version).toBe(CHECKED_RELEASE);
  });

  it("has the install line of the site in its README", () => {
    expect(run().readme).toContain(INSTALL_LINE);
  });
});
