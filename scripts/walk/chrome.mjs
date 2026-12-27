// chrome.mjs: the one way the walk starts a headless Chrome or Chromium. Every check talks to the browser this starts.
// Scroll bars are hidden, so no scroll bar strip shows in pictures or widths. The profile lives in a fresh temp folder.
// The browser is CHROME_PATH when set, else the first one found: Google Chrome on macOS, or google-chrome, chromium
// or chromium-browser on the PATH (GitHub's ubuntu runner has google-chrome).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, openSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MAC = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];

export function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (process.platform === "darwin" && existsSync(MAC)) return MAC;
  for (const name of NAMES) {
    const r = spawnSync("sh", ["-c", `command -v ${name}`], { encoding: "utf8" });
    if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  }
  throw new Error("no Chrome or Chromium found: set CHROME_PATH");
}

// Starts the browser on a DevTools port and waits until the port answers. Returns { child, port, profile }.
export async function startChrome(port, logFile) {
  const profile = mkdtempSync(join(tmpdir(), "walk-chrome-"));
  // a server with no mouse reports hover:none, so (hover:hover) styles never apply; report a fine pointer that hovers,
  // as a desktop browser does (Blink hover type 2 = hover, pointer type 4 = fine)
  const args = ["--headless=new", "--hide-scrollbars", "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4", "--use-mock-keychain", "--password-store=basic",
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check"];
  // A CI runner gives no user namespace for Chrome's sandbox; the walk only opens the local preview of this site.
  if (process.platform === "linux" && process.env.CI) args.push("--no-sandbox");
  const out = logFile ? openSync(logFile, "a") : "ignore";
  const child = spawn(findChrome(), [...args, "about:blank"], { stdio: ["ignore", out, out] });
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error(`Chrome stopped with code ${child.exitCode}`);
    try { if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) return { child, port, profile }; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  child.kill();
  throw new Error(`Chrome did not answer on port ${port} within 20 s`);
}
