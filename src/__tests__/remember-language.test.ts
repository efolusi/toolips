import { afterEach, describe, expect, it, vi } from "vitest";

// No DOM here: the effect runs at once, and `document` is a stub that keeps what the component writes.
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), useEffect: (run: () => void) => run() }));

import { RememberLanguage } from "~/components/RememberLanguage";

afterEach(() => vi.unstubAllGlobals());

describe("RememberLanguage", () => {
  it.each(["en", "id"] as const)("stores %s with Meridian's cookie: one year, the whole site, Lax and Secure", (lang) => {
    const doc = { cookie: "" };
    vi.stubGlobal("document", doc);
    expect(RememberLanguage({ lang })).toBeNull();
    expect(doc.cookie).toBe(`lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`);
  });
});
