import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { toPostSummary } from "@/lib/post-summary";
import { encodeCursor } from "@/lib/schemas/cursor";
import type {
  CreatePostInput,
  ListPostsQuery,
  UpdatePostInput,
} from "@/lib/schemas/posts";
import { NotFoundError } from "@/server/api/errors";
import { db } from "@/server/db";
import { notifyPostChange } from "./events";
import { createPostSlug } from "./slug";

const postSelect = {
  id: true,
  title: true,
  slug: true,
  content: true,
  category: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { id: true, name: true } },
} satisfies Prisma.PostSelect;

export type Post = Prisma.PostGetPayload<{ select: typeof postSelect }>;

const listSelect = {
  ...postSelect,
  _count: { select: { likes: true, comments: true } },
} satisfies Prisma.PostSelect;

export async function listPosts({ cursor, limit, category }: ListPostsQuery) {
  // One extra row tells us whether there is another page without a COUNT.
  const rows = await db.post.findMany({
    select: listSelect,
    where: {
      category,
      // The posts after the cursor. The lte lets Postgres start reading the
      // index at the cursor instead of filtering every newer post.
      ...(cursor && {
        createdAt: { lte: cursor.createdAt },
        OR: [
          { createdAt: { lt: cursor.createdAt } },
          { id: { lt: cursor.id } },
        ],
      }),
    },
    // id breaks ties between posts created in the same millisecond, so the
    // order is stable and no post is skipped or repeated between pages.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    posts: page.map(({ _count, ...post }) =>
      toPostSummary({
        ...post,
        likeCount: _count.likes,
        commentCount: _count.comments,
      }),
    ),
    nextCursor: hasMore ? encodeCursor(page[page.length - 1]) : null,
  };
}

export async function getPost(id: string) {
  const post = await db.post.findUnique({ where: { id }, select: postSelect });
  if (!post) throw postNotFound();
  return post;
}

/** The post with this slug, or null. Pages decide what "not found" looks like. */
export function findPostBySlug(slug: string) {
  return db.post.findUnique({ where: { slug }, select: postSelect });
}

export async function createPost(authorId: string, input: CreatePostInput) {
  const post = await db.post.create({
    data: { ...input, slug: createPostSlug(input.title), authorId },
    select: postSelect,
  });
  notifyPostChange({ type: "created", slug: post.slug });
  return post;
}

// Updates and deletes match on the author as well as the id, so the ownership
// check and the write are a single query. Someone else's post and a post that
// doesn't exist both come back as 404, which doesn't reveal which one it was.
export async function updatePost(
  id: string,
  authorId: string,
  input: UpdatePostInput,
) {
  // The slug is not regenerated when the title changes, so links that were
  // already shared keep working.
  const post = await orNotFound(
    db.post.update({
      where: { id, authorId },
      data: input,
      select: postSelect,
    }),
  );
  notifyPostChange({ type: "updated", slug: post.slug });
  return post;
}

export async function deletePost(id: string, authorId: string) {
  const { slug } = await orNotFound(
    db.post.delete({ where: { id, authorId }, select: { slug: true } }),
  );
  notifyPostChange({ type: "deleted", slug });
}

function postNotFound() {
  return new NotFoundError("Post not found");
}

async function orNotFound<T>(query: Promise<T>) {
  try {
    return await query;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw postNotFound();
    }
    throw error;
  }
}
