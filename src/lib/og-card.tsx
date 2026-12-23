import { ImageResponse } from "next/og";
import { BOX, TOOLIPS_MARK_PATH } from "~/components/ToolipsMark";
import { SITE_HOST } from "~/lib/addresses";
import { dictionaries, type Locale } from "~/lib/i18n";
import { OG_SIZE } from "~/lib/metadata";

/** The light box of src/brand/forms.json: toolips teal and the light ink (Meridian's --terminal-cyan and --sand-25). */
const TEAL = "#0A7686";
const INK = "#FCFBF9";

/**
 * The social card of one language: the boxed toolips mark and the name, as the header shows them, and the heading of
 * the home page (dictionaries[lang].home.card). A picture drawn by the card itself: nothing is read from disk.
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
          <svg viewBox="0 0 64 64" width={140} height={140}>
            <rect width="64" height="64" rx={BOX.radius} fill={TEAL} />
            <path transform={`translate(${BOX.offset} ${BOX.offset}) scale(${BOX.scale})`} d={TOOLIPS_MARK_PATH} fill={INK} />
          </svg>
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
