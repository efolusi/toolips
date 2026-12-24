import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { checkLivePages, releaseOf, sitemapPaths } from "../../scripts/check-live-pages.mjs";

/**
 * The check after a deploy, against a stand-in site: the test says what each read gets, the way the version before
 * answers some reads while a new deployment spreads.
 */
const SITE = "https://site.invalid";
const SHA = "0123456789abcdef0123456789abcdef01234567";
const OLD = "f".repeat(40);
const PAGES = ["/en", "/id", "/en/tools", "/id/tools"];
const SCRIPT = fileURLToPath(new URL("../../scripts/check-live-pages.mjs", import.meta.url));
const WORKFLOW = readFileSync(fileURLToPath(new URL("../../.github/workflows/deploy.yml", import.meta.url)), "utf8");

type Answer = { release?: string | null; status?: number; cfCache?: string; fail?: boolean };

const sitemap = (paths: string[]) =>
  `<?xml version="1.0" encoding="UTF-8"?><urlset>${paths.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join("")}</urlset>`;

const page = (a: Answer) =>
  new Response(`<!DOCTYPE html><html><head>${a.release === null ? "" : `<meta name="release" content="${a.release ?? SHA}"/>`}</head><body>page</body></html>`, {
    status: a.status ?? 200,
    headers: { "content-type": "text/html; charset=utf-8", ...(a.cfCache ? { "cf-cache-status": a.cfCache } : {}) },
  });

/** Runs the check; `answer(round, path)` says what the site answers. A round is counted from the reads of /healthz. */
function run(answer: (round: number, path: string) => Answer, rounds = 6, settled = 2) {
  const lines: string[] = [];
  const sleeps: number[] = [];
  const urls: string[] = [];
  let round = 0;
  const fetchFn = async (input: string | URL | Request) => {
    const url = String(input);
    urls.push(url);
    const path = url.slice(SITE.length);
    if (path === "/healthz") round++;
    const a = answer(round, path);
    if (a.fail) throw new TypeError("fetch failed", { cause: { code: "ECONNRESET" } });
    if (path === "/healthz") return Response.json({ ok: true, release: a.release ?? SHA }, { status: a.status ?? 200 });
    if (path === "/sitemap.xml") return new Response(sitemap(PAGES), { status: a.status ?? 200 });
    return page(a);
  };
  const result = checkLivePages({
    site: SITE,
    sha: SHA,
    rounds,
    settled,
    intervalMs: 7,
    fetchFn,
    sleep: async (ms: number) => void sleeps.push(ms),
    log: (line: string) => void lines.push(line),
  });
  return { result, lines, sleeps, urls };
}

describe("the check after a deploy", () => {
  it("passes when every read is of the new build, and reads /healthz, the sitemap and each of its pages each round", async () => {
    const { result, lines, sleeps, urls } = run(() => ({}));
    await expect(result).resolves.toBeUndefined();
    expect(urls.slice(0, 6)).toEqual([`${SITE}/healthz`, `${SITE}/sitemap.xml`, ...PAGES.map((p) => `${SITE}${p}`)]);
    expect(urls).toHaveLength(6 * (2 + PAGES.length));
    expect(sleeps).toEqual([7, 7, 7, 7, 7]);
    expect(lines.at(-1)).toContain("0 wrong answers before");
  });

  it("passes when the build before answers only in the first rounds, and logs each of those answers", async () => {
    const { result, lines } = run((round, path) => (round <= 4 && path === "/en/tools" ? { release: OLD } : {}));
    await expect(result).resolves.toBeUndefined();
    expect(lines.filter((l) => l.includes(`/en/tools names the release ${OLD}`))).toHaveLength(4);
  });

  it("fails when a page at the end names another release", async () => {
    const { result } = run((round, path) => (round === 5 && path === "/id/tools" ? { release: OLD } : {}));
    await expect(result).rejects.toThrow(`round 5: /id/tools names the release ${OLD}`);
  });

  it("fails when a page at the end answers 500", async () => {
    const { result } = run((round, path) => (round === 6 && path === "/en" ? { status: 500 } : {}));
    await expect(result).rejects.toThrow("round 6: /en answered 500");
  });

  it("fails when a page at the end answers a redirect instead of the page", async () => {
    const { result } = run((round, path) => (round === 6 && path === "/id" ? { status: 307 } : {}));
    await expect(result).rejects.toThrow("round 6: /id answered 307");
  });

  it("fails when a page at the end carries no release marker", async () => {
    const { result } = run((round, path) => (round === 6 && path === "/en/tools" ? { release: null } : {}));
    await expect(result).rejects.toThrow("round 6: /en/tools carries no release marker");
  });

  it("fails when /healthz names an older commit at the end", async () => {
    const { result } = run((round, path) => (round === 6 && path === "/healthz" ? { release: OLD } : {}));
    await expect(result).rejects.toThrow("round 6: /healthz answered");
  });

  it("fails when the sitemap does not answer at the end, since then no page is checked", async () => {
    const { result } = run((round, path) => (round === 6 && path === "/sitemap.xml" ? { status: 503 } : {}));
    await expect(result).rejects.toThrow("round 6: /sitemap.xml answered 503");
  });

  it("takes a failed request in the first rounds, and fails on one at the end", async () => {
    const early = run((round, path) => (round === 1 && path === "/en" ? { fail: true } : {}));
    await expect(early.result).resolves.toBeUndefined();
    expect(early.lines.some((l) => l.includes("/en failed: fetch failed (ECONNRESET)"))).toBe(true);
    const late = run((round, path) => (round === 6 && path === "/id" ? { fail: true } : {}));
    await expect(late.result).rejects.toThrow("round 6: /id failed: fetch failed (ECONNRESET)");
  });

  it("fails at once on a page a Cloudflare cache answered", async () => {
    const { result, urls } = run((round, path) => (round === 1 && path === "/id" ? { cfCache: "HIT" } : {}));
    await expect(result).rejects.toThrow("/id was answered by a Cloudflare cache: cf-cache-status: HIT");
    expect(urls).toHaveLength(4);
  });
});

describe("the parts of the check", () => {
  it("reads the release marker whatever the attribute order or quotes", () => {
    expect(releaseOf(`<meta name="release" content="${SHA}"/>`)).toBe(SHA);
    expect(releaseOf(`<meta content='${SHA}' name='release'>`)).toBe(SHA);
    expect(releaseOf(`<meta name="description" content="${SHA}"/>`)).toBeNull();
    expect(releaseOf("<p>no head</p>")).toBeNull();
  });

  it("takes the pages from the sitemap, each once, and refuses a page on another site", () => {
    expect(sitemapPaths(sitemap(["/en", "/id/tools", "/en"]), SITE)).toEqual(["/en", "/id/tools"]);
    expect(() => sitemapPaths("<urlset><url><loc>https://other.invalid/en</loc></url></urlset>", SITE)).toThrow("another site");
  });

  it("refuses an address that is not https or a commit that is not a full sha", () => {
    for (const args of [["http://site.invalid", SHA], [SITE, "abc123"], [SITE]]) {
      expect(spawnSync(process.execPath, [SCRIPT, ...args]).status, args.join(" ")).toBe(2);
    }
  });

  it("is the last step of the Deploy workflow, on the deployed commit, with a time limit", () => {
    const steps = WORKFLOW.split("\n      - ").slice(1);
    expect(steps.at(-1)).toContain('node scripts/check-live-pages.mjs https://toolips.efolusi.com "$GITHUB_SHA"');
    expect(steps.at(-1)).toMatch(/timeout-minutes: \d+/);
  });
});
