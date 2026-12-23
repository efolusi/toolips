// One legal page: the base text every Efolusi product shares and the toolips part, joined in src/lib/legal/pages.ts,
// in the site's frame. The text is the shared base as it is; only the frame around it is the site's.

import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { Section } from "@efolusi/meridian/marketing/Section.js";
import { Fragment } from "react";

import { icon } from "~/components/icons/names";
import { LegalToc } from "~/components/LegalToc";
import { Page } from "~/components/Page";
import type { Locale } from "~/lib/i18n";
import { parseInline } from "~/lib/legal/base/legal-inline.js";
import { LEGAL_DOCS } from "~/lib/legal/pages";
import { LEGAL_ROUTES, type LegalBlock, type LegalPage } from "~/lib/legal/part";

/** Text with `code` spans: the toolips part names commands and folders that way. */
function Code({ text }: { text: string }) {
  return text.split(/`([^`]+)`/).map((piece, i) => (i % 2 === 1 ? <code key={i}>{piece}</code> : <Fragment key={i}>{piece}</Fragment>));
}

function Inline({ text, lang }: { text: string; lang: Locale }) {
  return parseInline(text, lang).map((part: { type: string; text: string; href?: string }, i: number) => {
    if (part.type === "strong") return <strong key={i}>{part.text}</strong>;
    if (part.type === "link") return <a key={i} href={part.href}>{part.text}</a>;
    return <Code key={i} text={part.text} />;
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
      <div className="legal-table">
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

export function LegalDocument({ page, lang }: { page: LegalPage; lang: Locale }) {
  const doc = LEGAL_DOCS[page][lang];
  return (
    <Page lang={lang} path={LEGAL_ROUTES[page]}>
      <Section tone="band" className="legal-band">
        <div className="legal-top">
          <h1 className="legal-h1">{doc.title}</h1>
          <p className="t-small legal-lead">
            <Icon name={icon("scroll-text")} size={16} />
            {doc.metaLine}
          </p>
        </div>
      </Section>
      <section className="legal-body">
        <div className="wrap legal">
          <LegalToc head={doc.contentsHead} sections={doc.sections.map((s) => ({ id: s.id, head: s.head }))} />
          <article className="prose">
            {doc.intro.map((block, i) => (
              <Block key={i} block={block} lang={lang} />
            ))}
            {doc.sections.map((section) => (
              <section key={section.id} aria-labelledby={section.id}>
                <h2 id={section.id}>{section.head}</h2>
                {section.blocks.map((block, i) => (
                  <Block key={i} block={block} lang={lang} />
                ))}
              </section>
            ))}
          </article>
        </div>
      </section>
    </Page>
  );
}
