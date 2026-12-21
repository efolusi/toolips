// What the landing page says about the toolips command line, in one place.
//
// COPY RULE: every command, flag and claim on the page is backed by the README,
// the CHANGELOG, `toolips schema` or the `--help` of the released binary
// (https://github.com/sgnd/toolips, tag CHECKED_RELEASE). A new release is read
// again before CHECKED_RELEASE moves. src/lib/__tests__/cli-commands.test.ts
// checks every command below against src/lib/cli-fixtures/schema.json, a copy of
// `toolips schema` of that release, and in CI against the released binary.
//
// The commands and the output are the same in both languages, so they live here
// and not in the dictionary (src/lib/i18n.ts keeps the sentences around them).

import samples from "./cli-fixtures/samples.json";

/** The release whose README, CHANGELOG, `schema` and `--help` the page was checked against. */
export const CHECKED_RELEASE = "v0.4.0";

/**
 * The commit of that release in sgnd/toolips. CI checks the released binary by
 * its checksum, and a test keeps this in step with the commit named in ci.yml.
 */
export const CHECKED_COMMIT = "e6b5e9464a1435dad3dd2811e1dadf4ffb0cccf4";

/** The SHA-256 of `toolips_linux_amd64.tar.gz` of that release, from its checksums.txt. CI checks it. */
export const LINUX_ARCHIVE_SHA256 = "5fb3e659d1379729553dac02895e77b10b1053fc94627958d29338fd9e984f7a";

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

/** One run the page shows: the line as typed, its exit code and what it printed at a terminal. */
export type Sample = { command: string; exit: number; output: string };

/**
 * What the checked release printed for the runs of scripts/cli-fixtures.mjs
 * (RUNS), on made-up files. The page shows these and nothing else as output;
 * src/lib/__tests__/samples.test.ts runs them again in CI and compares.
 */
export const SAMPLES = samples as Readonly<Record<"qr" | "merge" | "move" | "list" | "again" | "hash" | "jsonError", Sample>>;

/** The QR code the `qr` run wrote, as the release wrote it (public/samples). */
export const SAMPLE_QR = { src: "/samples/toolips-qr.png", width: 296, height: 296 } as const;

export type TrackId = "documents" | "pictures" | "media" | "files" | "agents";

/**
 * The roadmap of the page, by the job a person has. Each "works today" line of a
 * track names the command paths (or global flags) behind it, one entry per line
 * of `roadmap.tracks[id].today` in the dictionary. A test checks every path in
 * `toolips schema` of the checked release. Planned lines are goals: they name no
 * command, because none exists yet.
 */
export const TODAY: Readonly<Record<TrackId, readonly (readonly string[])[]>> = {
  documents: [
    ["document pdf merge", "document pdf split", "document pdf compress", "document pdf rotate"],
    ["document pdf page list", "document pdf page move", "document pdf page extract", "document pdf page delete"],
    ["document pdf encrypt", "document pdf decrypt"],
    ["document pdf edit"],
    ["document pdf image extract"],
  ],
  pictures: [
    ["image resize", "image compress", "image convert", "image crop", "image rotate"],
    ["image strip"],
    ["image edit"],
    ["image merge"],
    ["image qr create"],
  ],
  media: [],
  files: [["file hash", "file check"]],
  agents: [["--output"], ["agent skill install"]],
};

/** The order of the tracks on the page. */
export const TRACKS: readonly TrackId[] = ["documents", "pictures", "media", "files", "agents"];
