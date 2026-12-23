// The ONLY way to link from one language to the other.
//
// `/en/x` and `/id/x` are two prerendered pages under the root layout of
// src/app/[lang], which writes <html lang>. A cross-locale link is a full
// document load, so the reader gets the other language's built page whole, with
// its own <html lang> and policy, and the middleware stores the new choice: a
// plain <a>, never next/link. Same-locale links stay <Link>. Guarded by
// src/__tests__/locale-switch-link.test.ts.
import type { AnchorHTMLAttributes } from "react";

import type { Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "hrefLang"> & {
  /** The language to switch TO. */
  locale: Locale;
  /** The current page, prefixed or not. */
  path: string;
};

export function LocaleSwitchLink({ locale, path, children, ...rest }: Props) {
  return (
    <a {...rest} href={localizedPath(locale, path)} hrefLang={locale} data-locale-switch={locale}>
      {children}
    </a>
  );
}
