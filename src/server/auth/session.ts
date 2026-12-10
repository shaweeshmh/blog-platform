import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";

export const SESSION_COOKIE = "session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export type Session = { token: string; expiresAt: Date };
export type SessionUser = NonNullable<
  Awaited<ReturnType<typeof getSessionUser>>
>;

// Only the hash is stored, so a leaked copy of the sessions table can't be
// used to log in. SHA-256 is enough here (unlike passwords) because the token
// is 256 random bits, not something a person chose and could be guessed.
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<Session> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await db.session.create({
    data: { id: hashToken(token), userId, expiresAt },
  });

  return { token, expiresAt };
}

export async function getSessionUser(token: string | undefined) {
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: true },
  });
  if (!session) return null;

  if (session.expiresAt <= new Date()) {
    await db.session.deleteMany({ where: { id: session.id } });
    return null;
  }

  return session.user;
}

export async function deleteSession(token: string) {
  await db.session.deleteMany({ where: { id: hashToken(token) } });
}

export function getSessionToken(request: NextRequest) {
  return request.cookies.get(SESSION_COOKIE)?.value;
}

export function setSessionCookie(response: NextResponse, session: Session) {
  response.cookies.set(SESSION_COOKIE, session.token, {
    // JavaScript in the page can't read it, so an XSS bug can't steal it.
    httpOnly: true,
    // Only sent over HTTPS in production.
    secure: process.env.NODE_ENV === "production",
    // Not sent with requests that other sites trigger, which blocks CSRF.
    sameSite: "lax",
    path: "/",
    expires: session.expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
