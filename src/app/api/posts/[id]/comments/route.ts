import { NextResponse } from "next/server";
import {
  createCommentSchema,
  listCommentsQuerySchema,
} from "@/lib/schemas/comments";
import { withErrorHandling } from "@/server/api/handler";
import { parseBody, parseSearchParams } from "@/server/api/validation";
import { withAuth } from "@/server/api/with-auth";
import { createComment, listComments } from "@/server/posts";

type Context = RouteContext<"/api/posts/[id]/comments">;

export const GET = withErrorHandling<Context>(async (request, { params }) => {
  const { id } = await params;
  const query = parseSearchParams(
    request.nextUrl.searchParams,
    listCommentsQuerySchema,
  );
  return NextResponse.json(await listComments(id, query));
});

export const POST = withErrorHandling(
  withAuth<Context>(async (request, { params, user }) => {
    const { id } = await params;
    const input = await parseBody(request, createCommentSchema);
    const comment = await createComment(id, user.id, input);
    return NextResponse.json({ comment }, { status: 201 });
  }),
);
