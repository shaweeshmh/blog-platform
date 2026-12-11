import { NextResponse } from "next/server";
import { withErrorHandling } from "@/server/api/handler";
import { withAuth } from "@/server/api/with-auth";
import { getSessionToken, getSessionUser } from "@/server/auth/session";
import { getLikes, likePost, unlikePost } from "@/server/likes/service";

// The signed-in user's like on a post. PUT and DELETE both answer with the
// new count, so the browser can correct its guess after showing the change.

type Context = RouteContext<"/api/posts/[id]/like">;

export const GET = withErrorHandling<Context>(async (request, { params }) => {
  const { id } = await params;
  // Anyone can see the count. Visitors who aren't signed in get liked: false.
  const user = await getSessionUser(getSessionToken(request));
  return NextResponse.json(await getLikes(id, user?.id));
});

export const PUT = withErrorHandling(
  withAuth<Context>(async (_request, { params, user }) => {
    const { id } = await params;
    return NextResponse.json(await likePost(id, user.id));
  }),
);

export const DELETE = withErrorHandling(
  withAuth<Context>(async (_request, { params, user }) => {
    const { id } = await params;
    return NextResponse.json(await unlikePost(id, user.id));
  }),
);
