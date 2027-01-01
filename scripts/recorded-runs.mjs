// Recorded runs of the commands that need an engine or a local network, for their docs pages.
//
//   node scripts/recorded-runs.mjs release                            prints the release the site names, as NAME=value
//   node scripts/recorded-runs.mjs record <toolips binary> <file>     runs the commands, writes the JSON file
//
// Only the workflow "Recorded runs" (.github/workflows/recorded-runs.yml) runs `record`: it installs packages and uses
// sudo on a GitHub runner that is thrown away. The file has the form of network-runs.json, by command path: the
// command, the release that ran it, what it printed and the UTC day. A run on the test network also has
// `testNetwork: true`, so its page can say so. Nothing in an output is replaced: a time or a version stays, with its day.
//
// Engines. `toolips engine install` asks a person, and a caller with CI set gets CONFIRM_REQUIRED unless it adds --yes
// for a person who agreed. Nobody is there to agree, so the workflow installs ffmpeg and LibreOffice with apt, and
// Toolips uses them from PATH, as it does for any reader who has them.
//
// Network. The runs must not show the network of a real person or company, so they run on a network made here from
// Linux network namespaces: a router, a computer, a mail host (test-network-host.mjs) and a site behind the router.
// No namespace has a way out: a run there cannot reach the runner's network or the internet. The names and the far
// addresses are those kept for documentation (RFC 2606, RFC 5737). The near range is private, as `network ip list`
// takes no public one.
//   - `network port list` runs on the mail host itself: a list of another computer's ports needs a person's yes.
//   - `network route show` runs as root, which Linux needs here for an ICMP socket.
//   - `network ip list` always needs a person's yes. It runs, with --yes, only when the person who starts the workflow
//     ticks `sweep`; otherwise it is left out and its page keeps the command only.
//
// A run that does not end in exit 0, or that prints a path or name of the runner, is not written; the script then
// prints what it got and ends with exit 1. The file keeps the other runs.

import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, hostname, tmpdir, userInfo } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { commandLine, examplePath, EXAMPLES, REFERENCE } from "./docs-gen.mjs";
import { releaseOf, runAtTerminal, today } from "./network-runs.mjs";
import { MAIL_NAME } from "./test-network-host.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_CLI = join(HERE, "..", "src", "lib", "cli.ts");

/** The release the site names, from the text of src/lib/cli.ts, so that no other file names it again. */
export function checkedRelease(source = readFileSync(SITE_CLI, "utf8")) {
  const value = (name, form) => {
    const found = new RegExp(`^export const ${name} = "(${form})";$`, "m").exec(source);
    if (!found) throw new Error(`src/lib/cli.ts has no ${name} of the expected form`);
    return found[1];
  };
  return {
    tag: value("CHECKED_RELEASE", "v\\d+\\.\\d+\\.\\d+"),
    commit: value("CHECKED_COMMIT", "[0-9a-f]{40}"),
    sha256: value("LINUX_ARCHIVE_SHA256", "[0-9a-f]{64}"),
  };
}

/**
 * One run: the command path of its page and its arguments. `node` is the computer of the test network it runs on,
 * `root` runs it as root there, and `approval` marks a run that needs a person's yes.
 * @typedef {{ path: string, args: string[], node?: string, root?: boolean, approval?: boolean }} Run
 */

/**
 * The engine commands, as the reference shows them (docs-gen.mjs, EXAMPLES), in its order: a run reads what an
 * earlier one wrote.
 * @returns {Run[]}
 */
export function engineRuns() {
  const paths = JSON.parse(readFileSync(REFERENCE, "utf8")).commands.map((c) => c.path);
  return EXAMPLES.filter((ex) => ex.engine).map(({ args }) => ({ path: examplePath(args, paths), args }));
}

