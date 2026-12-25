// The blocks of a docs page: a sentence with code and links, a command with its copy button, an output without one,
// and a short list. Server components: only the copy button runs in the browser.

import { Fragment } from "react";

import { pieces } from "~/lib/docs/docs";
import type { Block } from "~/lib/docs/guides";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";

import { CodeText } from "./CodeText";
import { CopyButton } from "./CopyButton";

/** The address of a docs page in a language. */
export function docsHref(lang: Locale, slug: string): string {
  return localizedPath(lang, slug ? `/docs/${slug}` : "/docs");
}

export function Prose({ lang, text }: { lang: Locale; text: string }) {
  return (
    <>
      {pieces(text).map((piece, i) =>
        "code" in piece ? (
          <code key={i}>{piece.code}</code>
        ) : "link" in piece ? (
          <a key={i} href={docsHref(lang, piece.slug)}>
            {piece.link}
          </a>
        ) : (
          <Fragment key={i}>{piece.text}</Fragment>
        ),
      )}
    </>
  );
}

/** A command to type. `id` names the block, so a blocked clipboard can select it. */
export function CommandBlock({ lang, command, id }: { lang: Locale; command: string; id: string }) {
  const t = dictionaries[lang].docsPages.code;
  return (
    <div className="docs-cmd">
      <pre tabIndex={0} aria-label={t.command}>
        <code id={id}>
          <CodeText text={command} />
        </code>
      </pre>
      <CopyButton text={command} target={id} labels={{ copy: t.copy, copied: t.copied, failed: t.failed, name: command }} />
    </div>
  );
}

/** What a command printed. No copy button: an output is read, not typed. */
export function OutputBlock({ lang, text }: { lang: Locale; text: string }) {
  return (
    <pre className="docs-out" tabIndex={0} aria-label={dictionaries[lang].docsPages.code.output}>
      <code>
        <CodeText text={text} />
      </code>
    </pre>
  );
}

export function Blocks({ lang, blocks, idPrefix }: { lang: Locale; blocks: readonly Block[]; idPrefix: string }) {
  return (
    <>
      {blocks.map((block, i) => {
        if ("cmd" in block) return <CommandBlock key={i} lang={lang} command={block.cmd} id={`${idPrefix}-cmd-${i}`} />;
        if ("out" in block) return <OutputBlock key={i} lang={lang} text={block.out} />;
        if ("list" in block)
          return (
            <ul key={i} className="docs-list">
              {block.list.map((item, k) => (
                <li key={k}>
                  <Prose lang={lang} text={item} />
                </li>
              ))}
            </ul>
          );
        return (
          <p key={i}>
            <Prose lang={lang} text={block.p} />
          </p>
        );
      })}
    </>
  );
}
