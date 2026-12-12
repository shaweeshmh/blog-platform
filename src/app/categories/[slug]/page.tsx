import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryHeader } from "@/features/posts/category-header";
import { PostList } from "@/features/posts/post-list";
import { PostListSkeleton } from "@/features/posts/post-list-skeleton";
import {
  type Category,
  CATEGORY_SLUGS,
  categoryName,
  isCategory,
} from "@/lib/categories";
import { getLatestPosts, waitForRequestIfSelfHosted } from "@/server/posts";

type Props = PageProps<"/categories/[slug]">;

// Every category page is built ahead of time, like the home page.
export function generateStaticParams() {
  return CATEGORY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategory(slug)) return { title: "Category not found" };
  return {
    title: categoryName(slug),
    description: `The latest ${categoryName(slug)} posts.`,
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  if (!isCategory(slug)) notFound();

  return (
    <main className="page-column py-8 sm:py-12">
      <CategoryHeader category={slug} />
      <Suspense fallback={<PostListSkeleton />}>
        <CategoryPosts category={slug} />
      </Suspense>
    </main>
  );
}

async function CategoryPosts({ category }: { category: Category }) {
  await waitForRequestIfSelfHosted();
  const { posts, nextCursor } = await getLatestPosts(category);
  return (
    <PostList
      initialPosts={posts}
      initialCursor={nextCursor}
      category={category}
    />
  );
}