/** The computers of the test network: their addresses, and the names every one of them knows. */
export const NETWORK = {
  range: "192.168.1.0/24",
  router: { near: "192.168.1.1", far: "198.51.100.1" },
  client: "192.168.1.10",
  mail: "192.168.1.20",
  site: "198.51.100.20",
  names: { [MAIL_NAME]: "192.168.1.20", "www.example.org": "198.51.100.20" },
};

/** @type {Run[]} */
export const TEST_NETWORK_RUNS = [
  { path: "network email test", node: "client", args: ["network", "email", "test", MAIL_NAME] },
  { path: "network port list", node: "mail", args: ["network", "port", "list", MAIL_NAME] },
  { path: "network route show", node: "client", root: true, args: ["network", "route", "show", "www.example.org"] },
  { path: "network ip list", node: "client", approval: true, args: ["network", "ip", "list", NETWORK.range, "--yes"] },
];

/**
 * The runs of one recording: one that needs a person's yes only when a person gave it.
 * @param {{ sweep: boolean }} approved
 */
export function runsToRecord({ sweep }) {
  return [...engineRuns(), ...TEST_NETWORK_RUNS].filter((run) => !run.approval || sweep);
}

const namespace = (node) => `toolips-${node}`;

/** The commands, each run with sudo, that make the test network. Each one acts inside a namespace of its own. */
export function networkCommands() {
  const router = namespace("router");
  const nodes = ["router", "client", "mail", "site"];
  /** A cable from the router to a computer, which sends everything to the router. */
  const cable = (node, port, address, gateway) => [
    ["ip", "-n", router, "link", "add", port, "type", "veth", "peer", "name", "eth0", "netns", namespace(node)],
    ["ip", "-n", router, "link", "set", port, "up"],
    ["ip", "-n", namespace(node), "address", "add", `${address}/24`, "dev", "eth0"],
    ["ip", "-n", namespace(node), "link", "set", "eth0", "up"],
    ["ip", "-n", namespace(node), "route", "add", "default", "via", gateway],
  ];
  return [
    ...nodes.flatMap((node) => [
      ["ip", "netns", "add", namespace(node)],
      ["ip", "-n", namespace(node), "link", "set", "lo", "up"],
    ]),
    ["ip", "-n", router, "link", "add", "near0", "type", "bridge"],
    ["ip", "-n", router, "address", "add", `${NETWORK.router.near}/24`, "dev", "near0"],
    ["ip", "-n", router, "link", "set", "near0", "up"],
    ...cable("client", "client0", NETWORK.client, NETWORK.router.near),
    ["ip", "-n", router, "link", "set", "client0", "master", "near0"],
    ...cable("mail", "mail0", NETWORK.mail, NETWORK.router.near),
    ["ip", "-n", router, "link", "set", "mail0", "master", "near0"],
    ...cable("site", "far0", NETWORK.site, NETWORK.router.far),
    ["ip", "-n", router, "address", "add", `${NETWORK.router.far}/24`, "dev", "far0"],
    ["ip", "netns", "exec", router, "sysctl", "-q", "-w", "net.ipv4.ip_forward=1"],
  ];
}

const sudo = (...args) => execFileSync("sudo", args, { stdio: ["ignore", "inherit", "inherit"] });

/** A certificate for `name` that signs itself, and its key, in `dir`. The runs trust it through SSL_CERT_FILE. */
export function makeCertificate(dir, name) {
  const files = { cert: join(dir, "host.crt"), key: join(dir, "host.key") };
  const subject = ["-subj", `/CN=${name}`, "-addext", `subjectAltName=DNS:${name}`];
  execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-days", "90", ...subject, "-keyout", files.key, "-out", files.cert], { stdio: "pipe" });
  return files;
}

