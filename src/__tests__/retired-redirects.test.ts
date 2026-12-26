// @ts-expect-error Next ships this compiled dependency without types.
import { pathToRegexp } from "next/dist/compiled/path-to-regexp";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { pagePaths } from "~/lib/page-paths.mjs";
import { ACCOUNT_DESTINATION, retiredRedirects, RETIRED_SECTIONS, RETURNED_PAGES } from "../../retired-redirects.mjs";

type Rule = { source: string; destination: string; permanent: boolean };

/** The rules, compiled with the same path-to-regexp Next uses for config redirects. */
const rules = retiredRedirects() as Rule[];
const APP = fileURLToPath(new URL("../app", import.meta.url));

/** Where a path is sent, or null when no rule takes it. */
function sentTo(path: string): string | null {
  for (const rule of rules) {
    const keys: { name: string }[] = [];
    const match = (pathToRegexp(rule.source, keys) as RegExp).exec(path);
    if (!match) continue;
    let destination = rule.destination;
    keys.forEach((key, i) => {
      destination = destination.replace(`:${key.name}`, match[i + 1] ?? "");
    });
    return destination;
  }
  return null;
}

describe("the pages of the retired web product", () => {
  it("are the blog and the account page; the price list and the docs have pages again", () => {
    expect(RETIRED_SECTIONS).toEqual(["blog"]);
    expect(RETURNED_PAGES).toEqual(["pricing", "docs"]);
    for (const page of RETURNED_PAGES) expect(pagePaths(APP)).toContain(`/${page}`);
  });

  it("send an old address under the price list or the docs to that page, in the reader's language", () => {
    expect(sentTo("/pricing/team")).toBe("/pricing");
    expect(sentTo("/en/pricing/team")).toBe("/en/pricing");
    expect(sentTo("/id/docs/api/keys")).toBe("/id/docs");
    expect(sentTo("/docs/api")).toBe("/docs");
    expect(sentTo("/en/docs/install/old")).toBe("/en/docs");
    expect(sentTo("/docs/installer")).toBe("/docs");
  });

  it("leave every docs page to the page, with or without a language", () => {
    for (const path of ["/docs/install", "/en/docs/error-codes", "/id/docs/document-pdf-merge"]) expect(sentTo(path), path).toBeNull();
  });

  it("leave the pricing and docs pages themselves to the pages", () => {
    for (const path of ["/pricing", "/docs", "/en/pricing", "/id/docs"]) expect(sentTo(path), path).toBeNull();
  });

  it("send the account page, where data was exported and deleted, to the data deletion page", () => {
    expect(pagePaths(APP)).toContain(ACCOUNT_DESTINATION);
    expect(sentTo("/account")).toBe("/data-deletion");
    expect(sentTo("/account/api")).toBe("/data-deletion");
    expect(sentTo("/en/account")).toBe("/en/data-deletion");
    expect(sentTo("/id/account/api")).toBe("/id/data-deletion");
  });

  it("lead the blog to the landing page: `/` picks the language, a prefixed page keeps its own", () => {
    expect(sentTo("/blog")).toBe("/");
    expect(sentTo("/blog/a-post")).toBe("/");
    expect(sentTo("/en/blog")).toBe("/en");
    expect(sentTo("/id/blog/a/b")).toBe("/id");
  });

  it("are all temporary (307), because a browser keeps a permanent redirect for good and a page may return", () => {
    expect(rules).toHaveLength(8);
    for (const rule of rules) expect(rule.permanent, rule.source).toBe(false);
  });

  it("leave every page that exists alone, and anything that only starts like a retired page", () => {
    const pages = pagePaths(APP).flatMap((p) => [p || "/", `/en${p}`, `/id${p}`]);
    for (const path of [...pages, "/pricing-list", "/blogger", "/documents", "/en/pricingx", "/fr/pricing/x", "/accounts", "/fr/account"]) {
      expect(sentTo(path), path).toBeNull();
    }
  });
});
