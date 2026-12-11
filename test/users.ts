import { createSession } from "@/server/auth/session";
import { db } from "@/server/db";

export type SignedIn = Awaited<ReturnType<typeof signIn>>;

/** A new user with a session, and the cookie to send with their requests. */
export async function signIn(name: string) {
  const user = await db.user.create({
    data: {
      name,
      email: `${name.toLowerCase()}@example.com`,
      passwordHash: "x",
    },
  });
  const { token } = await createSession(user.id);
  return { user, cookie: `session=${token}` };
}
