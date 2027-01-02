import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { connect, type AddressInfo, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { connect as connectTls } from "node:tls";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { CHECKED_COMMIT, CHECKED_RELEASE, LINUX_ARCHIVE_SHA256 } from "~/lib/cli";
import { REFERENCE } from "~/lib/docs/docs";

import { RUNS as NETWORK_RUN_ARGS } from "../../scripts/network-runs.mjs";
import { checkedRelease, engineRuns, enter, makeCertificate, NETWORK, networkCommands, record, runsToRecord, TEST_NETWORK_RUNS } from "../../scripts/recorded-runs.mjs";
import { HOST_PORTS, mailServer } from "../../scripts/test-network-host.mjs";

// The script that records the runs of the engine and local network commands on a GitHub runner. Its `record` action
// runs there only (workflow "Recorded runs"); what it decides before and after the runs is checked here.

const WORKFLOW = readFileSync(fileURLToPath(new URL("../../.github/workflows/recorded-runs.yml", import.meta.url)), "utf8");

describe("the release of the recorded runs", () => {
  it("is the one the site names, read from src/lib/cli.ts", () => {
    expect(checkedRelease()).toEqual({ tag: CHECKED_RELEASE, commit: CHECKED_COMMIT, sha256: LINUX_ARCHIVE_SHA256 });
  });

  it("is refused in any other form, as it goes into the commands of a workflow", () => {
    const source = (tag: string) => `export const CHECKED_RELEASE = "${tag}";\nexport const CHECKED_COMMIT = "${"a".repeat(40)}";\nexport const LINUX_ARCHIVE_SHA256 = "${"b".repeat(64)}";\n`;
    expect(checkedRelease(source("v2.0.1")).tag).toBe("v2.0.1");
    for (const tag of ["v2.0", "v2.0.1; id", "v2.0.1\\nX=1", ""]) expect(() => checkedRelease(source(tag)), tag).toThrow(/CHECKED_RELEASE/);
  });
});

describe("the recorded runs", () => {
  it("cover every command page without an output that the network runs leave, but for three", () => {
    const bare = REFERENCE.commands.map((c) => c.path).filter((path) => REFERENCE.examples[path]!.output === null);
    const recorded = [...NETWORK_RUN_ARGS.map(([path]) => path), ...runsToRecord({ sweep: true }).map((run) => run.path)];
    // engine install asks a person before its download; dns check needs IPv6; domain list has no small, stable answer.
    expect([...recorded, "engine install", "network dns check", "network domain list"].sort()).toEqual(bare.sort());
  });

  it("type the engine commands as the reference shows them", () => {
    const runs = engineRuns();
    expect(runs).toHaveLength(14);
    for (const run of runs) expect(`toolips ${run.args.join(" ")}`).toBe(REFERENCE.examples[run.path]!.command);
  });

  it("give --yes to the sweep only, and run the sweep only when a person approved it", () => {
    const yes = (sweep: boolean) => runsToRecord({ sweep }).filter((run) => run.args.includes("--yes")).map((run) => run.path);
    expect(yes(false)).toEqual([]);
    expect(yes(true)).toEqual(["network ip list"]);
    expect(runsToRecord({ sweep: false }).map((run) => run.path)).not.toContain("network ip list");
  });

  it("keep a good run, with its release and day, and say when it ran on the test network", () => {
    const facts = { tag: "v9.9.9", date: "2030-01-02", runner: ["/home/someone"] };
    const { recorded, faults } = record(
      [
        { path: "video show", args: ["video", "show", "talk.mp4"] },
        { path: "network email test", node: "client", args: ["network", "email", "test", "mail.example.com"] },
      ],
      () => ({ status: 0, output: "fine" }),
      facts,
    );
    expect(faults).toEqual([]);
    expect(recorded).toEqual({
      "video show": { command: "toolips video show talk.mp4", tag: "v9.9.9", date: "2030-01-02", output: "fine" },
      "network email test": { command: "toolips network email test mail.example.com", tag: "v9.9.9", date: "2030-01-02", output: "fine", testNetwork: true },
    });
  });

  it("leave out a run that failed, printed nothing or names the runner, and say which and why", () => {
    const answers: Record<string, { status: number | null; output: string }> = {
      "engine list": { status: 0, output: "ffmpeg: /home/someone/bin/ffmpeg" },
      "engine test": { status: 3, output: "ENGINE_MISSING" },
      "video show": { status: null, output: "" },
      "audio trim": { status: 0, output: "" },
    };
    const { recorded, faults } = record(Object.keys(answers).map((path) => ({ path, args: path.split(" ") })), (run) => answers[run.path]!, { tag: "v9.9.9", date: "2030-01-02", runner: ["/home/someone", ""] });
    expect(recorded).toEqual({});
    expect(faults.map((fault) => fault.split("\n")[0])).toEqual([
      "engine list: the output names the runner (/home/someone)",
      "engine test: exit 3",
      "video show: exit null",
      "audio trim: printed nothing",
    ]);
  });
});

describe("the test network", () => {
  it("is made inside namespaces of its own, never in the network of the runner", () => {
    for (const command of networkCommands()) {
      const line = command.join(" ");
      expect(line).toMatch(/^ip (netns add toolips-\w+$|-n toolips-\w+ |netns exec toolips-\w+ )/);
      // A cable ends in two namespaces of the test network.
      if (line.includes(" type veth ")) expect(line).toMatch(/ netns toolips-\w+$/);
    }
  });

  it("is where every network run happens, with names and far addresses kept for documentation", () => {
    for (const run of TEST_NETWORK_RUNS) {
      expect(enter(run, {}, "someone").slice(0, 5), run.path).toEqual(["sudo", "ip", "netns", "exec", `toolips-${run.node}`]);
    }
    for (const name of Object.keys(NETWORK.names)) expect(name).toMatch(/\.example\.(com|org)$/);
    expect(NETWORK.site).toMatch(/^198\.51\.100\./);
    expect(NETWORK.mail).toMatch(/^192\.168\.1\./);
  });

  it("gives a run its environment again after sudo, as root only where the run says so", () => {
    expect(enter({ path: "x", args: [], node: "mail" }, { CI: "true" }, "someone").slice(5)).toEqual(["sudo", "-u", "someone", "env", "CI=true"]);
    expect(enter({ path: "x", args: [], node: "mail", root: true }, { CI: "true" }, "someone").slice(5)).toEqual(["env", "CI=true"]);
    expect(TEST_NETWORK_RUNS.filter((run) => run.root).map((run) => run.path)).toEqual(["network route show"]);
  });

  it("has a mail server that greets, offers STARTTLS, and speaks TLS with a certificate for its name", async () => {
    const dir = mkdtempSync(join(tmpdir(), "toolips-mail-host-"));
    const files = makeCertificate(dir, "mail.example.com");
    const tls = { cert: readFileSync(files.cert), key: readFileSync(files.key) };
    rmSync(dir, { recursive: true });
    const server = mailServer(tls);
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", () => done()));
    /** The next whole answer: its last line has a space after the code. */
    const answer = (socket: Socket) =>
      new Promise<string>((done, failed) => {
        let text = "";
        const read = (chunk: Buffer) => {
          text += chunk.toString();
          if (!/^\d{3} .*\r\n$/m.test(text)) return;
          socket.off("data", read);
          done(text);
        };
        socket.on("data", read);
        socket.once("error", failed);
      });
    const ask = (socket: Socket, line: string) => {
      const reply = answer(socket);
      socket.write(`${line}\r\n`);
      return reply;
    };
    const plain = connect((server.address() as AddressInfo).port, "127.0.0.1");
    try {
      expect(await answer(plain)).toBe("220 mail.example.com ESMTP\r\n");
      expect(await ask(plain, "EHLO localhost")).toBe("250-mail.example.com\r\n250-STARTTLS\r\n250 8BITMIME\r\n");
      expect(await ask(plain, "MAIL FROM:<a@example.com>")).toMatch(/^502 /);
      expect(await ask(plain, "STARTTLS")).toMatch(/^220 /);
      // The client checks the chain and the name: a certificate for another name would fail here.
      const secure = connectTls({ socket: plain, servername: "mail.example.com", ca: tls.cert });
      await new Promise<void>((done, failed) => {
        secure.once("secureConnect", () => done());
        secure.once("error", failed);
      });
      expect(secure.authorized).toBe(true);
      expect(await ask(secure, "EHLO localhost")).toBe("250-mail.example.com\r\n250 8BITMIME\r\n");
      expect(await ask(secure, "QUIT")).toMatch(/^221 /);
    } finally {
      plain.destroy();
      server.close();
    }
  });

  it("has the mail ports that `network email test` and `network port list` ask", () => {
    expect(HOST_PORTS).toEqual({ mail: [25, 587], web: [80] });
  });
});

describe("the workflow Recorded runs", () => {
  it("starts by hand only, reads the repository only, and uses no secret", () => {
    expect(/^on:\n((?: {2,}.*\n)+)/m.exec(WORKFLOW)![1]!.match(/^ {2}\w+:/gm)).toEqual(["  workflow_dispatch:"]);
    expect(/^permissions:\n((?: {2}.*\n)+)/m.exec(WORKFLOW)![1]).toBe("  contents: read\n");
    expect(WORKFLOW).not.toMatch(/secrets\.|github\.token/);
  });

  it("pins every action by commit and names no release itself", () => {
    const uses = WORKFLOW.match(/uses: .+/g)!;
    expect(uses.length).toBeGreaterThanOrEqual(3);
    for (const line of uses) expect(line).toMatch(/^uses: [\w./-]+@[0-9a-f]{40} # v\d/);
    for (const value of [CHECKED_RELEASE, CHECKED_COMMIT, LINUX_ARCHIVE_SHA256]) expect(WORKFLOW).not.toContain(value);
  });

  it("leaves the sweep off unless the person who starts it approves it", () => {
    expect(WORKFLOW).toMatch(/ {6}sweep:\n {8}description: .*--yes.*\n {8}type: boolean\n {8}default: false\n/);
  });
});
