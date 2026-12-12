import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { COMMENTS_PAGE_SIZE } from "@/lib/schemas/comments";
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

export async function getLatestPosts() {
  "use cache";
  cacheLife("hours");
  cacheTag(LIST_TAG);
  return listPosts({ limit: POSTS_PAGE_SIZE });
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
