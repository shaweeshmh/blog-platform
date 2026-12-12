import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { connection } from "next/server";
import { COMMENTS_PAGE_SIZE } from "@/lib/schemas/comments";
import type { Category } from "@/lib/categories";
import { POSTS_PAGE_SIZE } from "@/lib/schemas/posts";
import { listComments } from "./comments";
import type { PostChange } from "./events";
import { findPostBySlug, listPosts } from "./service";

const LIST_TAG = "posts";
const postTag = (slug: string) => `post:${slug}`;
const commentsTag = (postId: string) => `comments:${postId}`;

// Pages read posts through these cached functions. A result is kept until a
// post change clears it, with an hourly refresh as a safety net for changes
// made outside the app, such as editing a row in Prisma Studio.

/**
 * On Vercel every deployment is built against the real database, so post
 * lists are prerendered at build time. A Docker image is built once and then
 * run against databases it has never seen, so there the lists are rendered on
 * request instead. They still come from the cache, which post changes clear.
 */
export async function waitForRequestIfSelfHosted() {
  if (process.env.SELF_HOSTED === "1") await connection();
}

/** The newest posts, or the newest in one category. */
export async function getLatestPosts(category?: Category) {
  "use cache";
  cacheLife("hours");
  // A category's list shares the tag with the full list. A change that
  // affects one can affect the others, such as a post moving to another
  // category, and there are only a few lists to rebuild.
  cacheTag(LIST_TAG);
  return listPosts({ limit: POSTS_PAGE_SIZE, category });
}

export async function getPublishedPost(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(postTag(slug));
  return findPostBySlug(slug);
}

// Kept apart from the post, so a new comment doesn't clear the post itself.
export async function getPostComments(postId: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(commentsTag(postId));
  return listComments(postId, { limit: COMMENTS_PAGE_SIZE });
}

export function invalidatePostCache(change: PostChange) {
  switch (change.type) {
    case "liked":
    case "unliked":
      // Only the list shows like counts, and a count that's a moment old is
      // fine: "max" lets the next visitor have the cached list while a fresh
      // one is built in the background.
      revalidateTag(LIST_TAG, "max");
      return;
    case "commented":
    case "comment-deleted":
      // Not "max" for the comments: someone who reloads right after
      // commenting would get the old ones, without their comment. The post
      // list only shows a count, which can be a moment old, like likes.
      revalidateTag(commentsTag(change.postId), { expire: 0 });
      revalidateTag(LIST_TAG, "max");
      return;
    default:
      // expire: 0 means the next visitor gets fresh data, never the old
      // version, so an author sees their change straight away.
      revalidateTag(LIST_TAG, { expire: 0 });
      revalidateTag(postTag(change.slug), { expire: 0 });
  }
}
