# Toolips site

The website of Toolips, in English and Indonesian: a landing page for the open-source command line
[`toolips`](https://github.com/sgnd/toolips), the terms of service, the privacy notice and data deletion.
It is a Next.js site built with OpenNext and served by the Cloudflare Worker `toolips` (`wrangler.jsonc`).

The page shows what runs today and what is coming soon. What runs today is shown as real output of the released
command line, or listed under "works today" with the commands behind it; everything else carries a "Coming soon" mark and
names no price or date. There is no sign-in, no checkout and no API: the hosted service of the earlier site is not available.
Its price list address (`/pricing`) leads with a temporary redirect to the pricing section of the landing page, its account
address (`/account`) to the data deletion page, and its docs and blog addresses to the landing page (`retired-redirects.mjs`).
`src/__tests__/production-words.test.tsx` keeps the words "planned",
"sample", "example", "contoh" and "rencana" off every page, in both languages.

- `src/app/`: the pages. `/en` and `/id` are the landing pages; `/` has no page and the middleware sends it to the language of the reader.
- `src/lib/i18n.ts`: every sentence, in both languages, typed so both have the same keys.
- `src/lib/cli.ts`: the commands, the install line, the release the page was checked against, and `TODAY`: the commands behind each "works today" line of the roadmap.
- `src/lib/cli-fixtures/`: `toolips schema`, `toolips --help` and `samples.json` (the output of the runs the page shows) of that release, with `public/samples/toolips-qr.png`, the QR code one of those runs wrote. Every command and flag on the page is tested against them.
- `src/lib/legal/`: the legal pages. They are the base text that every Efolusi product shares, with the Toolips part joined
  into it. The base is copied, unchanged, into `src/lib/legal/base/` from efolusi/efolusi at one commit (named at the top of
  each copy; how to copy it again: `docs/legal-base.md` of that repository). The Toolips part is `part-en.ts` and
  `part-id.ts`, and `pages.ts` joins the two. Every claim in the part must be true of the checked release and of this site.

## Develop

Node 26.13.1 and pnpm 11.24.0 (`npm install -g pnpm@11.24.0`).

```bash
pnpm install
pnpm dev        # http://localhost:3100
pnpm test
pnpm preview    # builds with OpenNext and serves it with wrangler, the way Cloudflare runs it
```

## Moving the page to a newer release of the command line

The page names one release (`CHECKED_RELEASE` and `CHECKED_COMMIT` in `src/lib/cli.ts`). To move it:

1. Read the README, the CHANGELOG and `toolips --help` of the new release, and change the page where they differ.
2. Unpack the release for your system into a folder and run `node scripts/cli-fixtures.mjs <folder>` to rewrite `src/lib/cli-fixtures/` and the QR code. It runs the page's commands (`RUNS` in that script) at a terminal through Python's `pty` module, on made-up files in a temporary folder.
3. Run `TOOLIPS_CLI_DIR=<folder> pnpm test`. With that variable the tests also read the release itself.
4. Change the tag, the commit and the checksum of `toolips_linux_amd64.tar.gz` in the step "Fetch the released command line" of `.github/workflows/ci.yml`.

The install line installs the latest release, so the workflow `CI` also fails when the latest release of `sgnd/toolips` is not `CHECKED_RELEASE` (`src/lib/__tests__/release-is-latest.test.ts`). It runs on every push and pull request of this repository. A release is made in another repository and starts no run here, so the check speaks at the next push or pull request. The failure message lists the steps above.

In GitHub Actions the workflow `CI` fails without `TOOLIPS_CLI_DIR`. The `Deploy` workflow also runs `pnpm test`, has no copy of the release, and skips those tests.

## Deploy

`.github/workflows/deploy.yml` deploys from a `v*` tag on `main`, with the `CLOUDFLARE_API_TOKEN` secret and the
`CLOUDFLARE_ACCOUNT_ID` variable of the `production` environment. Every change reaches `main` through a pull request.

## License

`LICENSE`. The files `src/lib/legal/base/legal-base-en.js`, `legal-base-id.js`, `legal-compose.js` and `legal-inline.js`
are copied from efolusi/efolusi and stay under the Efolusi Reference License of that repository. They may stay,
unchanged, in this repository and its forks, and may not be used for another product, site or service.
