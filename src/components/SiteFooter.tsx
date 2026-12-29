// The footer of every page: the brand line, four columns of links (help and contact among them) and the company line.

import { ToolipsMark } from "~/components/ToolipsMark";
import { CHANGELOG_URL, CONTACT_EMAIL, ISSUES_URL, LICENSE_URL, README_URL, RELEASES_URL, REPO_URL } from "~/lib/addresses";
import { say } from "~/lib/facts";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";

export function SiteFooter({ lang }: { lang: Locale }) {
  const t = dictionaries[lang];
  const f = t.footer;
  const page = (path: string) => localizedPath(lang, path);
  const columns: [string, [string, string][]][] = [
    [f.product, [[page("/"), f.overview], [page("/tools"), f.tools], [page("/pricing"), t.chrome.nav.pricing], [page("/compare"), t.chrome.nav.compare], [page("/download"), t.chrome.nav.download]]],
    [f.docs, [[page("/docs"), f.docsHome], [page("/docs#groups"), f.commands], [page("/docs/error-codes"), f.exitCodes], [README_URL, "README"]]],
    [f.source, [[REPO_URL, f.onGitHub], [RELEASES_URL, f.releases], [CHANGELOG_URL, f.changelog], [LICENSE_URL, f.license], [ISSUES_URL, f.issue], [`mailto:${CONTACT_EMAIL}`, say(lang, f.email)]]],
    [f.legal, [[page("/terms"), f.terms], [page("/privacy"), f.privacy], [page("/data-deletion"), f.deletion]]],
  ];
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand">
            <a className="logo" href={page("/")} aria-label={t.chrome.home}>
              <ToolipsMark />
              <span>Toolips</span>
            </a>
            <p className="t-small">{f.tag}</p>
            <p className="t-small">{f.by}</p>
          </div>
          {columns.map(([head, links]) => (
            <div className="foot-col" key={head}>
              <b>{head}</b>
              {links.map(([href, label]) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="foot-bottom">
          <span className="t-small">{say(lang, f.bottom)}</span>
        </div>
      </div>
    </footer>
  );
}
