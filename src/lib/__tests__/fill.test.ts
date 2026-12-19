import { describe, expect, it } from "vitest";

import { fill } from "../fill";

describe("fill", () => {
  it("substitutes every token it is given", () => {
    expect(fill("{name} {version}", { name: "toolips", version: "v0.3.0" })).toBe("toolips v0.3.0");
  });

  it("leaves an unknown token visible rather than blanking it", () => {
    // A silently dropped token reads as a typo in the copy; left in place it
    // reads as a bug and gets fixed.
    expect(fill("Release {version}", {})).toBe("Release {version}");
  });

  it("substitutes a token that appears more than once", () => {
    expect(fill("{n} of {n}", { n: 2 })).toBe("2 of 2");
  });
});
