import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GET as llms } from "~/app/llms.txt/route";
import sitemap from "~/app/sitemap";
import { IconSet } from "~/components/icons/IconSet";
import { CopyButton } from "~/components/docs/CopyButton";
import { DocsSearch, matchItems, SearchOption, type SearchItem } from "~/components/docs/DocsSearch";
import { BUILT_INS, CHECKED_COMMIT, CHECKED_RELEASE, COMMAND_TYPES, EXPERIMENTAL, EXPERIMENTAL_FLAGS, EXIT_ERROR_CODES, RUNS } from "~/lib/cli";
import samples from "~/lib/cli-fixtures/samples.json";
import schema from "~/lib/cli-fixtures/schema.json";
import { codeLine, wordChunks } from "~/lib/docs/code-text";
import { codesOfExit, docsPages, NETWORK_RUNS, pieces, REFERENCE } from "~/lib/docs/docs";
import { GUIDES, GUIDES_UPDATED, type Block } from "~/lib/docs/guides";
import referenceId from "~/lib/docs/reference-id.json";
import { docsSlugs, GUIDE_SLUGS } from "~/lib/docs/slugs.mjs";
import { EXIT_CODES, say } from "~/lib/facts";
import { dictionaries, LOCALES } from "~/lib/i18n";
import { buildReference, commandLine, envelopeData, examplePath, EXAMPLES, GO_BUILD, maskRun, parseCodes, RUN_TIME } from "../../scripts/docs-gen.mjs";
import { RUNS as NETWORK_RUN_ARGS } from "../../scripts/network-runs.mjs";

import { pageMeta, readable, renderPage } from "./site-pages";

// The docs: a page per command made from the command line at a tag, the error codes from the same tag, and guides
// written by hand in both languages. Expected values come from the release the site names (v1.5.2) as the site already checks it
// (src/lib/cli-fixtures, src/lib/cli.ts), not from the docs code.

