// The toolips mark in toolips teal, drawn inline so its colours follow the page's theme. The logo files of
// efolusi/efolusi brand/logos (copied byte for byte into src/brand/; src/__tests__/brand-files.test.ts holds this
// drawing to them) give it two forms:
// - with the box (toolips-box-*.svg): a teal square, corners 24 % of its side, the mark in it at 70 % in the page's
//   light ink; the header and the share picture (src/lib/og-card.tsx) show it, and the tab icon is the file itself;
// - without the box (toolips-*.svg): the mark alone in teal; the footer shows it.
// The colours are Meridian's tokens of forms.json: --terminal-cyan for the teal in each theme, --tl-logo-ink for the
// ink (src/app/site.css).

/** The path of the mark on its 64 by 64 artboard (src/brand/toolips-light.svg). */
export const TOOLIPS_MARK_PATH =
  "M36.5 58.15L53.53 48.32C55.08 47.43 56.03 45.77 56.03 43.99L56.03 22.01C56.03 20.23 55.08 18.57 53.53 17.68L34.5 6.69C32.95 5.8 31.05 5.8 29.5 6.69L10.47 17.68C8.92 18.57 7.97 20.23 7.97 22.01L7.97 43.99C7.97 45.77 8.92 47.43 10.47 48.32L27.5 58.15L27.5 43.2C21.92 41.14 18.45 35.55 19.07 29.64C19.7 23.72 24.26 18.98 30.15 18.13L27.63 26.01C26.81 28.59 28.23 31.35 30.81 32.17C33.39 32.99 36.15 31.57 36.97 28.99L39.68 20.51C43.54 23.33 45.54 28.06 44.87 32.8C44.21 37.54 40.99 41.54 36.5 43.2L36.5 58.15Z";

/** The box of src/brand/forms.json: the artboard's side with corners of 24 %, and the mark scaled to 70 % in its middle. */
export const BOX = { radius: 64 * 0.24, scale: 0.7, offset: (64 * (1 - 0.7)) / 2 } as const;

export function ToolipsMark({ boxed = false, size = 32 }: { boxed?: boolean; size?: number }) {
  return (
    <svg className={boxed ? "tl-logo tl-logo--boxed" : "tl-logo"} viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      {boxed ? (
        <>
          <rect className="tl-logo__box" width="64" height="64" rx={BOX.radius} />
          <path className="tl-logo__ink" transform={`translate(${BOX.offset} ${BOX.offset}) scale(${BOX.scale})`} d={TOOLIPS_MARK_PATH} />
        </>
      ) : (
        <path className="tl-logo__mark" d={TOOLIPS_MARK_PATH} />
      )}
    </svg>
  );
}
