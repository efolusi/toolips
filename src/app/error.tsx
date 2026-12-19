"use client";

// Route-level error boundary: catches uncaught render/server-component throws so
// users get a branded screen (not Next's default) and stacks never reach the client.
//
// The full-page error uses Meridian's composable Empty primitives. An Alert is
// intentionally omitted because this is already the page state; stacking both
// would duplicate the message.
import Link from "next/link";
import { useEffect } from "react";
import { useClientLocale } from "~/lib/client-locale";
import { fill } from "~/lib/fill";
import { dictionaries } from "~/lib/i18n";
import {
  Button,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Icon,
} from "@efolusi/meridian";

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
    <main
      id="main"
      tabIndex={-1}
      style={{
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 32,
      }}
    >
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Icon name="triangle-alert" />
          </EmptyMedia>
          <EmptyTitle>{t.title}</EmptyTitle>
          <EmptyDescription>{fill(t.body, { ref: error?.digest ? ` (ref ${error.digest})` : "" })}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div style={{ display: "flex", gap: 10 }}>
            <Button type="button" onClick={reset} variant="primary">
              {t.retry}
            </Button>
            {/* Anchor stays an anchor: meridian Button has no href (established FASE 1-3 pattern). */}
            <Link
              href="/"
              className="tlp-btn tlp-btn--secondary"
              style={{ textDecoration: "none" }}
            >
              {t.home}
            </Link>
          </div>
        </EmptyContent>
      </Empty>
    </main>
  );
}
