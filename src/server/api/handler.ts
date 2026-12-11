import { unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { ApiError, ConflictError, NotFoundError } from "./errors";

export type RouteHandler<Context = unknown> = (
  request: NextRequest,
  context: Context,
) => Promise<Response>;

/**
 * Decorates a route handler so that anything it throws comes back as a JSON
 * error with the right status code. Handlers just throw; they never build
 * error responses themselves, so every endpoint fails the same way.
 */
export function withErrorHandling<Context>(
  handler: RouteHandler<Context>,
): RouteHandler<Context> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      // Next stops work by throwing its own errors, for example when a build
      // finds that a route reads cookies and can't be prerendered. Those
      // aren't failures, so they go back to Next instead of becoming a 500.
      unstable_rethrow(error);
      return errorResponse(error);
    }
  };
}

function errorResponse(error: unknown) {
  const apiError = toApiError(error);

  if (!apiError) {
    console.error(error);
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 },
    );
  }

  return Response.json(
    { error: apiError.toJSON() },
    { status: apiError.status },
  );
}

function toApiError(error: unknown) {
  if (error instanceof ApiError) return error;

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation, e.g. two requests racing for the same slug.
    if (error.code === "P2002") return new ConflictError();
    // An update or delete matched no row.
    if (error.code === "P2025") return new NotFoundError();
  }

  return null;
}
