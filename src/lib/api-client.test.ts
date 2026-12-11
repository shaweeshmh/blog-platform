import { describe, expect, it } from "vitest";
import { apiError, mockFetch } from "@test/fixtures";
import { ApiRequestError, apiRequest } from "./api-client";

describe("apiRequest", () => {
  it("returns the parsed JSON body", async () => {
    mockFetch(Response.json({ user: null }));

    await expect(apiRequest("/api/auth/me")).resolves.toEqual({ user: null });
  });

  it("sends the body as JSON", async () => {
    const fetchMock = mockFetch(Response.json({}));

    await apiRequest("/api/auth/login", { method: "POST", body: { a: 1 } });

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"a":1}',
    });
  });

  it("returns nothing for 204 No Content", async () => {
    mockFetch(new Response(null, { status: 204 }));

    await expect(apiRequest("/api/auth/logout")).resolves.toBeUndefined();
  });

  it("throws the code and message the API sent", async () => {
    mockFetch(apiError(409, "CONFLICT", "That email is taken"));

    await expect(apiRequest("/api/auth/register")).rejects.toMatchObject({
      name: "ApiRequestError",
      status: 409,
      code: "CONFLICT",
      message: "That email is taken",
    });
  });

  it("still throws a readable error when the response isn't JSON", async () => {
    mockFetch(new Response("<h1>Bad Gateway</h1>", { status: 502 }));

    const error = await apiRequest("/api/auth/me").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({ status: 502, code: "UNKNOWN_ERROR" });
  });

  it("reports a network failure", async () => {
    mockFetch(new TypeError("Failed to fetch"));

    await expect(apiRequest("/api/auth/me")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      message: expect.stringContaining("Can't reach the server"),
    });
  });
});
