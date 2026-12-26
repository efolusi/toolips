// The frame of every docs page, the pattern of Komando's docs: a breadcrumb, the side list of every page, the article,
// "On this page", previous and next, and the release the reference was made from.

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@efolusi/meridian/navigation/Breadcrumbs.js";
import { Section } from "@efolusi/meridian/marketing/Section.js";
import type { ReactNode } from "react";

import { Page } from "~/components/Page";
import { DOCS_GROUPS, docsPages, groupName, REFERENCE, type DocsPage } from "~/lib/docs/docs";
import { say } from "~/lib/facts";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { SITE_NAME } from "~/lib/metadata";

import { docsHref } from "./Blocks";

export type Heading = { id: string; text: string };

export function DocsShell({
  lang,
  page,
  previous,
  next,
  lead,
  headings,
  children,
}: {
  lang: Locale;
  page: DocsPage;
  previous: DocsPage | null;
  next: DocsPage | null;
  lead: ReactNode;
  headings: readonly Heading[];
  children: ReactNode;
}) {
  const d = dictionaries[lang];
  const t = d.docsPages;
  const pages = docsPages(lang);
  return (
    <Page lang={lang} path={`/docs/${page.slug}`}>
      <Section className="docs-wrap">
        <Breadcrumb aria-label={t.breadcrumb} className="docs-crumbs">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href={localizedPath(lang, "/")}>{SITE_NAME}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href={docsHref(lang, "")}>{d.chrome.nav.docs}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage aria-current="page">{page.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="docs-grid">
          <details className="docs-jump">
            <summary>{t.allPages}</summary>
            <nav aria-label={t.allPages}>
              <DocsLinks lang={lang} pages={pages} current={page.slug} />
            </nav>
          </details>

          <article className="docs-article" aria-labelledby="docs-title">
            <h1 id="docs-title" className={page.kind === "command" ? "docs-h1 docs-h1--code" : "docs-h1"}>
              {page.title}
            </h1>
            <p className="docs-lead">{lead}</p>
            {children}
            {page.kind === "command" || page.kind === "errors" || page.kind === "output" ? (
              <p className="docs-source t-small">{say(lang, t.source, { tag: REFERENCE.tag, commit: REFERENCE.commit.slice(0, 12) })}</p>
            ) : null}
            <nav className="docs-pager" aria-label={t.pager}>
              {previous ? (
                <a className="docs-pager__link" href={docsHref(lang, previous.slug)} rel="prev">
                  <span className="t-small">{t.previous}</span>
                  <span className="docs-pager__title">{previous.title}</span>
                </a>
              ) : (
                <span />
              )}
              {next ? (
                <a className="docs-pager__link docs-pager__link--next" href={docsHref(lang, next.slug)} rel="next">
                  <span className="t-small">{t.next}</span>
                  <span className="docs-pager__title">{next.title}</span>
                </a>
              ) : null}
            </nav>
          </article>

          {headings.length ? (
            <nav className="docs-toc" aria-label={t.onThisPage}>
              <p className="docs-toc__h">{t.onThisPage}</p>
              <ul>
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <DocsSideList lang={lang} pages={pages} current={page.slug} />
        </div>
      </Section>
    </Page>
  );
}

/** Every docs page by group: the side list, and on a narrow screen the "All pages" list above the article. */
export function DocsSideList({ lang, pages, current }: { lang: Locale; pages: readonly DocsPage[]; current: string | null }) {
  return (
    <nav className="docs-side" aria-label={dictionaries[lang].docsPages.sideNav}>
      <DocsLinks lang={lang} pages={pages} current={current} />
    </nav>
  );
}

/** The links of every docs page by group, one source for both lists. The current page is marked for every reader. */
function DocsLinks({ lang, pages, current }: { lang: Locale; pages: readonly DocsPage[]; current: string | null }) {
  return (
    <>
      {DOCS_GROUPS.map((group) => {
        const inGroup = pages.filter((p) => p.group === group);
        if (!inGroup.length) return null;
        return (
          <div key={group} className="docs-side__group">
            <p className="docs-side__h">{groupName(lang, group)}</p>
            <ul>
              {inGroup.map((p) => (
                <li key={p.slug}>
                  <a href={docsHref(lang, p.slug)} aria-current={p.slug === current ? "page" : undefined} className={p.kind === "command" ? "docs-side__cmd" : undefined}>
                    {p.kind === "command" ? p.title.replace(/^toolips /, "") : p.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );
}
