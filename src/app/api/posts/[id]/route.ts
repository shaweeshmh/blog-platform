import { NextResponse } from "next/server";
import { updatePostSchema } from "@/lib/schemas/posts";
import { withErrorHandling } from "@/server/api/handler";
import { parseBody } from "@/server/api/validation";
import { withAuth } from "@/server/api/with-auth";
import { deletePost, getPost, updatePost } from "@/server/posts/service";

type Context = RouteContext<"/api/posts/[id]">;

export const GET = withErrorHandling<Context>(async (_request, { params }) => {
  const { id } = await params;
  return NextResponse.json({ post: await getPost(id) });
});

export const PATCH = withErrorHandling(
  withAuth<Context>(async (request, { params, user }) => {
    const { id } = await params;
    const input = await parseBody(request, updatePostSchema);
    const post = await updatePost(id, user.id, input);
    return NextResponse.json({ post });
  }),
);

export const DELETE = withErrorHandling(
  withAuth<Context>(async (_request, { params, user }) => {
    const { id } = await params;
    await deletePost(id, user.id);
    return new Response(null, { status: 204 });
  }),
);
