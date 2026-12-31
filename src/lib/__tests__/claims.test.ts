import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "../../components/SiteFooter";
import { CONTACT_EMAIL, ISSUES_URL } from "../addresses";
import { GUIDES } from "../docs/guides";
import { ARCHIVES, BUILT_INS, COMMAND_TYPES, COMMANDS, EXIT_ERROR_CODES, EXPERIMENTAL, HAND_LINES, INSTALL_LINE, UNINSTALL_LINES } from "../cli";
import { REFERENCE } from "../docs/docs";
import { AGENTS, AVAILABLE_TOOLS, COMING, CPUS, EXIT_CODES, list, PLATFORMS, say, SYSTEMS } from "../facts";
import { dictionaries } from "../i18n";
import { termsPart as termsEn } from "../legal/part-en";
import { termsPart as termsId } from "../legal/part-id";

// Every fact the site states about the command line, held to its proof: the README, `--help` and install.sh of
// the release the site names (src/lib/cli-fixtures). A sentence that names a fact names it as a token
// (src/lib/words.ts), so checking the fact here checks every sentence that shows it.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const flat = (text: string) => text.replace(/\s+/g, " ");
const readme = flat(read("../cli-fixtures/readme.md"));
const help = flat(read("../cli-fixtures/help.txt"));
const install = read("../cli-fixtures/install.txt");
const en = dictionaries.en;
const skill = flat(read("../cli-fixtures/skill.json").replace(/\\n/g, " "));

describe("the lists of src/lib/facts.ts", () => {
  it("platforms and processors are those install.sh installs for", () => {
    expect(install).toMatch(/^ {2}linux \| darwin\) ;;$/m);
    expect(PLATFORMS).toEqual(["macOS (darwin)", "Linux"]);
    expect(install).toMatch(/amd64\) arch=amd64/);
    expect(install).toMatch(/aarch64\) arch=arm64/);
    expect(CPUS).toEqual(["amd64", "arm64"]);
  });

  it("systems are those the release has archives for, each on amd64 and arm64", () => {
    expect(SYSTEMS.map((s) => s.split(" ")[0])).toEqual(ARCHIVES.map((a) => a.files[0]!.split("_")[1]));
    for (const archive of ARCHIVES) expect(archive.files.map((f) => /_(amd64|arm64)\./.exec(f)?.[1]).sort()).toEqual(["amd64", "arm64"]);
  });

  it("agents are those the skill install teaches", () => {
    expect(readme).toContain(`| \`agent skill install\` | Teach ${list("en", AGENTS)} to use Toolips |`);
  });

  it("exit codes are 0 to 8, each with the error codes the README's table gives it", () => {
    expect(EXIT_CODES).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    EXIT_CODES.forEach((code, i) => {
      const row = new RegExp(`\\| ${code} \\| ${dictionaries.en.docs.exits[i]} \\| ([^|]+) \\|`).exec(readme);
      expect(row, `exit ${code}`).not.toBeNull();
      const named = [...row![1]!.matchAll(/`([A-Z_]+)`/g)].map((m) => m[1]);
      expect(named, `exit ${code}`).toEqual([...EXIT_ERROR_CODES[i]!]);
    });
  });

  it("are written as a sentence writes them in each language", () => {
    expect(list("en", ["a", "b", "c"])).toBe("a, b and c");
    expect(list("id", ["a", "b", "c"])).toBe("a, b, dan c");
    expect(list("id", ["a", "b"])).toBe("a dan b");
  });
});

describe("the install and uninstall lines", () => {
  it("are the README's", () => {
    expect(readme).toContain(INSTALL_LINE);
    for (const line of UNINSTALL_LINES) expect(readme).toContain(line);
  });

  it("say where install.sh puts toolips and what its check needs, as install.sh does", () => {
    expect(install).toContain("# Installs to /usr/local/bin when writable, otherwise ~/.local/bin.");
    expect(install).toMatch(/The check needs OpenSSL 3 or perl/);
    // In the page's lead, beside the install line it is about, not under the archives.
    expect(en.download.lead).toContain("/usr/local/bin");
    expect(en.download.lead).toContain("~/.local/bin");
    expect(en.download.lead).toContain("OpenSSL 3 or perl");
    expect(readme).toMatch(/installs a release only when its `checksums\.txt` is signed/);
  });
});

