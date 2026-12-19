// Commands, output and inline code on the landing page.
//
// A command is what a person types, so it breaks only where a person would not
// misread it. Each word is its own `.tl-word`, which cannot break: without that
// a browser may cut `--dry-run` at its hyphen. The spaces stay plain text, so
// copying a command copies it as typed.

import { Fragment } from "react";
import type { Sample } from "~/lib/cli";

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
  if (!word.includes("://")) return <span className="tl-word">{word}</span>;
  return word.split(/(?<=\/)(?!\/)/).map((piece, i) => (
    <Fragment key={i}>
      {i > 0 ? <wbr /> : null}
      <span className="tl-word">{piece}</span>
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
          <code key={i} className="tl-code-inline">
            <Words line={part} />
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** The `$ ` prompt: hidden from screen readers and left out of a copy. */
function Prompt() {
  return (
    <span className="tl-prompt" aria-hidden="true">
      {"$ "}
    </span>
  );
}

/**
 * Command lines to type. Each line is its own block with a hanging indent (the
 * prompt is two characters of the mono face), so a wrapped line starts under
 * the command and never reads as output. The group is named by `label`; a
 * `<pre>` carries no label of its own.
 */
export function Commands({ lines, label }: { lines: readonly string[]; label: string }) {
  return (
    <div className="tl-cmd" role="group" aria-label={label}>
      <pre className="tl-code">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="tl-line">
              <Prompt />
              <Words line={line} />
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/** The spaces a printed line starts with. */
function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

/**
 * Commands with what they printed, as a terminal shows them. A command breaks as
 * in `Commands`; an output line breaks between words too, and a wrapped line of
 * either hangs under its first word, so it cannot be read as a new line (an
 * indented line, such as a JSON key, says its indent in `data-indent`). A word
 * wider than the box (a checksum) scrolls inside it, and the edge with more to
 * see shows it. The box takes focus so a keyboard can scroll it.
 */
export function Runs({ runs, label }: { runs: readonly Sample[]; label: string }) {
  return (
    <div className="tl-run" role="group" aria-label={label}>
      <pre className="tl-run__pre" tabIndex={0}>
        <code>
          {runs.map((run, i) => (
            <Fragment key={i}>
              <span className="tl-run__cmd">
                <Prompt />
                <Words line={run.command} />
              </span>
              <span className={run.exit === 0 ? "tl-run__out" : "tl-run__out tl-run__out--stop"}>
                {run.output.split("\n").map((line, j) => (
                  <span key={j} className="tl-run__ln" data-indent={indentOf(line) || undefined}>
                    <Words line={line} />
                  </span>
                ))}
              </span>
            </Fragment>
          ))}
        </code>
      </pre>
    </div>
  );
}
