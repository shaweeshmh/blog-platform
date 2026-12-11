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

// expire: 0 means the next visitor gets fresh data, never the old version, so
// an author sees their change straight away.
export function invalidatePostCache({ slug }: PostChange) {
  revalidateTag(LIST_TAG, { expire: 0 });
  revalidateTag(postTag(slug), { expire: 0 });
}
