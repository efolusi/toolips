// The 404 page, in the reader's language.
//
// A server component: the locale comes from the middleware, so /id/zzz is an
// Indonesian 404 and /zzz follows the stored choice, then the country. Reading
// headers() here is safe because SiteNav already does, so this route renders
// per-request rather than from a prerender.

import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav, SiteFooter } from "~/components/SiteNav";
import { dictionaries } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { requestLocale } from "~/lib/request-locale";
import { fill } from "~/lib/fill";

// The title follows the request locale like the body does; a static `metadata`
// export would leave /id/zzz with an English tab title.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  const { metaTitle, description } = dictionaries[locale].notFound;
  return { title: { absolute: metaTitle }, description, robots: { index: false } };
}

export default async function NotFound() {
  const locale = await requestLocale();
  const t = dictionaries[locale].notFound;
  return (
    <div className="tl-page tl-page--fill">
      <SiteNav locale={locale} notFound />
      <main id="main" tabIndex={-1} className="tl-404">
        <div className="tl-wrap">
          <p className="tl-404__code">{fill(t.eyebrow, { code: 404 })}</p>
          <h1 className="tl-h1">{t.title}</h1>
          <p className="tl-hero__lead">{t.lead}</p>
          <div className="tl-404__actions">
            <Link href={localizedPath(locale, "/")} className="tl-pill tl-pill--primary">
              {t.backHome}
            </Link>
            <Link href={localizedPath(locale, "/#install")} className="tl-pill tl-pill--outline">
              {t.install}
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
