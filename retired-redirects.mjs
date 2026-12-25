// Addresses of the retired web product, and where they lead now.
//
// Toolips is an open-source command line. The hosted service it replaced had a price list, an account page, a docs
// page for its API and a blog. Their addresses may still be linked from outside, so each one answers with a redirect
// before any page runs.
//
// The price list and the docs have pages of their own again (/pricing and /docs), so only the addresses under them
// that no page has (/pricing/team, /docs/api/keys) are sent on, to that page. A docs page (/docs/install, one per
// slug in src/lib/docs/slugs.mjs) is left to the page. The blog leads to the landing page of
// the language; `/` then picks one. The account page, where the hosted service exported and deleted data, leads to
// the data deletion page.
//
// Every redirect is temporary (307): a browser keeps a permanent one with no expiry, and the server could not take it
// back if a page returns under one of these addresses. When the blog comes back, its section leaves RETIRED_SECTIONS
// and nothing else has to change.
//
// src/__tests__/retired-redirects.test.ts compiles the sources with the path-to-regexp Next uses.

/** The first path segment of every retired page that leads to the landing page. */
export const RETIRED_SECTIONS = ["blog"];

/** The pages that came back: an old address below one of them leads to the page itself. */
export const RETURNED_PAGES = ["pricing", "docs"];

import { docsSlugs } from "./src/lib/docs/slugs.mjs";

/** Where the retired account page leads: the route of the data deletion page. */
export const ACCOUNT_DESTINATION = "/data-deletion";

export function retiredRedirects() {
  const section = `:section(${RETIRED_SECTIONS.join("|")})`;
  // Any path under /docs but a docs page itself: a lookahead leaves out each slug, alone, and nothing else.
  const docsRest = `:rest((?!(?:${docsSlugs().join("|")})$).+)`;
  return [
    { source: "/:page(pricing)/:rest+", destination: "/:page", permanent: false },
    { source: "/:locale(en|id)/:page(pricing)/:rest+", destination: "/:locale/:page", permanent: false },
    { source: `/:page(docs)/${docsRest}`, destination: "/:page", permanent: false },
    { source: `/:locale(en|id)/:page(docs)/${docsRest}`, destination: "/:locale/:page", permanent: false },
    { source: "/account/:rest*", destination: ACCOUNT_DESTINATION, permanent: false },
    { source: "/:locale(en|id)/account/:rest*", destination: `/:locale${ACCOUNT_DESTINATION}`, permanent: false },
    { source: `/${section}/:rest*`, destination: "/", permanent: false },
    { source: `/:locale(en|id)/${section}/:rest*`, destination: "/:locale", permanent: false },
  ];
}
