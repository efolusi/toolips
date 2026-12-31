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
export const CHECKED_RELEASE = "v1.5.2";

/**
 * The commit of that release in sgnd/toolips. CI checks the released binary by its checksum, and a test keeps this
 * in step with the commit named in ci.yml.
 */
export const CHECKED_COMMIT = "7104dc4aaa9d7a21e1d9779beb4314f08da35445";

/** The SHA-256 of `toolips_linux_amd64.tar.gz` of that release, from its checksums.txt. CI checks it. */
export const LINUX_ARCHIVE_SHA256 = "fde014ecb04546c14bf0399115817332b508fe763ac35f859176aa0a75fb437d";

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

/**
 * An install by hand from an archive, on macOS on Apple silicon: check it against checksums.txt with the system's own
 * tool (Toolips is not there yet to check it), unpack it (the archive holds toolips, README.md, LICENSE and
 * THIRD_PARTY_NOTICES.md), move the program to a folder on the PATH, and run it. Checked by hand on the
 * archive of the checked release.
 */
export const HAND_LINES = [
  "shasum -a 256 -c checksums.txt --ignore-missing",
  "tar -xzf toolips_darwin_arm64.tar.gz",
  "mkdir -p ~/.local/bin",
  "mv toolips ~/.local/bin/",
  "toolips version",
] as const;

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
  /** The engine the command runs, which `engine install` downloads. */
  needs?: string;
};

/** Every command of the checked release, as `toolips schema` lists it. */
export const COMMANDS: readonly SchemaCommand[] = schema.data.commands as SchemaCommand[];

/** The commands about Toolips itself: the built-ins every command line has, its settings, its saved snippets, its
    engines and the list of its long runs. They are not tools: the docs list them, the catalog and the tools table do not. */
export const BUILT_INS = [
  "list",
  "schema",
  "status",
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
  "engine install",
  "engine list",
  "engine test",
  "engine uninstall",
] as const;

/** The command that teaches an AI agent; a command of the release, shown in the agent section rather than the catalog. */
export const AGENT_COMMAND = "agent skill install";

/** The tools: every command but the built-ins and the agent command. */
export const TOOL_COMMANDS = COMMANDS.filter((c) => !(BUILT_INS as readonly string[]).includes(c.path) && c.path !== AGENT_COMMAND);

/** One line of a terminal: c a command as typed, o output, s success, d an error, i a note the command printed. */
export type RunLine = readonly ["c" | "o" | "s" | "d" | "i", string];

/**
 * The day the run `tls` below was made with the release the site names (CHECKED_RELEASE). `network tls check` counts
 * the days left from the day it runs, so the site names this day beside that run: the count stays true however late
 * it is read.
 */
export const TLS_RUN_DATE = "2026-12-31";

/** The runs the site shows, each as the checked release printed it (samples.json; `tls` on TLS_RUN_DATE). */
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
    ["s", "toolips.efolusi.com:443  OK  TLS1.3  expires 2027-02-18T08:07:36Z (48 days)  CN=efolusi.com"],
  ],
  strip: [
    ["c", "toolips image strip photo.jpg --to clean.jpg"],
    ["s", "ok      photo.jpg  clean.jpg  (removed exif)"],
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
    ["o", '    "version": "v1.5.2"'],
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
    ["o", "out.pdf: 2 pages"],
    ["i", "page  width  height  rotation"],
    ["o", "1     232    232     0"],
    ["o", "2     232    232     0"],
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
  { summary: "image strip photo.jpg --to clean.jpg", result: "ok      photo.jpg  clean.jpg  (removed exif)" },
] as const;

/** The day of the run whose `document pdf show` the hero shows, made with CHECKED_RELEASE. */
export const PDF_SHOW_RUN_DATE = "2026-12-31";

/**
 * What `toolips document pdf show out.pdf` printed for the merged file in one run of the samples (scripts/cli-fixtures.mjs)
 * on PDF_SHOW_RUN_DATE, with its real time and size. samples.json keeps the same run with markers for these, which
 * differ on every run; a test holds the two together.
 */
export const PDF_SHOW =
  "out.pdf  PDF 1.7, 2 pages, 232x232, 5514 bytes\n  producer  pdfcpu v0.16.4\n  created   2026-12-31T23:53:27+07:00\n  modified  2026-12-31T23:53:27+07:00\n  encrypted false, form false, signatures false";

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
  ["USAGE", "PDF_INVALID", "PDF_TOO_LARGE", "IMAGE_INVALID", "FORMAT_UNSUPPORTED", "QR_TOO_LONG", "JWT_INVALID", "SUM_FILE_INVALID", "ENCODING_INVALID", "INPUT_TOO_LARGE", "JSON_INVALID", "YAML_INVALID", "CSV_INVALID", "XML_INVALID", "TOML_INVALID", "DATA_TOO_COMPLEX", "DATA_UNSUPPORTED", "SUBTITLE_INVALID", "CERTIFICATE_INVALID", "CERTIFICATE_CHECK_FAILED", "CERTIFICATE_KEY_MISMATCH", "PASSWORD_HASH_INVALID", "PDF_SIGNATURE_INVALID", "ARCHIVE_INVALID", "ARCHIVE_UNSAFE", "ENCRYPTED_FILE_INVALID"],
  ["INPUT_NOT_FOUND", "DOMAIN_NOT_FOUND", "ENGINE_MISSING"],
  ["HOST_UNREACHABLE", "TLS_FAILED", "PDF_PASSWORD_WRONG", "PASSWORD_WRONG"],
  ["HTTP_DENIED", "SMTP_FAILED"],
  ["NEEDS_PERSON", "CONFIRM_REQUIRED"],
  ["HOST_TIMEOUT", "QUERY_TIMEOUT", "RUN_WAIT_TIMEOUT"],
  ["OUTPUT_EXISTS"],
];

/**
 * The commands that are experimental in the release the site names (its README, "Stability": a command added after
 * v1.0.0 may still change in the next minor release). The site marks them on the catalog and on their docs page.
 */
export const EXPERIMENTAL: readonly string[] = ["file show", "file list", "file compare", "file move", "file encrypt", "file decrypt"];

/** The flags that are experimental on a command that is not (the same README section). The docs mark them in the flag table. */
export const EXPERIMENTAL_FLAGS: readonly string[] = [];

/** The command types, in the order the docs list them. */
export const COMMAND_TYPES = ["document", "image", "file", "archive", "data", "text", "time", "number", "video", "audio", "network", "web", "security", "agent", "snippet", "config", "engine"] as const;
