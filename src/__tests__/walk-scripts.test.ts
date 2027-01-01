import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { checkAnswer, failures, listFaults, partOf, scan, TAGS, THEMES, WIDTHS } from "../../scripts/walk/axe-page.mjs";
import { chromeArgs, isLocal } from "../../scripts/walk/chrome.mjs";

// The browser jobs (scripts/walk/, CI jobs browser-checks and accessibility) without a browser: Chrome's sandbox is off only for the local
// preview, every wait is a condition with a time limit, and every check runs under a time limit of its own.

const WALK = fileURLToPath(new URL("../../scripts/walk/", import.meta.url));
const read = (name: string) => readFileSync(`${WALK}${name}`, "utf8");

describe("Chrome's sandbox", () => {
  it("is off on a CI runner only for the local preview, also when --base names it", () => {
    const on = (base: string, platform: NodeJS.Platform = "linux", ci = true) => !chromeArgs(9333, "/tmp/p", { local: isLocal(base), platform, ci }).includes("--no-sandbox");
    expect(on("http://127.0.0.1:8787")).toBe(false);
    expect(on("http://localhost:8787")).toBe(false);
    expect(on("https://toolips.efolusi.com")).toBe(true);
    expect(on("https://dev.toolips.efolusi.com")).toBe(true);
    expect(on("http://127.0.0.1:8787", "darwin")).toBe(true);
    expect(on("http://127.0.0.1:8787", "linux", false)).toBe(true);
  });
});

