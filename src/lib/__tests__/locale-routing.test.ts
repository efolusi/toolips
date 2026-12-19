import { describe, expect, it } from "vitest";

import {
  isUnprefixedOnly,
  localeAlternates,
  localizedPath,
  splitLocalePath,
} from "../locale-routing";

describe("splitLocalePath", () => {
  it("separates the prefix from the route it stands for", () => {
    expect(splitLocalePath("/id/privacy")).toEqual({ locale: "id", path: "/privacy" });
    expect(splitLocalePath("/en/terms/deeper")).toEqual({ locale: "en", path: "/terms/deeper" });
    expect(splitLocalePath("/id")).toEqual({ locale: "id", path: "/" });
    expect(splitLocalePath("/id/")).toEqual({ locale: "id", path: "/" });
  });

  it("leaves unprefixed paths alone, including ones that merely start like a locale", () => {
    expect(splitLocalePath("/privacy")).toEqual({ locale: null, path: "/privacy" });
    expect(splitLocalePath("/")).toEqual({ locale: null, path: "/" });
    expect(splitLocalePath("/ideas")).toEqual({ locale: null, path: "/ideas" });
    expect(splitLocalePath("/fr/privacy")).toEqual({ locale: null, path: "/fr/privacy" });
  });
});

describe("localizedPath", () => {
  it("prefixes public pages and keeps query and hash", () => {
    expect(localizedPath("id", "/")).toBe("/id");
    expect(localizedPath("id", "/privacy")).toBe("/id/privacy");
    expect(localizedPath("en", "/terms")).toBe("/en/terms");
    expect(localizedPath("id", "/?ref=a")).toBe("/id?ref=a");
    expect(localizedPath("id", "/#install")).toBe("/id#install");
    expect(localizedPath("id", "/privacy#data")).toBe("/id/privacy#data");
  });

  it("swaps an existing prefix instead of stacking a second one", () => {
    expect(localizedPath("en", "/id/privacy")).toBe("/en/privacy");
    expect(localizedPath("id", "/id")).toBe("/id");
  });

  it("never prefixes Next's own assets, external URLs or a bare hash", () => {
    for (const path of ["/_next/static/x.js", "https://efolusi.com", "//x.y", "#install"]) {
      expect(localizedPath("id", path), path).toBe(path);
    }
    expect(isUnprefixedOnly("/_nextish")).toBe(false);
  });
});

describe("localeAlternates", () => {
  it("canonicalises to the rendered language and offers both plus x-default", () => {
    expect(localeAlternates("id", "/privacy")).toEqual({
      canonical: "/id/privacy",
      languages: { en: "/en/privacy", id: "/id/privacy", "x-default": "/privacy" },
    });
    expect(localeAlternates("en", "/")).toEqual({
      canonical: "/en",
      languages: { en: "/en", id: "/id", "x-default": "/" },
    });
  });
});
