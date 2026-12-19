import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { liveCli, liveSamples } from "../../../scripts/cli-fixtures.mjs";
import {
  AGENT_LINE,
  CHECKED_COMMIT,
  CHECKED_RELEASE,
  INSTALL_LINE,
  LICENSE_NAME,
  LINUX_ARCHIVE_SHA256,
  SAMPLES,
  TODAY,
  TRACKS,
  VERIFY_LINE,
} from "../cli";
import { dictionaries, LOCALES } from "../i18n";

// What the landing page may say about the command line, checked against the
// command line itself: `toolips schema` and `toolips --help` of the release the
// page names (src/lib/cli-fixtures, written by scripts/cli-fixtures.mjs), and,
// where TOOLIPS_CLI_DIR names an unpacked release, the release itself.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

type Flag = { name: string; shorthand?: string };
type Command = { path: string; type?: string; use: string; flags: Flag[] };
const schema = JSON.parse(read("../cli-fixtures/schema.json")) as {
  data: { global_flags: Flag[]; commands: Command[] };
  meta: { version: string };
};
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

/** Every `inline code` of the dictionary of one language. */
function inlineCode(lang: (typeof LOCALES)[number]): string[] {
  return leaves(dictionaries[lang]).flatMap((text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1] ?? ""));
}

/** The command of a line `toolips ...`, found by its longest path. */
function commandOf(line: string): { command: Command; rest: string[] } | null {
  const words = line.trim().split(/\s+/);
  if (words[0] !== "toolips") return null;
  const rest = words.slice(1);
  const matches = commands
    .filter((c) => c.path.split(" ").every((word, i) => rest[i] === word))
    .sort((a, b) => b.path.length - a.path.length);
  const command = matches[0];
  return command ? { command, rest: rest.slice(command.path.split(" ").length) } : null;
}

/** What is wrong with one line of the page, as a list of sentences. Empty when nothing is. */
function problems(line: string): string[] {
  const found = commandOf(line);
  if (!found) return [`no such command: ${line}`];
  const { command, rest } = found;
  const known = [...command.flags, ...globalFlags];
  const out: string[] = [];
  const used = rest.filter((word) => /^--?[a-zA-Z]/.test(word));
  for (const word of used) {
    const name = word.replace(/^--?/, "");
    if (!known.some((f) => f.name === name || f.shorthand === name)) {
      out.push(`${command.path} has no flag ${word}`);
    }
  }
  // A flag in the usage line of a command is one the command needs: the example must name it.
  for (const needed of command.use.match(/--[a-z][a-z-]*/g) ?? []) {
    if (!used.includes(needed)) out.push(`${command.path} needs ${needed}`);
  }
  return out;
}

describe("the fixtures", () => {
  it("are those of the release the page names", () => {
    expect(schema.meta.version).toBe(CHECKED_RELEASE);
    expect(CHECKED_RELEASE).toMatch(/^v\d+\.\d+\.\d+$/);
    expect(CHECKED_COMMIT).toMatch(/^[0-9a-f]{40}$/);
  });

  it("hold the network and security commands, which the page does not feature", () => {
    // The page is about PDFs, images and files. The binary has more, and what becomes of those
    // commands is not decided: no example names one, and this test keeps it so.
    expect(commands.some((c) => /^(network|security) /.test(c.path))).toBe(true);
    const featured = [...Object.values(SAMPLES).map((run) => run.command), AGENT_LINE, VERIFY_LINE];
    for (const line of featured) expect(commandOf(line)?.command.path, line).not.toMatch(/^(network|security)/);
  });
});

describe("the command lines on the page", () => {
  const lines = [...Object.values(SAMPLES).map((run) => run.command), AGENT_LINE, VERIFY_LINE];

  it.each(lines)("exist in the command line and use only its flags: %s", (line) => {
    expect(problems(line)).toEqual([]);
  });

  it("start with the program name and have no prompt, redirect or pipe", () => {
    for (const line of lines) {
      expect(line.startsWith("toolips "), line).toBe(true);
      expect(line, line).not.toMatch(/[|>]|^\$/);
    }
  });

  it("name the option each example needs: --to or --to-dir for every command that writes", () => {
    // A command without one writes next to its input under a name of its own; every example
    // on the page names where the result goes, so a reader sees where to look.
    for (const line of lines) {
      const found = commandOf(line);
      if (!found || found.command.flags.every((f) => f.name !== "to" && f.name !== "to-dir")) continue;
      expect(line, line).toMatch(/ --to(-dir)? /);
    }
  });
});

