import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ValidationError } from "./errors";
import { parseBody, parseSearchParams } from "./validation";

const postSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
});

function jsonRequest(body: string) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

async function rejectionOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the promise to reject");
}

describe("parseBody", () => {
  it("returns the parsed body with transforms applied", async () => {
    const body = await parseBody(
      jsonRequest(JSON.stringify({ title: "  Hello  ", content: "World" })),
      postSchema,
    );

    expect(body).toEqual({ title: "Hello", content: "World" });
  });

  it("strips fields the schema doesn't know about", async () => {
    const body = await parseBody(
      jsonRequest(
        JSON.stringify({ title: "Hi", content: "There", authorId: "someone" }),
      ),
      postSchema,
    );

    expect(body).not.toHaveProperty("authorId");
  });

  it("rejects malformed JSON", async () => {
    const error = await rejectionOf(
      parseBody(jsonRequest("{not json"), postSchema),
    );

    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({
      status: 400,
      message: "Request body must be valid JSON",
    });
  });

  it("reports every invalid field", async () => {
    const error = await rejectionOf(
      parseBody(jsonRequest(JSON.stringify({ title: "   " })), postSchema),
    );

    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({
      message: "Some fields are invalid",
      fields: {
        title: ["Title is required"],
        content: [expect.any(String)],
      },
    });
  });

  it("rejects a body that isn't an object", async () => {
    const error = await rejectionOf(parseBody(jsonRequest("null"), postSchema));

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).not.toBe(
      "Some fields are invalid",
    );
  });
});

describe("parseSearchParams", () => {
  const pageSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
  });

  it("coerces values and applies defaults", () => {
    expect(
      parseSearchParams(new URLSearchParams("page=3"), pageSchema),
    ).toEqual({ page: 3 });
    expect(parseSearchParams(new URLSearchParams(), pageSchema)).toEqual({
      page: 1,
    });
  });

  it("throws a ValidationError for invalid values", () => {
    expect(() =>
      parseSearchParams(new URLSearchParams("page=0"), pageSchema),
    ).toThrow(ValidationError);
  });
});
