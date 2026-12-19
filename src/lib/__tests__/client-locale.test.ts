import { describe, expect, it } from "vitest";

import { pickLocale } from "../client-locale";

const base = { pathname: "/privacy", cookie: "", htmlLang: "" };

describe("pickLocale, the language of an error screen", () => {
  it("takes the prefix of the address first: it is the reader's explicit choice", () => {
    expect(pickLocale({ ...base, pathname: "/id/privacy", cookie: "lang=en", htmlLang: "en" })).toBe("id");
    expect(pickLocale({ ...base, pathname: "/en", cookie: "lang=id", htmlLang: "id" })).toBe("en");
  });

  it("then the stored choice, wherever it sits among other cookies", () => {
    expect(pickLocale({ ...base, cookie: "lang=id" })).toBe("id");
    expect(pickLocale({ ...base, cookie: "theme=dark; lang=id; other=1", htmlLang: "en" })).toBe("id");
    expect(pickLocale({ ...base, cookie: "language=id" })).toBe("en");
  });

  it("then the language the layout wrote on the document", () => {
    expect(pickLocale({ ...base, htmlLang: "id" })).toBe("id");
  });

  it("is English when nothing is known, or the value is not one of ours", () => {
    expect(pickLocale(base)).toBe("en");
    expect(pickLocale({ pathname: "/fr/privacy", cookie: "lang=fr", htmlLang: "fr" })).toBe("en");
  });
});
