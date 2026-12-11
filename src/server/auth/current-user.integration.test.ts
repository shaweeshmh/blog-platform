import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { getCurrentUser, requireUser } from "./current-user";
import { createSession, SESSION_COOKIE } from "./session";

// Pages read cookies through next/headers, which only works inside a request.
const cookieJar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined,
  }),
}));

// The real redirect() throws to stop rendering. So does this one.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`Redirected to ${url}`);
  },
}));

let userId: string;

beforeEach(async () => {
  cookieJar.clear();
  const user = await db.user.create({
    data: { name: "Alice", email: "alice@example.com", passwordHash: "x" },
  });
  userId = user.id;
});

async function signIn() {
  const { token } = await createSession(userId);
  cookieJar.set(SESSION_COOKIE, token);
}

describe("getCurrentUser", () => {
  it("returns only the id and name of the signed-in user", async () => {
    await signIn();

    expect(await getCurrentUser()).toEqual({ id: userId, name: "Alice" });
  });

  it.each([
    ["no cookie", undefined],
    ["a token that isn't a session", "made-up-token"],
  ])("returns null with %s", async (_case, token) => {
    if (token) cookieJar.set(SESSION_COOKIE, token);

    expect(await getCurrentUser()).toBeNull();
  });
});

describe("requireUser", () => {
  it("returns the user when signed in", async () => {
    await signIn();

    expect(await requireUser("/posts/new")).toMatchObject({ id: userId });
  });

  it("sends everyone else to log in, then back to the page", async () => {
    await expect(requireUser("/posts/مرحبا/edit")).rejects.toThrow(
      "Redirected to /login?next=%2Fposts%2F%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%2Fedit",
    );
  });
});
