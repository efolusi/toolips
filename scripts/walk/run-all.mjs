// run-all.mjs: the walk. Starts the local preview of the built site and one headless Chrome (chrome.mjs), runs every
// check against them, then the touch pass (TOUCH_CHECKS again as a touch phone at 390 px without a hover pointer,
// WALK_TOUCH=1, wait.mjs), writes one log per check, takes the light and dark pictures, and exits 1 when any check
// fails. A check that runs longer than CHECK_TIMEOUT_MS is stopped and fails, so a hung check cannot hold the CI job
// to its own limit.
// Usage: node scripts/walk/run-all.mjs [--base <url>] [--out <folder>] [--only <check>]
//   --base  walk a site that already runs (no preview is started); default: start the preview on 127.0.0.1:8787
//   --out   where the logs and pictures go; default: walk-results/
//   --only  run this one check, with no touch pass and no pictures, and print its whole log
// Build first, the way the deploy does: pnpm exec opennextjs-cloudflare build && node scripts/csp-hashes.mjs
// The pictures (state-shots.mjs) are not a gate: their exit code is logged, not counted.
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, openSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isLocal, startChrome } from "./chrome.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const { values } = parseArgs({ options: { base: { type: "string" }, out: { type: "string", default: "walk-results" }, only: { type: "string" } } });
const out = join(root, values.out);
mkdirSync(out, { recursive: true });
const PREVIEW_PORT = 8787, CHROME_PORT = 9333;
const CHECKS = [
  "header-tools-check", "theme-first-frame-check", "fold-probe", "page-width-check", "heading-edge-check",
  "chip-gap-check", "table-divider-check", "look-details-check", "connector-lines-check",
];
/** Checks with a CI job of their own (ci.yml, accessibility), as they are too long for the walk: run with --only. */
const OWN_JOB = ["accessibility-check"];
if (values.only && ![...CHECKS, ...OWN_JOB].includes(values.only)) {
  console.error(`walk: no check is named ${values.only}; the checks: ${[...CHECKS, ...OWN_JOB].join(", ")}`);
  process.exit(2);
}
/** The checks that matter on a touch phone: the phone menu and its targets, no sideways scroll, edges and chips. */
const TOUCH_CHECKS = ["header-tools-check", "page-width-check", "heading-edge-check", "chip-gap-check"];
/** The longest one check may run; the whole walk has 50 minutes in CI (ci.yml, browser-checks). */
const CHECK_TIMEOUT_MS = 5 * 60 * 1000;
/** Checks that open every docs page in both themes and widths need longer; they get their own limit. */
const LONG_CHECKS = { "table-divider-check": 20 * 60 * 1000, "accessibility-check": 15 * 60 * 1000 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (script, args, log, env = {}) => new Promise((resolve) => {
  const fd = openSync(log, "w");
  const child = spawn(process.execPath, [join(here, `${script}.mjs`), ...args], { cwd: root, stdio: ["ignore", fd, fd], env: { ...process.env, WALK_OUT: out, ...env } });
  let timedOut = false;
  const limit = LONG_CHECKS[script] ?? CHECK_TIMEOUT_MS;
  const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, limit);
  child.on("exit", (code, signal) => {
    clearTimeout(timer);
    if (timedOut) appendFileSync(log, `FAIL ${script} stopped: it ran longer than ${limit / 60000} minutes\n`);
    resolve(timedOut ? 124 : code ?? (signal ? 1 : 0));
  });
});

let preview = null, chrome = null;
/** Resolves when `child` has exited, or after `ms` when it has not. */
const exited = (child, ms) => child.exitCode !== null || child.signalCode !== null ? Promise.resolve() : new Promise((resolve) => {
  const timer = setTimeout(resolve, ms);
  child.once("exit", () => { clearTimeout(timer); resolve(); });
});
const stop = async () => {
  // The preview runs in its own process group (pnpm, the OpenNext CLI and wrangler): stop that group by its PID.
  if (preview?.exitCode === null) { try { process.kill(-preview.pid, "SIGTERM"); } catch { /* gone */ } }
  if (!chrome) return;
  const { child, profile } = chrome;
  chrome = null;
  // Chrome writes into its profile until it has exited, so the folder is removed only after that. A folder left
  // behind is a warning: the walk's result is known by now.
  child.kill();
  await exited(child, 10_000);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { console.warn(`walk: warning: the Chrome profile ${profile} stays: ${e.message}`); }
};
process.on("SIGINT", () => { stop().finally(() => process.exit(130)); });

let base = values.base;
let failed = 0;
try {
  if (!base) {
    base = `http://127.0.0.1:${PREVIEW_PORT}`;
    const fd = openSync(join(out, "preview.log"), "w");
    preview = spawn("pnpm", ["exec", "opennextjs-cloudflare", "preview", "--port", String(PREVIEW_PORT), "--ip", "127.0.0.1"],
      { cwd: root, stdio: ["ignore", fd, fd], detached: true });
    let up = false;
    for (let i = 0; i < 180 && !up; i++) {
      if (preview.exitCode !== null) throw new Error(`the preview stopped with code ${preview.exitCode}; see preview.log`);
      try { up = (await fetch(`${base}/en`)).ok; } catch { /* not up yet */ }
      if (!up) await sleep(1000);
    }
    if (!up) throw new Error("the preview did not answer /en within 180 s; see preview.log");
  }
  chrome = await startChrome(CHROME_PORT, join(out, "chrome.log"), { local: isLocal(base) });
  console.log(`walk: ${base}, Chrome on port ${CHROME_PORT}, logs in ${values.out}/`);
  const passes = values.only ? [{ check: values.only, name: values.only, env: {} }] : [...CHECKS.map((check) => ({ check, name: check, env: {} })), ...TOUCH_CHECKS.map((check) => ({ check, name: `${check}-touch`, env: { WALK_TOUCH: "1" } }))];
  for (const { check, name, env } of passes) {
    const code = await run(check, [base, String(CHROME_PORT)], join(out, `${name}.log`), env);
    if (code !== 0) failed++;
    console.log(`${code === 0 ? "ok  " : "FAIL"} ${name} (exit ${code})`);
    // a failing check prints its failing lines here, so the CI log shows why without the artifact
    if (values.only) console.log(readFileSync(join(out, `${name}.log`), "utf8"));
    else if (code !== 0) for (const line of readFileSync(join(out, `${name}.log`), "utf8").split("\n").filter((l) => /^FAIL|Error/.test(l)).slice(0, 30)) console.log(`     ${line}`);
  }
  if (!values.only) {
    const shots = await run("state-shots", [base, String(CHROME_PORT), join(out, "pictures")], join(out, "state-shots.log"));
    console.log(`pictures: state-shots exit ${shots} (not a gate)`);
  }
} catch (e) {
  console.error(`walk: ${e.message}`);
  failed++;
} finally {
  await stop();
}
console.log(failed ? `walk: ${failed} check(s) fail` : "walk: every check passes");
process.exit(failed ? 1 : 0);
