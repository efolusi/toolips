import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The step "No deploy backwards" of the Deploy workflow, run as it is written there, in a stand-in repository with two
// tags and a stand-in `curl` that answers GET /healthz. Nothing here reaches the live site.

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const WORKFLOW = readFileSync(join(ROOT, ".github/workflows/deploy.yml"), "utf8");

/** The `run:` script of the workflow step named `name`, without its indentation. */
function stepScript(name: string): string {
  const step = WORKFLOW.split("\n      - ").find((s) => s.startsWith(`name: ${name}\n`));
  if (!step) throw new Error(`no step ${name}`);
  const lines = step.split("\n");
  const start = lines.findIndex((l) => l.trim() === "run: |");
  return lines
    .slice(start + 1)
    .filter((l) => l.startsWith("          ") || l.trim() === "")
    .map((l) => l.slice(10))
    .join("\n");
}

const steps = WORKFLOW.split("\n      - ").slice(1);
const indexOf = (text: string) => steps.findIndex((s) => s.includes(text));

let dir: string;
let older: string;
let newer: string;
let side: string;
const git = (...args: string[]) => execFileSync("git", ["-C", join(dir, "repo"), ...args], { encoding: "utf8" }).trim();

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "toolips-deploy-guard-"));
  const repo = join(dir, "repo");
  mkdirSync(join(repo, "scripts"), { recursive: true });
  copyFileSync(join(ROOT, "scripts/check-deploy.sh"), join(repo, "scripts/check-deploy.sh"));
  execFileSync("git", ["init", "-q", repo]);
  const commit = (message: string) => {
    git("-c", "user.name=test", "-c", "user.email=test@example.invalid", "commit", "-q", "--allow-empty", "-m", message);
    return git("rev-parse", "HEAD");
  };
  older = commit("older");
  git("tag", "v0.1.0");
  newer = commit("newer");
  git("tag", "v0.2.0");
  // A commit on another line of history: neither v0.2.0 nor the side branch holds the other.
  git("checkout", "-q", "-b", "side", "v0.1.0");
  side = commit("side");
  git("checkout", "-q", "v0.2.0");
  // A stand-in curl: prints the answer of GET /healthz, or fails the way curl -f fails on an error answer.
  mkdirSync(join(dir, "bin"));
  writeFileSync(join(dir, "bin/curl"), '#!/bin/sh\n[ -n "$STUB_FAIL" ] && { echo "curl: (22) The requested URL returned error: 500" >&2; exit 22; }\nprintf "%s" "$STUB_HEALTHZ"\n');
  chmodSync(join(dir, "bin/curl"), 0o755);
  mkdirSync(join(dir, "runner"));
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Runs the step for `tag` while the stand-in site names `live`; `rollback` and `event` as the run would set them. */
function guard({ tag, live, rollback = false, event = "push", down = false }: { tag: string; live?: string; rollback?: boolean; event?: string; down?: boolean }) {
  const sha = git("rev-parse", `${tag}^{commit}`);
  const result = spawnSync("bash", ["--noprofile", "--norc", "-eo", "pipefail", "-c", stepScript("No deploy backwards")], {
    cwd: join(dir, "repo"),
    encoding: "utf8",
    env: {
      NODE_ENV: "test",
      PATH: `${join(dir, "bin")}:${process.env.PATH}`,
      TAG: tag,
      LIVE_URL: "https://site.invalid/healthz",
      ROLLBACK: rollback ? "yes" : "",
      GITHUB_ACTIONS: "true",
      GITHUB_EVENT_NAME: event,
      GITHUB_SHA: sha,
      RUNNER_TEMP: join(dir, "runner"),
      STUB_HEALTHZ: JSON.stringify({ ok: true, release: live ?? "" }),
      STUB_FAIL: down ? "1" : "",
    },
  });
  return { status: result.status, out: `${result.stdout}${result.stderr}` };
}

