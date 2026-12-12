import { describe, expect, it } from "vitest";
import { createPostSlug, slugify } from "./slug";

describe("slugify", () => {
  it("lowercases words and joins them with dashes", () => {
    expect(slugify("Hello, World! It's 2026")).toBe("hello-world-it-s-2026");
  });

  it("drops accents", () => {
    expect(slugify("Café crème")).toBe("cafe-creme");
  });

  it("keeps letters from other languages", () => {
    expect(slugify("مرحبا بالعالم")).toBe("مرحبا-بالعالم");
  });

  it("keeps Arabic letters with a hamza whole", () => {
    expect(slugify("عن القراءة البطيئة")).toBe("عن-القراءة-البطيئة");
    expect(slugify("أسئلة ومسؤولية")).toBe("أسئلة-ومسؤولية");
  });

  it("leaves out Arabic short-vowel marks", () => {
    expect(slugify("مَرْحَبًا")).toBe("مرحبا");
  });

  it("keeps the vowel signs other scripts need", () => {
    expect(slugify("नमस्ते दुनिया")).toBe("नमस्ते-दुनिया");
  });

  it("trims dashes from both ends", () => {
    expect(slugify("  --Hello--  ")).toBe("hello");
  });

  it("falls back to 'post' when nothing usable is left", () => {
    expect(slugify("!!! ???")).toBe("post");
    expect(slugify("🎉🎉")).toBe("post");
  });

  it("limits the length without leaving a dash at the end", () => {
    const slug = slugify(`${"a".repeat(59)} more words`);

    expect(slug).toBe("a".repeat(59));
  });
});

describe("createPostSlug", () => {
  it("adds a random suffix to the readable part", () => {
    expect(createPostSlug("My first post")).toMatch(
      /^my-first-post-[0-9a-f]{8}$/,
    );
  });

  it("gives two posts with the same title different slugs", () => {
    expect(createPostSlug("Same title")).not.toBe(createPostSlug("Same title"));
  });
});
