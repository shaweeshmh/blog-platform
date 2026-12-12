import { describe, expect, it } from "vitest";
import { z } from "zod";
import { loginSchema, registerSchema } from "./auth";

const valid = {
  name: "Alice",
  email: "alice@example.com",
  password: "correct horse",
};

function fieldErrors(result: { success: boolean; error?: unknown }) {
  if (result.success) return {};
  const { issues } = result.error as { issues: { path: string[] }[] };
  return Object.fromEntries(issues.map((issue) => [issue.path[0], true]));
}

async function registerErrors(input: Record<string, unknown>) {
  const result = await registerSchema.safeParseAsync(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

const tooEasy = (reason: string) => `${reason} Add another word or two.`;

describe("registerSchema", () => {
  it("accepts a valid registration", async () => {
    expect(await registerErrors(valid)).toEqual({});
  });

  it("normalises the email so the same address can't register twice", async () => {
    const result = await registerSchema.parseAsync({
      ...valid,
      email: "  Alice@Example.COM ",
    });

    expect(result.email).toBe("alice@example.com");
  });

  it("trims the name and rejects one that is only spaces", async () => {
    const result = await registerSchema.parseAsync({
      ...valid,
      name: "  Bob  ",
    });

    expect(result.name).toBe("Bob");
    expect(await registerErrors({ ...valid, name: "   " })).toHaveProperty(
      "name",
    );
  });

  it.each(["not-an-email", "a@", "@example.com", ""])(
    "rejects the email %j",
    async (email) => {
      expect(await registerErrors({ ...valid, email })).toHaveProperty("email");
    },
  );

  it("requires at least 8 characters", async () => {
    expect(await registerErrors({ ...valid, password: "short" })).toEqual({
      password: ["Password must be at least 8 characters"],
    });
  });

  it("measures the password limit in bytes, not characters", async () => {
    const ascii72 = "purple tea kettle ".repeat(4);
    const emoji = "😀".repeat(19); // 19 characters, 76 bytes

    expect(await registerErrors({ ...valid, password: ascii72 })).toEqual({});
    for (const password of [`${ascii72}x`, emoji]) {
      expect(await registerErrors({ ...valid, password })).toEqual({
        password: ["Password is too long"],
      });
    }
  });

  it.each([
    ["password123", "This is a commonly used password."],
    ["qwertyuiop", "This is a commonly used password."],
    ["Jordan2026!", "This is too close to a commonly used password."],
    ["abcdefghij", 'Sequences like "abc" or "123" are easy to guess.'],
    ["kx9#mQ2v", "This password is too easy to guess."],
  ])("rejects %s, which is easy to guess", async (password, reason) => {
    expect(await registerErrors({ ...valid, password })).toEqual({
      password: [tooEasy(reason)],
    });
  });

  it.each([
    ["the first name", "layla2026"],
    ["the last name", "Haddad1990"],
    ["the email", "l.haddad.writes"],
    ["the site's name", "myblogplatform"],
  ])("rejects a password built on %s", async (_, password) => {
    const errors = await registerErrors({
      name: "Layla Haddad",
      email: "l.haddad.writes@example.com",
      password,
    });

    expect(errors).toEqual({
      password: [
        tooEasy("Leave out your name, your email and the site's name."),
      ],
    });
  });

  it("doesn't ask for numbers, symbols or capitals", async () => {
    expect(
      await registerErrors({ ...valid, password: "purple tea kettle" }),
    ).toEqual({});
  });

  it("checks the password even when another field is wrong", async () => {
    expect(
      await registerErrors({ ...valid, name: "", password: "password123" }),
    ).toEqual({
      name: ["Name is required"],
      password: [tooEasy("This is a commonly used password.")],
    });
  });
});

describe("loginSchema", () => {
  it("normalises the email the same way registration does", () => {
    const result = loginSchema.parse({
      email: " ALICE@example.com",
      password: "x",
    });

    expect(result.email).toBe("alice@example.com");
  });

  it("does not apply password strength rules", () => {
    expect(
      loginSchema.safeParse({ email: "a@example.com", password: "short" })
        .success,
    ).toBe(true);
  });

  it("requires a password", () => {
    expect(
      fieldErrors(
        loginSchema.safeParse({ email: "a@example.com", password: "" }),
      ),
    ).toHaveProperty("password");
  });
});
