import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { POSTS_PAGE_SIZE } from "@/lib/schemas/posts";
import type { PostChange } from "./events";
import { findPostBySlug, listPosts } from "./service";

const LIST_TAG = "posts";
const postTag = (slug: string) => `post:${slug}`;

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

export function invalidatePostCache(change: PostChange) {
  if ("postId" in change) {
    // Only the list shows like counts, and a count that's a moment old is
    // fine: "max" lets the next visitor have the cached list while a fresh
    // one is built in the background.
    revalidateTag(LIST_TAG, "max");
    return;
  }
  // expire: 0 means the next visitor gets fresh data, never the old version,
  // so an author sees their change straight away.
  revalidateTag(LIST_TAG, { expire: 0 });
  revalidateTag(postTag(change.slug), { expire: 0 });
}
