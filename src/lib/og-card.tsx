import { ImageResponse } from "next/og";
import { BRAND_MARK_PATH, BRAND_MARK_VIEWBOX } from "~/components/BrandMark";
import { SITE_HOST } from "~/lib/addresses";
import { dictionaries, type Locale } from "~/lib/i18n";
import { OG_SIZE } from "~/lib/metadata";

/**
 * The social card of one language: the mark, the name and the tagline of the
 * page (dictionaries[lang].meta.card). The mark is the one of the header.
 */
export function OgCard({ lang }: { lang: Locale }) {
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
          <svg viewBox={BRAND_MARK_VIEWBOX} width={130} height={140}>
            <path d={BRAND_MARK_PATH} fill="#1A1A1A" fillRule="evenodd" />
          </svg>
          <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>toolips</div>
        </div>
        <div style={{ fontSize: 52, fontWeight: 700, lineHeight: 1.15, maxWidth: 940 }}>
          {dictionaries[lang].meta.card}
        </div>
        <div style={{ fontSize: 28, color: "#6B6B6B" }}>{SITE_HOST}</div>
      </div>
    </div>
  );
}

export function ogCardResponse(lang: Locale) {
  return new ImageResponse(<OgCard lang={lang} />, { ...OG_SIZE });
}
