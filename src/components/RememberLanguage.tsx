"use client";

// The language a reader opened is remembered by the page itself, not by its answer: a page's answer carries no
// Set-Cookie, so any cache may keep it, and `/` still sends this reader back to the language they read last
// (src/middleware.ts). Meridian's languageCookie writes the cookie of the shared rule: one year, Path=/, SameSite=Lax,
// Secure.

import { languageCookie } from "@efolusi/meridian/lang";
import { useEffect } from "react";
import { LANG_COOKIE, type Locale } from "~/lib/locales";

export function RememberLanguage({ lang }: { lang: Locale }) {
  useEffect(() => {
    document.cookie = languageCookie(lang, { cookie: LANG_COOKIE });
  }, [lang]);
  return null;
}
