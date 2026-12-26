"use client";

// The header of every page: the logo, five pages, the language switch, the theme switch, the GitHub icon and
// the filled Download button (the Download page has no nav link of its own).
// Below 1024 px the pages, GitHub and Download move into a menu that the menu button opens; Escape closes it and puts
// the focus back on the button. The theme switch stores the reader's choice (src/lib/theme-script.ts reads it).

import { Button } from "@efolusi/meridian/forms/Button.js";
import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { useEffect, useRef, useState } from "react";

import { icon } from "~/components/icons/names";
import { LocaleSwitchLink } from "~/components/LocaleSwitchLink";
import { ToolipsMark } from "~/components/ToolipsMark";
import { REPO_URL } from "~/lib/addresses";
import type { Dictionary } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { otherLocale, type Locale } from "~/lib/locales";
import { THEME_STORAGE_KEY } from "~/lib/theme-script";

/** The pages of the header nav, in its order, by their path under the language. The Download page is the filled button. */
export const NAV_PAGES = ["", "/tools", "/pricing", "/compare", "/docs"] as const;
const NAV_KEYS = { "": "home", "/tools": "tools", "/pricing": "pricing", "/compare": "compare", "/docs": "docs" } as const;

/** Whether the GitHub tooltip is hidden after an event. Escape hides it (WCAG 1.4.13, focus stays put); it stays hidden
 * when the pointer leaves, until focus leaves the icon or the pointer enters it again. */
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
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const menu = useRef<HTMLButtonElement>(null);
  const [tipOff, setTipOff] = useState(false);
  const tip = (event: TipEvent) => setTipOff((hidden) => tipHidden(hidden, event));

  useEffect(() => setTheme(currentTheme()), []);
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
    setTheme(next);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-trans")));
  };

  const links = NAV_PAGES.map((page) => (
    <a key={page} href={localizedPath(lang, page || "/")} aria-current={page === path || (page !== "" && path.startsWith(`${page}/`)) ? "page" : undefined}>
      {t.nav[NAV_KEYS[page]]}
    </a>
  ));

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
          {/* On the 404 the switch leads to the other language's home page: its 404 is no page to open. */}
          <LocaleSwitchLink locale={other} path={localizedPath(lang, path === "/not-found" ? "/" : path || "/")} className="lang-btn" lang={other}>
            <Icon name={icon("languages")} size={20} />
            <span>{t.otherShort}</span>
            <span className="sr-only">: {t.otherName}</span>
          </LocaleSwitchLink>
          <button className="icon-btn theme-btn" type="button" aria-label={theme === "dark" ? t.themeLight : t.themeDark} onClick={switchTheme}>
            <Icon name="moon" size={20} className="moon" />
            <Icon name="sun" size={20} className="sun" />
          </button>
          {/* The icon alone, in the theme switch's box; its name and a tooltip (hover and keyboard focus) say GitHub. */}
          <a
            className="icon-btn gh-btn hide-s"
            href={REPO_URL}
            aria-label="GitHub"
            data-tip="GitHub"
            data-tip-off={tipOff ? "" : undefined}
            onMouseEnter={() => tip("pointer-enter")}
            onFocus={() => tip("focus")}
            onMouseLeave={() => tip("pointer-leave")}
            onBlur={() => tip("blur")}
          >
            <Icon name="github" size={20} />
          </a>
          <Button href={localizedPath(lang, "/download")} shape="pill" size="md" iconLeft="download" className="hide-s">
            {t.nav.download}
          </Button>
          <button ref={menu} className="menu-btn" type="button" aria-label={t.menu} aria-expanded={open} aria-controls="mnav" onClick={() => setOpen(!open)}>
            <Icon name="menu" size={20} />
          </button>
        </div>
      </div>
      <div className="mnav" id="mnav" hidden={!open}>
        <div className="wrap">
          <nav aria-label={t.mainNav}>{links}</nav>
          <div className="mnav-actions">
            <Button href={localizedPath(lang, "/download")} shape="pill" size="lg" iconLeft="download" fullWidth>
              {t.nav.download}
            </Button>
            <Button href={REPO_URL} variant="secondary" shape="pill" size="lg" iconLeft="github" fullWidth>
              GitHub
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
