// Route names shared by the build (next.config.mjs, scripts/) and the edge middleware, which may not read the disk.

/** The 404 page, under each language (src/app/[lang]/not-found/page.tsx). The middleware sends every unknown URL here. */
export const NOT_FOUND_PAGE = "/not-found";

/** The languages every page is built in. Keep equal to LOCALES in src/lib/i18n.ts; a test checks it. */
export const PAGE_LOCALES = ["en", "id"];
