import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { ARCHIVES, EXIT_ERROR_CODES, INSTALL_LINE, UNINSTALL_LINES } from "../cli";
import { AGENTS, CPUS, EXIT_CODES, list, PLATFORMS, say, SYSTEMS } from "../facts";
import { dictionaries } from "../i18n";

// Every fact the site states about the command line, held to its proof: the README, `--help` and install.sh of
// the release the site names (src/lib/cli-fixtures). A sentence that names a fact names it as a token
// (src/lib/words.ts), so checking the fact here checks every sentence that shows it.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const flat = (text: string) => text.replace(/\s+/g, " ");
const readme = flat(read("../cli-fixtures/readme.md"));
const help = flat(read("../cli-fixtures/help.txt"));
const install = read("../cli-fixtures/install.txt");
const en = dictionaries.en;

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
    expect(en.download.lineNote).toContain("/usr/local/bin");
    expect(en.download.lineNote).toContain("~/.local/bin");
    expect(en.download.lineNote).toContain("OpenSSL 3 or perl");
    expect(readme).toMatch(/installs a release only when its `checksums\.txt` is signed/);
  });
});

describe("the claims of the sentences", () => {
  const claims: [string, RegExp, string][] = [
    [en.home.localLead, /never use the network/, help],
    [en.home.localLead, /`network dns show` and `network email check` ask your DNS resolver/, readme],
    [en.home.localLead, /`network domain list` asks crt\.sh/, readme],
    [en.home.localPoints[2]!.body, /Only what you save: snippets\s+\(`snippet create`\), settings \(`config set`\) and engines you install/, readme],
    [en.home.localPoints[2]!.body, /the logs and answers\s+of long runs \(subfolder `runs`, removed when read or after 7 days\)/, readme],
    [en.home.localPoints[2]!.body, /Nothing else is stored/, readme],
    [en.docsPages.cmd.runEngine, /the size and SHA-256 are pinned in Toolips and checked before the program can run/, readme],
    [en.docsPages.cmd.runEngine, /never downloads one/, readme],
    [en.home.faq[0]!.a, /`engine install` downloads only the engine you name/, readme],
    [en.home.safeLead, /An existing output stops with exit 8 unless you add `--overwrite`/, readme],
    [en.home.skillBody, /an AI agent gets `NEEDS_PERSON` \(exit 6\)/, readme],
    [en.home.skillBody, /`--project` and `--dry-run` are open to an agent/, readme],
    [en.home.mxCells.bak, /keeps the old one as `\.bak`/, readme],
    [en.pricing.freeItems[4]!, /stays the same in every 1\.x release/, readme],
  ];

  it.each(claims.map(([sentence, proof, source], i) => [i, sentence, proof, source] as const))("%s: %s", (_i, sentence, proof, source) => {
    expect(say("en", sentence).length).toBeGreaterThan(10);
    expect(source).toMatch(proof);
  });
});
