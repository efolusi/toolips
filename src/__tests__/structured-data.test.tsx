import { describe, expect, it } from "vitest";

import { GET as llms } from "~/app/llms.txt/route";
import { AVAILABLE_TOOLS } from "~/lib/facts";
import { dictionaries, LOCALES } from "~/lib/i18n";
import { NOT_FOUND_PAGE } from "~/lib/routes.mjs";
import { jsonLdText } from "~/lib/structured-data";
import { hashSource, pageSources } from "../../scripts/csp-hashes.mjs";
import { jsonLdBlocks, jsonLdProblem } from "../../scripts/json-ld.mjs";

import { PAGES, renderPage } from "./site-pages";

// What search engines and AI assistants read beside the words: one JSON-LD block per page in the shape every Efolusi
// site shares, and /llms.txt. The expected values come from the shared shape (the company's fixed @id, the holder
// rule: the command line is made and published by the person who holds it) and the release v1.1.1, not from the code.

const BASE = "https://toolips.efolusi.com";
const HOLDER = { "@id": "https://efolusi.com/#holder" };
const ORG = { "@id": "https://efolusi.com/#organization" };
type Node = Record<string, unknown>;
const ldOf = async (path: string, lang: (typeof LOCALES)[number]) => {
  const blocks = jsonLdBlocks(await renderPage(path, lang));
  expect(blocks, path || "/").toHaveLength(1);
  return JSON.parse(blocks[0]!) as Node;
};

describe.each(LOCALES)("the structured data in %s", (lang) => {
  it("home: the company by its shared @id, the site it publishes, and the command line its holder makes and publishes", async () => {
    const graph = (await ldOf("", lang))["@graph"] as Node[];
    const byType = Object.fromEntries(graph.map((node) => [node["@type"], node]));
    expect(Object.keys(byType).sort()).toEqual(["Organization", "Person", "SoftwareApplication", "WebSite"]);
    expect(byType.Organization).toEqual({ "@type": "Organization", ...ORG, name: "Efolusi", legalName: "PT Efolusi Dunia Teknologi", url: "https://efolusi.com" });
    expect(byType.WebSite).toMatchObject({ "@id": `${BASE}/#website`, url: BASE, name: "Toolips", inLanguage: ["en", "id"], publisher: ORG });
    expect(byType.Person).toEqual({ "@type": "Person", ...HOLDER, name: "Sugeng Agung Suganda" });
    expect(byType.SoftwareApplication).toMatchObject({
      "@id": `${BASE}/#software`,
      name: "Toolips",
      url: `${BASE}/${lang}`,
      inLanguage: lang,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "macOS, Linux, Windows",
      softwareVersion: "1.1.1",
      license: "https://github.com/sgnd/toolips/blob/main/LICENSE",
      sameAs: "https://github.com/sgnd/toolips",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: HOLDER,
      copyrightHolder: HOLDER,
      publisher: HOLDER,
    });
    // The description is the page's own meta description, in the page's language.
    expect(byType.SoftwareApplication!.description).toEqual(lang === "en" ? expect.stringMatching(/^Merge a PDF/) : expect.stringMatching(/^Gabungkan PDF/));
  });

  it.each(Object.keys(PAGES).filter((p) => p !== "" && p !== NOT_FOUND_PAGE && !p.startsWith("/docs/")))("%s: a breadcrumb from the home page to itself", async (path) => {
    const ld = await ldOf(path, lang);
    const items = ld.itemListElement as Node[];
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(items.map((i) => [i.position, i.item])).toEqual([
      [1, `${BASE}/${lang}`],
      [2, `${BASE}/${lang}${path}`],
    ]);
    expect(items[1]!.name).toMatch(/\S/);
  });

  it.each(Object.keys(PAGES).filter((p) => p.startsWith("/docs/")))("%s: a breadcrumb through the docs, and the article with its date", async (path) => {
    const graph = (await ldOf(path, lang))["@graph"] as Node[];
    const byType = Object.fromEntries(graph.map((node) => [node["@type"], node]));
    expect(Object.keys(byType).sort()).toEqual(["BreadcrumbList", "TechArticle"]);
    const items = byType.BreadcrumbList!.itemListElement as Node[];
    expect(items.map((i) => [i.position, i.item])).toEqual([
      [1, `${BASE}/${lang}`],
      [2, `${BASE}/${lang}/docs`],
      [3, `${BASE}/${lang}${path}`],
    ]);
    const html = await renderPage(path, lang);
    const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]!.replace(/<[^>]*>/g, "");
    expect(byType.TechArticle).toMatchObject({ headline: h1, url: `${BASE}/${lang}${path}`, inLanguage: lang, about: { "@id": `${BASE}/#software` }, isPartOf: { "@id": `${BASE}/#website` }, publisher: ORG });
    expect(String(byType.TechArticle!.dateModified)).toMatch(/^2026-\d\d-\d\d$/);
    expect(items[2]!.name).toBe(h1);
  });

  it("names the pages as the header does", async () => {
    const items = (await ldOf("/tools", lang)).itemListElement as Node[];
    expect(items[1]!.name).toBe(dictionaries[lang].chrome.nav.tools);
  });

  it("the 404 stands for every missing address and carries none", async () => {
    expect(jsonLdBlocks(await renderPage(NOT_FOUND_PAGE, lang))).toEqual([]);
  });
});

