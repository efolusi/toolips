// Dated runs of the network and web commands, for their docs pages.
//
//   node scripts/network-runs.mjs <toolips binary>
//
// docs-gen.mjs never reaches a host, so the reference keeps no output for these commands. This script runs each of
// RUNS once, at a terminal, with a released binary (check it against the release's checksums.txt first), and writes
// src/lib/cli-fixtures/network-runs.json: the command, the release that ran it, what it printed and the day of the
// run. The answers change over time (addresses, times, sizes, days left), so the page shows the real values with
// that day.
// Only the site host and public names that answer the same for anyone are asked. A command that scans a network
// or a host, that shows the network of the computer it runs on, or that asks for --yes is not run here
// (recorded-runs.mjs has those, on a network made for them), nor is
// `network dns check`: it asks every address of each name server, and on a computer without IPv6 it reports the IPv6
// ones as not answering, a fault of that computer that the page would show as one of the domain. Nor is
// `network domain list`: no public domain of ours has a small, stable list of certificates, and the docs name no
// internal host.
//
// A run that does not end in exit 0 (a public service that was down for a moment) is not written: the file keeps
// the last good run of that command, with its own release and day, and the script says so. Run it again later for
// that command. So a kept run may be of an older release than the one the site names: a target that is down does not
// block a move to a newer release, and the page names the run's own release and day. The day is the UTC day.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { AT_A_TERMINAL, printed } from "./cli-fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const NETWORK_RUNS = join(HERE, "..", "src", "lib", "cli-fixtures", "network-runs.json");

/**
 * The runs, by the command path of their docs page.
 * @type {[string, string[]][]}
 */
export const RUNS = [
  ["network dns show", ["network", "dns", "show", "example.com"]],
  ["network domain check", ["network", "domain", "check", "example.com", "--server", "1.1.1.1"]],
  ["network email check", ["network", "email", "check", "example.com"]],
  ["network http show", ["network", "http", "show", "https://example.com"]],
  ["network tls check", ["network", "tls", "check", "toolips.efolusi.com"]],
  ["web page read", ["web", "page", "read", "https://example.com"]],
  ["web page extract", ["web", "page", "extract", "https://example.com"]],
  ["web page check", ["web", "page", "check", "https://example.com"]],
  ["web site list", ["web", "site", "list", "https://example.com"]],
];

/** Today in UTC, as YYYY-MM-DD: the same day on every computer, and the day the tests compare with. */
export function today() {
  return new Date().toISOString().slice(0, 10);
}

/** The release a binary names itself. */
export function releaseOf(bin) {
  return JSON.parse(execFileSync(resolve(bin), ["version", "-o", "json"], { encoding: "utf8" })).data.version;
}

/**
 * Run `bin args` once at a terminal, in the folder `cwd` with the environment `env`. `via` is a command line to put in
 * front (recorded-runs.mjs enters its test network with it). Returns the exit code and the text as the docs keep it.
 * @param {string} bin
 * @param {string[]} args
 * @param {{ cwd: string, env: Record<string, string | undefined>, via?: string[] }} where
 */
export function runAtTerminal(bin, args, { cwd, env, via = [] }) {
  const [program, ...rest] = [...via, "python3", "-c", AT_A_TERMINAL, resolve(bin), ...args];
  const result = spawnSync(program, rest, { cwd, encoding: "utf8", env, timeout: 120_000 });
  return { status: result.status, output: printed(result.stdout ?? "") };
}

function main() {
  const [bin] = process.argv.slice(2);
  if (!bin) {
    console.error("usage: node scripts/network-runs.mjs <toolips binary>");
    process.exit(2);
  }
  const work = mkdtempSync(join(tmpdir(), "toolips-network-runs-"));
  const tag = releaseOf(bin);
  const runs = existsSync(NETWORK_RUNS) ? JSON.parse(readFileSync(NETWORK_RUNS, "utf8")) : {};
  try {
    for (const [path, args] of RUNS) {
      const result = runAtTerminal(bin, args, { cwd: work, env: { ...process.env, NO_COLOR: "1", TERM: "dumb", HOME: work } });
      const command = `toolips ${args.join(" ")}`;
      if (result.status !== 0) {
        // A kept run of another command line (its target changed) would show what this one no longer asks.
        if (runs[path]?.command !== command) delete runs[path];
        console.log(`${path}: exit ${result.status}, not written (kept: ${runs[path]?.date ?? "no run"})`);
        continue;
      }
      runs[path] = { command, tag, date: today(), output: result.output };
      console.log(`${path}: ok`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  writeFileSync(NETWORK_RUNS, `${JSON.stringify(runs, null, 2)}\n`);
  console.log(`wrote ${NETWORK_RUNS}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