describe("the install by hand", () => {
  it("checks the archive before Toolips is there to check it, unpacks it, puts it on the PATH and runs it", () => {
    expect(HAND_LINES[0]).toMatch(/^shasum -a 256 -c checksums\.txt/);
    expect(HAND_LINES.some((line) => /^tar -xzf toolips_darwin_arm64\.tar\.gz$/.test(line))).toBe(true);
    expect(HAND_LINES.some((line) => line.startsWith("mv toolips "))).toBe(true);
    expect(HAND_LINES.at(-1)).toBe("toolips version");
    expect(HAND_LINES.slice(0, -1).some((line) => line.startsWith("toolips "))).toBe(false);
    expect(ARCHIVES.flatMap((a) => a.files)).toContain("toolips_darwin_arm64.tar.gz");
  });
});

describe("the claims of the sentences", () => {
  const claims: [string, RegExp, string][] = [
    [en.home.localLead, /never use the network/, help],
    [en.home.localLead, /`network dns show` and `network email check` ask your DNS resolver/, readme],
    [en.home.localLead, /`network domain list` asks crt\.sh/, readme],
    [en.home.localPoints[2]!.body, /Only what you save: snippets\s+\(`snippet create`, in its subfolder `snippets`\), settings \(`config set`,\s+in the file `config.json`\) and engines you install/, readme],
    [en.home.localPoints[2]!.body, /the logs and answers\s+of long runs \(subfolder `runs`, removed when read or after 7 days\)/, readme],
    [en.home.localPoints[2]!.body, /Nothing else is stored/, readme],
    [en.docsPages.cmd.runEngine, /the size and SHA-256 are pinned in Toolips and checked before the program can run/, readme],
    [en.docsPages.cmd.runEngine, /never downloads one/, readme],
    [en.home.faq[0]!.a, /`engine install` downloads only the engine you name/, readme],
    [en.home.safeLead, /An existing output stops with exit 8 unless you add `--overwrite`/, readme],
    [en.home.skillBody, /Any other caller gets `NEEDS_PERSON` \(exit 6\)/, readme],
    [en.home.skillBody, /`--project` and `--dry-run` are open to an agent/, readme],
    [en.home.mxCells.bak, /keeps the old one as `\.bak`/, readme],
    [en.pricing.freeItems[4]!, /stays the same in every 1\.x release/, readme],
    [en.pricing.freeItems[4]!, /that command may still change in the next minor release/, readme],
    [en.docsPages.cmd.experimentalLine, /that command may still change in the next minor release/, readme],
    [en.home.localLead, /`document`, `image`, `video`, `audio`, `file`, `data`, `security`, `text`, `time` and `number` commands never use the network/, readme],
    [en.home.localLead, /`engine install` downloads only the engine you name, over https from the address pinned in Toolips, after you say yes/, readme],
    [en.docsPages.cmd.outputText, /`ok`, `command`, `data`, `error` \(`code`, `message`, `hint`\) and `meta`/, readme],
    [en.docsPages.cmd.tiers.confirm, /You add `--yes` only after the human agreed \(`CONFIRM_REQUIRED`, exit 6\)/, skill],
    [en.docs.flags[1]!.text, /indent JSON when piped \(-o json\); JSON at a terminal is indented already/, help],
    [en.docs.flags[3]!.text, /add `--yes` only after the human agreed/, skill],
    [en.compare.rows[7]!.toolips[1]!, /to PDF, DOCX, ODT or RTF, the format of the `--to` extension, through LibreOffice \|/, readme],
  ];

  it.each(claims.map(([sentence, proof, source], i) => [i, sentence, proof, source] as const))("%s: %s", (_i, sentence, proof, source) => {
    expect(say("en", sentence).length).toBeGreaterThan(10);
    expect(source).toMatch(proof);
  });
});

