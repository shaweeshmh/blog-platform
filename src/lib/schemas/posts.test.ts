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
      createPostSchema.parse({ title: "  Hello  ", content: "\n Body \n" }),
    ).toEqual({ title: "Hello", content: "Body" });
  });

  it("requires a title and content, even if they are only spaces", () => {
    const result = createPostSchema.safeParse({ title: "   ", content: "" });

    expect(fieldErrors(result)).toEqual({
      title: ["Title is required"],
      content: ["Content is required"],
    });
  });

  it("limits the title and content length", () => {
    const result = createPostSchema.safeParse({
      title: "a".repeat(121),
      content: "a".repeat(20_001),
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
        authorId: "someone-else",
        slug: "chosen-slug",
      }),
    ).toEqual({ title: "Hello", content: "Body" });
  });
});

describe("updatePostSchema", () => {
  it("accepts a change to only one field", () => {
    expect(updatePostSchema.parse({ title: "New title" })).toEqual({
      title: "New title",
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

  it("reads the limit from a query string value", () => {
    expect(listPostsQuerySchema.parse({ limit: "5", cursor: "abc" })).toEqual({
      limit: 5,
      cursor: "abc",
    });
  });

  it.each(["0", "51", "2.5", "ten"])("rejects a limit of %s", (limit) => {
    expect(listPostsQuerySchema.safeParse({ limit }).success).toBe(false);
  });
});
