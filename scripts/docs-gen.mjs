// The reference pages of the docs, made from the command line itself at a release tag.
//
//   node scripts/docs-gen.mjs <tag> <toolips checkout>
//
// It reads the checkout at <tag> without changing it (`git archive`), builds the binary into a private folder with
// the `go` on PATH, and writes src/lib/docs/reference.json from what that binary prints:
//   - `toolips schema` (envelope {ok, command, data}): every command, its flags and the key its result sits under;
//   - `toolips list`: the commands as the command line groups them;
//   - one example per command, run at a terminal on the CLI's own e2e fixtures (EXAMPLES below);
//   - the error codes and their exit codes: `schema` does not carry them, so they are read from
//     internal/out/codes.go at the same tag. A reserved code (no command answers with it yet) is left out, as the
//     README leaves it out.
// The tag, its commit and the commit's date (the pages' dateModified and lastmod) are recorded in the file. src/__tests__/docs.test.tsx fails when the file was
// not made from the release the site names (CHECKED_RELEASE in src/lib/cli.ts).

import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { AT_A_TERMINAL, printed, RUN_TIME, withLocation } from "./cli-fixtures.mjs";

export { RUN_TIME };

const HERE = dirname(fileURLToPath(import.meta.url));
export const REFERENCE = join(HERE, "..", "src", "lib", "docs", "reference.json");

const EXIT_NAMES = {
  ExitOK: 0,
  ExitFailed: 1,
  ExitInvalid: 2,
  ExitNotFound: 3,
  ExitUnreachable: 4,
  ExitDenied: 5,
  ExitRequired: 6,
  ExitTimeout: 7,
  ExitExists: 8,
};

/**
 * One example per command, run in this order in one private folder at a terminal, as a person sees it. The input
 * files are the fixtures of the CLI's own end-to-end check at the tag (scripts/e2e/testdata: photo.png, token.jwt,
 * book.epub, dmarc.xml, message.eml) and INPUTS below; the rest are made by earlier runs. `show: false` makes an input the page does not show. A command that also has a
 * run in src/lib/cli-fixtures/samples.json uses that run's command, so the two agree (a test compares them).
 * Network commands are never run here, so the generator reaches no host. Their page shows the dated run that
 * scripts/network-runs.mjs recorded (src/lib/cli-fixtures/network-runs.json), with its release and day; without one
 * it shows the command and says why there is no output. A command that runs an engine (ffmpeg or LibreOffice, installed with `toolips engine install`) is not
 * run either: its output depends on the engine and the system, so its page shows the command and says why
 * (`engine: true`). `engine list` and `engine test` say what is installed on the computer of the run, so they are
 * shown the same way. `env` adds to the environment (the skill's dry run names the home folder as the site shows it).
 */
