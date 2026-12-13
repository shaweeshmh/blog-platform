import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type {
  CreateCommentInput,
  ListCommentsQuery,
} from "@/lib/schemas/comments";
import { encodeCursor } from "@/lib/schemas/cursor";
import { NotFoundError } from "@/server/api/errors";
import { db } from "@/server/db";
import { notifyPostChange } from "./events";

const commentSelect = {
  id: true,
  content: true,
  createdAt: true,
  author: { select: { id: true, name: true } },
} satisfies Prisma.CommentSelect;

export type Comment = Prisma.CommentGetPayload<{
  select: typeof commentSelect;
}>;

/** A page of a post's comments, oldest first, so they read as a conversation. */
export async function listComments(
  postId: string,
  { cursor, limit }: ListCommentsQuery,
) {
  // Going through the post means a post that doesn't exist comes back as
  // null, instead of looking like a post nobody has commented on.
  const post = await db.post.findUnique({
    where: { id: postId },
    select: {
      comments: {
        select: commentSelect,
        where: cursor && {
          createdAt: { gte: cursor.createdAt },
          OR: [
            { createdAt: { gt: cursor.createdAt } },
            { id: { gt: cursor.id } },
          ],
        },
        // The same order as the index on (postId, createdAt, id). The id
        // breaks ties, so no comment is skipped or repeated between pages.
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        // One extra row tells us whether there is another page.
        take: limit + 1,
      },
      _count: { select: { comments: true } },
    },
  });
  if (!post) throw new NotFoundError("Post not found");

  const hasMore = post.comments.length > limit;
  const comments = hasMore ? post.comments.slice(0, limit) : post.comments;
  return {
    comments,
    nextCursor: hasMore ? encodeCursor(comments[comments.length - 1]) : null,
    total: post._count.comments,
  };
}

export async function createComment(
  postId: string,
  authorId: string,
  input: CreateCommentInput,
) {
  let comment;
  try {
    comment = await db.comment.create({
      data: { ...input, postId, authorId },
      select: commentSelect,
    });
  } catch (error) {
    if (hasErrorCode(error, "P2003")) {
      throw new NotFoundError("Post not found");
    }
    throw error;
  }
  notifyPostChange({ type: "commented", postId });
  return comment;
}

// The comment's author can delete it, and so can the author of the post it's
// on. Both checks are part of the delete's where clause, so there's no gap
// between checking and deleting. Someone else's comment comes back as 404,
// the same as one that doesn't exist.
export async function deleteComment(id: string, userId: string) {
  let comment;
  try {
    comment = await db.comment.delete({
      where: {
        id,
        OR: [{ authorId: userId }, { post: { authorId: userId } }],
      },
      select: { postId: true },
    });
  } catch (error) {
    if (hasErrorCode(error, "P2025")) {
      throw new NotFoundError("Comment not found");
    }
    throw error;
  }
  notifyPostChange({ type: "comment-deleted", postId: comment.postId });
}

// P2003: the post it points to doesn't exist. P2025: no row matched.
function hasErrorCode(error: unknown, code: "P2003" | "P2025") {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}
