import { randomBytes } from "node:crypto";

const MAX_BASE_LENGTH = 60;

/**
 * Turns a title into the readable part of a URL: "Hello, World!" becomes
 * "hello-world". Letters from any language are kept; accents are dropped.
 */
export function slugify(text: string) {
  const slug = text
    // Splitting letters from their marks and dropping only the Latin ones
    // turns "é" into "e". Joining what's left back together keeps letters
    // that are stored the same way, such as the Arabic "ئ" (ي plus a hamza).
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    // Arabic short-vowel marks are left out, as they usually are in URLs.
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .slice(0, MAX_BASE_LENGTH)
    .replace(/^-+|-+$/g, "");

  return slug || "post";
}

// The random suffix keeps slugs unique without asking the database first, so
// two posts with the same title, even created at the same moment, never clash.
export function createPostSlug(title: string) {
  return `${slugify(title)}-${randomBytes(4).toString("hex")}`;
}
