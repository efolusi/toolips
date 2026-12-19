// Commands and inline code on the landing page.
//
// A command is what a person types, so a line breaks only at a space. Each word
// is its own `.lp-word`, which cannot break: without that a browser may cut
// `--dry-run` at its hyphen and a person who retypes it from a phone cannot see
// where a flag ends. A word wider than its box scrolls inside the box and never
// widens the page. The spaces stay plain text, so copying a command copies it
// as typed.

import { Fragment } from "react";

export function Words({ line }: { line: string }) {
  return line.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 ? " " : null}
      <Word word={word} />
    </Fragment>
  ));
}

/**
 * One word. An address may break after each slash (but not inside `//`): it is
 * the one word in a command that is wider than a phone, and cut at a slash it
 * still reads as an address. A <wbr> adds no character, so a copy is as typed.
 */
function Word({ word }: { word: string }) {
  if (!word.includes("://")) return <span className="lp-word">{word}</span>;
  return word.split(/(?<=\/)(?!\/)/).map((piece, i) => (
    <Fragment key={i}>
      {i > 0 ? <wbr /> : null}
      <span className="lp-word">{piece}</span>
    </Fragment>
  ));
}

/** Text with `backticks` rendered as inline code. A backtick is never left on the page. */
export function Inline({ text }: { text: string }) {
  const parts = text.split("`");
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <code key={i} className="lp-code-inline">
            <Words line={part} />
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * One block of command lines. Each line is its own block with a hanging indent
 * (the prompt is `$ `, two characters of the mono face), so a wrapped line
 * starts under the command and not under the prompt. The prompt is hidden from
 * screen readers and is not selected when a command is copied. The group is
 * named by `label`; a `<pre>` carries no label of its own.
 */
export function Commands({ lines, label }: { lines: readonly string[]; label: string }) {
  return (
    <div className="lp-cmd" role="group" aria-label={label}>
      <pre className="lp-code">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="lp-line">
              <span className="lp-prompt" aria-hidden="true">
                {"$ "}
              </span>
              <Words line={line} />
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