const BASE = "https://toolips.efolusi.com";
const SLUGS = docsSlugs();
const css = readFileSync(fileURLToPath(new URL("../app/site.css", import.meta.url)), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const HELP = readFileSync(fileURLToPath(new URL("../lib/cli-fixtures/help.txt", import.meta.url)), "utf8");
const html = new Map<string, string>();
async function page(slug: string, lang: (typeof LOCALES)[number]): Promise<string> {
  const key = `${lang}/${slug}`;
  if (!html.has(key)) html.set(key, await renderPage(slug ? `/docs/${slug}` : "/docs", lang));
  return html.get(key)!;
}
const blocksOf = (lang: (typeof LOCALES)[number]) => Object.values(GUIDES).flatMap((g) => g[lang].sections.flatMap((s) => s.blocks));
const prose = (b: Block) => ("p" in b ? [b.p] : "list" in b ? [...b.list] : []);

describe("the reference", () => {
  it("was made from the release the site names, at its commit", () => {
    expect(REFERENCE.tag).toBe(CHECKED_RELEASE);
    expect(REFERENCE.commit).toBe(CHECKED_COMMIT);
    expect(REFERENCE.date).toMatch(/^\d{4}-\d\d-\d\d$/);
  });

  it("holds every command and flag that `toolips schema` of that release prints", () => {
    // schema.json is checked against the released binary in CI (src/lib/__tests__/cli-commands.test.ts).
    expect(REFERENCE.commands).toEqual(schema.data.commands);
    expect(REFERENCE.global_flags).toEqual(schema.data.global_flags);
  });

  it("holds the error codes of each exit code as the README of that release lists them", () => {
    // Same codes per exit; the page keeps the order the command line defines them in.
    expect(EXIT_CODES.map((exit) => codesOfExit(exit).sort())).toEqual(EXIT_ERROR_CODES.map((codes) => [...codes].sort()));
  });

  it("explains a code on the error codes page where the README says more than its exit, in its words", async () => {
    const readme = readFileSync(fileURLToPath(new URL("../lib/cli-fixtures/readme.md", import.meta.url)), "utf8").replace(/\s+/g, " ");
    const codes = REFERENCE.codes.map((c) => c.code);
    for (const lang of LOCALES) {
      const notes = dictionaries[lang].docsPages.errors.notes;
      expect(Object.keys(notes).sort()).toEqual(Object.keys(dictionaries.en.docsPages.errors.notes).sort());
      const text = readable(await page("error-codes", lang)).replace(/\s+/g, "");
      for (const [code, note] of Object.entries(notes)) {
        expect(codes, code).toContain(code);
        expect(text, code).toContain(`${code}:${note}`.replace(/[`\s]/g, ""));
      }
    }
    // The English notes of the four codes the README's table explains are its own words.
    for (const code of ["ENGINE_MISSING", "HOST_TIMEOUT", "QUERY_TIMEOUT", "RUN_WAIT_TIMEOUT"]) expect(readme, code).toContain(`\`${code}\` (${dictionaries.en.docsPages.errors.notes[code]})`);
  });

  it("gives every error code of the release a meaning in each language, so a new code never shows bare", () => {
    for (const lang of LOCALES) {
      const notes = dictionaries[lang].docsPages.errors.notes;
      for (const code of new Set([...EXIT_ERROR_CODES.flat(), ...REFERENCE.codes.map((c) => c.code)])) expect(notes[code]?.trim(), `${lang} ${code}`).toBeTruthy();
    }
  });

  it("explains the answers the patches v1.5.1 and v1.5.2 changed, in each language", () => {
    // The CHANGELOG of sgnd/toolips: the empty CSV input (v1.5.1), and in v1.5.2 the empty YAML and TOML input, the keyed list, the untrusted certificate, the person step.
    for (const lang of LOCALES) {
      const notes = dictionaries[lang].docsPages.errors.notes;
      const empty = { en: "empty input", id: "input kosong" }[lang];
      for (const format of ["yaml", "toml", "csv"]) {
        expect(notes[`${format.toUpperCase()}_INVALID`], format).toContain(empty);
        expect(notes[`${format.toUpperCase()}_INVALID`], format).toContain(`\`data ${format} check\``);
      }
      expect(notes.SUM_FILE_INVALID).toContain("`--key-file`");
      expect(notes.TLS_FAILED).toContain("`network tls check`");
      expect(notes.TLS_FAILED).toContain({ en: "does not trust the certificate", id: "tidak memercayai sertifikatnya" }[lang]);
      expect(notes.NEEDS_PERSON).toContain({ en: "standard input that is not a terminal", id: "input standar yang bukan terminal" }[lang]);
    }
  });

  it("has an Indonesian text for every command and flag text, and none for a text the release does not print", () => {
    const shorts = REFERENCE.commands.map((c) => c.path).sort();
    const usages = [...new Set([...REFERENCE.global_flags, ...REFERENCE.commands.flatMap((c) => c.flags)].map((f) => f.usage))].sort();
    expect(Object.keys(referenceId.commands).sort()).toEqual(shorts);
    expect(Object.keys(referenceId.flags).sort()).toEqual(usages);
    for (const text of [...Object.values(referenceId.commands), ...Object.values(referenceId.flags)]) expect(text.trim(), text).not.toBe("");
  });
});

describe("the real run on each command page", () => {
  const paths = REFERENCE.commands.map((c) => c.path);

  it("is one run per command, made by the generator at the tag, network and engine commands without output", () => {
    expect(Object.keys(REFERENCE.examples).sort()).toEqual([...paths].sort());
    for (const command of REFERENCE.commands) {
      const ex = REFERENCE.examples[command.path]!;
      expect(examplePath(ex.command.replace(/^toolips /, "").split(" "), paths), ex.command).toBe(command.path);
      const shown = EXAMPLES.find((e) => !("show" in e && e.show === false) && commandLine(e.args) === ex.command);
      expect(shown, `${ex.command} is not a run of scripts/docs-gen.mjs`).toBeDefined();
      // A command that reaches the network or runs an engine has no output; `network email read` reads a file, so it has one.
      if (("network" in shown! && shown.network) || ("engine" in shown! && shown.engine)) expect(ex.output, command.path).toBeNull();
      else expect(ex.output, command.path).toMatch(/\S/);
      if (command.type === "network" || command.type === "web") expect(ex.output === null, command.path).toBe(command.path !== "network email read");
    }
  });

  it("is the same file for the same tag: what differs between runs is a marker, and the page says so", async () => {
    expect(REFERENCE.examples["document pdf show"]!.output).toMatch(new RegExp(`created +${RUN_TIME}\n +modified +${RUN_TIME}`));
    expect(REFERENCE.examples.version!.output).toBe(`toolips ${REFERENCE.tag} (${GO_BUILD})`);
    // The token's own times (security jwt show) are fixed in the fixture; only these two outputs change per run.
    for (const path of ["document pdf show", "version"]) expect(REFERENCE.examples[path]!.output).not.toMatch(/\d{4}-\d\d-\d\dT\d\d:|go1\.\d/);
    expect(maskRun("version", "toolips v1.0.0 (go1.27.5 darwin/arm64)")).toBe(`toolips v1.0.0 (${GO_BUILD})`);
    expect(maskRun("document pdf show", "  created   2026-12-26T07:32:33+07:00")).toBe(`  created   ${RUN_TIME}`);
    for (const lang of LOCALES) expect(await page("version", lang)).toContain(dictionaries[lang].docsPages.cmd.runMasked);
  });

  it("agrees with every run of the same command in samples.json", () => {
    let same = 0;
    for (const sample of Object.values(samples)) {
      const ex = Object.values(REFERENCE.examples).find((e) => e.command === sample.command);
      if (!ex || sample.exit !== 0) continue;
      expect(ex.output, sample.command).toBe(sample.output);
      same++;
    }
    expect(same).toBeGreaterThanOrEqual(4);
  });

  it.each(LOCALES)("is on the command's page, the output in a block without a copy button (%s)", async (lang) => {
    for (const command of REFERENCE.commands) {
      const ex = REFERENCE.examples[command.path]!;
      const markup = await page(command.path.split(" ").join("-"), lang);
      const section = /<section aria-labelledby="run">([\s\S]*?)<\/section>/.exec(markup)![1]!;
      // A page with a dated run shows that run's command (it may ask another host); every other page the reference's.
      const shown = NETWORK_RUNS[command.path]?.command ?? ex.command;
      expect(section.replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&"), command.path).toContain(shown);
      if (ex.engine) expect(section.replace(/<[^>]*>/g, ""), command.path).toContain(say(lang, dictionaries[lang].docsPages.cmd.runEngine, { engine: command.needs! }).replace(/`/g, ""));
      else if (ex.output === null && !NETWORK_RUNS[command.path]) expect(section).toContain(dictionaries[lang].docsPages.cmd.runNetwork);
      else expect(section).toContain('class="docs-out"');
    }
  });

  it.each(LOCALES)("on a network or web page with a dated run, shows that run, its release and its day (%s)", async (lang) => {
    const text = (markup: string) => markup.replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x27;/g, "'");
    const kinds = new Set<string>();
    for (const [path, run] of Object.entries(NETWORK_RUNS)) {
      const command = REFERENCE.commands.find((c) => c.path === path)!;
      const section = text(/<section aria-labelledby="run">([\s\S]*?)<\/section>/.exec(await page(path.split(" ").join("-"), lang))![1]!);
      expect(section, path).toContain(say(lang, dictionaries[lang].docsPages.cmd.runDated, { tag: run.tag, date: run.date }));
      expect(section, path).toContain(run.command);
      for (const line of run.output.split("\n")) expect(section, `${path}: ${line}`).toContain(line);
      expect(section, path).not.toContain(dictionaries[lang].docsPages.cmd.runNetwork);
      kinds.add(command.type!);
    }
    expect([...kinds].sort()).toEqual(["network", "web"]);
    // A hand-checked line of the TLS run: the page shows the real answer, days left and all, beside its day.
    const tls = text(await page("network-tls-check", lang));
    expect(tls).toMatch(/toolips\.efolusi\.com:443 {2}OK {2}TLS1\.3 {2}expires \S+ \(\d+ days\)/);
    expect(tls).toContain(NETWORK_RUNS["network tls check"]!.date);
  });

  it("keeps dated runs only of network and web commands without output, each a run of scripts/network-runs.mjs by a release no newer than the one the site names", () => {
    // A kept run may be of an older release (scripts/network-runs.mjs): its page names that release and its day.
    const release = (tag: string) => tag.replace(/^v/, "").split(".").map(Number);
    const notNewer = (tag: string) => {
      const [a, b] = [release(tag), release(CHECKED_RELEASE)];
      const i = a.findIndex((n, k) => n !== b[k]);
      return i === -1 || a[i]! < b[i]!;
    };
    const today = new Date().toISOString().slice(0, 10);
    for (const [path, run] of Object.entries(NETWORK_RUNS)) {
      const ex = REFERENCE.examples[path];
      expect(ex, path).toBeDefined();
      expect(ex!.output, path).toBeNull();
      expect(ex!.engine, path).toBeUndefined();
      expect(["network", "web"], path).toContain(REFERENCE.commands.find((c) => c.path === path)!.type);
      expect(run.tag, path).toMatch(/^v\d+\.\d+\.\d+$/);
      expect(notNewer(run.tag), `${path}: ${run.tag} is newer than ${CHECKED_RELEASE}`).toBe(true);
      expect(run.date, path).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(run.date <= today, path).toBe(true);
      expect(run.output, path).toMatch(/\S/);
      const args = NETWORK_RUN_ARGS.find(([p]) => p === path);
      expect(args, `${path} is not a run of scripts/network-runs.mjs`).toBeDefined();
      expect(run.command, path).toBe(`toolips ${args![1].join(" ")}`);
    }
    expect(Object.keys(NETWORK_RUNS).length).toBeGreaterThanOrEqual(9);
  });

  it.each(LOCALES)("names each flag type's form once, in plain words (%s)", (lang) => {
    const forms = dictionaries[lang].docsPages.cmd.types as Record<string, string>;
    const used = new Set([...REFERENCE.global_flags, ...REFERENCE.commands.flatMap((c) => c.flags)].map((f) => f.type));
    for (const type of used) expect(forms[type], type).toMatch(/\S/);
    expect(forms.duration).toMatch(/10s/);
  });
});

describe("scripts/docs-gen.mjs", () => {
  const codes = `CodeA = def("USAGE", ExitInvalid)\nCodeB = reserved("ENGINE_MISSING", ExitNotFound)\nCodeC = def("OUTPUT_EXISTS", ExitExists)`;
  const env = (command: string, data: unknown, version = "v1.0.0") => JSON.stringify({ ok: true, command, data, meta: { contract: 2, version } });

  it("reads the error codes in order and leaves out a reserved one, as the README does", () => {
    expect(parseCodes(codes)).toEqual([
      { code: "USAGE", exit: 2 },
      { code: "OUTPUT_EXISTS", exit: 8 },
    ]);
    expect(() => parseCodes(`X = def("A", ExitNope)`)).toThrow(/unknown exit name/);
    expect(() => parseCodes("package out")).toThrow(/no error codes/);
  });

  it("takes only an ok envelope of the command it ran", () => {
    expect(envelopeData(env("list", { a: 1 }), "list").data).toEqual({ a: 1 });
    expect(() => envelopeData(JSON.stringify({ ok: false, command: "list" }), "list")).toThrow(/not an ok envelope/);
    expect(() => envelopeData(env("schema", {}), "list")).toThrow(/not an ok envelope/);
  });

  it("refuses a binary that names another version than the tag", () => {
    const input = { tag: "v1.0.0", commit: "c", date: "2026-12-23", schemaText: env("schema", { global_flags: [], commands: [] }, "v0.9.0"), listText: env("list", {}), codesSource: codes };
    expect(() => buildReference(input)).toThrow(/says v0.9.0, not v1.0.0/);
    expect(buildReference({ ...input, schemaText: env("schema", { global_flags: [], commands: [] }) })).toMatchObject({ tag: "v1.0.0", commit: "c", date: "2026-12-23" });
  });
});

describe("the docs pages", () => {
  it("are the guides, the two reference pages and one page per command, once each", () => {
    expect(new Set(SLUGS).size).toBe(SLUGS.length);
    expect(SLUGS).toHaveLength(GUIDE_SLUGS.length + 2 + schema.data.commands.length);
    expect(Object.keys(GUIDES).sort()).toEqual([...GUIDE_SLUGS].sort());
  });

  it("are the same pages, groups and kinds in both languages", () => {
    const shape = (lang: (typeof LOCALES)[number]) => docsPages(lang).map((p) => [p.slug, p.group, p.kind, p.updated]);
    expect(shape("id")).toEqual(shape("en"));
    expect(docsPages("en").map((p) => p.slug).sort()).toEqual([...SLUGS].sort());
  });

  it("teach first use in the order a newcomer needs: try, merge, safety, dry run, then the shape, then JSON", () => {
    for (const lang of LOCALES) {
      const sections = GUIDES["first-use"][lang].sections;
      expect(sections.map((x) => x.id)).toEqual(["list", "merge", "safe", "dry-run", "shape", "json"]);
      sections.forEach((x, i) => expect(x.h.startsWith(`${i + 1}. `), x.h).toBe(true));
    }
  });

  it.each(LOCALES)("show the docs home hero as heading, lead, then search, in a band that does not stretch (%s)", async (lang) => {
    const markup = await page("", lang);
    const at = (needle: string) => markup.indexOf(needle);
    expect(at("ef-hero__title")).toBeLessThan(at("ef-hero__sub"));
    expect(at("ef-hero__sub")).toBeLessThan(at('class="docs-search"'));
    expect(css).toContain(".docs-hero .ef-hero__inner{grid-template-rows:auto}");
    // The band's own padding is the next section step down (Meridian's Section uses --space-24 by default).
    expect(css).toContain(".docs-hero{--section-y:var(--space-20)}");
    // The picture takes the height of the text rows and adds none of its own.
    expect(css).toContain(".docs-hero .ef-hero__visual{grid-row:1 / 4;align-self:stretch;justify-self:end;height:0;min-height:100%}");
    expect(css).toContain(".docs-hero .ef-hero__visual .art svg{height:100%;width:auto}");
    expect(css).toMatch(/\.docs-hero \.ef-hero__inner\{grid-template-rows:repeat\(5,auto\)\}/);
  });

  it("give each guide the same sections, commands and outputs in both languages", () => {
    for (const slug of GUIDE_SLUGS) {
      const code = (lang: (typeof LOCALES)[number]) =>
        GUIDES[slug][lang].sections.map((s) => [s.id, s.blocks.map((b) => ("cmd" in b ? `cmd:${b.cmd}` : "out" in b ? `out:${b.out}` : "list" in b ? `list:${b.list.length}` : "p"))]);
      expect(code("id"), slug).toEqual(code("en"));
    }
  });

  it.each(LOCALES)("have a description of 110 to 160 characters and a title of up to 52 before ' · Toolips' (%s)", async (lang) => {
    for (const p of docsPages(lang)) {
      expect(p.description.length, p.description).toBeGreaterThanOrEqual(110);
      expect(p.description.length, p.description).toBeLessThanOrEqual(160);
      expect(p.title.length, p.title).toBeLessThanOrEqual(52);
    }
    const home = String((await pageMeta("/docs", lang)).description);
    expect(home.length, home).toBeGreaterThanOrEqual(110);
    expect(home.length, home).toBeLessThanOrEqual(160);
  });

  it.each(LOCALES)("write no dash in prose: no long dash and no ' - ' between words (%s)", (lang) => {
    const t = dictionaries[lang].docsPages;
    const texts = [
      ...Object.values(GUIDES).flatMap((g) => [g[lang].title, g[lang].description, g[lang].lead, ...g[lang].sections.map((s) => s.h)]),
      ...blocksOf(lang).flatMap(prose),
      ...docsPages(lang).map((p) => p.description),
      JSON.stringify(t),
    ];
    for (const text of texts) expect(text, text).not.toMatch(/[\u2013\u2014]| - /);
  });

  it("show only real output: each output block is what the release printed", () => {
    // A run of RUNS may hold several commands: each command's output is the lines up to the next command.
    const perCommand = (lines: readonly (readonly [string, string])[]) =>
      lines.reduce<string[][]>((runs, [kind, text]) => (kind === "c" ? [...runs, []] : (runs[runs.length - 1]!.push(text), runs)), []).map((out) => out.join("\n"));
    const printed = new Set([...Object.values(samples).map((s) => s.output), ...Object.values(RUNS).flatMap(perCommand)]);
    for (const lang of LOCALES) for (const b of blocksOf(lang)) if ("out" in b) expect(printed.has(b.out), b.out).toBe(true);
  });

  it("type only real commands and flags of the release", () => {
    const flags = new Set([...REFERENCE.global_flags, ...REFERENCE.commands.flatMap((c) => c.flags)].flatMap((f) => [`--${f.name}`, f.shorthand ? `-${f.shorthand}` : ""]));
    // `completion` is in `toolips list` and `--help` but not in `toolips schema`: its lines are checked against help.txt.
    const helpOnly = (cmd: string) => /^toolips completion (bash|fish|powershell|zsh)( --help)?$/.test(cmd) && /^ {2}completion /m.test(HELP);
    for (const b of blocksOf("en")) {
      if (!("cmd" in b) || !b.cmd.startsWith("toolips ") || helpOnly(b.cmd)) continue;
      const words = b.cmd.split(" ").slice(1);
      const path = REFERENCE.commands.map((c) => c.path).filter((p) => b.cmd.startsWith(`toolips ${p}`)).sort((x, y) => y.length - x.length)[0];
      expect(path, b.cmd).toBeDefined();
      for (const w of words) if (w.startsWith("-")) expect(flags.has(w), `${b.cmd}: ${w}`).toBe(true);
    }
  });

  it.each(LOCALES)("list the settings of config set and show what a second run and an unknown key print (%s)", async (lang) => {
    const markup = readable(await page("config-set", lang));
    for (const key of ["`output`", "`pretty`"]) expect(dictionaries[lang].docsPages.cmd.settings).toContain(key);
    expect(samples.configSetAgain.output).toBe(samples.configSet.output);
    expect(samples.configSetAgain.exit).toBe(0);
    expect(samples.configSetUnknown.output).toContain("the settings are output, pretty");
    expect(samples.configSetDefault.output).toBe("pretty = false (default)");
    for (const id of ["configSetAgain", "configSetDefault", "configSetUnknown"] as const) for (const line of samples[id].output.split("\n")) expect(markup, line).toContain(line);
  });

  it("name every command group `toolips list` prints, so each one the program lists has a page that explains it", () => {
    const groups = samples.list.output.split("\n").map((line) => line.split(" ")[0]!);
    expect(groups).toContain("completion");
    const shown = [...LOCALES.flatMap((lang) => blocksOf(lang).flatMap((b) => ("p" in b ? [b.p] : "cmd" in b ? [b.cmd] : []))), ...REFERENCE.commands.map((c) => c.path)].join("\n");
    for (const group of groups) expect(shown, group).toMatch(new RegExp(`\\b${group}\\b`));
  });

  it("show what success looks like on every step of the first-use page", () => {
    for (const lang of LOCALES)
      for (const section of GUIDES["first-use"][lang].sections) {
        const cmds = section.blocks.filter((b) => "cmd" in b).length;
        const outs = section.blocks.filter((b) => "out" in b).length;
        expect(outs, `${lang} ${section.id}`).toBeGreaterThanOrEqual(cmds);
      }
  });

  it("give the optional AREA of a command an example where the first-use page explains the shape", () => {
    const area = REFERENCE.commands.find((c) => c.path === "document pdf page list")!;
    expect(area).toBeDefined();
    for (const lang of LOCALES) {
      const shape = GUIDES["first-use"][lang].sections.find((x) => x.id === "shape")!;
      expect(shape.blocks.some((b) => "p" in b && b.p.includes("`toolips document pdf page list`") && b.p.includes("`page`"))).toBe(true);
    }
  });

  it("link only to docs pages that exist", () => {
    const texts = [...LOCALES.flatMap((lang) => blocksOf(lang).flatMap(prose)), ...LOCALES.flatMap((lang) => Object.values(GUIDES).map((g) => g[lang].lead)), JSON.stringify(dictionaries.en.docsPages), JSON.stringify(dictionaries.id.docsPages)];
    for (const text of texts) for (const piece of pieces(text)) if ("slug" in piece) expect(SLUGS, piece.slug).toContain(piece.slug);
  });

  it("date the guides and the reference by their content", () => {
    expect(GUIDES_UPDATED).toMatch(/^2026-\d\d-\d\d$/);
    for (const p of docsPages("en")) expect(p.updated).toBe(p.kind === "command" || p.kind === "errors" ? REFERENCE.date : GUIDES_UPDATED);
  });
});

describe.each(LOCALES)("each docs page as built (%s)", (lang) => {
  it.each(["", ...SLUGS])("/docs/%s: unique ids, one h1, the side list marks it, and every link to a docs page works", async (slug) => {
    const markup = await page(slug, lang);
    const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size, String(ids.filter((id, i) => ids.indexOf(id) !== i))).toBe(ids.length);
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    if (slug) expect(markup).toMatch(new RegExp(`<a href="/${lang}/docs/${slug}" aria-current="page"`));
    for (const m of markup.matchAll(/href="\/(en|id)\/docs\/([^"#]+)/g)) {
      expect(SLUGS, m[0]).toContain(m[2]);
      // The one link to the other language is the language switch, to this same page.
      if (m[1] !== lang) expect(m[2], m[0]).toBe(slug);
    }
  });

  it.each(SLUGS.slice(0, 3).concat("error-codes", "document-pdf-merge"))("/docs/%s: a closed All pages list above the article, with the side list's links, on narrow screens only", async (slug) => {
    const markup = await page(slug, lang);
    const jump = /<details class="docs-jump">([\s\S]*?)<\/details>/.exec(markup);
    expect(jump, slug).not.toBeNull();
    expect(jump![0]).not.toMatch(/<details[^>]*\sopen/);
    expect(jump![1]).toContain(`<summary>${dictionaries[lang].docsPages.allPages}</summary>`);
    expect(markup.indexOf('<details class="docs-jump">')).toBeLessThan(markup.indexOf("<article"));
    const side = /<nav class="docs-side"[^>]*>([\s\S]*?)<\/nav>/.exec(markup)![1]!;
    const links = (html: string) => [...html.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
    expect(links(jump![1]!)).toEqual(links(side));
    expect(links(side)).toHaveLength(SLUGS.length);
  });

  it("gives every command block a copy button that copies it exactly, and no output block a button", async () => {
    for (const slug of [...GUIDE_SLUGS, "output-and-json"]) {
      const markup = await page(slug, lang);
      const commands = [...markup.matchAll(/<div class="docs-cmd">([\s\S]*?)<\/div>/g)];
      expect(commands.length, slug).toBeGreaterThan(0);
      for (const [block] of commands) {
        expect(block.match(/<button[^>]*class="docs-copy"/g), slug).toHaveLength(1);
        expect(block, slug).not.toMatch(/\$ |PS> /);
      }
      for (const out of markup.matchAll(/<pre class="docs-out"[\s\S]*?<\/pre>/g)) expect(out[0]).not.toContain("<button");
    }
  });

  it("names its canonical address and both languages", async () => {
    const meta = await pageMeta("/docs/install", lang);
    expect(meta.alternates?.canonical).toBe(`/${lang}/docs/install`);
    expect(meta.alternates?.languages).toEqual({ en: "/en/docs/install", id: "/id/docs/install", "x-default": "/" });
  });

  it("says no private word: no row number of a work list, no note path, no local path but the one the skill run shows", async () => {
    for (const slug of ["", ...SLUGS]) {
      const text = `${readable(await page(slug, lang))} ${JSON.stringify(await pageMeta(slug ? `/docs/${slug}` : "/docs", lang))}`;
      expect(text, slug).not.toMatch(/(?<!\d{4}-)\b[A-Z]\d{2,4}\b(?!-)|\/Users\/(?!you\/)|\bnotes\/(?:personal|business|clients)\//);
    }
  });
});

describe("code in the docs", () => {
  it("keeps a word of up to 24 characters whole", () => {
    expect(wordChunks("--password-file")).toEqual(["--password-file"]);
    expect(codeLine("toolips image strip photo.jpg")).toEqual([{ chunks: ["toolips"] }, { space: " " }, { chunks: ["image"] }, { space: " " }, { chunks: ["strip"] }, { space: " " }, { chunks: ["photo.jpg"] }]);
  });

  it("breaks a long word only after / | , = & : or a dot, and cuts what is left into chunks of 24", () => {
    expect(wordChunks("https://raw.githubusercontent.com/sgnd/toolips/main/install.sh")).toEqual(["https:/", "/", "raw.", "githubusercontent.", "com/", "sgnd/", "toolips/", "main/", "install.", "sh"]);
    expect(wordChunks("82947ef18b53f526baecde04ea7881650c29a7ac04539a47a3665b197b9fbc22")).toEqual([
      "82947ef18b53f526baecde04",
      "ea7881650c29a7ac04539a47",
      "a3665b197b9fbc22",
    ]);
    for (const word of ["https://raw.githubusercontent.com/sgnd/toolips/main/install.sh", "a".repeat(80), "x=1,y=2&z=3:4|5/6"]) {
      expect(wordChunks(word).join("")).toBe(word);
      for (const chunk of wordChunks(word)) expect(chunk.length).toBeLessThanOrEqual(24);
    }
  });

  it("is drawn so the browser breaks only at a space or between two chunks", () => {
    expect(css).toContain(".docs-cmd pre,.docs-out{margin:0;");
    expect(css).toMatch(/\.docs-cmd pre,\.docs-out\{[^}]*white-space:pre-wrap;overflow-wrap:normal;word-break:normal;overflow-x:auto/);
    expect(css).toContain(".docs-cmd .nw,.docs-out .nw{white-space:nowrap}");
    expect(css).not.toMatch(/\.docs-(cmd|out)[^{]*\{[^}]*(break-all|anywhere)/);
  });

  it("shows the All pages list on narrow screens only: from 64rem the side list is the only one", () => {
    expect(css).toMatch(/@media \(min-width:64rem\)\{\s*\.docs-jump\{display:none\}/);
    expect(css).not.toMatch(/\.docs-side\{[^}]*display:none/);
  });

  it.each(LOCALES)("tells in a live region what a blocked clipboard needs, on screen too (%s)", (lang) => {
    const t = dictionaries[lang].docsPages.code;
    expect(t.failed).toMatch(lang === "en" ? /^Selected: press Ctrl or Cmd and C$/ : /^Sudah dipilih: tekan Ctrl atau Cmd dan C$/);
    const markup = renderToStaticMarkup(
      <IconSet>
        <CopyButton text="toolips version" target="x" labels={{ copy: t.copy, copied: t.copied, failed: t.failed, name: "toolips version" }} />
      </IconSet>,
    );
    expect(markup).toContain('role="status"');
    const source = readFileSync(fileURLToPath(new URL("../components/docs/CopyButton.tsx", import.meta.url)), "utf8");
    expect(source).toContain('className={state === "failed" ? "docs-copy__note t-small" : "sr-only"} role="status"');
    expect(css).toMatch(/\.docs-copy__note\{[^}]*flex-basis:100%/);
  });

  it("gives every command link of the docs home a target of at least 24 px (WCAG 2.5.8)", () => {
    expect(css).toMatch(/\.cmd-list a\{[^}]*min-height:var\(--space-6\)/);
    expect(css).toMatch(/\.cmd-list a\{[^}]*display:inline-flex/);
  });

  it("draws links on the filled cards of the docs home in each card's text colour, and leaves buttons their own", () => {
    for (const tone of ["cocoa", "copper", "olive"]) {
      expect(css).toContain(`.ef-feature-card[data-tone="${tone}"] a:not(.ef-btn){color:var(--tone-${tone}-on-fill)}`);
      // the card colour on a primary button's teal fill was 1.76:1 in dark (the pricing card's download button)
      expect(css).not.toMatch(new RegExp(`\\.ef-feature-card\\[data-tone="${tone}"\\] a\\{`));
    }
  });

  /**
   * The list the released README gives under "Stability" for the minor release the site names: "Experimental in vX.Y.0:
   * `data json show`, `query` and ...". A short item shares the leading words of the item before it: the longest
   * of them that makes a real command or flag of the release (`query` after `data json show` is `data json query`,
   * `image list` after `document pdf strip` is `document pdf image list`). A lone group name names no command.
   */
  const readmeExperimental = () => {
    const readme = readFileSync(fileURLToPath(new URL("../lib/cli-fixtures/readme.md", import.meta.url)), "utf8").replace(/\s+/g, " ");
    // A patch release keeps the list of its minor release: v1.5.1 names "Experimental in v1.5.0".
    const start = readme.indexOf(`Experimental in ${CHECKED_RELEASE.replace(/\.\d+$/, ".0")}:`);
    expect(start).toBeGreaterThan(-1);
    const sentence = readme.slice(start, readme.indexOf(". ", start));
    const real = new Set(REFERENCE.commands.flatMap((c) => [c.path, ...c.flags.map((f) => `${c.path} --${f.name}`)]));
    const items: string[] = [];
    let previous: string[] = [];
    for (const [, item] of sentence.matchAll(/`([^`]+)`/g)) {
      const words = item!.split(" ");
      if (words.length === 1 && (COMMAND_TYPES as readonly string[]).includes(words[0]!)) continue;
      // A full path starts with a command type; any other item takes leading words first (`list` after `snippet exec`
      // is `snippet list`, not the built-in `list`).
      const shared = previous.map((_, k) => [...previous.slice(0, previous.length - 1 - k), ...words]);
      const candidates = (COMMAND_TYPES as readonly string[]).includes(words[0]!) ? [words, ...shared] : [...shared, words];
      const full = candidates.find((c) => real.has(c.join(" ")));
      expect(full, item).toBeDefined();
      items.push(full!.join(" "));
      previous = full!;
    }
    return items;
  };

  it("reads the experimental commands and flags from the released README", () => {
    const items = readmeExperimental();
    expect(items.filter((i) => !i.includes(" --")).sort()).toEqual([...EXPERIMENTAL].sort());
    expect(items.filter((i) => i.includes(" --")).sort()).toEqual([...EXPERIMENTAL_FLAGS].sort());
    expect(items.length).toBeGreaterThan(0);
  });

  it.each(LOCALES)("marks each experimental command, and only those, on its page and in the catalog (%s)", async (lang) => {
    const experimental = readmeExperimental().filter((i) => !i.includes(" --"));
    for (const command of REFERENCE.commands) {
      const markup = await page(command.path.split(" ").join("-"), lang);
      const marked = markup.includes(`<p class="docs-exp">`);
      expect(marked, command.path).toBe(experimental.includes(command.path));
    }
    const tools = await renderPage("/tools", lang);
    // snippet and config are about Toolips itself (BUILT_INS): their docs pages carry the mark, the catalog has no row for them
    const inCatalog = experimental.filter((path) => !(BUILT_INS as readonly string[]).includes(path));
    expect(tools.split(`>${dictionaries[lang].catalog.experimental}</span>`).length - 1).toBe(inCatalog.length);
  });

  it.each(LOCALES)("says an experimental command is new in the release it came in, on its page and under the catalog (%s)", async (lang) => {
    // The CHANGELOG of sgnd/toolips: `file show` and the other file commands came in v1.5.0, not in the release the site names.
    const since = { en: "new in v1.5.0", id: "baru di v1.5.0" }[lang];
    expect(readable(await page("file-show", lang)).toLowerCase()).toContain(since);
    expect(readable(await renderPage("/tools", lang)).toLowerCase()).toContain(since);
    expect(readable(await renderPage("/tools", lang)).toLowerCase()).not.toContain(since.replace("v1.5.0", CHECKED_RELEASE));
  });

  it.each(LOCALES)("marks each experimental flag, and only those, in its command's flag table (%s)", async (lang) => {
    const flags = readmeExperimental().filter((i) => i.includes(" --"));
    const badge = `>${dictionaries[lang].docsPages.cmd.experimental}</span>`;
    for (const command of REFERENCE.commands) {
      const markup = await page(command.path.split(" ").join("-"), lang);
      const table = markup.slice(markup.indexOf('id="flags"'), markup.indexOf('id="output"'));
      const want = flags.filter((f) => f.startsWith(`${command.path} --`));
      expect(table.split(badge).length - 1, command.path).toBe(want.length);
      for (const f of want) expect(table).toContain(`--${f.split(" --")[1]}</code> <span`);
    }
  });

  it("hides the copy buttons and the search where no script runs: the commands stay selectable, the full list stays", () => {
    expect(css).toContain("html:not(.mo-js) .docs-copy{display:none}");
    expect(css).toContain("html:not(.mo-js) .docs-search{display:none}");
  });
});

describe("the docs search", () => {
  const items: SearchItem[] = [
    { href: "/en/docs/document-pdf-merge", title: "toolips document pdf merge", group: "toolips document", description: "Merge PDF files into one." },
    { href: "/en/docs/pdf", title: "Work with PDFs", group: "Guides", description: "Merge PDFs, list and move their pages." },
    { href: "/en/docs/image-strip", title: "toolips image strip", group: "toolips image", description: "Remove EXIF and GPS." },
  ];

  it("finds the pages that hold every word, a title match first, at most eight", () => {
    expect(matchItems(items, "merge").map((i) => i.href)).toEqual(["/en/docs/document-pdf-merge", "/en/docs/pdf"]);
    expect(matchItems(items, "gps strip").map((i) => i.href)).toEqual(["/en/docs/image-strip"]);
    expect(matchItems(items, "  ")).toEqual([]);
    expect(matchItems(items, "nothing here")).toEqual([]);
    expect(matchItems(Array.from({ length: 20 }, (_, i) => ({ ...items[0]!, href: `/x${i}` })), "merge")).toHaveLength(8);
  });

  it("is a labelled combobox that controls its list, closed until a reader types", () => {
    const markup = renderToStaticMarkup(
      <IconSet>
        <DocsSearch items={items} labels={dictionaries.en.docsPages.search} />
      </IconSet>,
    );
    const input = /<input[^>]*>/.exec(markup)![0];
    expect(input).toContain('role="combobox"');
    expect(input).toContain('aria-expanded="false"');
    const controls = /aria-controls="([^"]+)"/.exec(input)![1];
    expect(markup).toContain(`id="${controls}" role="listbox"`);
    expect(markup).toMatch(/<label for="([^"]+)"[^>]*>Search the docs<\/label>/);
    expect(markup).toMatch(/role="listbox"[^>]*hidden=""/);
  });

  it("draws each result as one option a reader hears once: no link or focus stop inside it", () => {
    const markup = renderToStaticMarkup(<SearchOption id="o1" item={items[0]!} selected />);
    expect(markup).toMatch(/^<li id="o1" role="option" aria-selected="true"/);
    expect(markup).not.toMatch(/<a\b|tabindex/);
    expect(markup).toContain("toolips document pdf merge");
  });

  it("lists every docs page on the docs home, in each language", async () => {
    for (const lang of LOCALES) {
      const markup = await page("", lang);
      const linked = new Set([...markup.matchAll(new RegExp(`href="/${lang}/docs/([^"#]+)"`, "g"))].map((m) => m[1]));
      for (const slug of SLUGS) expect(linked.has(slug), `${lang}: ${slug}`).toBe(true);
    }
  });
});

describe("what engines read about the docs", () => {
  it("the sitemap lists every docs page in both languages with the day its content changed", () => {
    const entries = sitemap();
    for (const p of docsPages("en")) {
      for (const lang of LOCALES) {
        const entry = entries.find((e) => e.url === `${BASE}/${lang}/docs/${p.slug}`);
        expect(entry, p.slug).toBeDefined();
        expect(entry!.lastModified).toBe(p.updated);
      }
    }
  });

  it("llms.txt lists every English docs page with its title and description", async () => {
    const text = await llms().text();
    for (const p of docsPages("en")) expect(text).toContain(`- [${p.title}](${BASE}/en/docs/${p.slug}): ${p.description}`);
  });
});

describe("the header marks Docs on every docs page", async () => {
  const { SiteHeader } = await import("~/components/SiteHeader");
  const current = (path: string) => {
    const html = renderToStaticMarkup(<IconSet><SiteHeader lang="en" path={path} words={dictionaries.en.chrome} /></IconSet>);
    return [...html.matchAll(/<a[^>]*href="([^"]*)"[^>]*aria-current="page"/g)].map((m) => m[1]);
  };
  it("on the docs home, a guide and a command page", () => {
    for (const path of ["/docs", "/docs/first-use", "/docs/network-tls-check"]) expect(current(path)).toContain("/en/docs");
  });
  it("and never marks Home for a deeper page", () => {
    expect(current("/docs/first-use")).not.toContain("/en");
    expect(new Set(current(""))).toEqual(new Set(["/en"]));
  });
});
