import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { dictionaries } from "~/lib/i18n";

// Cloudflare Web Analytics runs on the site (src/lib/csp.ts lets its beacon in), so the privacy
// page says so in the reader's language, with efolusi.com's words, and no longer says the site
// runs no analytics. The page holds server components that a unit test cannot render, so the
// page is read as text and the words come from the dictionaries it renders them from.
const page = readFileSync(fileURLToPath(new URL("../app/privacy/page.tsx", import.meta.url)), "utf8").replace(/\s+/g, " ");

describe("privacy page and visit statistics", () => {
  it("renders the visit statistics item in the reader's language", () => {
    expect(page).toContain('<li lang={locale}> <strong>{t.visitStats.label}</strong> {t.visitStats.body} </li>');
  });

  it("names Cloudflare Web Analytics in English", () => {
    const { label, body } = dictionaries.en.legal.visitStats;
    expect(`${label} ${body}`).toBe(
      "Visit statistics. Cloudflare Web Analytics runs on the site. It reports page views and page load times to Cloudflare and sets no cookie. Legal basis: legitimate interests, to see how the site is used and how fast it loads.",
    );
  });

  it("names Cloudflare Web Analytics in Indonesian", () => {
    const { label, body } = dictionaries.id.legal.visitStats;
    expect(`${label} ${body}`).toBe(
      "Statistik kunjungan. Web Analytics milik Cloudflare berjalan di situs ini. Web Analytics melaporkan kunjungan halaman dan waktu muat halaman kepada Cloudflare dan tidak memasang cookie. Dasar pemrosesan: kepentingan yang sah, untuk melihat cara situs dipakai dan seberapa cepat situs dimuat.",
    );
  });

  it("no longer says the site runs no analytics", () => {
    expect(page).not.toMatch(/nothing to opt out of/i);
    expect(page).not.toMatch(/don&apos;t run analytics/i);
    expect(page).not.toMatch(/Opt out of analytics/);
  });
});