describe("a deploy never goes backwards", () => {
  it("lets a tag newer than the live release deploy", () => {
    const { status, out } = guard({ tag: "v0.2.0", live: older });
    expect(status, out).toBe(0);
    expect(out).toContain(`DEPLOY OK v0.2.0 ${newer}: newer than the live commit ${older}`);
  });

  it("lets the tag that is live already deploy again", () => {
    expect(guard({ tag: "v0.2.0", live: newer }).status).toBe(0);
  });

  it("refuses a tag older than the live release", () => {
    const { status, out } = guard({ tag: "v0.1.0", live: newer });
    expect(status).toBe(1);
    expect(out).toContain("is older than the commit live now");
  });

  it("lets an older tag deploy in a run started by hand with rollback, and says so", () => {
    const { status, out } = guard({ tag: "v0.1.0", live: newer, rollback: true, event: "workflow_dispatch" });
    expect(status, out).toBe(0);
    expect(out).toContain(`DEPLOY OK v0.1.0 ${older}: a rollback from ${newer}`);
    expect(out).toContain(`::warning::rollback: v0.1.0 (${older}) deploys over the live release ${newer}`);
  });

  it("refuses a rollback in a run a tag started", () => {
    const { status, out } = guard({ tag: "v0.1.0", live: newer, rollback: true, event: "push" });
    expect(status).toBe(1);
    expect(out).toContain("a rollback is a run started by hand");
  });

  it("refuses to deploy when the live release cannot be read, or is no commit", () => {
    expect(guard({ tag: "v0.2.0", down: true }).out).toContain("::error::cannot read the live release");
    expect(guard({ tag: "v0.2.0", down: true }).status).toBe(1);
    const local = guard({ tag: "v0.2.0", live: "local" });
    expect(local.status).toBe(1);
    expect(local.out).toContain("the live commit is not a full 40-character sha: local");
  });

  it("lets a rollback deploy when the live site cannot be read at all, and says so", () => {
    const { status, out } = guard({ tag: "v0.1.0", rollback: true, event: "workflow_dispatch", down: true });
    expect(status, out).toBe(0);
    expect(out).toContain("::warning::rollback: the live release cannot be read");
  });

  it("refuses a tag that does not hold the live commit, when that commit is on another line of history", () => {
    const { status, out } = guard({ tag: "v0.2.0", live: side });
    expect(status).toBe(1);
    expect(out).toContain(`on another line of history than the live commit ${side}`);
    expect(out).toContain(`::error::the tag v0.2.0 does not hold the live commit ${side}: no deploy`);
  });

  it("lets a rollback deploy when the live site names no commit of this history, and says so", () => {
    for (const live of ["local", "a".repeat(40)]) {
      const { status, out } = guard({ tag: "v0.1.0", live, rollback: true, event: "workflow_dispatch" });
      expect(status, out).toBe(0);
      expect(out).toContain(`::warning::rollback: the live release ${live} is no commit of this history`);
    }
    // Without rollback the same answers stay refused.
    expect(guard({ tag: "v0.2.0", live: "a".repeat(40) }).out).toContain("is not in the history here");
    expect(guard({ tag: "v0.2.0", live: "a".repeat(40) }).status).toBe(1);
  });

  it("runs before the build and the deploy, and the deploy is the only step with the token", () => {
    const guardAt = indexOf("name: No deploy backwards");
    expect(guardAt).toBeGreaterThan(indexOf("Refuse anything but a v* tag on main"));
    expect(guardAt).toBeLessThan(indexOf("opennextjs-cloudflare build"));
    expect(steps.filter((s) => s.includes("secrets.")).map((s) => s.split("\n")[0])).toEqual(["run: pnpm exec opennextjs-cloudflare deploy"]);
  });

  it("checks out the whole history without keeping the token, and takes rollback as a boolean that is off by default", () => {
    expect(WORKFLOW).toMatch(/fetch-depth: 0\n\s+persist-credentials: false/);
    expect(WORKFLOW).toMatch(/rollback:\n\s+description: .+\n\s+type: boolean\n\s+default: false/);
  });
});