export const EXAMPLES = [
  { args: ["image", "merge", "photo.png", "photo.png", "photo.png", "photo.png", "--to", "four.pdf"] },
  { show: false, args: ["image", "merge", "photo.png", "--to", "a.pdf"] },
  { show: false, args: ["image", "merge", "photo.png", "photo.png", "--to", "b.pdf"] },
  { args: ["image", "convert", "photo.png", "--to", "photo.jpg"] },
  { args: ["image", "compress", "photo.jpg", "--to", "small.jpg"] },
  { args: ["image", "crop", "photo.png", "--width", "40", "--height", "30", "--to", "cropped.png"] },
  { args: ["image", "edit", "photo.png", "--grayscale", "--to", "gray.png"] },
  { args: ["image", "resize", "photo.png", "--width", "48", "--to", "resized.png"] },
  { args: ["image", "rotate", "photo.png", "--degrees", "90", "--to", "rotated.png"] },
  { args: ["image", "strip", "photo.jpg", "--to", "clean.jpg"] },
  { args: ["image", "qr", "create", "https://toolips.efolusi.com", "--to", "toolips.png"] },
  { args: ["document", "pdf", "show", "four.pdf"] },
  { args: ["document", "pdf", "page", "list", "four.pdf"] },
  { args: ["document", "pdf", "compress", "four.pdf", "--to", "compressed.pdf"] },
  { args: ["document", "pdf", "encrypt", "four.pdf", "--password-file", "password.txt", "--to", "locked.pdf"] },
  { args: ["document", "pdf", "decrypt", "locked.pdf", "--password-file", "password.txt", "--to", "unlocked.pdf"] },
  { args: ["document", "pdf", "edit", "four.pdf", "--number", "--to", "numbered.pdf"] },
  { args: ["document", "pdf", "image", "extract", "four.pdf", "--to-dir", "pictures"] },
  { args: ["document", "pdf", "merge", "a.pdf", "b.pdf", "--to", "out.pdf"] },
  { args: ["document", "pdf", "page", "delete", "four.pdf", "--pages", "2", "--to", "deleted.pdf"] },
  { args: ["document", "pdf", "page", "extract", "four.pdf", "--pages", "1-2", "--to", "extracted.pdf"] },
  { args: ["document", "pdf", "page", "move", "four.pdf", "--pages", "1", "--after", "4", "--to", "moved.pdf"] },
  { args: ["document", "pdf", "rotate", "four.pdf", "--degrees", "90", "--to", "turned.pdf"] },
  { args: ["document", "pdf", "split", "four.pdf", "--to-dir", "parts"] },
  { args: ["file", "hash", "photo.png"] },
  { args: ["file", "check", "photo.png", "--sum-file", "sums.txt"] },
  { args: ["security", "jwt", "show", "token.jwt"] },
  { args: ["agent", "skill", "install", "--dry-run"], env: { HOME: "/Users/you" } },
  { args: ["text", "encode", "hello world"] },
  { args: ["text", "decode", "aGVsbG8gd29ybGQ="] },
  { args: ["text", "hash", "abc"] },
  { args: ["security", "uuid", "create", "--version", "7"] },
  { args: ["security", "secret", "create", "--bytes", "16"] },
  { args: ["data", "json", "format", "data.json", "--sort-keys"] },
  { args: ["data", "json", "check", "data.json"] },
  { args: ["data", "json", "convert", "data.json", "--to", "data.yaml"] },
  { args: ["data", "yaml", "convert", "data.yaml", "--to", "data-again.json"] },
  { args: ["data", "csv", "convert", "data.csv", "--to", "data-csv.json"] },
  { args: ["data", "json", "show", "data.json"] },
  { args: ["data", "json", "query", "$.name", "data.json"] },
  { args: ["data", "json", "compare", "data.json", "other.json"] },
  { args: ["data", "json", "create", "schema.json", "--count", "2", "--seed", "1"] },
  { show: false, args: ["data", "json", "convert", "other.json", "--to", "other.yaml"] },
  { args: ["data", "yaml", "format", "data.yaml"] },
  { args: ["data", "yaml", "check", "data.yaml"] },
  { args: ["data", "yaml", "compare", "data.yaml", "other.yaml"] },
  { args: ["data", "xml", "format", "books.xml"] },
  { args: ["data", "xml", "check", "books.xml"] },
  { args: ["data", "xml", "convert", "books.xml", "--to", "books.json"] },
  { args: ["data", "xml", "query", "//book/title", "books.xml"] },
  { args: ["data", "toml", "format", "app.toml"] },
  { args: ["data", "toml", "check", "app.toml"] },
  { args: ["data", "toml", "convert", "app.toml", "--to", "app.json"] },
  { args: ["data", "csv", "format", "data.csv"] },
  { args: ["data", "csv", "check", "data.csv"] },
  { args: ["data", "csv", "edit", "data.csv", "--rename", "city=town", "--to", "edited.csv"] },
  { args: ["data", "csv", "split", "data.csv", "--rows", "1", "--to-dir", "rows"] },
  { args: ["data", "csv", "compare", "data.csv", "edited.csv"] },
  { args: ["data", "csv", "create", "schema.json", "--count", "2", "--seed", "1"] },
  { args: ["text", "edit", "hello world", "--replace", "o", "--with", "0"] },
  { args: ["text", "query", "o", "hello world"] },
  { args: ["text", "split", "--file", "notes.md", "--headings"] },
  { args: ["text", "create", "lorem", "--words", "8"] },
  { args: ["document", "pdf", "check", "four.pdf"] },
  { args: ["document", "pdf", "resize", "four.pdf", "--paper", "A4", "--to", "a4.pdf"] },
  { args: ["document", "pdf", "crop", "four.pdf", "--margin", "10", "--to", "cropped.pdf"] },
  { args: ["document", "pdf", "strip", "four.pdf", "--to", "stripped.pdf"] },
  { args: ["document", "pdf", "image", "list", "four.pdf"] },
  { args: ["document", "pdf", "bookmark", "edit", "four.pdf", "--from", "bookmarks.json", "--to", "marked.pdf"] },
  { args: ["document", "pdf", "bookmark", "list", "marked.pdf"] },
  { args: ["document", "pdf", "attachment", "list", "four.pdf"] },
  { args: ["document", "pdf", "attachment", "extract", "four.pdf", "--to-dir", "attachments"] },
  { args: ["document", "pdf", "form", "show", "form.pdf"] },
  { args: ["document", "pdf", "form", "edit", "form.pdf", "--from", "form.json", "--to", "filled.pdf"] },
  { args: ["document", "markdown", "format", "notes.md"] },
  { args: ["document", "markdown", "convert", "notes.md", "--to", "notes.html"] },
  { args: ["document", "html", "read", "notes.html"] },
  { args: ["document", "html", "format", "notes.html"] },
  { args: ["document", "html", "convert", "notes.html", "--to", "notes-again.md"] },
  { args: ["document", "mail", "read", "message.eml"] },
  { args: ["document", "mail", "extract", "message.eml", "--to-dir", "mail"] },
  { args: ["document", "ebook", "read", "book.epub"] },
  { args: ["image", "compare", "photo.png", "gray.png"] },
  { args: ["image", "qr", "read", "toolips.png"] },
  { args: ["image", "barcode", "create", "TOOLIPS-1", "--to", "barcode.png"] },
  { args: ["image", "icon", "create", "photo.png", "--to", "icon.ico"] },
  { args: ["image", "chart", "create", "sales.csv", "--to", "chart.svg"] },
  { args: ["image", "color", "convert", "#3366cc"] },
  { args: ["image", "color", "extract", "photo.png", "--colors", "3"] },
  { args: ["video", "subtitle", "convert", "talk.srt", "--to", "talk.vtt"] },
  { args: ["video", "subtitle", "edit", "talk.srt", "--shift", "2s", "--to", "later.srt"] },
  { args: ["time", "show", "2026-12-29T10:00:00Z", "--zone", "Asia/Jakarta"] },
  { args: ["time", "convert", "2026-12-29T10:00:00Z", "--zone", "Asia/Jakarta"] },
  { args: ["time", "compare", "2026-01-01", "2026-12-29", "--in", "UTC"] },
  { args: ["time", "cron", "show", "0 9 * * 1-5", "--since", "2026-12-29T00:00:00Z", "--count", "3", "--zone", "UTC"] },
  { args: ["number", "convert", "255"] },
  { args: ["number", "unit", "convert", "5 km", "mi"] },
  { args: ["security", "password", "check", "--password-file", "password.txt"] },
  { args: ["security", "password", "hash", "--password-file", "password.txt"] },
  { args: ["security", "certificate", "show", "site.crt"] },
  { args: ["security", "certificate", "check", "site.crt", "--host", "example.com"] },
  { args: ["security", "certificate", "convert", "site.crt", "--format", "der", "--to", "site.der"] },
  { args: ["network", "email", "read", "dmarc.xml"] },
  { args: ["snippet", "create", "sum", "--step", "file hash", "--description", "checksum of files"] },
  { args: ["snippet", "list"] },
  { args: ["snippet", "show", "sum"] },
  { args: ["snippet", "edit", "sum", "--description", "SHA-256 of files"] },
  { args: ["snippet", "exec", "sum", "photo.png"] },
  { args: ["snippet", "rename", "sum", "checksum"] },
  { args: ["snippet", "remove", "checksum"] },
  { args: ["config", "show"] },
  { args: ["config", "set", "pretty", "true"] },
  { args: ["config", "get", "pretty"] },
  { args: ["archive", "create", "photo.png", "notes.md", "--to", "files.zip"] },
  { args: ["archive", "list", "files.zip"] },
  { args: ["archive", "check", "files.zip"] },
  { args: ["archive", "convert", "files.zip", "--to", "files.tar.gz"] },
  { args: ["archive", "extract", "files.tar.gz", "--to-dir", "unpacked"] },
  { args: ["file", "show", "photo.png", "four.pdf"] },
  { args: ["file", "list", "unpacked"] },
  { args: ["file", "compare", "photo.png", "unpacked/photo.png"] },
  { args: ["file", "move", "unpacked/notes.md", "unpacked/notes-old.md"] },
  { args: ["file", "encrypt", "notes.md", "--passphrase-file", "password.txt"] },
  { args: ["file", "decrypt", "notes.md.age", "--passphrase-file", "password.txt", "--to", "notes-open.md"] },
  { args: ["engine", "uninstall", "ffmpeg"] },
  { args: ["status"] },
  { args: ["list"] },
  { args: ["schema"] },
  { args: ["version"] },
  { engine: true, args: ["engine", "list"] },
  { engine: true, args: ["engine", "test", "ffmpeg"] },
  { engine: true, args: ["video", "convert", "talk.mov", "--to", "talk.mp4"] },
  { engine: true, args: ["video", "compress", "talk.mp4", "--to", "small.mp4"] },
  { engine: true, args: ["video", "trim", "talk.mp4", "--start", "00:10", "--end", "00:40", "--to", "part.mp4"] },
  { engine: true, args: ["video", "extract", "talk.mp4", "--to", "talk.m4a"] },
  { engine: true, args: ["video", "show", "talk.mp4"] },
  { engine: true, args: ["audio", "convert", "talk.wav", "--to", "talk.mp3"] },
  { engine: true, args: ["audio", "compress", "talk.mp3", "--bitrate", "96", "--to", "small.mp3"] },
  { engine: true, args: ["audio", "trim", "talk.mp3", "--start", "00:10", "--end", "00:40", "--to", "part.mp3"] },
  { engine: true, args: ["document", "word", "convert", "report.docx", "--to", "report.pdf"] },
  { engine: true, args: ["document", "sheet", "convert", "sales.xlsx", "--to", "sales.pdf"] },
  { engine: true, args: ["document", "slide", "convert", "talk.pptx", "--to", "talk.pdf"] },
  { engine: true, args: ["document", "pdf", "convert", "four.pdf", "--to", "four.docx"] },
  { network: true, args: ["network", "dns", "show", "efolusi.com"] },
  { network: true, args: ["network", "domain", "list", "efolusi.com"] },
  { network: true, args: ["network", "email", "check", "efolusi.com"] },
  { network: true, args: ["network", "http", "show", "https://toolips.efolusi.com"] },
  { network: true, args: ["network", "tls", "check", "toolips.efolusi.com"] },
  { network: true, args: ["network", "dns", "check", "efolusi.com"] },
  { network: true, args: ["network", "domain", "check", "efolusi.com"] },
  { network: true, args: ["network", "email", "test", "mail.example.com"] },
  { network: true, args: ["network", "ip", "list", "192.168.1.0/24"] },
  { network: true, args: ["network", "port", "list", "toolips.efolusi.com"] },
  { network: true, args: ["network", "route", "show", "toolips.efolusi.com"] },
  { network: true, args: ["web", "page", "read", "https://toolips.efolusi.com"] },
  { network: true, args: ["web", "page", "extract", "https://toolips.efolusi.com"] },
  { network: true, args: ["web", "page", "check", "https://toolips.efolusi.com"] },
  { network: true, args: ["web", "site", "list", "https://toolips.efolusi.com"] },
  { network: true, args: ["engine", "install", "ffmpeg"] },
];

