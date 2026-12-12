import { connection } from "next/server";
import { Suspense } from "react";
import { PostList } from "@/features/posts/post-list";
import { PostListSkeleton } from "@/features/posts/post-list-skeleton";
import { getLatestPosts } from "@/server/posts";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Latest posts</h1>
      <Suspense fallback={<PostListSkeleton />}>
        <LatestPosts />
      </Suspense>
    </main>
  );
}

async function LatestPosts() {
  // On Vercel every deployment is built against the real database, so the
  // list is prerendered at build time. A Docker image is built once and then
  // run against databases it has never seen, so there the list is rendered on
  // request instead. It still comes from the cache, which post changes clear.
  if (process.env.SELF_HOSTED === "1") await connection();

  const { posts, nextCursor } = await getLatestPosts();
  return <PostList initialPosts={posts} initialCursor={nextCursor} />;
}
