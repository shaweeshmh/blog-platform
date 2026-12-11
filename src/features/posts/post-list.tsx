"use client";

import { useEffect } from "react";
import { buttonClasses } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { PostCard } from "./post-card";
import { PostListSkeleton } from "./post-list-skeleton";
import {
  feedReceived,
  fetchMorePosts,
  selectFeed,
  selectFeedLoaded,
  selectHasMorePosts,
  selectLoadingMore,
  selectLoadMoreError,
} from "./posts-slice";
import type { PostSummary } from "./types";

type PostListProps = {
  initialPosts: PostSummary[];
  initialCursor: string | null;
};

// The first page is rendered on the server from the cache. Later pages are
// fetched from the API when the reader asks for them.
export function PostList({ initialPosts, initialCursor }: PostListProps) {
  const dispatch = useAppDispatch();
  const loaded = useAppSelector(selectFeedLoaded);
  const feed = useAppSelector(selectFeed);
  const hasMorePosts = useAppSelector(selectHasMorePosts);
  const loading = useAppSelector(selectLoadingMore);
  const error = useAppSelector(selectLoadMoreError);

  // The store keeps the list for the whole visit. Until it has it, the list
  // comes straight from the server's page, so the HTML the server sends
  // already contains the posts.
  useEffect(() => {
    dispatch(feedReceived({ posts: initialPosts, nextCursor: initialCursor }));
  }, [dispatch, initialPosts, initialCursor]);

  const posts = loaded ? feed : initialPosts;
  const hasMore = loaded ? hasMorePosts : initialCursor !== null;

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

      {hasMore && (
        // aria-disabled instead of disabled: a disabled button loses keyboard
        // focus, and the reader would have to find their place again.
        <button
          type="button"
          onClick={() => dispatch(fetchMorePosts())}
          aria-disabled={loading}
          className={`${buttonClasses("secondary")} mt-6 w-full aria-disabled:opacity-60`}
        >
          Load more
        </button>
      )}
    </div>
  );
}