/**
 * The input files of the examples added in v1.3.0, written by hand: small enough to read on the page. site.crt is a
 * self-signed certificate for example.com, made once with openssl (no private key is kept anywhere), valid to 2036.
 */
export const INPUTS = {
  "other.json": '{"id":1,"name":"a, b","tags":["x","y"]}\n',
  "schema.json": '{"type":"object","properties":{"name":{"type":"string"},"age":{"type":"integer","minimum":0,"maximum":99}},"required":["name","age"]}\n',
  "books.xml": '<?xml version="1.0"?>\n<books><book id="1"><title>Go</title></book><book id="2"><title>Rust</title></book></books>\n',
  "app.toml": 'title = "Toolips"\n[owner]\nname = "ann"\n',
  "notes.md": "# Notes\n\nSome *text*  here.\n\n## Part two\n\nMore text.\n",
  "sales.csv": "label,value\nmon,3\ntue,5\nwed,2\n",
  "talk.srt": "1\n00:00:01,000 --> 00:00:03,000\nHello\n\n2\n00:00:04,000 --> 00:00:06,000\nWorld\n",
  "bookmarks.json": '[{"title":"Start","page":1},{"title":"End","page":4}]\n',
  "form.json": '{"name":"Ann"}\n',
  "site.crt": `-----BEGIN CERTIFICATE-----
MIIBeTCCAR6gAwIBAgIUB8ZaCwERSzpT9LYbuPsjHeFuMlgwCgYIKoZIzj0EAwIw
FjEUMBIGA1UEAwwLZXhhbXBsZS5jb20wHhcNMjYxMjI4MjMzNTMzWhcNMzYxMjI1
MjMzNTMzWjAWMRQwEgYDVQQDDAtleGFtcGxlLmNvbTBZMBMGByqGSM49AgEGCCqG
SM49AwEHA0IABORemJCn+gPE11CsAnIh+0plqiwwHxn+Nd3iXqS42t4FSW/oDDzF
iUWFdBS5cuHsC1gI+XXPy0RT5bvgAKZAIvyjSjBIMB0GA1UdDgQWBBSSIRumIeHT
TfnDnNqtyFGzmqVLhTAPBgNVHRMBAf8EBTADAQH/MBYGA1UdEQQPMA2CC2V4YW1w
bGUuY29tMAoGCCqGSM49BAMCA0kAMEYCIQD4OaclXONZsJcmXi6qgrRwtD9wBhsx
Fgh32AuHhZN8gwIhAOhyqscg2OoEOpSA8lh/JflFDAl9M6qv3RF6KwoFIo0L
-----END CERTIFICATE-----
`,
};