describe("the checks", () => {
  const checks = readdirSync(WALK).filter((f) => f.endsWith(".mjs") && !["chrome.mjs", "wait.mjs", "png.mjs", "run-all.mjs"].includes(f));

  it.each(checks)("%s waits for a condition, never for a fixed time", (name) => {
    expect(read(name)).not.toMatch(/sleep\(|setTimeout\(/);
  });

  it("each run under a time limit, and the touch pass runs at 390 px without a hover pointer", () => {
    const runAll = read("run-all.mjs");
    expect(runAll).toMatch(/const CHECK_TIMEOUT_MS = /);
    expect(runAll).toMatch(/child\.kill\("SIGKILL"\)/);
    expect(runAll).toMatch(/WALK_TOUCH: "1"/);
    const wait = read("wait.mjs");
    expect(wait).toContain('{ name: "hover", value: "none" }');
    expect(wait).toContain('{ name: "pointer", value: "coarse" }');
    expect(wait).toContain("TOUCH ? [390] : widths");
    // a scroll-driven animation (Meridian's table fade) runs as long as its scroller exists: rest counts time-based ones only
    expect(wait).toContain("a.timeline instanceof DocumentTimeline");
    expect(runAll).toContain("const CHECK_TIMEOUT_MS = 5 * 60 * 1000;");
    expect(runAll).toContain('const LONG_CHECKS = { "table-divider-check": 20 * 60 * 1000, "accessibility-check": 15 * 60 * 1000 };');
    expect(runAll).toContain("const limit = LONG_CHECKS[script] ?? CHECK_TIMEOUT_MS;");
  });
});

describe("the accessibility check", () => {
  const WCAG_A_AND_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  type Options = { runOnly?: { type: string; values: string[] }; resultTypes?: string[] };

  /** A page that stands in for Playwright's: it keeps the options AxeBuilder hands to axe, and answers for axe. */
  function fakePage(answer: (options: Options) => object) {
    const seen: Options[] = [];
    const evaluate = async (script: unknown, arg?: { options: Options }) => {
      if (typeof script === "string") return false; // the axe source, then "is runPartial there?": no, so one plain run
      seen.push(arg!.options);
      return { error: null, results: answer(arg!.options) };
    };
    return { seen, page: { evaluate, frames: () => [] } as unknown as Parameters<typeof scan>[0] };
  }
  const answerWith = (toolOptions: Options, rules = ["target-size"]) => ({ toolOptions, violations: [], passes: rules.map((id) => ({ id })), incomplete: [], inapplicable: [] });

  it("hands axe the WCAG A and AA tags, which hold the target size rule and no best-practice rule", async () => {
    const { page, seen } = fakePage((options) => answerWith(options));
    await scan(page);
    expect(seen).toEqual([{ runOnly: { type: "tag", values: WCAG_A_AND_AA }, resultTypes: ["violations"] }]);
    // the axe-core that @axe-core/playwright runs
    const axe = createRequire(createRequire(import.meta.url).resolve("@axe-core/playwright"))("axe-core") as { getRules(tags: string[]): { ruleId: string }[] };
    const rules = axe.getRules(seen[0]!.runOnly!.values).map((rule) => rule.ruleId);
    expect(rules).toEqual(expect.arrayContaining(["target-size", "color-contrast", "label-content-name-mismatch"]));
    expect(rules).not.toContain("landmark-unique");
  });

  it("fails a page when axe's answer shows another rule set", async () => {
    await expect(scan(fakePage(() => answerWith({})).page)).rejects.toThrow("axe ran the tags []");
    await expect(scan(fakePage(() => answerWith({ runOnly: { type: "tag", values: TAGS.slice(0, 4) } })).page)).rejects.toThrow("axe ran the tags");
    await expect(scan(fakePage((options) => answerWith(options, ["color-contrast"])).page)).rejects.toThrow("target-size");
  });

  it("names a page that only the walk or only the sitemap has", () => {
    expect(listFaults(["/en", "/id"], ["/id", "/en"])).toEqual([]);
    expect(listFaults(["/en"], ["/en", "/id/docs/pdf"])).toEqual(["/id/docs/pdf is in sitemap.xml, but the walk did not find it"]);
    expect(listFaults(["/en", "/en/docs/new"], ["/en"])).toEqual(["/en/docs/new is a page of the walk, but not in sitemap.xml"]);
  });

  it("takes only the page's own answer with the expected status", () => {
    const answer = (status: number, url = "http://site/en") => ({ status: () => status, url: () => url });
    expect(() => checkAnswer(answer(200), "http://site/en")).not.toThrow();
    expect(() => checkAnswer(answer(404), "http://site/en", 404)).not.toThrow();
    expect(() => checkAnswer(answer(500), "http://site/en")).toThrow("answered 500, not 200");
    expect(() => checkAnswer(answer(200), "http://site/en", 404)).toThrow("answered 200, not 404");
    expect(() => checkAnswer(answer(200, "http://site/id"), "http://site/en")).toThrow("went to http://site/id");
    expect(() => checkAnswer(null, "http://site/en")).toThrow("no answer");
  });

  it("fails for each reason alone: time, a page not read, a page that threw, the page list, a violation", () => {
    const clean = { jobs: 10, read: 10, left: 0, errors: [] as string[], pageFaults: [] as string[], failing: 0 };
    expect(failures(clean)).toEqual([]);
    expect(failures({ ...clean, read: 7, left: 3 }).join("\n")).toMatch(/time: .*3 page run\(s\) left/);
    expect(failures({ ...clean, read: 9 })).toEqual(["read 9 of 10 page runs"]);
    expect(failures({ ...clean, jobs: 0, read: 0 })).toEqual(["read 0 of 0 page runs"]);
    expect(failures({ ...clean, errors: ["x"] })).toEqual(["error: x"]);
    expect(failures({ ...clean, pageFaults: ["y"] })).toEqual(["pages: y"]);
    expect(failures({ ...clean, failing: 2 })).toEqual(["2 serious or critical node(s)"]);
  });

  it("reads one theme and one width when they are named, all without, and refuses an unknown name", () => {
    expect(partOf({})).toEqual({ themes: ["light", "dark"], widths: [390, 1280] });
    expect(partOf({ WALK_THEME: "dark", WALK_WIDTH: "390" })).toEqual({ themes: ["dark"], widths: [390] });
    expect(() => partOf({ WALK_THEME: "drak" })).toThrow("WALK_THEME is drak");
    expect(() => partOf({ WALK_WIDTH: "39" })).toThrow("WALK_WIDTH is 39");
  });

  it("has a CI job of its own with a part for every theme and width, beside the walk", () => {
    const ci = readFileSync(fileURLToPath(new URL("../../.github/workflows/ci.yml", import.meta.url)), "utf8");
    const [walk, own] = ci.slice(ci.indexOf("\n  browser-checks:")).split("\n  accessibility:");
    expect(walk).toMatch(/- run: pnpm walk\n/);
    expect(own).toContain(`theme: [${THEMES.join(", ")}]`);
    expect(own).toContain(`width: [${WIDTHS.join(", ")}]`);
    expect(own).toMatch(/- run: pnpm walk --only accessibility-check\n\s+env:\n\s+WALK_THEME: \$\{\{ matrix\.theme \}\}\n\s+WALK_WIDTH: \$\{\{ matrix\.width \}\}/);
    const walked = /const CHECKS = \[([^\]]*)\]/.exec(read("run-all.mjs"))![1];
    expect(walked).toContain("table-divider-check");
    expect(walked).not.toContain("accessibility-check");
  });
});
