import "server-only";
import bcrypt from "bcryptjs";

// Cost 12 is about 300ms per hash: unnoticeable on login, but it makes
// guessing passwords from a stolen database very slow. Tests use the minimum
// so suites that create many users stay fast.
const COST = process.env.NODE_ENV === "test" ? 4 : 12;

export function hashPassword(password: string) {
  return bcrypt.hash(password, COST);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
