import { PostList } from "@/features/posts/post-list";
import { getLatestPosts } from "@/server/posts";

export default async function HomePage() {
  const { posts, nextCursor } = await getLatestPosts();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Latest posts</h1>
      <PostList initialPosts={posts} initialCursor={nextCursor} />
    </main>
  );
}
