// Addresses of the retired web product, and where they lead now.
//
// Toolips is an open-source command line now. The hosted service had a price
// list, an account page, a docs page for its API and a blog about the service. Their addresses
// may still be linked from outside, so each one answers with a redirect before
// any page runs.
//
// The price list: a temporary redirect (307) to the section of the landing
// page that holds the prices, `#pricing` (the block of paid apps and the hosted
// service, "Paid plan: coming soon"). `/pricing` goes to `/#pricing`, where the
// middleware picks the language as for every first visit, and the browser
// keeps the fragment across that second hop; `/en/pricing` and `/id/pricing`
// keep their language. Temporary on purpose, so the address stays free for a
// pricing page of its own later.
//
// The docs and the blog: a temporary redirect (307) to the landing page of the
// language. A browser keeps a permanent redirect with no expiry and the server
// cannot take it back, and a docs page may return under these addresses. A 307
// is not stored without a Cache-Control. When a page comes back, its section
// leaves RETIRED_SECTIONS and nothing else has to change.
//
// The account page: a temporary redirect (307) to the data deletion page.
// The hosted service let a reader export and delete their data under
// `/account`; the data deletion page now says how to delete what the command
// line wrote and how to ask us. `/account` goes to `/data-deletion`, where the
// middleware picks the language; `/en/account` and `/id/account` keep theirs.
// Temporary for the same reason as the price list.
//
// src/__tests__/retired-redirects.test.ts compiles the sources with the
// path-to-regexp Next uses.

/** The first path segment of every retired page that leads to the landing page. */
export const RETIRED_SECTIONS = ["docs", "blog"];

/** The section of the landing page that holds the prices. */
export const PRICING_ANCHOR = "pricing";

/** Where the retired account page leads: the route of the data deletion page. */
export const ACCOUNT_DESTINATION = "/data-deletion";

export function retiredRedirects() {
  const section = `:section(${RETIRED_SECTIONS.join("|")})`;
  return [
    { source: "/pricing/:rest*", destination: `/#${PRICING_ANCHOR}`, permanent: false },
    { source: "/:locale(en|id)/pricing/:rest*", destination: `/:locale#${PRICING_ANCHOR}`, permanent: false },
    { source: "/account/:rest*", destination: ACCOUNT_DESTINATION, permanent: false },
    { source: "/:locale(en|id)/account/:rest*", destination: `/:locale${ACCOUNT_DESTINATION}`, permanent: false },
    { source: `/${section}/:rest*`, destination: "/", permanent: false },
    { source: `/:locale(en|id)/${section}/:rest*`, destination: "/:locale", permanent: false },
  ];
}