describe("the output on the page", () => {
  it("shows what each job says: a PDF made, a page moved to the front, the page list", () => {
    expect(SAMPLES.merge.command).toMatch(/^toolips image merge /);
    expect(SAMPLES.move.command).toMatch(/page move .*--pages 3 --after 0/);
    expect(SAMPLES.move.output).toMatch(/moved page 3 to the front/);
    expect(SAMPLES.list.output).toMatch(/^sorted\.pdf: 3 pages\npage +width +height +rotation/);
    for (const run of [SAMPLES.qr, SAMPLES.merge, SAMPLES.move, SAMPLES.list, SAMPLES.hash]) expect(run.exit, run.command).toBe(0);
  });

  it("shows the second run stop with exit 8 and name the command that replaces the result", () => {
    expect(SAMPLES.again.command).toBe(SAMPLES.move.command);
    expect(SAMPLES.again.exit).toBe(8);
    expect(SAMPLES.again.output).toMatch(/OUTPUT_EXISTS/);
    expect(SAMPLES.again.output).toContain(`${SAMPLES.move.command} --overwrite`);
  });

  it("shows an agent the same stop as JSON, with a code and a hint", () => {
    expect(SAMPLES.jsonError.command).toContain(" -o json");
    const answer = JSON.parse(SAMPLES.jsonError.output) as { ok: boolean; error: { code: string; hint: string }; meta: { version: string } };
    expect(answer.ok).toBe(false);
    expect(answer.error.code).toBe("OUTPUT_EXISTS");
    expect(answer.error.hint).toMatch(/--overwrite/);
    expect(answer.meta.version).toBe(CHECKED_RELEASE);
  });

  it("prints a SHA-256 checksum for the hash run", () => {
    expect(SAMPLES.hash.output).toMatch(/^[0-9a-f]{64} {2}toolips\.png$/);
  });
});

describe("the roadmap's works-today lines", () => {
  it.each(TRACKS)("each name commands the release has, one list per line, in both languages (%s)", (id) => {
    for (const lang of LOCALES) expect(dictionaries[lang].roadmap.tracks[id].today, `${lang} ${id}`).toHaveLength(TODAY[id].length);
    for (const paths of TODAY[id]) {
      expect(paths.length).toBeGreaterThan(0);
      for (const path of paths) {
        if (path.startsWith("--")) {
          expect(globalFlags.some((f) => `--${f.name}` === path), path).toBe(true);
        } else {
          expect(commands.some((c) => c.path === path), path).toBe(true);
          expect(path, path).not.toMatch(/^(network|security) /);
        }
      }
    }
  });

  it("leave a track empty only when nothing in it runs, and every track has planned lines", () => {
    for (const lang of LOCALES) {
      for (const id of TRACKS) expect(dictionaries[lang].roadmap.tracks[id].planned.length, `${lang} ${id}`).toBeGreaterThan(0);
    }
    expect(TODAY.media).toEqual([]);
    expect(commands.some((c) => /^(video|audio) /.test(c.path))).toBe(false);
  });

  it("name the formats the image commands read and write, as the README of the release says", () => {
    // README: "Read JPG, PNG, GIF, WebP, BMP, TIFF; write JPG, PNG, GIF". The live test below reads it.
    expect(dictionaries.en.roadmap.tracks.pictures.today[0]).toMatch(/JPG, PNG, GIF, WebP, BMP and TIFF in; JPG, PNG and GIF out/);
  });
});

describe("the inline code of the copy", () => {
  // Words that are neither a command nor a flag.
  const NAMES = new Set(["checksums.txt", "NEEDS_PERSON"]);

  it.each(LOCALES)("is a real command, type, command path, flag or a known name (%s)", (lang) => {
    const code = inlineCode(lang);
    expect(code.length).toBeGreaterThan(5);
    for (const text of code) {
      if (text.startsWith("toolips ")) {
        expect(problems(text), text).toEqual([]);
      } else if (types.has(text)) {
        // `document`, `image`, `file` or `network`: a type of the command line.
      } else if (commands.some((c) => c.path === text)) {
        // A path without the program name, such as `network domain list`.
      } else if (/^--?[a-zA-Z]/.test(text)) {
        const [flag] = text.split(" ");
        const name = (flag ?? "").replace(/^--?/, "");
        const everyFlag = [...globalFlags, ...commands.flatMap((c) => c.flags)];
        expect(everyFlag.some((f) => f.name === name || f.shorthand === name), text).toBe(true);
        if (text.startsWith("-o ")) expect(text.split(" ")[1]).toMatch(/^(text|json|auto)$/);
      } else {
        expect(NAMES.has(text), `unknown inline code: ${text}`).toBe(true);
      }
    }
  });

  it("is the same set of commands in both languages", () => {
    const commandsOf = (lang: (typeof LOCALES)[number]) => inlineCode(lang).filter((text) => text.startsWith("toolips ")).sort();
    expect(commandsOf("id")).toEqual(commandsOf("en"));
  });
});

