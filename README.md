<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/brand/toolips-dark.svg">
  <img src="src/brand/toolips-light.svg" alt="Toolips" width="64" height="64">
</picture>

# Toolips site

The website of Toolips, live at [toolips.efolusi.com](https://toolips.efolusi.com), in English and Indonesian: the product page of the open-source command line
[`toolips`](https://github.com/sgnd/toolips), its catalog of tools, pricing, a comparison with online converters, the
docs, the download page, the terms of service, the privacy notice and data deletion. It is a Next.js site built with
OpenNext and served by the Cloudflare Worker `toolips` (`wrangler.jsonc`), composed with the parts of the Meridian
design system (`@efolusi/meridian`).

Every page is prerendered at build time, in both languages, and served as built. What the command line does today is
shown with real output of the released command line; a part not built yet carries "Coming soon" / "Segera hadir" and
names no price or date. `src/__tests__/production-words.test.tsx` keeps every roadmap word but that one off every page.

- `src/app/[lang]/`: the pages, once per language (`/en/...`, `/id/...`). `/` has no page: the middleware sends it to the
  reader's language. A path without a language (`/tools`) shows that page in the reader's language.
- `src/middleware.ts`: the language of a request, the 404 of a missing page, and the Content-Security-Policy of the page.
- `src/lib/words.ts`: every sentence, the English beside the Indonesian; `src/lib/i18n.ts` picks one side per language.
  A count, the version or a list in a sentence is a token that `src/lib/facts.ts` fills from the release.
- `src/lib/catalog.json`: the catalog of tools by kind of file. Its available tools are exactly the commands of the
  release (`src/lib/__tests__/catalog.test.ts`).
- `src/lib/cli.ts`: the commands and runs the site shows, the install lines, and the release it was checked against.
- `src/lib/cli-fixtures/`: `toolips schema`, `toolips --help`, the README and `samples.json` (the output of the runs the
  site shows) of that release, with `public/samples/toolips-qr.png`, the QR code one of those runs wrote, and
  `network-runs.json`: dated runs of network and web commands for their docs pages, made by `scripts/network-runs.mjs`.
- `scripts/recorded-runs.mjs`: runs the commands that need ffmpeg, LibreOffice or a local network once, for their docs
  pages. Only the workflow `Recorded runs` runs it: a person starts it by hand in Actions, on `main`. It fetches the
  release `src/lib/cli.ts` names, takes the engines from Ubuntu's packages, makes a closed test network inside the
  runner and keeps `recorded-runs.json` as an artifact. `network ip list` needs a person's yes, so it runs only when
  the person who starts the workflow ticks `sweep`.
- `src/lib/structured-data.ts`: the JSON-LD of every page, in the shape every Efolusi site shares. The home page names
  the site (published by the company) and the command line (made and published by its holder); every other page a
  breadcrumb; the 404 none. `pnpm build` checks with `scripts/json-ld.mjs` that every page carries one valid block. It
  is a data block the browser never runs, so the CSP does not name it.
- `src/app/llms.txt/route.ts`: `/llms.txt`, Toolips in plain text for AI tools (`src/lib/llms-text.ts`): what it is,
  the tools of the release by kind, the install lines, every docs page and the links.
- `src/lib/docs/`: the docs under `/docs/`. `guides.ts` holds the guides, written by hand in both languages;
  `reference.json` holds every command, flag and error code of the release, written by `scripts/docs-gen.mjs`;
  `reference-id.json` the Indonesian of each command and flag text. `slugs.mjs` lists every docs page for the routes
  (`src/app/[lang]/docs/[slug]`), the build checks and the middleware. A docs page carries a breadcrumb and a
  TechArticle in its JSON-LD, and is in the sitemap and `/llms.txt`. `src/__tests__/docs.test.tsx` checks them.
- Indonesian uses the words its readers say, one per thing: file, folder, browser, backup, restore, offline, database,
  plugin, invoice. `src/__tests__/production-words.test.tsx` keeps the formal words for them off every Indonesian page.
- `src/lib/art.json`: the isometric pictures, drawn by `scripts/art/art.mjs` (`node scripts/art/art.mjs`).
- `src/brand/`: the Toolips logo files of efolusi/efolusi `brand/logos` at commit 2c55a3e, byte for byte: the bare
  mark and the boxed mark, light and dark, and `forms.json` with their colours and box. The tab icons
  (`src/app/icon.svg`, `favicon.ico`, `apple-icon.png`) and the manifest icons (`public/icon-*.png`) are its favicon
  set. The header, the footer and the share picture draw the mark inline, so it follows the theme;
  `src/__tests__/brand-files.test.ts` pins every copy by SHA-256 and holds the drawing to the files.
- `public/fonts/`: the three faces, cuts of Meridian's Bricolage Grotesque (headings, 41 KB), JetBrains Mono (commands,
  26 KB) and Figtree (body, 13 KB) with the characters and weights the pages use, each served beside its licence
  (`OFL-*.txt`, at `/fonts/`); next/font serves the faces themselves. Cut again with `node scripts/font/subset.mjs`
  (needs `hb-subset` from HarfBuzz) after a Meridian release changes a face; `src/__tests__/site-faces.test.ts` fails
  when a page needs a character a cut lacks.
- `src/lib/legal/`: the legal pages: the base text every Efolusi product shares, copied unchanged into
  `src/lib/legal/base/` from efolusi/efolusi at one commit, with the Toolips part (`part-en.ts`, `part-id.ts`) joined in
  by `pages.ts`.

## Security policy

Each page is prerendered, so no per-request nonce can reach its HTML. Its CSP allows each inline script by its sha256
instead: after `opennextjs-cloudflare build`, `scripts/csp-hashes.mjs` reads every prerendered page and writes the map
of page to hashes into the built middleware (`src/lib/script-hashes.js` holds the placeholder). It stops the deploy when
a page was not prerendered or still carries a nonce. Scripts are never allowed by `'unsafe-inline'`. Cloudflare Web
Analytics stays allowed: `static.cloudflareinsights.com` in `script-src`, `cloudflareinsights.com` in `connect-src`.
`pnpm build` also checks, with `scripts/prerendered.mjs`, that the build made every page static, and with
`scripts/json-ld.mjs` that every page carries its structured data.

## Develop

Node 26.13.1 and pnpm 11.24.0 (`npm install -g pnpm@11.24.0`).

```bash
pnpm install
pnpm dev        # http://localhost:3100
pnpm test
pnpm preview    # builds with OpenNext, writes the CSP hashes and serves it with wrangler, the way Cloudflare runs it
```

### Walk the built site in a browser

The walk checks what unit tests cannot see: the header tools, the theme in the first painted frame, the header fold
against its CSS breakpoint, no sideways scroll on every top page at 320, 390, 430 and 1440 px, heading edges, chip
gaps, table dividers, look details and joining lines. CI runs it in the job `browser-checks`.

```bash
pnpm exec opennextjs-cloudflare build && node scripts/csp-hashes.mjs   # build as the deploy does
pnpm walk                                                              # preview on 127.0.0.1:8787, then every check
```

It needs Google Chrome or Chromium (`CHROME_PATH` picks one). Each check is a file in `scripts/walk/` that exits 1 on a
fault; `pnpm walk` writes one log per check and light and dark pictures to `walk-results/`, and exits 1 when any
check fails. `pnpm walk --base <url>` walks a site that already runs, and `pnpm walk --only <check>` runs one check.

The accessibility check is not part of `pnpm walk`, because it is long. It runs axe-core's WCAG A and AA rules on every
page of `sitemap.xml` and on the 404 page, in light and dark, at 390 and 1280 px, and fails on a serious or critical
violation, a page it cannot read and a page missing from either list. CI runs it in the job `accessibility`, one part
per theme and width:

```bash
WALK_THEME=dark WALK_WIDTH=390 pnpm walk --only accessibility-check   # one part; without the two names, all four
```

## Moving the site to a newer release of the command line

The site names one release (`CHECKED_RELEASE` and `CHECKED_COMMIT` in `src/lib/cli.ts`). To move it:

1. Read the README, the CHANGELOG and `toolips --help` of the new release, and change the site where they differ:
   the catalog, the words, the runs.
2. Unpack the release for your system into a folder and run `node scripts/cli-fixtures.mjs <folder>` to rewrite
   `src/lib/cli-fixtures/` and the QR code. It runs the site's commands (`RUNS` in that script) at a terminal through
   Python's `pty` module, on made-up files in a temporary folder.
   Make the two dated runs of the home page again with that release: `PDF_SHOW` (`liveSamples(<folder>).raw.show`) and
   the run `tls` in `src/lib/cli.ts`, each with its day. A test fails on a day before the release.
3. Rewrite the docs reference from the release tag: `node scripts/docs-gen.mjs <tag> <toolips checkout>`. It builds
   the command line at the tag into a temporary folder with the `go` on PATH, reads `toolips schema`, `toolips list`
   and `internal/out/codes.go` (`schema` does not carry the error codes), and writes `src/lib/docs/reference.json`.
   Give a new command or flag text its Indonesian in `src/lib/docs/reference-id.json`; a test names what is missing.
4. Record the network and web runs again with the new binary: `node scripts/network-runs.mjs <folder>/toolips`. It
   asks only the site host and example.com, and writes `src/lib/cli-fixtures/network-runs.json` with the release and
   the UTC day of each run. A run that fails keeps its last good run, of an older release; its page names that
   release and day, so a target that is down does not block the move. Run it again later for that command.
5. Run `TOOLIPS_CLI_DIR=<folder> pnpm test`. With that variable the tests also read the release itself.
6. Change the tag, the commit and the checksum of `toolips_linux_amd64.tar.gz` in the step "Fetch the released command
   line" of `.github/workflows/ci.yml`.

The install line installs the latest release, so the workflow `CI` also fails when the latest release of
`sgnd/toolips` is not `CHECKED_RELEASE` (`src/lib/__tests__/release-is-latest.test.ts`). The workflow
`Release drift` runs that one test once a day, and by hand. In GitHub Actions the workflow
`CI` fails without `TOOLIPS_CLI_DIR`. The `Deploy` workflow also runs `pnpm test`, has no copy of the release, and skips
those tests.

## Deploy

`.github/workflows/deploy.yml` deploys from a `v*` tag on `main`, with the `CLOUDFLARE_API_TOKEN` secret and the
`CLOUDFLARE_ACCOUNT_ID` variable of the `production` environment. Every change reaches `main` through a pull request.

- A deploy never goes backwards. Before it builds, the workflow reads the release the live site names in `GET /healthz`
  and runs `scripts/check-deploy.sh`: a tag older than that release is refused, and so is a deploy when the live
  release cannot be read. To put an older release live on purpose, start the workflow by hand on that tag with
  `rollback` ticked; the run says that it rolls back.
- Every page names the commit of its build in `<meta name="release" content="<commit>">`, the release `/healthz`
  names. After the deploy, `scripts/check-live-pages.mjs` reads every page of the sitemap for about three minutes;
  the run fails when a page in the last rounds does not answer 200 or names another release.
- A page at its own address (`/en/...`, `/id/...`) leaves with `Cache-Control: public, max-age=0, must-revalidate`,
  like the sitemap and `robots.txt`: a cache may keep it but asks again on every use. An answer that sets the language
  cookie, and a page under an address without a language, leave with `private, no-store`. The files under
  `/_next/static/` keep a year (`public/_headers`).

## Report a security problem

Do not open a public issue. See [SECURITY.md](SECURITY.md).

## License

[`LICENSE`](LICENSE), held by PT Efolusi Dunia Teknologi. The files `src/lib/legal/base/legal-base-en.js`, `legal-base-id.js`, `legal-compose.js` and `legal-inline.js`
are copied from efolusi/efolusi and stay under the Efolusi Reference License of that repository. They may stay,
unchanged, in this repository and its forks, and may not be used for another product, site or service. The five icons
in `src/components/icons/IconSet.tsx` that Meridian does not carry are Lucide's, under the ISC licence beside that file.
