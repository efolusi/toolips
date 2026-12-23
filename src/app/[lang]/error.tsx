"use client";

// The error screen of a page that failed while rendering: the reader gets the site's screen, never Next's default,
// and never a stack. It uses Meridian's Empty parts; an Alert would say the same twice on a screen that is the error.

import "@efolusi/meridian/data/EmptyState.css";

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@efolusi/meridian/data/EmptyState.js";
import { Button } from "@efolusi/meridian/forms/Button.js";
import { useEffect } from "react";

import { useClientLocale } from "~/lib/client-locale";
import { ERROR_WORDS } from "~/lib/error-words";
import { fill } from "~/lib/fill";
import { localizedPath } from "~/lib/locale-routing";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[route-error]", error);
  }, [error]);
  const lang = useClientLocale();
  return (
    <main id="main" tabIndex={-1} className="tl-error">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{ERROR_WORDS.title[lang]}</EmptyTitle>
          <EmptyDescription>{fill(ERROR_WORDS.body[lang], { ref: error?.digest ? ` (ref ${error.digest})` : "" })}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="tl-error__actions">
            <Button type="button" onClick={reset} shape="pill">
              {ERROR_WORDS.retry[lang]}
            </Button>
            <Button href={localizedPath(lang, "/")} shape="pill" variant="secondary">
              {ERROR_WORDS.home[lang]}
            </Button>
          </div>
        </EmptyContent>
      </Empty>
    </main>
  );
}
