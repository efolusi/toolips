// @ts-expect-error Next ships this compiled dependency without types.
import { pathToRegexp } from "next/dist/compiled/path-to-regexp";
import { describe, expect, it } from "vitest";

import { localeRewrites } from "../../locale-rewrites.mjs";
import { retiredRedirects, RETIRED_SECTIONS } from "../../retired-redirects.mjs";

type Rule = { source: string; destination: string; permanent: boolean };

/** The rules, compiled with the same path-to-regexp Next uses for config redirects. */
const rules = retiredRedirects() as Rule[];

/** Where a path is sent, or null when no rule takes it. */
function sentTo(path: string): string | null {
  for (const rule of rules) {
    const match = (pathToRegexp(rule.source) as RegExp).exec(path);
    if (!match) continue;
    // `/:locale(en|id)/...` carries the language into the destination.
    const locale = rule.source.startsWith("/:locale") ? match[1] : null;
    return locale ? rule.destination.replace(":locale", locale) : rule.destination;
  }
  return null;
}

describe("the pages of the retired web product", () => {
  it("are exactly the price list, the docs and the blog", () => {
    expect(RETIRED_SECTIONS).toEqual(["pricing", "docs", "blog"]);
  });

  it("lead to the landing page: `/` picks the language, a prefixed page keeps its own", () => {
    for (const section of RETIRED_SECTIONS) {
      expect(sentTo(`/${section}`), `/${section}`).toBe("/");
      expect(sentTo(`/${section}/a-post`), `/${section}/a-post`).toBe("/");
      expect(sentTo(`/en/${section}`), `/en/${section}`).toBe("/en");
      expect(sentTo(`/id/${section}`), `/id/${section}`).toBe("/id");
      expect(sentTo(`/id/${section}/a/b`), `/id/${section}/a/b`).toBe("/id");
    }
  });

  it("are temporary (307), because a browser keeps a permanent redirect for good and a page may return", () => {
    // `permanent: true` makes Next answer 308, which a browser stores with no expiry: a reader
    // who opened /docs once would be sent to the landing page after the docs come back.
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule.permanent, rule.source).toBe(false);
  });

  it("leave the pages that exist alone, and anything that only starts like a retired page", () => {
    for (const path of ["/", "/en", "/id", "/privacy", "/terms", "/en/privacy", "/id/terms", "/pricing-list", "/blogger", "/documents", "/en/pricingx", "/fr/pricing"]) {
      expect(sentTo(path), path).toBeNull();
    }
  });

  it("answer before the locale rewrite would send /en/pricing to a route that no longer exists", () => {
    // Redirects run first in Next, but the rewrite does match the path: if the redirect
    // were dropped, /en/pricing would reach a route that is gone and answer 404.
    const rewrite = (pathToRegexp(localeRewrites()[0]?.source ?? "") as RegExp).exec("/en/pricing");
    expect(rewrite).not.toBeNull();
    expect(sentTo("/en/pricing")).toBe("/en");
  });
});
