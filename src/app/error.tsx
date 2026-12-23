"use client";

// Route-level error boundary: catches uncaught render/server-component throws so
// users get a branded screen (not Next's default) and stacks never reach the client.
//
// The full-page error uses Meridian's composable Empty primitives. An Alert is
// intentionally omitted because this is already the page state; stacking both
// would duplicate the message.
import "@efolusi/meridian/data/EmptyState.css";
import "@efolusi/meridian/forms/Button.css";
import Link from "next/link";
import { useEffect } from "react";
import { useClientLocale } from "~/lib/client-locale";
import { fill } from "~/lib/fill";
import { dictionaries } from "~/lib/i18n";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@efolusi/meridian/data/EmptyState.js";
import { Button } from "@efolusi/meridian/forms/Button.js";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[route-error]", error);
  }, [error]);
  const t = dictionaries[useClientLocale()].error;

  return (
    <main id="main" tabIndex={-1} className="tl-error">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t.title}</EmptyTitle>
          <EmptyDescription>{fill(t.body, { ref: error?.digest ? ` (ref ${error.digest})` : "" })}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="tl-error__actions">
            <Button type="button" onClick={reset} variant="primary">
              {t.retry}
            </Button>
            {/* An anchor with the site's button class. Meridian's Button can render a link
                (`asChild`) since 2.7.0; moving to it changes the look, so it is left for a change of its own. */}
            <Link href="/" className="tlp-btn tlp-btn--secondary tl-error__home">
              {t.home}
            </Link>
          </div>
        </EmptyContent>
      </Empty>
    </main>
  );
}
