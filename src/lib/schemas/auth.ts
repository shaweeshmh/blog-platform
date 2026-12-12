import { z } from "zod";

// bcrypt only reads the first 72 bytes of a password and silently ignores the
// rest. Longer passwords are rejected rather than partially checked. The limit
// is in bytes, not characters: a single emoji is 4 bytes.
const MAX_PASSWORD_BYTES = 72;
export const MIN_PASSWORD_LENGTH = 8;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

// No rules about mixing letters, numbers and symbols: people meet them with
// predictable passwords like "Password1!". Instead the password must be hard
// to guess, estimated from common passwords, patterns, dates and the user's
// own name and email. The estimator is large, so it's only loaded here, which
// makes this schema async: parse it with `safeParseAsync`.
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(50, "Name must be 50 characters or less"),
    email,
    password: z
      .string()
      .min(
        MIN_PASSWORD_LENGTH,
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      )
      .refine(
        (value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES,
        "Password is too long",
      ),
  })
  .superRefine(
    async ({ name, email, password }, ctx) => {
      const { checkPasswordStrength } = await import("@/lib/password-strength");
      const { problem } = checkPasswordStrength(
        password,
        [name, email].filter(Boolean),
      );
      if (problem)
        ctx.addIssue({ code: "custom", path: ["password"], message: problem });
    },
    // Runs even when the name or email is wrong, so every problem shows at
    // once, but only on an object whose password passed the rules above.
    {
      when: ({ issues }) =>
        issues.every(
          ({ path = [] }) => path.length > 0 && path[0] !== "password",
        ),
    },
  );

// No strength rules on login: they would lock out anyone whose password was
// set before a rule changed. Login only needs something to compare.
export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
