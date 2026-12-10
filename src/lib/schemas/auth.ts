import { z } from "zod";

// bcrypt only reads the first 72 bytes of a password and silently ignores the
// rest. Longer passwords are rejected rather than partially checked. The limit
// is in bytes, not characters: a single emoji is 4 bytes.
const MAX_PASSWORD_BYTES = 72;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(50, "Name must be 50 characters or less"),
  email,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .refine(
      (value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES,
      "Password is too long",
    ),
});

// No strength rules on login: they would lock out anyone whose password was
// set before a rule changed. Login only needs something to compare.
export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
