// Shared site header and footer: the landing page, the legal pages and the 404.
//
// The header's items jump to the sections of the landing page, so every href
// goes through localizedPath(): a reader on /id stays under /id, also from a
// legal page. The language switch lands on THIS page in the other language.

import { MenuDismiss } from "./MenuDismiss";
import Link from "next/link";
import { headers } from "next/headers";
import { Menu } from "lucide-react";
import BrandMark from "~/components/BrandMark";
import { EFOLUSI_ADDRESS } from "~/lib/addresses";
import { CHANGELOG_URL, LICENSE_URL, RELEASES_URL, REPO_URL } from "~/lib/cli";
import { DEFAULT_LOCALE, dictionaries, otherLocale, type Dictionary, type Locale } from "~/lib/i18n";
import { LEGAL_PATHS } from "~/lib/legal/part";
import { localizedPath, PATH_HEADER } from "~/lib/locale-routing";
import { LocaleSwitchLink } from "./LocaleSwitchLink";

export type NavKey = "runs" | "agents" | "roadmap" | "faq";

export function navLinks(t: Dictionary, locale: Locale): { key: NavKey; href: string; label: string }[] {
  return [
    { key: "runs", href: localizedPath(locale, "/#runs"), label: t.nav.runs },
    { key: "agents", href: localizedPath(locale, "/#agents"), label: t.nav.agents },
    { key: "roadmap", href: localizedPath(locale, "/#roadmap"), label: t.nav.roadmap },
    { key: "faq", href: localizedPath(locale, "/#faq"), label: t.nav.faq },
  ];
}

export async function SiteNav({
  locale = DEFAULT_LOCALE,
  notFound = false,
}: {
  locale?: Locale;
  /** Set by the 404 page, whose URL has no counterpart in the other language. */
  notFound?: boolean;
}) {
  const t = dictionaries[locale];
  const LINKS = navLinks(t, locale);
  const other = otherLocale(locale);
  const headerStore = await headers();
  // The language switch lands on THIS page in the other language, not on the
  // other landing page. The middleware supplies the unprefixed path; a 404 has
  // no counterpart, so its switch goes home.
  const here = notFound ? "/" : (headerStore.get(PATH_HEADER) ?? "/");
  const home = localizedPath(locale, "/");
  const install = localizedPath(locale, "/#install");

  // Efolusi flagship header: 1200px container, 64px bar (the hairline is an
  // inset shadow so it sits inside the height), 40px pills, 36px icon buttons
  // (44px at ≤640 for touch). Nav destinations fold into a CSS-only <details>
  // menu at ≤900 so this stays a server component with zero client JS; at
  // ≤640 the GitHub / Install pills move into that menu too.
  return (
    <header className="tl-header">
      <div className="tl-wrap tl-header__row">
        <Link href={home} className="tl-brand" aria-label={t.nav.homeLabel}>
          <BrandMark size={24} />
          <span className="wordmark">
            <span>toolips</span>
            <span className="wordmark-dot" />
          </span>
        </Link>
        <nav className="tl-nav" aria-label={t.nav.menuLabel}>
          {LINKS.map((l) => (
            <Link key={l.key} href={l.href} className="tl-pill tl-pill--sm tl-pill--quiet">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="tl-actions">
          {/* Language switch. A plain link to the same page in the other
              language, not a client-side toggle: the copy has to be in the HTML
              for search engines, and following it writes the `lang` cookie in
              middleware. It must be a full page load, hence LocaleSwitchLink
              and not Link. */}
          <LocaleSwitchLink locale={other} path={here} aria-label={t.nav.otherLanguageAria} className="tl-iconbtn">
            {t.nav.otherLanguage}
          </LocaleSwitchLink>
          <a href={REPO_URL} className="tl-pill tl-pill--sm tl-pill--outline">
            {t.nav.github}
          </a>
          <Link href={install} className="tl-pill tl-pill--sm tl-pill--primary">
            {t.nav.install}
          </Link>
          <MenuDismiss />
          <details className="tl-menu">
            <summary aria-label={t.nav.openMenu} className="tl-iconbtn">
              <Menu size={18} strokeWidth={2} aria-hidden="true" />
            </summary>
            <div className="tl-menu__panel">
              {LINKS.map((l) => (
                <Link key={l.key} href={l.href}>
                  {l.label}
                </Link>
              ))}
              <a href={REPO_URL} className="tl-menu__only-sm">
                {t.nav.github}
              </a>
              <Link href={install} className="tl-menu__only-sm">
                {t.nav.install}
              </Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ locale = DEFAULT_LOCALE }: { locale?: Locale } = {}) {
  const t = dictionaries[locale];
  const links = [
    { label: t.footer.links.source, href: REPO_URL },
    { label: t.footer.links.releases, href: RELEASES_URL },
    { label: t.footer.links.changelog, href: CHANGELOG_URL },
    { label: t.footer.links.license, href: LICENSE_URL },
    { label: t.footer.links.privacy, href: LEGAL_PATHS.privacy[locale] },
    { label: t.footer.links.terms, href: LEGAL_PATHS.terms[locale] },
    { label: t.footer.links.dataDeletion, href: LEGAL_PATHS["data-deletion"][locale] },
  ];
  // One row, not columns: the site has one page and seven links, so a grid of
  // titled columns would hold more headings than links.
  return (
    <footer className="tl-footer">
      <div className="tl-wrap tl-footer__row">
        <div>
          <Link href={localizedPath(locale, "/")} className="tl-brand" aria-label={t.nav.homeLabel}>
            <BrandMark size={20} />
            <span className="wordmark">
              <span>toolips</span>
              <span className="wordmark-dot" />
            </span>
          </Link>
          <p className="tl-footer__tagline">{t.footer.tagline}</p>
        </div>
        <nav aria-label={t.footer.label}>
          <ul className="tl-footer__links">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="tl-wrap tl-footer__legal">
        <span>
          © {new Date().getFullYear()} PT Efolusi Dunia Teknologi. {t.footer.rights}
        </span>
        <span>
          {t.footer.productBy}{" "}
          <a href={EFOLUSI_ADDRESS} target="_blank" rel="noopener noreferrer">
            Efolusi
          </a>
        </span>
      </div>
    </footer>
  );
}
