import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { buttonClasses } from "@/components/button";
import { BrushStroke } from "@/components/illustrations";
import { PostList } from "@/features/posts/post-list";
import { PostListSkeleton } from "@/features/posts/post-list-skeleton";
import { getLatestPosts } from "@/server/posts";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-12">
      <section className="rounded-3xl bg-brand-soft px-6 py-10 sm:px-12 sm:py-14">
        <h1 className="max-w-lg text-4xl/tight font-extrabold tracking-tight sm:text-5xl/tight">
          <span className="block">Write something.</span>{" "}
          <span className="block text-balance text-brand">
            Someone will read it.
          </span>
        </h1>
        <p className="mt-4 max-w-md text-lg/7 text-muted">
          Share what you&apos;re thinking, read what others wrote, and leave a
          like or a comment.
        </p>
        {/* Signed-out readers are sent to log in first, then come back. */}
        <Link
          href="/posts/new"
          className={`${buttonClasses("primary", "lg")} mt-7`}
        >
          Start writing
        </Link>
      </section>

      <h2 className="mt-14 text-2xl font-extrabold tracking-tight">
        <span className="relative isolate -ml-4 inline-block px-4 py-2">
          <BrushStroke />
          Latest posts
        </span>
      </h2>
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
