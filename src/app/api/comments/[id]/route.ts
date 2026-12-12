import { withErrorHandling } from "@/server/api/handler";
import { withAuth } from "@/server/api/with-auth";
import { deleteComment } from "@/server/posts";

// A comment has its own id, so deleting one doesn't need the post's id in the
// URL. Listing and adding comments do, which is why those live under the post.

type Context = RouteContext<"/api/comments/[id]">;

export const DELETE = withErrorHandling(
  withAuth<Context>(async (_request, { params, user }) => {
    const { id } = await params;
    await deleteComment(id, user.id);
    return new Response(null, { status: 204 });
  }),
);
