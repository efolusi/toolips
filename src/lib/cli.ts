// What the site says about the toolips command line, in one place.
//
// COPY RULE: every command, flag, output and claim on the site is backed by the README, `toolips schema`, the
// `--help` or a real run of the released binary (https://github.com/sgnd/toolips, tag CHECKED_RELEASE).
// src/lib/__tests__/cli-commands.test.ts checks every command line below against src/lib/cli-fixtures/schema.json,
// a copy of `toolips schema` of that release, and in CI against the released binary.
//
// The commands and the output read the same in both languages, so they live here, not in src/lib/words.ts.

import { RELEASES_URL } from "./addresses";
import schema from "./cli-fixtures/schema.json";

/** The release whose README, `schema` and `--help` the site was checked against. */
export const CHECKED_RELEASE = "v1.3.0";

/**
 * The commit of that release in sgnd/toolips. CI checks the released binary by its checksum, and a test keeps this
 * in step with the commit named in ci.yml.
 */
export const CHECKED_COMMIT = "47df2558972e4e8e65186e41e18b8a64e267bfb7";

/** The SHA-256 of `toolips_linux_amd64.tar.gz` of that release, from its checksums.txt. CI checks it. */
export const LINUX_ARCHIVE_SHA256 = "77c0a14ea8d4e1c617ee33d37ad78a5e2dc990e92cea90221a82ab200fad858a";

/** The licence of the command line (README and LICENSE of the checked release). */
export const LICENSE_NAME = "AGPL-3.0";

/** Who makes, holds and publishes the command line, as the terms (src/lib/legal/part-en.ts) and the footer name him. */
export const CLI_HOLDER = "Sugeng Agung Suganda";

export const RELEASE_URL = `${RELEASES_URL}/tag/${CHECKED_RELEASE}`;
export const DOWNLOAD_URL = `${RELEASES_URL}/download/${CHECKED_RELEASE}/`;

/** The install line of the README. A test compares it with the README of the checked release. */
export const INSTALL_LINE = "curl -fsSL https://raw.githubusercontent.com/sgnd/toolips/main/install.sh | sh";

/**
 * The Windows install with Scoop, as the README on main gives it since the Scoop bucket shipped (sgnd/scoop-bucket,
 * bucket/toolips.json at 1.0.0). It came after the release was cut, so the README of CHECKED_RELEASE does not hold it.
 */
export const SCOOP_LINES = ["scoop bucket add sgnd https://github.com/sgnd/scoop-bucket", "scoop install sgnd/toolips"] as const;

/** The two lines of the README's Uninstall section. */
export const UNINSTALL_LINES = ["rm -f /usr/local/bin/toolips ~/.local/bin/toolips", "rm -rf ~/.claude/skills/toolips ~/.agents/skills/toolips", 'rm -rf ~/.config/toolips "$HOME/Library/Application Support/toolips"'] as const;

/** The six archives of the release, by the system the site names them for. */
export const ARCHIVES = [
  { os: "macOS (darwin)", brand: "apple", files: ["toolips_darwin_arm64.tar.gz", "toolips_darwin_amd64.tar.gz"] },
  { os: "linux", brand: "linux", files: ["toolips_linux_amd64.tar.gz", "toolips_linux_arm64.tar.gz"] },
  { os: "windows", brand: "windows", files: ["toolips_windows_amd64.zip", "toolips_windows_arm64.zip"] },
] as const;

/** One command of `toolips schema`. */
export type SchemaCommand = {
  path: string;
  type?: string;
  short: string;
  tier: string;
  results?: boolean;
};

/** Every command of the checked release, as `toolips schema` lists it. */
export const COMMANDS: readonly SchemaCommand[] = schema.data.commands as SchemaCommand[];

/** The commands about Toolips itself: the built-ins every command line has, its settings and its saved snippets. They
    are not tools: the docs list them, the catalog and the tools table do not. */
export const BUILT_INS = [
  "list",
  "schema",
  "version",
  "config get",
  "config set",
  "config show",
  "snippet create",
  "snippet edit",
  "snippet exec",
  "snippet list",
  "snippet remove",
  "snippet rename",
  "snippet show",
] as const;

/** The command that teaches an AI agent; a command of the release, shown in the agent section rather than the catalog. */
export const AGENT_COMMAND = "agent skill install";

/** The tools: every command but the built-ins and the agent command. */
export const TOOL_COMMANDS = COMMANDS.filter((c) => !(BUILT_INS as readonly string[]).includes(c.path) && c.path !== AGENT_COMMAND);

