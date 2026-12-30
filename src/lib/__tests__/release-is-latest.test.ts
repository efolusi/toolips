import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { RELEASES_URL } from "../addresses";
import { CHECKED_RELEASE } from "../cli";

const LATEST_RELEASE_URL = `${RELEASES_URL}/latest`;

// The install line installs the LATEST release, and the page says "Every example runs on
// Toolips {CHECKED_RELEASE}". The other tests check the page against that one release only, so a
// later release that renames a command would leave CI green while the page shows commands the
// installed binary does not have. This check reads which release is the latest one and fails when
// it is not the one the page was checked against.
//
// It needs the network, so it runs in two workflows only: CI (the same name the guard in
// cli-commands.test.ts is tied to) and Release drift. A local `pnpm test` and the Deploy workflow
// skip it: a deploy must not depend on a release made elsewhere, and a person without a network is
// not stopped. A release of the command line is made in another repository and starts no run here,
// so Release drift asks once a day.

const CHECKING_WORKFLOWS = ["CI", "Release drift"];

type Version = [number, number, number];

function parse(tag: string): Version | null {
  const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function isNewer(a: Version, b: Version): boolean {
  for (const i of [0, 1, 2] as const) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

/** What is wrong when the latest release is not the checked one, as one sentence that says what to do. Null when nothing is. */
function releaseDrift(latest: string, checked: string): string | null {
  if (latest === checked) return null;
  const a = parse(latest);
  const b = parse(checked);
  const relation = a && b ? (isNewer(a, b) ? "newer than" : "older than") : "not the same as";
  return (
    `The latest release of sgnd/toolips is ${latest}, ${relation} ${checked}, the release the page was checked against, ` +
    `and the install line installs the latest. Read the CHANGELOG of ${latest}, then move CHECKED_RELEASE, CHECKED_COMMIT ` +
    `and LINUX_ARCHIVE_SHA256 in src/lib/cli.ts and the tag, commit and checksum in .github/workflows/ci.yml, ` +
    `rerun \`node scripts/cli-fixtures.mjs <folder with the unpacked ${latest}>\` and fix every command that no longer exists.`
  );
}

describe("releaseDrift", () => {
  it("is silent when the latest release is the checked one", () => {
    expect(releaseDrift("v0.3.0", "v0.3.0")).toBeNull();
  });

  it("names a newer release, and says what to do", () => {
    for (const latest of ["v0.3.1", "v0.4.0", "v1.0.0", "v0.10.0"]) {
      const message = releaseDrift(latest, "v0.3.0") ?? "";
      expect(message, latest).toContain(`is ${latest}, newer than v0.3.0`);
      expect(message, latest).toContain("CHECKED_RELEASE");
      expect(message, latest).toContain("scripts/cli-fixtures.mjs");
    }
  });

  it("names an older latest release too: the page would then claim a release nobody can install", () => {
    expect(releaseDrift("v0.2.9", "v0.3.0")).toContain("older than v0.3.0");
  });

  it("does not guess when a tag is not a plain version", () => {
    expect(releaseDrift("v0.4.0-rc1", "v0.3.0")).toContain("not the same as");
  });
});

describe("the workflows that ask for the latest release", () => {
  it("are named as this file expects, so that neither skips the check", () => {
    const name = (file: string) =>
      /^name:\s*(.+)$/m.exec(readFileSync(new URL(`../../../.github/workflows/${file}`, import.meta.url), "utf8"))?.[1]?.trim();
    expect([name("ci.yml"), name("release-drift.yml")]).toEqual(CHECKING_WORKFLOWS);
  });
});

describe.skipIf(!CHECKING_WORKFLOWS.includes(process.env.GITHUB_WORKFLOW ?? ""))("the release the page was checked against, in GitHub Actions", () => {
  it("is the latest release of sgnd/toolips", async () => {
    // /releases/latest answers with a redirect to /releases/tag/<tag>: no token, no API quota.
    const response = await fetch(LATEST_RELEASE_URL, { redirect: "manual", signal: AbortSignal.timeout(20_000) });
    const location = response.headers.get("location") ?? "";
    const tag = /\/releases\/tag\/([^/?#]+)$/.exec(location)?.[1];
    // A check that cannot finish says no: a rerun is the remedy for a network error.
    expect(tag, `could not read the latest release: ${LATEST_RELEASE_URL} answered ${response.status} ${location}`).toBeTruthy();
    expect(releaseDrift(tag ?? "", CHECKED_RELEASE)).toBeNull();
  });
});
