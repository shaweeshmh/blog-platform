"use client";

import { useParams } from "next/navigation";
import { CategoryHeader } from "@/features/posts/category-header";
import { PostListSkeleton } from "@/features/posts/post-list-skeleton";
import { isCategory } from "@/lib/categories";

// Category links prefetch the whole page, so this only shows when one is
// clicked before that arrives, like on a slow connection. The category is
// already in the URL, so only the posts are a skeleton.
export default function CategoryLoading() {
  const { slug } = useParams<{ slug: string }>();

  return (
    <main className="page-column py-8 sm:py-12">
      {isCategory(slug) && <CategoryHeader category={slug} />}
      <PostListSkeleton />
    </main>
  );
}
