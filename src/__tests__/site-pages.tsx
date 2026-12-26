// Every page of the site, rendered to HTML the way the build prerenders it: the page under its language, inside the
// icon set the root layout gives it.

import type { Metadata } from "next";
import type { ReactNode } from "react";

import { IconSet } from "~/components/icons/IconSet";
import { docsSlugs } from "~/lib/docs/slugs.mjs";
import type { Locale } from "~/lib/i18n";

import { render } from "./server-render";

type PageModule = {
  default: (props: { params: Promise<{ lang: string }> }) => Promise<ReactNode>;
  generateMetadata: (props: { params: Promise<{ lang: string }> }) => Promise<Metadata>;
};

/** Each page by its path under the language ("" is the home page), as src/lib/page-paths.mjs lists them. */
export const PAGES: Record<string, () => Promise<PageModule>> = {
  "": () => import("~/app/[lang]/page"),
  "/compare": () => import("~/app/[lang]/compare/page"),
  "/data-deletion": () => import("~/app/[lang]/data-deletion/page"),
  "/docs": () => import("~/app/[lang]/docs/page"),
  "/download": () => import("~/app/[lang]/download/page"),
  "/not-found": () => import("~/app/[lang]/not-found/page"),
  "/pricing": () => import("~/app/[lang]/pricing/page"),
  "/privacy": () => import("~/app/[lang]/privacy/page"),
  "/terms": () => import("~/app/[lang]/terms/page"),
  "/tools": () => import("~/app/[lang]/tools/page"),
  // One docs page per slug, from the one route src/app/[lang]/docs/[slug]/page.tsx.
  ...Object.fromEntries(docsSlugs().map((slug) => [`/docs/${slug}`, () => docsPageModule(slug)])),
};

/** The docs route with its slug filled in, so it takes the same props as every other page. */
async function docsPageModule(slug: string): Promise<PageModule> {
  const mod = await import("~/app/[lang]/docs/[slug]/page");
  const withSlug = ({ params }: { params: Promise<{ lang: string }> }) => ({ params: params.then((p) => ({ ...p, slug })) });
  return { default: (props) => mod.default(withSlug(props)), generateMetadata: (props) => mod.generateMetadata(withSlug(props)) };
}

const params = (lang: Locale) => ({ params: Promise.resolve({ lang }) });

/** The HTML of one page in one language. */
export async function renderPage(path: string, lang: Locale): Promise<string> {
  const mod = await PAGES[path]!();
  return render(<IconSet>{await mod.default(params(lang))}</IconSet>);
}

/** The metadata of one page in one language. */
export async function pageMeta(path: string, lang: Locale): Promise<Metadata> {
  return (await PAGES[path]!()).generateMetadata(params(lang));
}

/** What a reader or an assistive technology gets from HTML: the text, then every name, alt, title and placeholder. */
export function readable(markup: string): string {
  const attributes = [...markup.matchAll(/\s(?:aria-label|alt|title|placeholder)="([^"]*)"/g)].map((m) => m[1]);
  const text = markup.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]*>/g, " ");
  return [text, ...attributes].join(" ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
}
