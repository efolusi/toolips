/* The inline scripts the page CSP allows by hash (src/middleware.ts, src/lib/csp.ts).

   Every page under /en and /id is prerendered at build time, so a per-request nonce cannot reach its HTML. Its CSP
   names each inline script by its sha256 instead. Those hashes exist only after the build: scripts/csp-hashes.mjs
   reads every prerendered page and writes its list over BUILT_PAGES in the built middleware. Before that step
   (`next dev`, `next build` alone, the tests) the text below is not JSON, so the map is empty and every page gets
   the nonce policy.

   STATIC holds the one inline script the site writes itself (src/lib/theme-script.ts). A page rendered per request
   carries it without a nonce, so the nonce policy names it too. src/__tests__/prerender.test.ts fails when the
   script changes and this hash does not. */
export const STATIC_SCRIPT_HASHES = ["'sha256-JEOQlaMyWIcNkN7VXHS/Hj+5b4DsGHK2k1YCNNB9zo0='"];

const BUILT_PAGES = "__TOOLIPS_PAGE_SCRIPT_HASHES__";

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/** Path ('/en/tools') to the CSP sources of its inline scripts, for every prerendered page. */
export const PAGE_SCRIPT_HASHES = parse(BUILT_PAGES);
