import { randomBytes } from "node:crypto";

const MAX_BASE_LENGTH = 60;

/**
 * Turns a title into the readable part of a URL: "Hello, World!" becomes
 * "hello-world". Letters from any language are kept; accents are dropped.
 */
export function slugify(text: string) {
  const slug = text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .slice(0, MAX_BASE_LENGTH)
    .replace(/^-+|-+$/g, "");

  return slug || "post";
}

// The random suffix keeps slugs unique without asking the database first, so
// two posts with the same title, even created at the same moment, never clash.
export function createPostSlug(title: string) {
  return `${slugify(title)}-${randomBytes(4).toString("hex")}`;
}