describe("the JSON-LD block", () => {
  it("cannot be closed by a value that holds </script>", () => {
    const text = jsonLdText({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });

  it("is left out of the CSP hashes, while every script that runs is hashed", async () => {
    const html = await renderPage("", "en");
    const page = `<script>theme()</script>${html}`;
    const sources = pageSources(page, "/en");
    expect(sources).toContain(hashSource("theme()"));
    expect(sources).not.toContain(hashSource(jsonLdBlocks(html)[0]!));
  });
});

describe("scripts/json-ld.mjs, the build check", () => {
  const ld = '<script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList"}</script>';
  it("passes a page with one valid block, and a 404 with none", () => {
    expect(jsonLdProblem("/en/tools", `<p>x</p>${ld}`)).toBeNull();
    expect(jsonLdProblem("/en/not-found", "<p>x</p>")).toBeNull();
  });

  it("stops the build on a page with none, two, broken JSON, no schema.org context, or a 404 that has one", () => {
    expect(jsonLdProblem("/en/tools", "<p>x</p>")).toMatch(/0 JSON-LD blocks/);
    expect(jsonLdProblem("/en/tools", ld + ld)).toMatch(/2 JSON-LD blocks/);
    expect(jsonLdProblem("/en/tools", '<script type="application/ld+json">{"@context":</script>')).toMatch(/not valid JSON/);
    expect(jsonLdProblem("/en/tools", '<script type="application/ld+json">{"@type":"WebSite"}</script>')).toMatch(/schema\.org/);
    expect(jsonLdProblem("/en/not-found", ld)).toMatch(/the 404 carries/);
  });

  it("runs as part of pnpm build", async () => {
    const pkg = (await import("../../package.json")).default as { scripts: { build: string } };
    expect(pkg.scripts.build).toMatch(/node scripts\/json-ld\.mjs/);
  });
});

describe("GET /llms.txt", () => {
  it("is plain text a cache asks again for on every use, like the sitemap", () => {
    const res = llms();
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
  });

  it("says what toolips is, who makes it, how to install it, its 40 tools by kind, and where to read more", async () => {
    const text = await llms().text();
    expect(text).toMatch(/^# Toolips\n\n> Merge a PDF/);
    expect(text).toContain("Made and published by Sugeng Agung Suganda.");
    expect(text).toContain("curl -fsSL https://raw.githubusercontent.com/sgnd/toolips/main/install.sh | sh");
    expect(text).toContain("## The 40 tools of v1.1.1, by kind");
    expect(AVAILABLE_TOOLS).toHaveLength(40);
    for (const tool of AVAILABLE_TOOLS) expect(text).toContain(`- \`toolips ${tool.cmd}\`: ${tool.name.en}`);
    for (const kind of ["### Documents and PDFs", "### Images", "### Files and checksums", "### Data files", "### Text", "### Network checks", "### Security"]) expect(text).toContain(kind);
    expect(text).not.toContain("### Media");
    expect(text).toContain(`(${BASE}/en/docs)`);
    expect(text).toContain("(https://github.com/sgnd/toolips#readme)");
  });
});
