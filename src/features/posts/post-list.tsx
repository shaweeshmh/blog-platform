"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { apiRequest } from "@/lib/api-client";
import { PostCard } from "./post-card";
import { PostListSkeleton } from "./post-list-skeleton";
import type { PostPage, PostSummary } from "./types";

type PostListProps = {
  initialPosts: PostSummary[];
  initialCursor: string | null;
};

// The first page is rendered on the server from the cache. Later pages are
// fetched from the API when the reader asks for them.
export function PostList({ initialPosts, initialCursor }: PostListProps) {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    setError(null);
    try {
      const page = await apiRequest<PostPage>(
        `/api/posts?cursor=${encodeURIComponent(cursor)}`,
      );
      setPosts((current) => {
        const shown = new Set(current.map((post) => post.id));
        return [...current, ...page.posts.filter((p) => !shown.has(p.id))];
      });
      setCursor(page.nextCursor);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Couldn't load more posts",
      );
    } finally {
      setLoading(false);
    }
  }

  if (posts.length === 0) {
    return (
      <p className="mt-6 text-zinc-600 dark:text-zinc-400">No posts yet.</p>
    );
  }

  return (
    <div className="mt-4">
      <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
        {loading && <PostListSkeleton />}
      </div>

      {error && (
        <div className="mt-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}

      {cursor && (
        // aria-disabled instead of disabled: a disabled button loses keyboard
        // focus, and the reader would have to find their place again.
        <button
          type="button"
          onClick={loadMore}
          aria-disabled={loading}
          className={`${buttonClasses("secondary")} mt-6 w-full aria-disabled:opacity-60`}
        >
          Load more
        </button>
      )}
    </div>
  );
}