/** Make the test network and start its mail host, whose certificate goes into `privateDir`. */
async function startNetwork(privateDir) {
  for (const command of networkCommands()) sudo(...command);
  // `ip netns exec` shows a namespace the files of /etc/netns/<name>/ in place of those of /etc/.
  const hosts = join(privateDir, "hosts");
  writeFileSync(hosts, ["127.0.0.1 localhost", ...Object.entries(NETWORK.names).map(([name, address]) => `${address} ${name}`), ""].join("\n"));
  for (const node of ["client", "mail"]) sudo("install", "-D", "-m", "0644", hosts, `/etc/netns/${namespace(node)}/hosts`);
  const { cert, key } = makeCertificate(privateDir, MAIL_NAME);
  const host = spawn("sudo", ["ip", "netns", "exec", namespace("mail"), process.execPath, join(HERE, "test-network-host.mjs"), cert, key], { stdio: ["pipe", "pipe", "inherit"] });
  await new Promise((ready, failed) => {
    const late = setTimeout(() => failed(new Error("the mail host of the test network did not start in 20 seconds")), 20_000);
    host.once("error", failed);
    host.once("exit", (code) => failed(new Error(`the mail host of the test network ended with exit ${code}`)));
    host.stdout.once("data", () => {
      clearTimeout(late);
      ready(undefined);
    });
  });
  return { cert, stop: () => host.stdin.end() };
}

/**
 * The command line in front of a run on the test network. sudo drops the environment, so `env` gives it again.
 * @param {Run} run
 * @param {Record<string, string>} env
 * @param {string} user
 */
export function enter({ node, root }, env, user) {
  const given = Object.entries(env).map(([name, value]) => `${name}=${value}`);
  return ["sudo", "ip", "netns", "exec", namespace(node), ...(root ? [] : ["sudo", "-u", user]), "env", ...given];
}

/** A talk of two slides as a flat OpenDocument file, which LibreOffice turns into talk.pptx. */
const SLIDES = `<?xml version="1.0" encoding="UTF-8"?>
<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.presentation">
<office:automatic-styles><style:page-layout style:name="wide"><style:page-layout-properties fo:page-width="28cm" fo:page-height="15.75cm"/></style:page-layout></office:automatic-styles>
<office:master-styles><style:master-page style:name="plain" style:page-layout-name="wide"/></office:master-styles>
<office:body><office:presentation>
${["Sales of the week", "Next week"].map((title, i) => `<draw:page draw:name="page${i + 1}" draw:master-page-name="plain"><draw:frame svg:width="20cm" svg:height="3cm" svg:x="2cm" svg:y="2cm"><draw:text-box><text:p>${title}</text:p></draw:text-box></draw:frame></draw:page>`).join("\n")}
</office:presentation></office:body></office:document>
`;

