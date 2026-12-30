// Edge middleware: the language of a request, and the Content-Security-Policy of the page it gets.
//
// Every page lives once under src/app/[lang] and is prerendered in English and Indonesian. The middleware renders
// nothing; it only decides which built page answers:
//
// - `/` sends a reader to /en or /id (307, kept by no cache): Meridian's one language rule (@efolusi/meridian/lang): the
//   stored choice first, then the browser's Accept-Language, then the country, then English.
// - `/en/...` and `/id/...` are an explicit choice: that page, or the 404 of that language. The choice is stored, so
//   it outlives the next visit to `/`.
// - Any other path (`/privacy`, `/tools`) is the page in the reader's language (the same rule), served
//   from that language's built page without a redirect; a path no page has gets that language's 404.
//
// The CSP of a page names its inline scripts by hash (src/lib/script-hashes.js), so the built HTML is served as it is.

import { chooseLanguage, guessRedirectHeaders, languageCookie } from "@efolusi/meridian/lang";
import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, generateNonce } from "./lib/csp";
import { DEFAULT_LOCALE, LANG_COOKIE, LOCALES, type Locale } from "./lib/locales";
import { NOT_FOUND_PAGE } from "./lib/routes.mjs";
import { PAGE_SCRIPT_HASHES, STATIC_SCRIPT_HASHES } from "./lib/script-hashes.js";

const isProduction = process.env.NODE_ENV === "production";

/** A prerendered page at its own address (/en/..., /id/...): any cache may keep it, but asks again on every use, so no
    copy of a page, or of its CSP, outlives the next deploy. The build cache otherwise answers with s-maxage of a year.
    The sitemap, robots.txt and the manifest leave with the same rule from the static assets. */
const PAGE_CACHE_CONTROL = "public, max-age=0, must-revalidate";

/** An answer that differs per reader: one that sets the language cookie, and a page at an address without a language,
    which the reader's cookie or country picks. No cache keeps it. */
const READER_CACHE_CONTROL = "private, no-store";

/** The paths that are not pages: the files in public/ and the routes of src/app outside [lang]. */
const OWN_ROUTES = new Set(["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/.well-known/agent-skills/index.json", "/.well-known/agent-skills/toolips/SKILL.md", "/healthz", "/og/en.png", "/og/id.png", "/icon.svg", "/apple-icon.png", "/favicon.ico", "/manifest.webmanifest"]);
let publicFileSet: Set<string> | undefined;
function isFile(path: string): boolean {
  publicFileSet ??= new Set(JSON.parse(process.env.TOOLIPS_PUBLIC_FILES ?? "[]") as string[]);
  return publicFileSet.has(path) || OWN_ROUTES.has(path);
}

/** The pages under each language, without it ("" is the home page), listed by next.config.mjs at build time. The 404
    page is not among them: a request for it gets the 404 like any other unknown URL. */
let pagePathSet: Set<string> | undefined;
function isPage(path: string): boolean {
  pagePathSet ??= new Set((JSON.parse(process.env.TOOLIPS_PAGE_PATHS ?? "[]") as string[]).filter((p) => p !== NOT_FOUND_PAGE));
  return pagePathSet.has(path);
}

/**
 * The language of a reader who typed no prefix, by Meridian's rule for every Efolusi site: the stored choice wins
 * forever after (a reader who switched is not thrown back on the next visit), then the language the browser asks for,
 * then the country Cloudflare resolved at the edge (no lookup, no third party), then English.
 */
export function guessLocale(req: NextRequest): Locale {
  return chooseLanguage(req, { languages: [...LOCALES], fallback: DEFAULT_LOCALE, cookie: LANG_COOKIE }).lang as Locale;
}

/** A response that depends on the guess: no cache keeps it, and it varies by the cookie and the browser language. */
function markGuessed(res: NextResponse): NextResponse {
  for (const [name, value] of Object.entries(guessRedirectHeaders())) res.headers.set(name, value);
  return res;
}

