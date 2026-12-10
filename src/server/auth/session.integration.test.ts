import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { createSession, deleteSession, getSessionUser } from "./session";

let userId: string;

beforeEach(async () => {
  const user = await db.user.create({
    data: { name: "Alice", email: "alice@example.com", passwordHash: "x" },
  });
  userId = user.id;
});

describe("createSession", () => {
  it("stores a hash of the token, not the token", async () => {
    const { token } = await createSession(userId);

    const [row] = await db.session.findMany();
    expect(row.id).not.toBe(token);
    expect(row.id).toMatch(/^[0-9a-f]{64}$/);
  });

  it("expires in 30 days", async () => {
    const { expiresAt } = await createSession(userId);

    const days = (expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(days).toBeCloseTo(30, 1);
  });
});

describe("getSessionUser", () => {
  it("returns the user for a valid token, without the password hash", async () => {
    const { token } = await createSession(userId);

    const user = await getSessionUser(token);

    expect(user?.id).toBe(userId);
    expect(user).not.toHaveProperty("passwordHash");
  });

  it.each([undefined, "", "made-up-token"])(
    "returns null for the token %j",
    async (token) => {
      expect(await getSessionUser(token)).toBeNull();
    },
  );

  it("rejects an expired session and deletes it", async () => {
    const { token } = await createSession(userId);
    await db.session.updateMany({
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    expect(await getSessionUser(token)).toBeNull();
    expect(await db.session.count()).toBe(0);
  });
});

describe("deleteSession", () => {
  it("ends only that session", async () => {
    const laptop = await createSession(userId);
    const phone = await createSession(userId);

    await deleteSession(laptop.token);

    expect(await getSessionUser(laptop.token)).toBeNull();
    expect(await getSessionUser(phone.token)).not.toBeNull();
  });
});

it("removes a user's sessions when the user is deleted", async () => {
  await createSession(userId);

  await db.user.delete({ where: { id: userId } });

  expect(await db.session.count()).toBe(0);
});
