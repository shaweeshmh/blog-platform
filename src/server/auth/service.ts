import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import type { LoginInput, RegisterInput } from "@/lib/schemas/auth";
import { ConflictError, UnauthorizedError } from "@/server/api/errors";
import { db } from "@/server/db";
import { hashPassword, verifyPassword } from "./password";

const INVALID_CREDENTIALS = "Invalid email or password";

let dummyHash: Promise<string> | undefined;

export async function registerUser({ name, email, password }: RegisterInput) {
  const passwordHash = await hashPassword(password);

  // No "does this email exist?" check first: two sign-ups at the same moment
  // could both pass it. The unique index on email is the real guard.
  try {
    return await db.user.create({ data: { name, email, passwordHash } });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ConflictError("An account with this email already exists");
    }
    throw error;
  }
}

export async function authenticate({ email, password }: LoginInput) {
  const user = await db.user.findUnique({
    where: { email },
    omit: { passwordHash: false },
  });

  if (!user) {
    // Spend the same time as a real password check, so response times don't
    // reveal which emails have accounts.
    dummyHash ??= hashPassword(randomUUID());
    await verifyPassword(password, await dummyHash);
    throw new UnauthorizedError(INVALID_CREDENTIALS);
  }

  const { passwordHash, ...publicUser } = user;
  if (!(await verifyPassword(password, passwordHash))) {
    throw new UnauthorizedError(INVALID_CREDENTIALS);
  }

  return publicUser;
}
