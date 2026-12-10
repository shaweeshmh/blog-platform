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
    // Update/delete matched no row. Ownership checks rely on this: updating
    // `where: { id, authorId }` someone else's post lands here as a 404.
    if (error.code === "P2025") return new NotFoundError();
  }

  return null;
}
