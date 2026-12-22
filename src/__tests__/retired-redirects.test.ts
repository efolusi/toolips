// @ts-expect-error Next ships this compiled dependency without types.
import { pathToRegexp } from "next/dist/compiled/path-to-regexp";
import { describe, expect, it } from "vitest";

import { localeRewrites } from "../../locale-rewrites.mjs";
import { ACCOUNT_DESTINATION, PRICING_ANCHOR, retiredRedirects, RETIRED_SECTIONS } from "../../retired-redirects.mjs";
import { LEGAL_ROUTES } from "~/lib/legal/part";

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
  it("are the price list, the account page, then the docs and the blog", () => {
    expect(RETIRED_SECTIONS).toEqual(["docs", "blog"]);
  });

  it("send the price list to the pricing section of the landing page, in the reader's language", () => {
    expect(PRICING_ANCHOR).toBe("pricing");
    expect(sentTo("/pricing")).toBe("/#pricing");
    expect(sentTo("/pricing/team")).toBe("/#pricing");
    expect(sentTo("/en/pricing")).toBe("/en#pricing");
    expect(sentTo("/id/pricing")).toBe("/id#pricing");
    expect(sentTo("/id/pricing/a/b")).toBe("/id#pricing");
  });

  it("send the account page, where data was exported and deleted, to the data deletion page", () => {
    expect(ACCOUNT_DESTINATION).toBe(LEGAL_ROUTES["data-deletion"]);
    expect(sentTo("/account")).toBe("/data-deletion");
    expect(sentTo("/account/api")).toBe("/data-deletion");
    expect(sentTo("/en/account")).toBe("/en/data-deletion");
    expect(sentTo("/id/account/api")).toBe("/id/data-deletion");
  });

  it("lead the docs and the blog to the landing page: `/` picks the language, a prefixed page keeps its own", () => {
    for (const section of RETIRED_SECTIONS) {
      expect(sentTo(`/${section}`), `/${section}`).toBe("/");
      expect(sentTo(`/${section}/a-post`), `/${section}/a-post`).toBe("/");
      expect(sentTo(`/en/${section}`), `/en/${section}`).toBe("/en");
      expect(sentTo(`/id/${section}`), `/id/${section}`).toBe("/id");
      expect(sentTo(`/id/${section}/a/b`), `/id/${section}/a/b`).toBe("/id");
    }
  });

  it("are all temporary (307), because a browser keeps a permanent redirect for good and a page may return", () => {
    // `permanent: true` makes Next answer 308, which a browser stores with no expiry: a reader who
    // opened /pricing or /docs once would be sent on after a page of its own comes back there.
    expect(rules).toHaveLength(6);
    for (const rule of rules) expect(rule.permanent, rule.source).toBe(false);
  });

  it("leave the pages that exist alone, and anything that only starts like a retired page", () => {
    for (const path of ["/", "/en", "/id", "/privacy", "/terms", "/en/privacy", "/id/terms", "/pricing-list", "/blogger", "/documents", "/en/pricingx", "/fr/pricing", "/data-deletion", "/id/data-deletion", "/accounts", "/fr/account"]) {
      expect(sentTo(path), path).toBeNull();
    }
  });

  it("answer before the locale rewrite would send /en/pricing to a route that no longer exists", () => {
    // Redirects run first in Next, but the rewrite does match the path: if the redirect
    // were dropped, /en/pricing would reach a route that is gone and answer 404.
    const rewrite = (pathToRegexp(localeRewrites()[0]?.source ?? "") as RegExp).exec("/en/pricing");
    expect(rewrite).not.toBeNull();
    expect(sentTo("/en/pricing")).toBe("/en#pricing");
  });
});
