import "server-only";
import {
  getSessionToken,
  getSessionUser,
  type SessionUser,
} from "@/server/auth/session";
import { UnauthorizedError } from "./errors";
import type { RouteHandler } from "./handler";

/**
 * Decorates a route handler so it only runs for signed-in users, and hands it
 * the current user. Anonymous requests get a 401 before the handler is called.
 */
export function withAuth<Context>(
  handler: RouteHandler<Context & { user: SessionUser }>,
): RouteHandler<Context> {
  return async (request, context) => {
    const user = await getSessionUser(getSessionToken(request));
    if (!user) throw new UnauthorizedError();

    return handler(request, { ...context, user });
  };
}
