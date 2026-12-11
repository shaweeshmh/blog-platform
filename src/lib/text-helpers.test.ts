import { describe, expect, it } from "vitest";
import { decodeSlug } from "./decode-slug";
import { excerpt } from "./excerpt";
import { formatDate } from "./format-date";

describe("excerpt", () => {
  it("keeps short text as it is, on one line", () => {
    expect(excerpt("Hello\n\n  world ", 20)).toBe("Hello world");
  });

  it("cuts long text at the end of a word and adds an ellipsis", () => {
    expect(excerpt("one two three four", 9)).toBe("one two…");
  });

  it("cuts mid-word when there are no spaces to break at", () => {
    expect(excerpt("abcdefghij", 4)).toBe("abcd…");
  });

  it("never cuts an emoji in half", () => {
    expect(excerpt("🎉🎉🎉", 2)).toBe("🎉🎉…");
  });
});

describe("decodeSlug", () => {
  it("decodes a URL-encoded slug", () => {
    expect(decodeSlug("%D9%85%D8%B1%D8%AD%D8%A8%D8%A7-1a2b3c4d")).toBe(
      "مرحبا-1a2b3c4d",
    );
  });

  it("leaves a decoded slug unchanged", () => {
    expect(decodeSlug("مرحبا-1a2b3c4d")).toBe("مرحبا-1a2b3c4d");
    expect(decodeSlug("hello-world-1a2b3c4d")).toBe("hello-world-1a2b3c4d");
  });

  it("returns a broken escape as it is instead of throwing", () => {
    expect(decodeSlug("%E0%A4%A")).toBe("%E0%A4%A");
  });
});

describe("formatDate", () => {
  it("formats Date objects and ISO strings the same way", () => {
    const iso = "2026-12-11T14:02:18.440Z";

    expect(formatDate(iso)).toBe("Dec 11, 2026");
    expect(formatDate(new Date(iso))).toBe("Dec 11, 2026");
  });

  it("uses UTC, so the server and the browser agree near midnight", () => {
    expect(formatDate("2026-12-11T23:59:00Z")).toBe("Dec 11, 2026");
  });
});
