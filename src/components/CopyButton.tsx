"use client";

// A button that copies one command line. The result is spoken through a
// polite status region that is in the page from the first render, so a screen
// reader announces it without focus moving. No inline handler: React attaches
// the click listener from the page's own script.

import { useState } from "react";

type Clipboard = { writeText(text: string): Promise<void> } | undefined;

/** Copy `text`, and say whether it worked. A missing or refusing clipboard is a failure, never a throw. */
export async function copyText(text: string, clipboard: Clipboard): Promise<"copied" | "failed"> {
  if (!clipboard) return "failed";
  try {
    await clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

export function CopyButton({
  text,
  label,
  copied,
  failed,
}: {
  text: string;
  /** The button's visible name, such as "Copy". */
  label: string;
  /** Spoken and shown after a copy. */
  copied: string;
  /** Spoken and shown when the browser refused. */
  failed: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const message = state === "copied" ? copied : state === "failed" ? failed : "";
  return (
    <div className="tl-copy">
      <button
        type="button"
        className="tl-copy__btn"
        onClick={async () => setState(await copyText(text, globalThis.navigator?.clipboard))}
      >
        {label}
      </button>
      <span className="tl-copy__status" role="status" aria-live="polite">
        {message}
      </span>
    </div>
  );
}
