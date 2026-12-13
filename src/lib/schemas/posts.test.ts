import { z } from "zod";
import { describe, expect, it } from "vitest";
import {
  createPostSchema,
  listPostsQuerySchema,
  updatePostSchema,
} from "./posts";

function fieldErrors(result: z.ZodSafeParseResult<unknown>) {
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

describe("createPostSchema", () => {
  it("trims the title and content", () => {
    expect(
      createPostSchema.parse({
        title: "  Hello  ",
        content: "\n Body \n",
        category: "tech",
      }),
    ).toEqual({ title: "Hello", content: "Body", category: "tech" });
  });

  it("requires a title, content and category, even if they are only spaces", () => {
    const result = createPostSchema.safeParse({ title: "   ", content: "" });

    expect(fieldErrors(result)).toEqual({
      title: ["Title is required"],
      content: ["Content is required"],
      category: ["Choose a category"],
    });
  });

  it("only accepts the categories on the list", () => {
    const result = createPostSchema.safeParse({
      title: "Hello",
      content: "Body",
      category: "sports",
    });

    expect(fieldErrors(result)).toEqual({ category: ["Choose a category"] });
  });

  it("limits the title and content length", () => {
    const result = createPostSchema.safeParse({
      title: "a".repeat(121),
      content: "a".repeat(20_001),
      category: "tech",
    });

    expect(fieldErrors(result)).toEqual({
      title: ["Title must be 120 characters or less"],
      content: ["Content must be 20,000 characters or less"],
    });
  });

  it("drops fields the client isn't allowed to set", () => {
    expect(
      createPostSchema.parse({
        title: "Hello",
        content: "Body",
        category: "tech",
        authorId: "someone-else",
        slug: "chosen-slug",
      }),
    ).toEqual({ title: "Hello", content: "Body", category: "tech" });
  });
});

describe("updatePostSchema", () => {
  it("accepts a change to only one field", () => {
    expect(updatePostSchema.parse({ title: "New title" })).toEqual({
      title: "New title",
    });
  });

  it("accepts moving a post to another category on its own", () => {
    expect(updatePostSchema.parse({ category: "books" })).toEqual({
      category: "books",
    });
  });

  it("rejects an update with nothing to change", () => {
    const result = updatePostSchema.safeParse({ authorId: "someone-else" });

    expect(result.success).toBe(false);
    expect(result.error && z.flattenError(result.error).formErrors).toEqual([
      "Nothing to update",
    ]);
  });

  it("still validates the fields it gets", () => {
    const result = updatePostSchema.safeParse({ title: " " });

    expect(fieldErrors(result)).toEqual({ title: ["Title is required"] });
  });
});

describe("listPostsQuerySchema", () => {
  it("defaults to the first 10 posts", () => {
    expect(listPostsQuerySchema.parse({})).toEqual({ limit: 10 });
  });

  it("reads the limit and cursor from query string values", () => {
    expect(
      listPostsQuerySchema.parse({
        limit: "5",
        cursor: "2026-12-01T10:00:00.000Z_post_1",
      }),
    ).toEqual({
      limit: 5,
      cursor: { createdAt: new Date("2026-12-01T10:00:00.000Z"), id: "post_1" },
    });
  });

  it("can ask for one category", () => {
    expect(listPostsQuerySchema.parse({ category: "food" })).toEqual({
      limit: 10,
      category: "food",
    });
    expect(listPostsQuerySchema.safeParse({ category: "Food" }).success).toBe(
      false,
    );
  });

  it.each(["0", "51", "2.5", "ten"])("rejects a limit of %s", (limit) => {
    expect(listPostsQuerySchema.safeParse({ limit }).success).toBe(false);
  });
});