describe("the counts and lists a page shows add up", () => {
  it("the commands of `toolips schema` are the tools, `agent skill install` and the commands that run Toolips itself", () => {
    expect(AVAILABLE_TOOLS.length + 1 + BUILT_INS.length).toBe(COMMANDS.length);
    expect(say("en", en.home.nums[0]!.hint)).toContain(`lists ${COMMANDS.length} commands: these ${AVAILABLE_TOOLS.length} tools, \`agent skill install\`, and ${BUILT_INS.length} commands`);
  });

  it("the rules table names its six groups as six of the docs' command groups", () => {
    expect(Object.keys(en.docs.groups)).toEqual([...COMMAND_TYPES]);
    expect(say("en", en.home.mxLead)).toContain(`one of the ${COMMAND_TYPES.length} command groups`);
    for (const row of en.home.mxRows) expect(row.cells).toHaveLength(6);
  });

  it("an engine command names the engine to install, the one `toolips schema` gives it", () => {
    const engines = REFERENCE.commands.filter((c) => REFERENCE.examples[c.path]?.engine);
    expect(engines.length).toBeGreaterThan(0);
    for (const c of engines) {
      expect(COMMANDS.find((s) => s.path === c.path)?.needs, c.path).toBe(c.needs);
      expect(say("en", en.docsPages.cmd.runEngine, { engine: c.needs! })).toContain(`toolips engine install ${c.needs}`);
    }
    expect(REFERENCE.commands.find((c) => c.path === "document word convert")?.needs).toBe("libreoffice");
  });

  it("the compare page and the catalog agree that Office to PDF is available and stable", () => {
    for (const path of ["document word convert", "document sheet convert", "document slide convert"]) {
      expect(AVAILABLE_TOOLS.some((t) => t.cmd === path), path).toBe(true);
      expect(EXPERIMENTAL, path).not.toContain(path);
    }
    expect(en.compare.rows[7]!.toolips[0]).toBe("yes");
    expect(dictionaries.id.compare.rows[7]!.toolips[0]).toBe("yes");
  });

  it("every confirm and person tier of `toolips schema` has its sentence on the command page", () => {
    const tiers = new Set(COMMANDS.map((c) => c.tier));
    for (const tier of tiers) if (tier !== "read" && tier !== "change") expect(Object.keys(en.docsPages.cmd.tiers), tier).toContain(tier);
  });

  it("pricing names what is coming in the words of the terms (the terms are not changed here)", () => {
    expect(say("en", en.pricing.description)).toContain("A web app, apps for Mac, iPhone and iPad, and a hosted service are coming soon");
    expect(JSON.stringify(termsEn)).toContain(`${say("en", "{Coming}")} are coming soon`);
    expect(JSON.stringify(termsId)).toContain(`${say("id", "{Coming}")} segera hadir`);
    expect(en.pricing.paidItems.map((i) => i.toLowerCase().split(/[,:]/)[0])).toEqual(["a web app", "apps for mac", "a hosted service"]);
    expect(COMING.en).toHaveLength(en.pricing.paidItems.length);
  });

  it("every page's footer and the troubleshooting page name the place for help: the issues and the mailbox", () => {
    for (const lang of ["en", "id"] as const) {
      const footer = renderToStaticMarkup(SiteFooter({ lang }));
      expect(footer).toContain(`href="${ISSUES_URL}"`);
      expect(footer).toContain(`href="mailto:${CONTACT_EMAIL}"`);
      const help = GUIDES.troubleshooting[lang].sections.at(-1)!;
      expect(JSON.stringify(help.blocks)).toContain(CONTACT_EMAIL);
      expect(JSON.stringify(help.blocks)).toContain(ISSUES_URL.replace("https://", ""));
    }
  });
});

// The person tier: every sentence that names NEEDS_PERSON for the whole-computer install says what is checked and
// what is not told apart, in the words of the command line's `agent skill install --help` (since
// v1.5.0).
describe("the person tier", () => {
  const sources = flat(read("../words.ts") + read("../docs/guides.ts"));
  const pairs: [string, string][] = [
    ["Toolips counts its caller as a person only when standard input is a terminal, no agent variable it knows is set, and no agent program it knows runs above it.", "A program that gives itself a terminal and controls its own environment is not told apart from a person: Toolips asks for no password or fingerprint."],
    ["Toolips menganggap pemanggilnya orang hanya jika input standar adalah terminal, tidak ada variabel agen yang dikenalnya yang terisi, dan tidak ada program agen yang dikenalnya yang berjalan di atasnya.", "Program yang memberi dirinya terminal dan mengatur lingkungannya sendiri tidak dapat dibedakan dari orang: Toolips tidak meminta kata sandi atau sidik jari."],
  ];
  it("says which callers it stops and which it cannot tell apart, in English and Indonesian", () => {
    for (const [check, limit] of pairs) {
      expect(sources.split(check).length - 1, check).toBe(3);
      expect(sources.split(limit).length - 1, limit).toBe(3);
    }
  });
  it("no sentence says only a person may run it", () => {
    expect(sources).not.toMatch(/only a person may (run|install)|something only a person|hanya orang yang boleh|hanya boleh dijalankan orang/i);
  });
});
