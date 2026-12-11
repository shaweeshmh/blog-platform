import { redirect } from "next/navigation";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { NotFoundError, UnauthorizedError, ValidationError } from "./errors";
import { withErrorHandling } from "./handler";

const request = new NextRequest("http://localhost/api/test");

function callThrowing(error: unknown) {
  const handler = withErrorHandling(async () => {
    throw error;
  });
  return handler(request, {});
}

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("Database error", {
    code,
    clientVersion: "test",
  });
}

describe("withErrorHandling", () => {
  it("lets Next's own control-flow errors through", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const handler = withErrorHandling(async () => redirect("/login"));

    await expect(handler(request, {})).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT"),
    });
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("passes the handler's response through untouched", async () => {
    const handler = withErrorHandling(async () =>
      Response.json({ id: "1" }, { status: 201 }),
    );

    const response = await handler(request, {});

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "1" });
  });

  it("forwards the route context to the handler", async () => {
    const handler = withErrorHandling(
      async (_request, { params }: { params: Promise<{ id: string }> }) =>
        Response.json(await params),
    );

    const response = await handler(request, {
      params: Promise.resolve({ id: "abc" }),
    });

    expect(await response.json()).toEqual({ id: "abc" });
  });

  it("turns an ApiError into a JSON error with its status", async () => {
    const response = await callThrowing(new NotFoundError("Post not found"));

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Post not found" },
    });
  });

  it("uses the default message when none is given", async () => {
    const response = await callThrowing(new UnauthorizedError());

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "You need to sign in to do that",
      },
    });
  });

  it("includes field errors for validation failures", async () => {
    const response = await callThrowing(
      new ValidationError(undefined, { title: ["Title is required"] }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Some fields are invalid",
        fields: { title: ["Title is required"] },
      },
    });
  });

  it.each([
    ["P2002", 409, "CONFLICT"],
    ["P2025", 404, "NOT_FOUND"],
  ])("maps Prisma error %s to a %i", async (code, status, errorCode) => {
    const response = await callThrowing(prismaError(code));

    expect(response.status).toBe(status);
    expect((await response.json()).error.code).toBe(errorCode);
  });

  it.each([
    ["an unknown error", new Error("password=hunter2 in connection string")],
    ["an unmapped Prisma error", prismaError("P2003")],
    ["a thrown string", "something odd"],
  ])("hides %s behind a generic 500", async (_label, error) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await callThrowing(error);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
    });
    expect(log).toHaveBeenCalledWith(error);
  });
});
