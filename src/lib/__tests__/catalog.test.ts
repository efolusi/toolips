import { describe, expect, it } from "vitest";

import { addedIn } from "../catalog";
import { AGENT_COMMAND, BUILT_INS, COMMANDS, EXPERIMENTAL, TOOL_COMMANDS } from "../cli";
import { AVAILABLE_TOOLS, KINDS } from "../facts";
import { ICONS } from "~/components/icons/IconSet";

// The catalog (src/lib/catalog.json) is the one list of tools every page shows. Its available tools are exactly the
// commands of the release the site names, from `toolips schema`; everything else is Coming soon.

describe("the catalog", () => {
  it("lists as available exactly the commands of the release, less the built-ins and the agent command", () => {
    const available = AVAILABLE_TOOLS.map((tool) => tool.cmd).sort();
    const want = COMMANDS.map((c) => c.path).filter((path) => !(BUILT_INS as readonly string[]).includes(path) && path !== AGENT_COMMAND).sort();
    expect(available).toEqual(want);
    expect(TOOL_COMMANDS.map((c) => c.path).sort()).toEqual(want);
  });

  it("is 137 tools of 156 commands in v1.5.2, the count every page shows", () => {
    expect(AVAILABLE_TOOLS).toHaveLength(137);
    expect(COMMANDS).toHaveLength(156);
  });

  it("says on each card which engine its tools need first, and the command that fetches it", () => {
    let named = 0;
    for (const kind of KINDS) {
      const engines = new Set(kind.tools.flatMap((tool) => COMMANDS.filter((c) => c.path === tool.cmd && c.needs).map((c) => c.needs!)));
      for (const engine of engines) {
        for (const lang of ["en", "id"] as const) expect(kind.line[lang], `${kind.id} ${lang}`).toContain(`toolips engine install ${engine}`);
        named++;
      }
    }
    expect(named).toBe(2);
  });

  it("names every tool and kind in both languages, with ids that appear once", () => {
    const ids = KINDS.flatMap((kind) => kind.tools.map((tool) => tool.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const kind of KINDS) {
      expect(kind.name.en && kind.name.id && kind.line.en && kind.line.id, kind.id).toBeTruthy();
      for (const tool of kind.tools) expect(tool.name.en && tool.name.id, tool.id).toBeTruthy();
    }
  });

  it("names what is coming: a Coming soon row has no command, stands after the tools that work and says what it is", () => {
    const soon = KINDS.flatMap((kind) => kind.tools.filter((tool) => tool.status === "soon"));
    expect(soon.length).toBeGreaterThan(0);
    for (const tool of soon) {
      expect(tool.cmd, tool.id).toBeUndefined();
      expect(tool.source, tool.id).toBe("plan");
      expect(tool.name.en, tool.id).not.toMatch(/\bmore\b/i);
      expect(tool.name.id, tool.id).not.toMatch(/\blagi\b|lainnya/i);
    }
    for (const kind of KINDS) {
      const states = kind.tools.map((tool) => tool.status);
      expect(states, kind.id).toEqual([...states].sort());
    }
  });

  it("gives no Coming soon row to a kind the public plan adds nothing to", () => {
    const without = KINDS.filter((kind) => kind.tools.every((tool) => tool.status === "available")).map((kind) => kind.id);
    expect(without.sort()).toEqual(["checksums", "qr", "security"]);
  });

  it("names the release a command came in, not the patch the site was checked against", () => {
    // The CHANGELOG of sgnd/toolips: the six file commands came in v1.5.0; v1.5.1 and v1.5.2 are patches that added no command.
    for (const cmd of EXPERIMENTAL) expect(addedIn(cmd), cmd).toBe("v1.5.0");
    expect(addedIn("document pdf merge")).toBe("v1.0.0");
    expect(() => addedIn("version")).toThrow(/no available tool/);
  });

  it("has an icon the site draws for every kind", () => {
    for (const kind of KINDS) expect(ICONS[kind.icon], kind.icon).toBeTruthy();
  });
});
