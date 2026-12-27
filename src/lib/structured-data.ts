// The structured data (JSON-LD) of every page, in the shape every Efolusi site shares: the company is one record with
// a fixed @id that efolusi.com writes in full, and each site only points to it.
//
// The home page names the site (WebSite, published by the company) and the command line (SoftwareApplication). The
// command line is made and published by the person who holds it, as the terms and the footer say, so its author,
// copyright holder and publisher are that Person. Every other page names where it sits (BreadcrumbList); a docs page
// adds the article (TechArticle). The 404
// stands for every missing address and names nothing.
//
// Every value comes from what the page renders or from the release the site names (src/lib/cli.ts), never typed twice.

import { LICENSE_URL, REPO_URL } from "./addresses";
import { CHECKED_RELEASE, CLI_HOLDER } from "./cli";
import { docsPage } from "./docs/docs";
import { say } from "./facts";
import { dictionaries, type Locale } from "./i18n";
import { LEGAL_DOCS } from "./legal/pages";
import { LEGAL_ROUTES, type LegalPage } from "./legal/part";
import { localizedPath } from "./locale-routing";
import { SITE_NAME } from "./metadata";
import { SITE_URL } from "./site-url";

const ORG = "https://efolusi.com/#organization";
const HOLDER = "https://efolusi.com/#holder";
const WEBSITE = `${SITE_URL}/#website`;
const SOFTWARE = `${SITE_URL}/#software`;

/** The pages that carry a breadcrumb, by their path under the language, with the name the header gives them. */
function pageName(lang: Locale, path: string): string | null {
  const nav = dictionaries[lang].chrome.nav;
  const product: Record<string, string> = { "/tools": dictionaries[lang].footer.tools, "/pricing": nav.pricing, "/compare": nav.compare, "/docs": nav.docs, "/download": nav.download };
  if (path in product) return product[path]!;
  const legal = (Object.keys(LEGAL_ROUTES) as LegalPage[]).find((page) => LEGAL_ROUTES[page] === path);
  return legal ? LEGAL_DOCS[legal][lang].title : null;
}

/** The JSON-LD of one page, or null for a page that names nothing (the 404). `path` is "" for the home page. */
export function structuredData(lang: Locale, path: string): Record<string, unknown> | null {
  const home = `${SITE_URL}${localizedPath(lang, "/")}`;
  if (path === "") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Organization", "@id": ORG, name: "Efolusi", legalName: "PT Efolusi Dunia Teknologi", url: "https://efolusi.com" },
        { "@type": "WebSite", "@id": WEBSITE, url: SITE_URL, name: SITE_NAME, inLanguage: ["en", "id"], publisher: { "@id": ORG } },
        {
          "@type": "SoftwareApplication",
          "@id": SOFTWARE,
          name: SITE_NAME,
          description: say(lang, dictionaries[lang].home.description),
          url: home,
          inLanguage: lang,
          applicationCategory: "DeveloperApplication",
          operatingSystem: "macOS, Linux, Windows",
          softwareVersion: CHECKED_RELEASE.replace(/^v/, ""),
          license: LICENSE_URL,
          sameAs: REPO_URL,
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          author: { "@id": HOLDER },
          copyrightHolder: { "@id": HOLDER },
          publisher: { "@id": HOLDER },
        },
        { "@type": "Person", "@id": HOLDER, name: CLI_HOLDER },
      ],
    };
  }
  const docs = /^\/docs\/([a-z0-9-]+)$/.exec(path);
  if (docs) return docsData(lang, docs[1]!, home);
  const name = pageName(lang, path);
  if (name === null) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: home },
      { "@type": "ListItem", position: 2, name, item: `${SITE_URL}${localizedPath(lang, path)}` },
    ],
  };
}

/** A docs page: where it sits (site, docs, page) and the article itself, with the day its content last changed. */
function docsData(lang: Locale, slug: string, home: string): Record<string, unknown> | null {
  const found = docsPage(lang, slug);
  if (!found) return null;
  const { page } = found;
  const url = `${SITE_URL}${localizedPath(lang, `/docs/${slug}`)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: home },
          { "@type": "ListItem", position: 2, name: dictionaries[lang].chrome.nav.docs, item: `${SITE_URL}${localizedPath(lang, "/docs")}` },
          { "@type": "ListItem", position: 3, name: page.title, item: url },
        ],
      },
      {
        "@type": "TechArticle",
        headline: page.title,
        description: page.description,
        url,
        inLanguage: lang,
        dateModified: page.updated,
        about: { "@id": SOFTWARE },
        isPartOf: { "@id": WEBSITE },
        publisher: { "@id": ORG },
      },
    ],
  };
}

/** The text of the <script type="application/ld+json">: a `<` in any value cannot close the tag. */
export function jsonLdText(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