/** A one-page PDF with one empty text field, `name`: the form that `document pdf form show` and `edit` read. */
export function formPdf() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [4 0 R] /DA (/Helv 0 Tf 0 g) /DR << /Font << /Helv 5 0 R >> >> >> >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Annots [4 0 R] >>",
    "<< /Type /Annot /Subtype /Widget /FT /Tx /T (name) /Rect [20 150 200 170] /P 3 0 R /DA (/Helv 12 Tf 0 g) /F 4 >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];
  let out = "%PDF-1.7\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out;
}

/** What stands in an output where a second run would print something else. */
export const GO_BUILD = "<Go version and system of the build>";
export const RANDOM = "<a new random value>";
export const DAYS_LEFT = "<days left on the day of the run>";
export const SETTINGS_FOLDER = "<the settings folder of your system>";

/**
 * An output as the reference keeps it: the parts that differ between two runs of the same tag replaced by a fixed
 * marker, so the same tag always gives the same file. `document pdf show` prints when the PDF was made, `version`
 * the Go version and system of the computer that built it, `security uuid create` and `security secret create` a new
 * random value, `security password hash` a new salt, `security certificate show` the days left on the day of the run, `file show` when each file was changed, and
 * `snippet` and `config show` the settings folder of the computer.
 */
export function maskRun(path, output) {
  if (path === "document pdf show") return output.replace(/^(\s+(?:created|modified)\s+)\S+$/gm, `$1${RUN_TIME}`);
  // A new UUID or secret is random on every run: each value line is the marker.
  if (path === "security uuid create" || path === "security secret create") return output.replace(/^\S+$/gm, RANDOM);
  // file show prints when each file was last changed, which is the time of the run.
  if (path === "file show") return output.replace(/, \S+Z$/gm, `, ${RUN_TIME}`);
  if (path === "version") return output.replace(/\(go[^)]*\)/, `(${GO_BUILD})`);
  if (path === "security password hash") return output.replace(/^\$argon2id\$\S+$/gm, RANDOM);
  if (path === "security certificate show") return output.replace(/^(\s+state\s+)\d+ days left$/m, `$1${DAYS_LEFT}`);
  if (path.startsWith("snippet ") || path === "config show") return output.replace(/^file: .+$/gm, `file: ${SETTINGS_FOLDER}`);
  return output;
}

