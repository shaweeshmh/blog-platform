import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { NotFoundError } from "@/server/api/errors";
import { db } from "@/server/db";
import { notifyPostChange } from "./events";

export type Likes = { count: number; liked: boolean };

/** How many likes a post has, and whether this user is one of them. */
export async function getLikes(
  postId: string,
  userId: string | undefined,
): Promise<Likes> {
  const post = await db.post.findUnique({
    where: { id: postId },
    select: {
      _count: { select: { likes: true } },
      // Leaving this out for visitors matters: Prisma drops a filter on
      // undefined, so `where: { userId: undefined }` would match every like.
      ...(userId && {
        likes: { where: { userId }, select: { userId: true } },
      }),
    },
  });
  if (!post) throw postNotFound();

  return {
    count: post._count.likes,
    liked: "likes" in post && post.likes.length > 0,
  };
}

// Liking and unliking are idempotent: doing either twice leaves the same state
// as doing it once, so a retried request can't add a second like.
export async function likePost(postId: string, userId: string) {
  let added;
  try {
    // skipDuplicates becomes INSERT ... ON CONFLICT DO NOTHING, so even two
    // requests at the same moment end up as one like instead of an error.
    added = await db.like.createMany({
      data: { postId, userId },
      skipDuplicates: true,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      throw postNotFound();
    }
    throw error;
  }
  // Liking a post twice changes nothing, so the cache isn't told about it.
  if (added.count > 0) notifyPostChange({ type: "liked", postId });
  return getLikes(postId, userId);
}

export async function unlikePost(postId: string, userId: string) {
  const removed = await db.like.deleteMany({ where: { postId, userId } });
  if (removed.count > 0) notifyPostChange({ type: "unliked", postId });
  return getLikes(postId, userId);
}

function postNotFound() {
  return new NotFoundError("Post not found");
}