/** One line of a terminal: c a command as typed, o output, s success, d an error, i a note the command printed. */
export type RunLine = readonly ["c" | "o" | "s" | "d" | "i", string];

/** The runs the site shows, each as the checked release printed it (the design's evidence, run 2026-12-23). */
export const RUNS = {
  merge: [
    ["c", "toolips document pdf merge a.pdf b.pdf --to out.pdf"],
    ["o", "out.pdf"],
    ["c", "toolips file hash out.pdf"],
    ["o", "82947ef18b53f526baecde04ea7881650c29a7ac04539a47a3665b197b9fbc22  out.pdf"],
  ],
  again: [
    ["c", "toolips document pdf merge a.pdf b.pdf --to out.pdf"],
    ["d", "Error: out.pdf already exists"],
    ["i", "Hint: to replace it, run `toolips document pdf merge a.pdf b.pdf --to out.pdf --overwrite`"],
    ["d", "(code OUTPUT_EXISTS, exit 8)"],
  ],
  dry: [
    ["c", "toolips document pdf merge a.pdf b.pdf --to merged.pdf --dry-run"],
    ["i", "Dry run: nothing was changed"],
    ["o", "merged.pdf"],
    ["o", "would merge 2 files"],
  ],
  tls: [
    ["c", "toolips network tls check toolips.efolusi.com"],
    ["s", "toolips.efolusi.com:443  OK  TLS1.3  expires 2027-02-18T08:07:36Z (57 days)  CN=efolusi.com"],
  ],
  strip: [
    ["c", "toolips image strip photo.jpg --to clean.jpg"],
    ["s", "ok      photo.jpg  clean.jpg  (no metadata found)"],
    ["c", "toolips image strip photo.jpg --to clean.jpg"],
    ["d", "Error: clean.jpg already exists"],
    ["i", "Hint: to replace it, run `toolips image strip photo.jpg --to clean.jpg --overwrite`"],
    ["d", "(code OUTPUT_EXISTS, exit 8)"],
  ],
  stripJson: [
    ["c", "toolips image strip photo.jpg --to clean.jpg -o json --pretty"],
    ["o", "{"],
    ["o", '  "ok": false,'],
    ["o", '  "command": "image.strip",'],
    ["o", '  "error": {'],
    ["o", '    "code": "OUTPUT_EXISTS",'],
    ["o", '    "message": "clean.jpg already exists",'],
    ["o", '    "hint": "to replace it, run `toolips image strip photo.jpg --to clean.jpg -o json --pretty --overwrite`"'],
    ["o", "  },"],
    ["o", '  "meta": {'],
    ["o", '    "contract": 2,'],
    ["o", '    "version": "v1.3.0",'],
    ["o", '    "duration_ms": 0'],
    ["o", "  }"],
    ["o", "}"],
  ],
  skill: [
    ["c", "toolips agent skill install --dry-run"],
    ["i", "Dry run: nothing was changed"],
    ["o", "The real run needs: a person"],
    ["o", "created  /Users/you/.claude/skills/toolips/SKILL.md"],
    ["o", "created  /Users/you/.agents/skills/toolips/SKILL.md"],
  ],
  qr: [
    ["c", "toolips image qr create https://toolips.efolusi.com --to toolips.png"],
    ["s", "toolips.png"],
  ],
  pages: [
    ["c", "toolips document pdf page list out.pdf"],
    ["o", "out.pdf: 5 pages"],
    ["i", "page  width  height  rotation"],
    ["o", "1     1200   1600    0"],
    ["o", "2     1200   1600    0"],
    ["o", "3     1200   1600    0"],
    ["o", "4     1200   1600    0"],
    ["o", "5     1200   1600    0"],
  ],
  fileCheck: [
    ["c", "toolips file check toolips_darwin_arm64.tar.gz --sum-file checksums.txt"],
    ["s", "ok        toolips_darwin_arm64.tar.gz"],
    ["o", "1 ok, 0 failed"],
  ],
} as const satisfies Record<string, readonly RunLine[]>;

/** What the hero's agent ran, with what each run printed: the PDF it made, and the photo without its location. */
export const HERO_CALLS = [
  { summary: "document pdf merge a.pdf b.pdf --to out.pdf", result: "out.pdf" },
  { summary: "image strip photo.jpg --to clean.jpg", result: "ok      photo.jpg  clean.jpg  (no metadata found)" },
] as const;

/** What `toolips document pdf show out.pdf` printed for the merged file. */
export const PDF_SHOW = "out.pdf  PDF 1.7, 5 pages, 1200x1600\nencrypted false, form false, signatures false";

