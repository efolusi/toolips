// Pages of the retired web product, sent to the landing page.
//
// Toolips is an open-source command line now. The hosted service had a price
// list, a docs page for its API and a blog about the service; none of that is
// available, and the pages sold or described things that do not exist. Their
// addresses may still be linked from outside, so each one leads to the landing
// page of its language (`/` picks the language, as for every other first visit).
//
// A config redirect, so it answers before any page runs. Permanent: the pages
// are not coming back under these addresses. src/__tests__/retired-redirects.test.ts
// compiles the sources with the path-to-regexp Next uses.

/** The first path segment of every retired page. */
export const RETIRED_SECTIONS = ["pricing", "docs", "blog"];

export function retiredRedirects() {
  const section = `:section(${RETIRED_SECTIONS.join("|")})`;
  return [
    { source: `/${section}/:rest*`, destination: "/", permanent: true },
    { source: `/:locale(en|id)/${section}/:rest*`, destination: "/:locale", permanent: true },
  ];
}
