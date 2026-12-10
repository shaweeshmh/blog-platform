import { describe, expect, it } from "vitest";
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

describe("registerSchema", () => {
  it("accepts a valid registration", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("normalises the email so the same address can't register twice", () => {
    const result = registerSchema.parse({
      ...valid,
      email: "  Alice@Example.COM ",
    });

    expect(result.email).toBe("alice@example.com");
  });

  it("trims the name and rejects one that is only spaces", () => {
    expect(registerSchema.parse({ ...valid, name: "  Bob  " }).name).toBe(
      "Bob",
    );
    expect(
      fieldErrors(registerSchema.safeParse({ ...valid, name: "   " })),
    ).toHaveProperty("name");
  });

  it.each(["not-an-email", "a@", "@example.com", ""])(
    "rejects the email %j",
    (email) => {
      expect(
        fieldErrors(registerSchema.safeParse({ ...valid, email })),
      ).toHaveProperty("email");
    },
  );

  it("requires at least 8 characters", () => {
    expect(
      fieldErrors(registerSchema.safeParse({ ...valid, password: "short" })),
    ).toHaveProperty("password");
  });

  it("measures the password limit in bytes, not characters", () => {
    const ascii72 = "a".repeat(72);
    const emoji = "😀".repeat(19); // 19 characters, 76 bytes

    expect(
      registerSchema.safeParse({ ...valid, password: ascii72 }).success,
    ).toBe(true);
    expect(
      registerSchema.safeParse({ ...valid, password: "a".repeat(73) }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({ ...valid, password: emoji }).success,
    ).toBe(false);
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
