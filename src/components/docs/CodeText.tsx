// Code as the docs draw it: each chunk whole, a break allowed only where src/lib/docs/code-text.ts allows one.

import { Fragment } from "react";

import { codeLine } from "~/lib/docs/code-text";

export function CodeText({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, l) => (
        <Fragment key={l}>
          {l > 0 ? "\n" : null}
          {codeLine(line).map((part, p) =>
            "space" in part ? (
              <Fragment key={p}>{part.space}</Fragment>
            ) : (
              <Fragment key={p}>
                {part.chunks.map((chunk, c) => (
                  <Fragment key={c}>
                    {c > 0 ? <wbr /> : null}
                    <span className="nw">{chunk}</span>
                  </Fragment>
                ))}
              </Fragment>
            ),
          )}
        </Fragment>
      ))}
    </>
  );
}
