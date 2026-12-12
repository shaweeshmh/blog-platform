import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/button";
import { BrushStroke } from "@/components/illustrations";
import { CategoryNav } from "@/features/posts/category-nav";
import { PostList } from "@/features/posts/post-list";
import { PostListSkeleton } from "@/features/posts/post-list-skeleton";
import { getLatestPosts, waitForRequestIfSelfHosted } from "@/server/posts";

export default function HomePage() {
  return (
    <main className="page-column py-8 sm:py-12">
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
      <CategoryNav />
      <Suspense fallback={<PostListSkeleton />}>
        <LatestPosts />
      </Suspense>
    </main>
  );
}

async function LatestPosts() {
  await waitForRequestIfSelfHosted();
  const { posts, nextCursor } = await getLatestPosts();
  return <PostList initialPosts={posts} initialCursor={nextCursor} />;
}
