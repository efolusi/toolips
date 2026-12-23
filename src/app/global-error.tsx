"use client";

// Last-resort boundary for errors thrown in the root layout itself. It REPLACES
// the layout (and globals.css), so it brings its own small stylesheet with
// system colours, not design tokens: ef-* classes and tokens would render
// unstyled here. No inline style: the security policy allows none.
import "./global-error.css";
import { useEffect } from "react";
import { useClientLocale } from "~/lib/client-locale";
import { fill } from "~/lib/fill";
import { ERROR_WORDS } from "~/lib/error-words";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);
  // The layout is gone, so the language comes from the address and the stored choice (src/lib/client-locale.ts).
  const locale = useClientLocale();

  return (
    <html lang={locale}>
      <body className="ge-body">
        <div className="ge-title">{ERROR_WORDS.title[locale]}</div>
        <p>{fill(ERROR_WORDS.body[locale], { ref: error?.digest ? ` (ref ${error.digest})` : "" })}</p>
        <div className="ge-actions">
          <button type="button" onClick={reset} className="ge-btn ge-btn--primary">
            {ERROR_WORDS.retry[locale]}
          </button>
          {/* global-error replaces the app router, so a plain full-reload anchor is intentional here (next/link would rely on the router we just lost). */}
          <a href="/" className="ge-btn ge-btn--secondary">
            {ERROR_WORDS.home[locale]}
          </a>
        </div>
      </body>
    </html>
  );
}
