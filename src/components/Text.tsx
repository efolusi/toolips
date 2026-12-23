// A sentence of the site: its facts filled in (src/lib/facts.ts), and each `command` in backticks set as code.

import { Fragment } from "react";

import { say } from "~/lib/facts";
import type { Locale } from "~/lib/i18n";

/** The pieces of a sentence: plain text and `code` spans. */
export function rich(lang: Locale, text: string, extra?: Record<string, string | number>) {
  return say(lang, text, extra)
    .split(/`([^`]+)`/)
    .map((piece, i) => (i % 2 === 1 ? <code key={i}>{piece}</code> : <Fragment key={i}>{piece}</Fragment>));
}

export function Text({ lang, text, extra }: { lang: Locale; text: string; extra?: Record<string, string | number> }) {
  return <>{rich(lang, text, extra)}</>;
}
