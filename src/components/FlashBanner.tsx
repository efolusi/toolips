// Flash banner for post-redirect feedback (payment result, account deletion,
// etc.). FASE 4: thin adapter over meridian feedback/Banner — same props as
// before, so callers (Landing, PricingContent, AccountTabs) stay unchanged.
// Banner is a 'use client' module but purely presentational, so it renders
// fine from both server and client trees; the message still clears naturally
// on the next navigation.

import "@efolusi/meridian/components.css";
import type { ReactNode } from "react";
import { Banner } from "@efolusi/meridian";

// No icon: Meridian's Icon sets an inline style, which the security policy
// refuses, and the banner's words say what it is.
const TONE_MAP = {
  success: { tone: "brand" },
  info: { tone: "neutral" },
  error: { tone: "danger" },
} as const;

export function FlashBanner({
  tone = "info",
  children,
}: {
  tone?: "success" | "info" | "error";
  children: ReactNode;
}) {
  const m = TONE_MAP[tone];
  return (
    <div className="tl-banner">
      <Banner tone={m.tone}>
        {children}
      </Banner>
    </div>
  );
}
