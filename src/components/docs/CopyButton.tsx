"use client";

// The copy button of a command block. It copies the command exactly as given, never a prompt or an output. Where the
// clipboard is blocked it selects the command and says so on screen, so Ctrl or Cmd and C still works. Without a script it is hidden
// (src/app/site.css), and the command stays selectable.

import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { useEffect, useRef, useState } from "react";

import { icon } from "~/components/icons/names";

export function CopyButton({ text, target, labels }: { text: string; target: string; labels: { copy: string; copied: string; failed: string; name: string } }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const settle = (next: "done" | "failed") => {
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1600);
  };
  const selectCommand = () => {
    const el = document.getElementById(target);
    const selection = window.getSelection();
    if (!el || !selection) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
  };
  const copy = () => {
    if (!navigator.clipboard) {
      selectCommand();
      settle("failed");
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => settle("done"),
      () => {
        selectCommand();
        settle("failed");
      },
    );
  };

  return (
    <>
      <button type="button" className="docs-copy" onClick={copy} aria-label={`${labels.copy}: ${labels.name}`}>
        <Icon name={icon(state === "done" ? "check" : "copy")} size={14} />
        <span aria-hidden="true">{state === "done" ? labels.copied : labels.copy}</span>
      </button>
      {/* One live region: a reader hears "Copied"; a blocked clipboard also shows its message, so everyone sees what to do. */}
      <span className={state === "failed" ? "docs-copy__note t-small" : "sr-only"} role="status">
        {state === "done" ? labels.copied : state === "failed" ? labels.failed : ""}
      </span>
    </>
  );
}
