// The categories a post can be filed under. The list is fixed: the database
// has the same values, and a test checks the two match.
export const CATEGORY_SLUGS = [
  "tech",
  "food",
  "travel",
  "books",
  "life",
] as const;

export type Category = (typeof CATEGORY_SLUGS)[number];

const names: Record<Category, string> = {
  tech: "Tech",
  food: "Food & Drink",
  travel: "Travel",
  books: "Books",
  life: "Life",
};

export function categoryName(category: Category) {
  return names[category];
}

/** Whether a value from a URL is one of the categories. */
export function isCategory(value: string): value is Category {
  return (CATEGORY_SLUGS as readonly string[]).includes(value);
}
