import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_HOST } from "~/lib/addresses";
import { dictionaries, type Locale } from "~/lib/i18n";
import { OG_SIZE } from "~/lib/metadata";

/** The logo of the header (public/brand), as the card embeds it. Read when the card is built, at build time. */
function logo(): string {
  return `data:image/png;base64,${readFileSync(join(process.cwd(), "public", "brand", "efolusi-owl-240.png")).toString("base64")}`;
}

/**
 * The social card of one language: the logo and the name of the header, and the heading of the home page
 * (dictionaries[lang].home.card).
 */
export function OgCard({ lang, logoSrc = logo() }: { lang: Locale; logoSrc?: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 12,
        background: "#FAF6EE",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 28,
          padding: "0 80px",
          border: "6px solid #1A1A1A",
          color: "#1A1A1A",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <img src={logoSrc} width={140} height={140} alt="" style={{ borderRadius: 70 }} />
          <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>toolips</div>
        </div>
        <div style={{ fontSize: 52, fontWeight: 700, lineHeight: 1.15, maxWidth: 940 }}>
          {dictionaries[lang].home.card}
        </div>
        <div style={{ fontSize: 28, color: "#6B6B6B" }}>{SITE_HOST}</div>
      </div>
    </div>
  );
}

export function ogCardResponse(lang: Locale) {
  return new ImageResponse(<OgCard lang={lang} />, { ...OG_SIZE });
}