/** Lines the README shows rather than runs: a GitHub attestation check and a build from source. */
export const README_LINES = {
  attest: "gh attestation verify toolips_linux_amd64.tar.gz --repo sgnd/toolips",
  build: "make build",
} as const;

/** The QR code the release wrote for https://toolips.efolusi.com (public/samples, the run `qr` above). */
export const SAMPLE_QR = { src: "/samples/toolips-qr.png", width: 296, height: 296 } as const;

/** The error codes behind each exit code, 0 to 8 (README of the release, "Exit codes"; a test compares the table). */
export const EXIT_ERROR_CODES: readonly (readonly string[])[] = [
  [],
  ["READ_FAILED", "WRITE_FAILED", "HASH_MISMATCH", "CANCELLED", "COMMAND_FAILED"],
  ["USAGE", "PDF_INVALID", "PDF_TOO_LARGE", "IMAGE_INVALID", "FORMAT_UNSUPPORTED", "QR_TOO_LONG", "JWT_INVALID", "SUM_FILE_INVALID", "ENCODING_INVALID", "INPUT_TOO_LARGE", "JSON_INVALID", "YAML_INVALID", "CSV_INVALID", "XML_INVALID", "TOML_INVALID", "DATA_TOO_COMPLEX", "DATA_UNSUPPORTED", "SUBTITLE_INVALID", "CERTIFICATE_INVALID", "CERTIFICATE_CHECK_FAILED", "CERTIFICATE_KEY_MISMATCH", "PASSWORD_HASH_INVALID", "PDF_SIGNATURE_INVALID"],
  ["INPUT_NOT_FOUND", "DOMAIN_NOT_FOUND", "ENGINE_MISSING"],
  ["HOST_UNREACHABLE", "TLS_FAILED", "PDF_PASSWORD_WRONG", "PASSWORD_WRONG"],
  ["HTTP_DENIED", "SMTP_FAILED"],
  ["NEEDS_PERSON", "CONFIRM_REQUIRED"],
  ["HOST_TIMEOUT", "QUERY_TIMEOUT"],
  ["OUTPUT_EXISTS"],
];

/**
 * The commands that are experimental in the release the site names (its README, "Stability": a command added after
 * v1.0.0 may still change in the next minor release). The site marks them on the catalog and on their docs page.
 */
export const EXPERIMENTAL: readonly string[] = [
  "data json show",
  "data json query",
  "data json compare",
  "data json create",
  "data yaml format",
  "data yaml check",
  "data yaml compare",
  "data xml format",
  "data xml check",
  "data xml convert",
  "data xml query",
  "data toml format",
  "data toml check",
  "data toml convert",
  "text edit",
  "text query",
  "text split",
  "text create",
  "video subtitle convert",
  "video subtitle edit",
  "time show",
  "time convert",
  "time compare",
  "time cron show",
  "number convert",
  "number unit convert",
  "data csv format",
  "data csv check",
  "data csv edit",
  "data csv split",
  "data csv compare",
  "data csv create",
  "security password check",
  "security password hash",
  "security certificate show",
  "security certificate check",
  "security certificate convert",
  "document pdf check",
  "document pdf resize",
  "document pdf crop",
  "document pdf strip",
  "document pdf image list",
  "document pdf bookmark list",
  "document pdf bookmark edit",
  "document pdf attachment list",
  "document pdf attachment extract",
  "document pdf form show",
  "document pdf form edit",
  "network dns check",
  "network domain check",
  "network ip list",
  "network port list",
  "network route show",
  "network email read",
  "network email test",
  "web page read",
  "web page extract",
  "web page check",
  "web site list",
  "image compare",
  "image qr read",
  "image barcode create",
  "image icon create",
  "image chart create",
  "image color convert",
  "image color extract",
  "document markdown convert",
  "document markdown format",
  "document html read",
  "document html convert",
  "document html format",
  "document mail read",
  "document mail extract",
  "document ebook read",
  "snippet create",
  "snippet edit",
  "snippet exec",
  "snippet list",
  "snippet show",
  "snippet rename",
  "snippet remove",
  "config get",
  "config set",
  "config show",
];

/** The flags that are experimental on a command that is not (the same README section). The docs mark them in the flag table. */
export const EXPERIMENTAL_FLAGS: readonly string[] = [];

/** The command types, in the order the docs list them. */
export const COMMAND_TYPES = ["document", "image", "file", "data", "text", "time", "number", "video", "network", "web", "security", "agent", "snippet", "config"] as const;