describe("what the page says about the network", () => {
  it("is what the help of the command line says: document, image and file commands never use it", () => {
    expect(help.replace(/\s+/g, " ")).toMatch(
      /document, image, file and security commands work on local files only and never use the network\. Only network commands connect, and only to the target you name\./,
    );
  });

  it("names the one network command that asks a host other than the one you name: domain list asks crt.sh", () => {
    const flags = commands.find((c) => c.path === "network domain list")?.flags.map((f) => f.name);
    // `--api` is the address of the certificate log it asks (README: certificate transparency, crt.sh).
    expect(flags).toContain("api");
    for (const lang of LOCALES) {
      const answer = dictionaries[lang].faq.items.find((item) => item.a.includes("crt.sh"))?.a ?? "";
      expect(answer, lang).toContain("`network domain list`");
      expect(answer, lang).toContain("`network`");
    }
  });

  // The answer to "Does anything use the network?" is the privacy claim of the page. Both languages
  // must name the same commands and close with the same "nothing else" sentence: an answer that adds
  // `image` to the list, or drops the closing sentence, says something the command line does not.
  const NETWORK_CLOSING: Record<(typeof LOCALES)[number], string> = {
    en: "Nothing else does.",
    id: "Perintah lain tidak memakai jaringan.",
  };

  it.each(LOCALES)("names only `network` and `network domain list` as using the network (%s)", (lang) => {
    const answer = dictionaries[lang].faq.items.find((item) => item.a.includes("crt.sh"))?.a ?? "";
    const named = [...answer.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    // Both are checked against the schema by the tests above; `image`, `file` and `document` are not in the list.
    expect(named).toEqual(["network", "network domain list"]);
  });

  it.each(LOCALES)("closes the network answer with the sentence that nothing else uses it (%s)", (lang) => {
    const answer = dictionaries[lang].faq.items.find((item) => item.a.includes("crt.sh"))?.a ?? "";
    expect(answer.endsWith(NETWORK_CLOSING[lang]), `${lang}: ${answer}`).toBe(true);
  });
});

// In GitHub Actions the workflow named CI checks the page against the released binary. A person who
// runs `pnpm test` without it skips these tests. The Deploy workflow also runs `pnpm test` and has
// no checkout of the release, so the guard keys on the name of ci.yml and not on GITHUB_ACTIONS.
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

  it("makes ci.yml fetch the release the page names, by commit and by checksum", () => {
    const ci = read("../../../.github/workflows/ci.yml");
    expect(ci).toContain(`releases/download/${CHECKED_RELEASE}/toolips_linux_amd64.tar.gz`);
    expect(ci).toContain(CHECKED_COMMIT);
    expect(LINUX_ARCHIVE_SHA256).toMatch(/^[0-9a-f]{64}$/);
    expect(ci).toContain(`${LINUX_ARCHIVE_SHA256}  `);
    expect(ci).toContain("TOOLIPS_CLI_DIR");
  });
});

describe.skipIf(!CLI_DIR)("against the released command line", () => {
  // Read when a test runs: describe.skipIf still runs this body when it skips.
  const run = () => liveCli(CLI_DIR ?? "");

  it("has the schema and the help the fixtures hold", () => {
    const live = run();
    expect(live.schema).toEqual(JSON.parse(read("../cli-fixtures/schema.json")));
    expect(live.help).toBe(help);
    expect(live.schema.meta.version).toBe(CHECKED_RELEASE);
  });

  it("prints, for the runs the page shows, the output the page shows, and writes the same QR code", () => {
    const { outputs, qr } = liveSamples(CLI_DIR ?? "");
    expect(outputs).toEqual(SAMPLES);
    expect(Buffer.compare(qr, readFileSync(fileURLToPath(new URL("../../../public/samples/toolips-qr.png", import.meta.url))))).toBe(0);
  });

  it("has the install line of the page in its README", () => {
    expect(run().readme).toContain(INSTALL_LINE);
  });

  it("backs each sentence about the command line that the schema does not", () => {
    const readme = run().readme.replace(/\s+/g, " ");
    // The licence, the agents it teaches, the person-only install and the Windows caveat.
    expect(readme).toContain(LICENSE_NAME);
    expect(readme).toMatch(/Claude Code, Codex, Cursor, Gemini CLI/);
    expect(readme).toMatch(/an AI agent gets `NEEDS_PERSON` \(exit 6\)/);
    expect(readme).toMatch(/Untested on Windows so far/);
    expect(readme).toMatch(/It writes the toolips skill to .* and nothing else\. It sends nothing anywhere/);
    // Formats, metadata, signed PDFs, checksum lists.
    expect(readme).toMatch(/Read JPG, PNG, GIF, WebP, BMP, TIFF; write JPG, PNG, GIF/);
    expect(readme).toMatch(/Remove EXIF, GPS and other metadata from JPG and PNG, without re-encoding/);
    expect(readme).toMatch(/a signed PDF needs `--yes`/);
    expect(readme).toMatch(/Certificate transparency \(crt\.sh\)/);
    expect(readme).toMatch(/SHA-256 \(or SHA-512, SHA-1, MD5\) of files/);
    expect(readme).toMatch(/An existing output stops with exit 8 unless you add `--overwrite`/);
    // Agents read JSON with -o json (or a pipe).
    expect(readme).toMatch(/Agents: add `-o json`/);
  });
});