/** The policy of the page that renders at `path` (after any rewrite), and its nonce: none for a prerendered page. */
export function pagePolicy(path: string): { nonce: string | null; policy: string } {
  const hashes = Object.hasOwn(PAGE_SCRIPT_HASHES, path) ? (PAGE_SCRIPT_HASHES as Record<string, string[]>)[path] : null;
  if (hashes) return { nonce: null, policy: buildCsp({ sources: hashes, isProduction }) };
  const nonce = isProduction ? generateNonce() : null;
  return { nonce, policy: buildCsp({ sources: nonce ? [`'nonce-${nonce}'`, ...STATIC_SCRIPT_HASHES] : STATIC_SCRIPT_HASHES, isProduction }) };
}

/** The page at `path` (after any rewrite): its render gets the policy and nonce on the request (Next puts the nonce
    on its own scripts), the reader gets the policy on the response. A client-sent nonce never reaches a render. */
function servePage(req: NextRequest, path: string, rewrite?: URL, status?: number): NextResponse {
  const { nonce, policy } = pagePolicy(path);
  const headers = new Headers(req.headers);
  headers.delete("x-nonce");
  if (nonce) headers.set("x-nonce", nonce);
  headers.set("content-security-policy", policy);
  const init = { request: { headers }, ...(status ? { status } : {}) };
  const res = rewrite ? NextResponse.rewrite(rewrite, init) : NextResponse.next(init);
  res.headers.set("Content-Security-Policy", policy);
  if (!nonce && Object.hasOwn(PAGE_SCRIPT_HASHES, path)) res.headers.set("Cache-Control", PAGE_CACHE_CONTROL);
  return res;
}

/** The built page `/<locale><path>`, served under the URL the reader typed. */
function rewriteTo(req: NextRequest, locale: Locale, path: string, status?: number): NextResponse {
  const target = req.nextUrl.clone();
  target.pathname = `/${locale}${path}`;
  return servePage(req, target.pathname, target, status);
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/") {
    // 307: the destination depends on who is asking and must not be cached as a fact about this URL. The target is
    // built from the public host headers, so a proxy in front never leaks its own address into Location.
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    const proto = req.headers.get("x-forwarded-proto") ?? "https";
    const target = new URL(`/${guessLocale(req)}${req.nextUrl.search}`, host ? `${proto}://${host}` : req.nextUrl.origin);
    return markGuessed(NextResponse.redirect(target, 307));
  }

  // Files and the routes outside [lang] are not pages.
  if (isFile(pathname)) return NextResponse.next();
  // Next's own paths (its dev tools among them) are not pages either, but what Next answers there can be a document,
  // its 404 among them, so it carries the policy of a page rendered per request.
  if (pathname.startsWith("/_next/") || pathname.startsWith("/__next")) return servePage(req, pathname);

  const prefixed = /^\/(en|id)(\/.*)?$/.exec(pathname);
  if (prefixed) {
    const locale = prefixed[1] as Locale;
    const path = prefixed[2] ?? "";
    const res = isPage(path) ? servePage(req, pathname) : rewriteTo(req, locale, NOT_FOUND_PAGE, 404);
    // Remember the language being read, including a switch by the header link. Written only on a change, so the
    // Set-Cookie stays off every repeat view; a response that sets a cookie is never kept by a shared cache.
    if (req.cookies.get(LANG_COOKIE)?.value !== locale) {
      res.headers.append("Set-Cookie", languageCookie(locale, { cookie: LANG_COOKIE }));
      res.headers.set("Cache-Control", READER_CACHE_CONTROL);
    }
    return res;
  }

  // The page of the reader's language under an address without one: the same address answers each reader in their own
  // language, so no cache may keep it.
  const locale = guessLocale(req);
  return markGuessed(isPage(pathname) ? rewriteTo(req, locale, pathname) : rewriteTo(req, locale, NOT_FOUND_PAGE, 404));
}

export const config = {
  // Every document needs its policy. Next's built assets and its image optimizer do not.
  matcher: ["/((?!_next/static|_next/image).*)"],
};