/** A command line as a person types it: an argument with a space is quoted. */
export function commandLine(args) {
  return `toolips ${args.map((a) => (a.includes(" ") ? `"${a}"` : a)).join(" ")}`;
}

/** The command an example runs: the longest command path its arguments start with. */
export function examplePath(args, paths) {
  return paths.filter((p) => args.slice(0, p.split(" ").length).join(" ") === p).sort((a, b) => b.length - a.length)[0];
}

/** Run the examples with the binary `bin` in the folder `work`, which holds the fixtures. Returns path to example. */
function runExamples(bin, work, paths) {
  const examples = {};
  writeFileSync(join(work, "password.txt"), "toolips-docs\n");
  // The data files of the CLI's own end-to-end check at v1.1.1 (scripts/e2e.sh), byte for byte.
  writeFileSync(join(work, "data.json"), '{"id":12345678901234567890,"name":"a, b","tags":["x"]}\n');
  writeFileSync(join(work, "data.csv"), 'name,city\nann,"New\nYork"\n');
  for (const [name, text] of Object.entries(INPUTS)) writeFileSync(join(work, name), text);
  writeFileSync(join(work, "form.pdf"), formPdf());
  // snippet and config keep their files in the settings folder under HOME: a private one, inside the work folder.
  const home = join(work, "home");
  mkdirSync(home);
  for (const ex of EXAMPLES) {
    const path = examplePath(ex.args, paths);
    if (!path) throw new Error(`example names no command: ${ex.args.join(" ")}`);
    if (ex.network) {
      examples[path] = { command: commandLine(ex.args), output: null };
      continue;
    }
    if (ex.engine) {
      examples[path] = { command: commandLine(ex.args), output: null, engine: true };
      continue;
    }
    // image strip removes a location, so photo.jpg gets one before its run (the same block as the site's samples).
    if (path === "image strip") writeFileSync(join(work, "photo.jpg"), withLocation(readFileSync(join(work, "photo.jpg"))));
    // file check reads the checksum list file hash writes, made before its run.
    if (path === "file check") writeFileSync(join(work, "sums.txt"), execFileSync(bin, ["file", "hash", "photo.png", "-o", "text"], { cwd: work, encoding: "utf8" }));
    const result = spawnSync("python3", ["-c", AT_A_TERMINAL, bin, ...ex.args], {
      cwd: work,
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1", TERM: "dumb", HOME: home, ...(ex.env ?? {}) },
    });
    if (result.status !== 0) throw new Error(`example failed (exit ${result.status}): ${commandLine(ex.args)}\n${result.stdout}`);
    if (ex.show !== false) examples[path] = { command: commandLine(ex.args), output: maskRun(path, printed(result.stdout)) };
  }
  const missing = paths.filter((p) => !(p in examples));
  if (missing.length) throw new Error(`no example for: ${missing.join(", ")}`);
  return examples;
}

