import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, UnauthorizedError } from "@/server/api/errors";
import { db } from "@/server/db";
import { authenticate, registerUser } from "./service";

const alice = {
  name: "Alice",
  email: "alice@example.com",
  password: "correct horse",
};

describe("registerUser", () => {
  it("stores a bcrypt hash, never the password itself", async () => {
    const user = await registerUser(alice);

    const stored = await db.user.findUniqueOrThrow({
      where: { id: user.id },
      omit: { passwordHash: false },
    });
    expect(stored.passwordHash).not.toContain(alice.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it("does not return the password hash", async () => {
    const user = await registerUser(alice);

    expect(user).not.toHaveProperty("passwordHash");
  });

  it("rejects an email that is already registered", async () => {
    await registerUser(alice);

    await expect(registerUser({ ...alice, name: "Imposter" })).rejects.toThrow(
      ConflictError,
    );
  });

  it("lets only one of two simultaneous sign-ups with the same email through", async () => {
    const results = await Promise.allSettled([
      registerUser(alice),
      registerUser(alice),
    ]);

    const rejected = results.filter((result) => result.status === "rejected");
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictError);
    expect(await db.user.count()).toBe(1);
  });
});

describe("authenticate", () => {
  beforeEach(async () => {
    await registerUser(alice);
  });

  it("returns the user for the right password, without the hash", async () => {
    const user = await authenticate({
      email: alice.email,
      password: alice.password,
    });

    expect(user.email).toBe(alice.email);
    expect(user).not.toHaveProperty("passwordHash");
  });

  it.each([
    ["a wrong password", { email: alice.email, password: "wrong horse" }],
    [
      "an unknown email",
      { email: "nobody@example.com", password: alice.password },
    ],
  ])("gives the same error for %s", async (_case, credentials) => {
    const error = await authenticate(credentials).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(UnauthorizedError);
    expect((error as UnauthorizedError).message).toBe(
      "Invalid email or password",
    );
  });
});
