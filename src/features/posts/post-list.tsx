"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClasses } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { FormAlert } from "@/components/form-alert";
import { BlankPageIllustration } from "@/components/illustrations";
import { type Category, categoryName } from "@/lib/categories";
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
  /** Leave it out for the list of every post. */
  category?: Category;
};

// The first page is rendered on the server from the cache. Later pages are
// fetched from the API when the reader asks for them.
export function PostList({
  initialPosts,
  initialCursor,
  category,
}: PostListProps) {
  const key = category ?? "all";
  const dispatch = useAppDispatch();
  const loaded = useAppSelector((state) => selectFeedLoaded(state, key));
  const feed = useAppSelector((state) => selectFeed(state, key));
  const hasMorePosts = useAppSelector((state) =>
    selectHasMorePosts(state, key),
  );
  const loading = useAppSelector((state) => selectLoadingMore(state, key));
  const error = useAppSelector((state) => selectLoadMoreError(state, key));

  // The store keeps the list for the whole visit. Until it has it, the list
  // comes straight from the server's page, so the HTML the server sends
  // already contains the posts.
  useEffect(() => {
    dispatch(
      feedReceived(key, { posts: initialPosts, nextCursor: initialCursor }),
    );
  }, [dispatch, key, initialPosts, initialCursor]);

  const posts = loaded ? feed : initialPosts;
  const hasMore = loaded ? hasMorePosts : initialCursor !== null;

  if (posts.length === 0) {
    // The home page has no button here: the welcome block right above
    // already has one. A category page has nothing above it.
    return (
      <EmptyState
        illustration={<BlankPageIllustration />}
        heading="h3"
        title="No posts yet"
        action={
          category && (
            <Link href="/posts/new" className={buttonClasses()}>
              Write a post
            </Link>
          )
        }
      >
        {category
          ? `Nothing has been published in ${categoryName(category)} so far.`
          : "Nothing has been published so far. Be the first to write something."}
      </EmptyState>
    );
  }

  return (
    <div className="mt-2">
      <div className="divide-y divide-line">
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
          onClick={() => dispatch(fetchMorePosts(key))}
          aria-disabled={loading}
          className={`${buttonClasses("secondary")} mt-4 w-full aria-disabled:opacity-60`}
        >
          Load more
        </button>
      )}
    </div>
  );
}
