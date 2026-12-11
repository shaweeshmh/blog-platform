import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser, SESSION_COOKIE } from "./session";

/** The signed-in user for a page, or null. Route handlers use withAuth. */
export async function getCurrentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = await getSessionUser(token);
  // Only what pages need, so nothing else can end up in the HTML by mistake.
  return user && { id: user.id, name: user.name };
}

/**
 * For pages only signed-in users can open. Anyone else is sent to the login
 * page, which brings them back here afterwards.
 */
export async function requireUser(returnTo: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}
