// One legal page: the base text every Efolusi product shares and the Toolips
// part, joined in lib/legal/pages.ts, between the site's header and footer.
// A server component; the page has no state and no script of its own.

import { Fragment } from "react";
import { SiteFooter, SiteNav } from "~/components/SiteNav";
import type { Locale } from "~/lib/i18n";
import { parseInline } from "~/lib/legal/base/legal-inline.js";
import type { LegalBlock, LegalPage } from "~/lib/legal/part";
import { LEGAL_DOCS } from "~/lib/legal/pages";

/** Text with `code` spans: the Toolips part names commands and folders that way. */
function Text({ text }: { text: string }) {
  return text.split(/`([^`]+)`/).map((piece, i) => (i % 2 === 1 ? <code key={i}>{piece}</code> : <Fragment key={i}>{piece}</Fragment>));
}

function Inline({ text, lang }: { text: string; lang: Locale }) {
  return parseInline(text, lang).map((part, i) => {
    if (part.type === "strong") return <strong key={i}>{part.text}</strong>;
    if (part.type === "link") return <a key={i} href={part.href}>{part.text}</a>;
    return <Text key={i} text={part.text} />;
  });
}

function Block({ block, lang }: { block: LegalBlock; lang: Locale }) {
  if (typeof block === "string") {
    return (
      <p>
        <Inline text={block} lang={lang} />
      </p>
    );
  }
  if ("h3" in block) {
    return (
      <h3 id={block.id}>
        <Inline text={block.h3} lang={lang} />
      </h3>
    );
  }
  if ("table" in block) {
    return (
      <div className="tl-legal__table">
        <table>
          <thead>
            <tr>
              {block.table.head.map((cell) => (
                <th key={cell} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.table.rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) => (
                  <td key={i}>
                    <Inline text={cell} lang={lang} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <ul>
      {block.ul.map((item) => (
        <li key={item}>
          <Inline text={item} lang={lang} />
        </li>
      ))}
    </ul>
  );
}

export async function LegalDocument({ page, lang }: { page: LegalPage; lang: Locale }) {
  const doc = LEGAL_DOCS[page][lang];
  return (
    <div className="tl-page tl-page--tall">
      <SiteNav locale={lang} />
      <main id="main" tabIndex={-1}>
        <article className="tl-legal">
          <h1 className="tl-legal__title">{doc.title}</h1>
          <p className="tl-legal__lead">{doc.metaLine}</p>

          <div className="blog-prose tl-legal__body">
            {doc.intro.map((block, i) => (
              <Block key={i} block={block} lang={lang} />
            ))}

            <nav aria-label={doc.contentsHead} className="tl-legal__contents">
              <p className="tl-legal__contents-head">{doc.contentsHead}</p>
              <ol>
                {doc.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.head}</a>
                  </li>
                ))}
              </ol>
            </nav>

            {doc.sections.map((section) => (
              <section key={section.id} aria-labelledby={section.id}>
                <h2 id={section.id}>{section.head}</h2>
                {section.blocks.map((block, i) => (
                  <Block key={i} block={block} lang={lang} />
                ))}
              </section>
            ))}
          </div>
        </article>
      </main>
      <SiteFooter locale={lang} />
    </div>
  );
}