/** The error codes of codes.go, in the order they are defined, without the reserved ones. */
export function parseCodes(source) {
  const codes = [];
  for (const m of source.matchAll(/=\s*(def|reserved)\("([A-Z_]+)",\s*(Exit[A-Za-z]+)\)/g)) {
    const exit = EXIT_NAMES[m[3]];
    if (exit === undefined) throw new Error(`codes.go: unknown exit name ${m[3]}`);
    if (m[1] === "def") codes.push({ code: m[2], exit });
  }
  if (!codes.length) throw new Error("codes.go: no error codes found");
  return codes;
}

/** The `data` of a JSON envelope, after checking that the command answered ok. */
export function envelopeData(text, command) {
  const env = JSON.parse(text);
  if (env.ok !== true || env.command !== command) throw new Error(`toolips ${command}: not an ok envelope`);
  return { data: env.data, version: env.meta?.version };
}

/** The reference file from what the binary printed and codes.go held. */
export function buildReference({ tag, commit, date, schemaText, listText, codesSource, examples = {} }) {
  const schema = envelopeData(schemaText, "schema");
  const list = envelopeData(listText, "list");
  if (schema.version !== tag) throw new Error(`the binary says ${schema.version}, not ${tag}`);
  return {
    tag,
    commit,
    date,
    global_flags: schema.data.global_flags,
    commands: schema.data.commands,
    list: list.data,
    codes: parseCodes(codesSource),
    examples,
  };
}

