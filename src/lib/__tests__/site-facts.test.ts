import { describe, expect, it } from "vitest";

import { RUNNABLE_TOOLS } from "../tools";
import { PRO_MONTHLY_USD, TOOL_COUNT } from "../site-facts";

describe("site facts", () => {
  it("derives the tool count from the runnable catalogue", () => {
    // Typed out by hand, this is the number that goes stale: the headline, the
    // search placeholder and the meta description all quote it. A coming-soon
    // tool is not something a reader can use, so it is not counted.
    expect(TOOL_COUNT).toBe(RUNNABLE_TOOLS.length);
    expect(TOOL_COUNT).toBeGreaterThan(0);
  });

  it("keeps the price the terms quote as a number, not prose", () => {
    expect(Number.isInteger(PRO_MONTHLY_USD)).toBe(true);
  });
});
