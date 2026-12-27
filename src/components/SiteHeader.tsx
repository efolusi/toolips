"use client";

// The header of every page, to the product-site header standard (Meridian notes, 2026-12-26): the logo, four pages,
// the language switch, the theme switch, the GitHub icon and the filled Download button (no Download nav link).
// Below the fold (the one @media (max-width:...) of the header in src/app/site.css) the pages, Download and the three tools
// move into a menu that the menu button opens; opening it moves focus to its first link, Escape closes it and puts the focus
// back on the button. The theme switch stores the reader's choice (src/lib/theme-script.ts reads it).

import { Button } from "@efolusi/meridian/forms/Button.js";
import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { useEffect, useRef, useState } from "react";

import { LocaleSwitchLink } from "~/components/LocaleSwitchLink";
import { ToolipsMark } from "~/components/ToolipsMark";
import { REPO_URL } from "~/lib/addresses";
import type { Dictionary } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { otherLocale, type Locale } from "~/lib/locales";
import { THEME_STORAGE_KEY } from "~/lib/theme-script";

/** The pages of the header nav, in its order, by their path under the language. The Download page is the filled button. */
export const NAV_PAGES = ["", "/pricing", "/compare", "/docs"] as const;
const NAV_KEYS = { "": "home", "/pricing": "pricing", "/compare": "compare", "/docs": "docs" } as const;

/** Whether the header tooltips (language, theme, GitHub) are hidden after an event. Escape hides them (WCAG 1.4.13, focus
 * stays put); they stay hidden when the pointer leaves, until focus leaves the tool or the pointer enters one again. */
export type TipEvent = "escape" | "focus" | "blur" | "pointer-enter" | "pointer-leave";
export function tipHidden(hidden: boolean, event: TipEvent): boolean {
  if (event === "escape") return true;
  if (event === "pointer-leave") return hidden;
  return false;
}

function currentTheme(): "light" | "dark" {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** `words` are the header's words in the page's language, handed down so the site's other words stay out of the script. */
export function SiteHeader({ lang, path, words: t }: { lang: Locale; path: string; words: Dictionary["chrome"] }) {
  const other = otherLocale(lang);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [tipOff, setTipOff] = useState(false);
  const tip = (event: TipEvent) => setTipOff((hidden) => tipHidden(hidden, event));

  // Escape hides the GitHub tooltip wherever focus is, as long as the tooltip may be showing (hover or focus).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTipOff((hidden) => tipHidden(hidden, "escape"));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    // focus() after a key press shows the ring (:focus-visible), after a pointer click it does not: the browser decides.
    panel.current?.querySelector("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menu.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const switchTheme = () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    // Every colour transition would fire at once and smear the switch: turn them off for one frame.
    root.classList.add("no-trans");
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private windows may refuse storage; the switch still holds for this page.
    }
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-trans")));
  };

  const links = NAV_PAGES.map((page) => (
    <a key={page} href={localizedPath(lang, page || "/")} aria-current={page === path || (page !== "" && path.startsWith(`${page}/`)) ? "page" : undefined}>
      {t.nav[NAV_KEYS[page]]}
    </a>
  ));

  // Language, theme and GitHub, each with a name and a tooltip (hover and keyboard focus, Escape hides it). The bar
  // shows them above the fold; the phone menu shows the same three in one row under Download.
  const tipEvents = {
    "data-tip-off": tipOff ? "" : undefined,
    onMouseEnter: () => tip("pointer-enter"),
    onFocus: () => tip("focus"),
    onMouseLeave: () => tip("pointer-leave"),
    onBlur: () => tip("blur"),
  };
  const tools = (
    <>
      {/* On the 404 the switch leads to the other language's home page: its 404 is no page to open. */}
      <LocaleSwitchLink
        locale={other}
        path={localizedPath(lang, path === "/not-found" ? "/" : path || "/")}
        className="lang-btn tip hide-s"
        lang={other}
        aria-label={t.otherName}
        data-tip={t.otherTip}
        {...tipEvents}
      >
        <Icon name="globe" size={20} />
        <span aria-hidden="true">{t.otherShort}</span>
      </LocaleSwitchLink>
      {/* Both pairs are in the markup; CSS on html[data-theme] (set before first paint) shows the one for the theme a click
          switches to, so the first frame is right without waiting for hydration. The hidden pair is display:none, so its
          name leaves the accessibility tree with it; the tooltip reads the matching data attribute. */}
      <button className="icon-btn theme-btn tip hide-s" type="button" data-tip-dark={t.themeDark} data-tip-light={t.themeLight} onClick={switchTheme} {...tipEvents}>
        <span className="to-dark">
          <Icon name="moon" size={20} />
          <span className="sr-only">{t.themeDark}</span>
        </span>
        <span className="to-light">
          <Icon name="sun" size={20} />
          <span className="sr-only">{t.themeLight}</span>
        </span>
      </button>
      {/* The icon alone, in the theme switch's box. */}
      <a className="icon-btn gh-btn tip hide-s" href={REPO_URL} aria-label="GitHub" data-tip="GitHub" {...tipEvents}>
        <Icon name="github" size={20} />
      </a>
    </>
  );

  return (
    <header className="site-header">
      <div className="wrap bar">
        <a className="logo" href={localizedPath(lang, "/")} aria-label={t.home}>
          <ToolipsMark boxed />
          <span>Toolips</span>
        </a>
        <nav className="nav-links" aria-label={t.mainNav}>
          {links}
        </nav>
        <div className="head-actions">
          {tools}
          <Button href={localizedPath(lang, "/download")} size="md" iconLeft="download" className="head-dl hide-s">
            {t.nav.download}
          </Button>
          <button ref={menu} className="menu-btn" type="button" aria-label={open ? t.menuClose : t.menuOpen} aria-expanded={open} aria-controls="mnav" onClick={() => setOpen(!open)}>
            <Icon name={open ? "x" : "menu"} size={20} />
          </button>
        </div>
      </div>
      <div ref={panel} className="mnav" id="mnav" hidden={!open}>
        <div className="wrap">
          <nav aria-label={t.mainNav}>{links}</nav>
          <div className="mnav-actions">
            <Button href={localizedPath(lang, "/download")} size="lg" iconLeft="download" className="head-dl" fullWidth>
              {t.nav.download}
            </Button>
            <div className="mnav-tools">{tools}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