function main() {
  const [tag, repo] = process.argv.slice(2);
  if (!tag || !repo) {
    console.error("usage: node scripts/docs-gen.mjs <tag> <toolips checkout>");
    process.exit(2);
  }
  const git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" });
  const commit = git("rev-parse", `${tag}^{commit}`).trim();
  const date = git("log", "-1", "--format=%cs", commit).trim();
  const work = mkdtempSync(join(tmpdir(), "toolips-docs-"));
  try {
    const src = join(work, "src");
    mkdirSync(src);
    execFileSync("sh", ["-c", 'git -C "$1" archive "$2" | tar -x -C "$3"', "sh", repo, tag, src]);
    const bin = join(work, "toolips");
    execFileSync("go", ["build", "-trimpath", "-ldflags", `-s -w -X github.com/sgnd/toolips/internal/cli.Version=${tag}`, "-o", bin, "./cmd/toolips"], {
      cwd: src,
      env: { ...process.env, CGO_ENABLED: "0" },
      stdio: ["ignore", "inherit", "inherit"],
    });
    const run = (...args) => execFileSync(bin, [...args, "-o", "json"], { encoding: "utf8", cwd: work, env: { ...process.env, NO_COLOR: "1" } });
    const fixtures = join(work, "run");
    mkdirSync(fixtures);
    for (const name of ["photo.png", "token.jwt", "book.epub", "dmarc.xml", "message.eml"]) copyFileSync(join(src, "scripts", "e2e", "testdata", name), join(fixtures, name));
    const paths = JSON.parse(run("schema")).data.commands.map((c) => c.path);
    const reference = buildReference({
      examples: runExamples(bin, fixtures, paths),
      tag,
      commit,
      date,
      schemaText: run("schema"),
      listText: run("list"),
      codesSource: readFileSync(join(src, "internal", "out", "codes.go"), "utf8"),
    });
    mkdirSync(dirname(REFERENCE), { recursive: true });
    writeFileSync(REFERENCE, `${JSON.stringify(reference, null, 2)}\n`);
    console.log(`wrote ${REFERENCE}: ${reference.commands.length} commands, ${reference.codes.length} error codes, ${tag}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
