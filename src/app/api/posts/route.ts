import { NextResponse } from "next/server";
import { createPostSchema, listPostsQuerySchema } from "@/lib/schemas/posts";
import { withErrorHandling } from "@/server/api/handler";
import { parseBody, parseSearchParams } from "@/server/api/validation";
import { withAuth } from "@/server/api/with-auth";
import { createPost, listPosts } from "@/server/posts/service";

export const GET = withErrorHandling(async (request) => {
  const query = parseSearchParams(
    request.nextUrl.searchParams,
    listPostsQuerySchema,
  );
  return NextResponse.json(await listPosts(query));
});

export const POST = withErrorHandling(
  withAuth(async (request, { user }) => {
    const input = await parseBody(request, createPostSchema);
    const post = await createPost(user.id, input);
    return NextResponse.json({ post }, { status: 201 });
  }),
);