/** The input files of the engine runs, all made here: a test picture, a tone and a few words. */
function makeInputs(bin, cwd, env) {
  const run = (program, ...args) => execFileSync(program, args, { cwd, env, stdio: ["ignore", "ignore", "inherit"], timeout: 120_000 });
  const ffmpeg = (...args) => run("ffmpeg", "-hide_banner", "-loglevel", "error", ...args);
  // 45 seconds, as the trim runs take the part from 00:10 to 00:40.
  const tone = ["-f", "lavfi", "-i", "sine=frequency=440:duration=45"];
  ffmpeg("-f", "lavfi", "-i", "testsrc=duration=45:size=640x360:rate=25", ...tone, "-pix_fmt", "yuv420p", "talk.mov");
  ffmpeg(...tone, "talk.wav");

  writeFileSync(join(cwd, "report.txt"), "Report\n\nThree orders came in on Monday and five on Tuesday.\n");
  writeFileSync(join(cwd, "sales.csv"), "day,orders\nMonday,3\nTuesday,5\n");
  writeFileSync(join(cwd, "talk.fodp"), SLIDES);
  run("soffice", "--headless", "--convert-to", "docx:MS Word 2007 XML", "report.txt");
  run("soffice", "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "sales.csv");
  run("soffice", "--headless", "--convert-to", "pptx:Impress MS PowerPoint 2007 XML", "talk.fodp");

  run(resolve(bin), "image", "qr", "create", "https://toolips.efolusi.com", "--to", "page.png");
  run(resolve(bin), "image", "merge", "page.png", "page.png", "page.png", "page.png", "--to", "four.pdf");
}

/** The words of `words` that `output` holds: a path or a name of the runner has no place on a page. */
export function leaks(output, words) {
  return words.filter((word) => word && output.includes(word));
}

/**
 * Run each of `runs` with `run` and keep the good ones. Returns the file's content and a sentence per run left out.
 * @param {Run[]} runs
 * @param {(run: Run) => { status: number | null, output: string }} run
 * @param {{ tag: string, date: string, runner: string[] }} facts `runner`: the words that name the runner
 */
export function record(runs, run, { tag, date, runner }) {
  /** @type {Record<string, { command: string, tag: string, date: string, output: string, testNetwork?: true }>} */
  const recorded = {};
  /** @type {string[]} */
  const faults = [];
  for (const one of runs) {
    const { status, output } = run(one);
    const found = leaks(output, runner);
    if (status !== 0) faults.push(`${one.path}: exit ${status}\n${output}`);
    else if (!output) faults.push(`${one.path}: printed nothing`);
    else if (found.length) faults.push(`${one.path}: the output names the runner (${found.join(", ")})\n${output}`);
    else recorded[one.path] = { command: commandLine(one.args), tag, date, output, ...(one.node ? { testNetwork: true } : {}) };
  }
  return { recorded, faults };
}

async function main() {
  const [action, bin, file] = process.argv.slice(2);
  const named = checkedRelease();
  if (action === "release") {
    console.log(`TOOLIPS_TAG=${named.tag}\nTOOLIPS_COMMIT=${named.commit}\nTOOLIPS_SHA256=${named.sha256}`);
    return;
  }
  if (action !== "record" || !bin || !file) {
    console.error("usage: node scripts/recorded-runs.mjs release | record <toolips binary> <file>");
    process.exit(2);
  }
  if (process.env.GITHUB_ACTIONS !== "true") {
    console.error('record changes the computer with sudo: it runs on a GitHub runner only (workflow "Recorded runs")');
    process.exit(2);
  }
  const tag = releaseOf(bin);
  if (tag !== named.tag) throw new Error(`the binary says ${tag}, the site names ${named.tag}`);
  const sweep = process.env.SWEEP === "true";

  const work = mkdtempSync(join(tmpdir(), "toolips-recorded-"));
  const [files, home, privateDir] = ["files", "home", "private"].map((name) => join(work, name));
  for (const dir of [files, home, privateDir]) mkdirSync(dir, { mode: 0o700 });
  // Only what a run needs. PATH holds the system's own programs, so the engines are the packages of apt. CI stays set:
  // Toolips then knows that no person is at this terminal.
  const env = { PATH: "/usr/bin:/bin", LANG: "C.UTF-8", CI: "true", NO_COLOR: "1", TERM: "dumb", HOME: home, XDG_CONFIG_HOME: join(home, ".config") };
  const user = userInfo().username;
  const runner = [homedir(), hostname(), work, process.env.GITHUB_WORKSPACE ?? "", process.env.RUNNER_TEMP ?? ""];
  let network;
  try {
    makeInputs(bin, files, env);
    network = await startNetwork(privateDir);
    const networkEnv = { ...env, SSL_CERT_FILE: network.cert };
    const once = (one) => runAtTerminal(bin, one.args, { cwd: files, env, via: one.node ? enter(one, networkEnv, user) : [] });
    const { recorded, faults } = record(runsToRecord({ sweep }), once, { tag, date: today(), runner });
    const text = `${JSON.stringify(recorded, null, 2)}\n`;
    writeFileSync(file, text);
    console.log(`${text}wrote ${Object.keys(recorded).length} runs${sweep ? "" : "; network ip list was left out: nobody approved the sweep"}`);
    for (const fault of faults) console.error(`not written: ${fault}`);
    if (faults.length) process.exitCode = 1;
  } finally {
    network?.stop();
    // With sudo: the run as root may have left a file of root here.
    sudo("rm", "-rf", "--", work);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
