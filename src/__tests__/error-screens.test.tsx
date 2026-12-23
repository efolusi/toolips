import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import ErrorScreen from "~/app/[lang]/error";
import GlobalError from "~/app/global-error";
import { IconSet } from "~/components/icons/IconSet";
import { dictionaries, LOCALES } from "~/lib/i18n";

// The language the two screens read from the browser is mocked here: it is an input of the
// screens, and src/lib/__tests__/client-locale.test.ts tests how it is found.
const browser = vi.hoisted(() => ({ locale: "en" as "en" | "id" }));
vi.mock("~/lib/client-locale", () => ({ useClientLocale: () => browser.locale }));

const text = (markup: string) => markup.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

const props = (digest?: string) => ({ error: Object.assign(new Error("boom"), { digest }), reset: () => {} });

const SCREENS = {
  "error.tsx": (digest?: string) => renderToStaticMarkup(<IconSet><ErrorScreen {...props(digest)} /></IconSet>),
  "global-error.tsx": (digest?: string) => renderToStaticMarkup(<GlobalError {...props(digest)} />),
};

describe.each(LOCALES)("the error screens in %s", (lang) => {
  const t = dictionaries[lang].error;
  const other = dictionaries[lang === "en" ? "id" : "en"].error;

  it.each(Object.entries(SCREENS))("%s says everything in the reader's language, with the reference of the error", (_name, render) => {
    browser.locale = lang;
    const page = text(render("d1g3st"));
    expect(page).toContain(t.title);
    expect(page).toContain(t.retry);
    expect(page).toContain(t.home);
    expect(page).toContain(t.body.replace("{ref}", " (ref d1g3st)"));
    expect(page).not.toContain("{ref}");
    expect(page).not.toContain(other.title);
    expect(page).not.toContain(other.retry);
  });

  it.each(Object.entries(SCREENS))("%s leaves out the reference when the error has none", (_name, render) => {
    browser.locale = lang;
    const page = text(render());
    expect(page).toContain(t.body.replace("{ref}", ""));
    expect(page).not.toContain("(ref");
  });

  it("global-error.tsx declares the language of the page on <html>", () => {
    browser.locale = lang;
    expect(SCREENS["global-error.tsx"]()).toContain(`<html lang="${dictionaries[lang].htmlLang}"`);
    expect(SCREENS["error.tsx"]()).toContain(`href="/${lang}"`);
  });
});
