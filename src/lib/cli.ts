// What the landing page says about the toolips command line, in one place.
//
// COPY RULE: every command, flag and claim on the page is backed by the README,
// the CHANGELOG, `toolips schema` or the `--help` of the released binary
// (https://github.com/sgnd/toolips, tag CHECKED_RELEASE). A new release is read
// again before CHECKED_RELEASE moves. src/lib/__tests__/cli-commands.test.ts
// checks every command below against src/lib/cli-fixtures/schema.json, a copy of
// `toolips schema` of that release, and in CI against the released binary.
//
// The commands are the same in both languages, so they live here and not in the
// dictionary (src/lib/i18n.ts keeps the sentences around them).

/** The release whose README, CHANGELOG, `schema` and `--help` the page was checked against. */
export const CHECKED_RELEASE = "v0.3.0";

/**
 * The commit of that release in sgnd/toolips. CI checks the released binary by
 * its checksum, and a test keeps this in step with the commit named in ci.yml.
 */
export const CHECKED_COMMIT = "e2acd308ef6e71e7d0712ac9ad5d992071103f52";

/** The SHA-256 of `toolips_linux_amd64.tar.gz` of that release, from its checksums.txt. CI checks it. */
export const LINUX_ARCHIVE_SHA256 = "ffe7a9f39232e5daa004f9f234088bbc57eb354ff87e6bb100b4299c7a855603";

/** The licence of the command line (README and LICENSE of the checked release). */
export const LICENSE_NAME = "AGPL-3.0";

export const REPO_URL = "https://github.com/sgnd/toolips";
export const RELEASES_URL = `${REPO_URL}/releases`;
export const LATEST_RELEASE_URL = `${RELEASES_URL}/latest`;
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;
export const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;
export const AGENT_SKILL_URL = `${REPO_URL}/blob/main/skills/toolips/SKILL.md`;

/** The line of the README. A test compares it with the README of the checked release. */
export const INSTALL_LINE =
  "curl -fsSL https://raw.githubusercontent.com/sgnd/toolips/main/install.sh | sh";

/** The check that the install worked, run after the line above. */
export const VERIFY_LINE = "toolips version";

/** The command that teaches an AI agent to use toolips. */
export const AGENT_LINE = "toolips agent skill install";

export type RowId = "join" | "pages" | "resize" | "strip" | "qr" | "checksum";

/** One command line per entry, as typed. Grouped by the job a person has in mind. */
export const ROW_COMMANDS: Readonly<Record<RowId, readonly string[]>> = {
  join: [
    "toolips document pdf merge cover.pdf report.pdf --to joined.pdf",
    "toolips image merge page1.jpg page2.jpg --to scan.pdf",
    "toolips document pdf split joined.pdf --span 5 --to-dir parts",
    "toolips document pdf compress scan.pdf --to smaller.pdf",
  ],
  pages: [
    "toolips document pdf page list report.pdf",
    "toolips document pdf page move report.pdf --pages 7 --after 0 --to reordered.pdf",
    "toolips document pdf page extract report.pdf --pages 2-4 --to excerpt.pdf",
  ],
  resize: [
    "toolips image resize photo.jpg --width 800 --to small.jpg",
    'toolips image resize "holiday/*.jpg" --width 1200 --to-dir resized',
    "toolips image compress photo.jpg --quality 80 --to lighter.jpg",
    "toolips image convert logo.png --format jpg --to logo.jpg",
  ],
  strip: ['toolips image strip "holiday/*.jpg" --to-dir clean'],
  qr: ["toolips image qr create https://example.com --to site.png"],
  checksum: [
    "toolips file hash installer.dmg",
    "toolips file check --sum-file checksums.txt",
  ],
};

/** The order of the groups and rows on the page: PDFs, pictures, files and codes. */
export const GROUPS: readonly { id: "pdf" | "pictures" | "files"; rows: readonly RowId[] }[] = [
  { id: "pdf", rows: ["join", "pages"] },
  { id: "pictures", rows: ["resize", "strip"] },
  { id: "files", rows: ["qr", "checksum"] },
];
