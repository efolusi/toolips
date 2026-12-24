#!/usr/bin/env node
// The check after a deploy (.github/workflows/deploy.yml): every page of the sitemap answers 200 with the build that
// was just deployed, and keeps doing so.
//
//   node scripts/check-live-pages.mjs <site> <commit>
//
// Every page carries the commit of its build as `<meta name="release" content="<commit>">` (src/app/[lang]/layout.tsx),
// the same commit GET /healthz names, so a page tells which build answered it. A new deployment takes a while to reach
// every Cloudflare location, and until then a request may still be answered by the version before, also at 100% of
// traffic (developers.cloudflare.com/workers/versions-and-deployments/version-skew/). So the check reads /healthz, the
// sitemap and every page the sitemap names ROUNDS times, INTERVAL_MS apart (about 3 minutes), and logs every wrong
// answer. A wrong answer in the first rounds is the deployment still on its way. Any wrong answer in the last SETTLED
// rounds fails the check: the old build, or an error, is still served at the end. A page a Cloudflare cache answered
// fails at once.
import { pathToFileURL } from "node:url";

/** Cf-Cache-Status values that mean a Cloudflare cache answered instead of the Worker. */
export const CACHED = ["HIT", "STALE", "UPDATING", "REVALIDATED"];
/** 20 rounds, 9 s apart: about 3 minutes. */
export const ROUNDS = 20;
export const INTERVAL_MS = 9000;
/** The last rounds, in which every answer must be of the deployed build. */
export const SETTLED = 5;
const REQUEST_TIMEOUT_MS = 20000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The commit a page says it is of, read from its `<meta name="release" content="...">`, whatever the attribute order
 * or quotes; null when the page carries no such marker.
 */
export function releaseOf(body) {
  const tag = /<meta\b[^>]*\bname=["']release["'][^>]*>/i.exec(body)?.[0];
  if (!tag) return null;
  return /\bcontent=["']([^"']*)["']/i.exec(tag)?.[1] ?? null;
}

/** The paths of the pages a sitemap names, each once; throws when a <loc> is not on `site`. */
export function sitemapPaths(xml, site) {
  const paths = [];
  for (const [, loc] of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    const url = new URL(loc);
    if (url.origin !== site) throw new Error(`the sitemap names a page on another site: ${loc}`);
    if (!paths.includes(url.pathname)) paths.push(url.pathname);
  }
  return paths;
}

class CachedError extends Error {}

/** One read: the answer, or a phrase that says why the read failed. */
async function read(fetchFn, url) {
  try {
    const response = await fetchFn(url, { redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    return { response, body: await response.text() };
  } catch (error) {
    const cause = error?.cause?.code ?? error?.cause?.message;
    return { failed: `failed: ${error?.message ?? error}${cause ? ` (${cause})` : ""}` };
  }
}

/** What is wrong with the answer of one page, as a phrase that follows its path; '' when nothing is. */
async function judgePage(fetchFn, site, path, sha) {
  const { response, body, failed } = await read(fetchFn, `${site}${path}`);
  if (failed) return failed;
  const cached = (response.headers.get("cf-cache-status") ?? "").toUpperCase();
  if (CACHED.includes(cached)) throw new CachedError(`${path} was answered by a Cloudflare cache: cf-cache-status: ${cached}`);
  if (response.status !== 200) return `answered ${response.status}`;
  const release = releaseOf(body);
  if (release === sha) return "";
  return release === null ? "carries no release marker" : `names the release ${release}`;
}

/** One round: /healthz, the sitemap, then every page it names. Returns [path, problem] for each wrong answer. */
async function round(fetchFn, site, sha) {
  const problems = [];
  const health = await read(fetchFn, `${site}/healthz`);
  if (health.failed) problems.push(["/healthz", health.failed]);
  else if (health.response.status !== 200) problems.push(["/healthz", `answered ${health.response.status}`]);
  else if (!health.body.includes(`"release":"${sha}"`)) problems.push(["/healthz", `answered ${health.body.slice(0, 120)}`]);

  const map = await read(fetchFn, `${site}/sitemap.xml`);
  let paths = [];
  if (map.failed) problems.push(["/sitemap.xml", map.failed]);
  else if (map.response.status !== 200) problems.push(["/sitemap.xml", `answered ${map.response.status}`]);
  else {
    paths = sitemapPaths(map.body, site);
    if (paths.length === 0) problems.push(["/sitemap.xml", "names no page"]);
  }
  for (const path of paths) {
    const problem = await judgePage(fetchFn, site, path, sha);
    if (problem) problems.push([path, problem]);
  }
  return problems;
}

/**
 * Checks that `site` serves the build of commit `sha` on every page of its sitemap. Throws an Error that names every
 * wrong answer of the last SETTLED rounds, or the first page a Cloudflare cache answered.
 * @param {{ site: string, sha: string, rounds?: number, settled?: number, intervalMs?: number,
 *   fetchFn?: typeof fetch, sleep?: (ms: number) => Promise<unknown>, log?: (line: string) => void }} options
 */
export async function checkLivePages({
  site,
  sha,
  rounds = ROUNDS,
  settled = SETTLED,
  intervalMs = INTERVAL_MS,
  fetchFn = fetch,
  sleep = wait,
  log = console.log,
}) {
  const late = [];
  let early = 0;
  for (let n = 1; n <= rounds; n++) {
    for (const [path, problem] of await round(fetchFn, site, sha)) {
      log(`round ${n} of ${rounds}: ${path} ${problem}`);
      if (n > rounds - settled) late.push(`round ${n}: ${path} ${problem}`);
      else early++;
    }
    if (n < rounds) await sleep(intervalMs);
  }
  if (late.length > 0) throw new Error(`wrong answers in the last ${settled} of ${rounds} rounds:\n${late.join("\n")}`);
  log(`every page of the sitemap is of commit ${sha} in the last ${settled} of ${rounds} rounds; ${early} wrong answers before`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [site, sha] = process.argv.slice(2);
  if (!/^https:\/\/[^/]+$/.test(site ?? "") || !/^[0-9a-f]{40}$/.test(sha ?? "")) {
    console.error("usage: node scripts/check-live-pages.mjs <https://host> <40-character commit>");
    process.exit(2);
  }
  checkLivePages({ site, sha }).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
