"use client";

// Last-resort boundary for errors thrown in the root layout itself. It REPLACES
// the layout (and globals.css), so styles are inline literals, not design tokens.
//
// FASE 4 decision: deliberately NOT migrated to meridian Alert/EmptyState.
// globals.css (which imports @efolusi/meridian/styles.css) is gone in this
// boundary, so ef-* classes and tokens would render completely unstyled. The
// inline-literal markup is the only thing guaranteed to look right here.
import { useEffect } from "react";
import { useClientLocale } from "~/lib/client-locale";
import { fill } from "~/lib/fill";
import { dictionaries } from "~/lib/i18n";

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
  const t = dictionaries[locale].error;

  return (
    <html lang={dictionaries[locale].htmlLang}>
      <body
        style={{
          fontFamily: "-apple-system, system-ui, sans-serif",
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          background: "Canvas",
          color: "CanvasText",
          textAlign: "center",
          padding: 32,
        }}
      >
        <div
          style={{
            fontWeight: 800,
            fontSize: 48,
            letterSpacing: 0,
            textTransform: "uppercase",
            lineHeight: 0.95,
          }}
        >
          {t.title}
        </div>
        <p style={{ color: "GrayText", maxWidth: 440 }}>
          {fill(t.body, { ref: error?.digest ? ` (ref ${error.digest})` : "" })}
        </p>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={reset}
            style={{
              background: "CanvasText",
              color: "Canvas",
              border: 0,
              padding: "12px 20px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {t.retry}
          </button>
          {/* global-error replaces the app router, so a plain full-reload anchor is intentional here (next/link would rely on the router we just lost). */}
          <a
            href="/"
            style={{
              background: "transparent",
              color: "CanvasText",
              border: "1.5px solid CanvasText",
              padding: "12px 20px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            {t.home}
          </a>
        </div>
      </body>
    </html>
  );
}
