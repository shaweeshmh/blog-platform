import { z } from "zod";
import { describe, expect, it } from "vitest";
import { createCommentSchema, listCommentsQuerySchema } from "./comments";

function fieldErrors(result: z.ZodSafeParseResult<unknown>) {
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

describe("createCommentSchema", () => {
  it("trims the comment", () => {
    expect(createCommentSchema.parse({ content: "\n Nice post \n" })).toEqual({
      content: "Nice post",
    });
  });

  it("rejects a comment that is only spaces", () => {
    const result = createCommentSchema.safeParse({ content: "   " });

    expect(fieldErrors(result)).toEqual({ content: ["Comment is required"] });
  });

  it("allows 2,000 characters and no more", () => {
    expect(
      createCommentSchema.safeParse({ content: "a".repeat(2_000) }).success,
    ).toBe(true);
    expect(
      fieldErrors(
        createCommentSchema.safeParse({ content: "a".repeat(2_001) }),
      ),
    ).toEqual({ content: ["Comment must be 2,000 characters or less"] });
  });
});

describe("listCommentsQuerySchema", () => {
  it("defaults to 20 comments per page", () => {
    expect(listCommentsQuerySchema.parse({})).toEqual({ limit: 20 });
  });

  it("reads the limit from the query string and caps it at 50", () => {
    expect(listCommentsQuerySchema.parse({ limit: "5" }).limit).toBe(5);
    expect(listCommentsQuerySchema.safeParse({ limit: "51" }).success).toBe(
      false,
    );
  });
});
