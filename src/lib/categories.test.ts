import { describe, expect, it } from "vitest";
import { Category } from "@/generated/prisma/enums";
import { CATEGORY_SLUGS, categoryName, isCategory } from "./categories";

describe("categories", () => {
  // The browser can't import the database's list, so the app keeps its own.
  it("are the same as the database's", () => {
    expect([...CATEGORY_SLUGS].sort()).toEqual(Object.values(Category).sort());
  });

  it("each have a name to show", () => {
    expect(CATEGORY_SLUGS.map(categoryName)).toEqual([
      "Tech",
      "Food & Drink",
      "Travel",
      "Books",
      "Life",
    ]);
  });

  it("tells a category from any other value in a URL", () => {
    expect(isCategory("travel")).toBe(true);
    expect(isCategory("Travel")).toBe(false);
    expect(isCategory("sports")).toBe(false);
  });
});
