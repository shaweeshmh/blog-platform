"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  selectCurrentUser,
  selectSessionLoaded,
} from "@/features/auth/auth-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { LikeButtonSkeleton } from "./like-button-skeleton";
import { fetchLikes, selectPostLikes, toggleLike } from "./likes-slice";

const heartClasses =
  "inline-flex size-9 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 aria-pressed:text-red-600 dark:text-zinc-400 dark:hover:bg-red-950 dark:aria-pressed:text-red-500";

type LikeButtonProps = { post: { id: string; slug: string } };

// The post page is cached and the same for everyone, so the count and whether
// you liked the post are loaded here in the browser.
export function LikeButton({ post }: LikeButtonProps) {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const sessionLoaded = useAppSelector(selectSessionLoaded);
  const likes = useAppSelector((state) => selectPostLikes(state, post.id));
  const userId = user?.id;

  // Runs again each time the page is shown, and when someone logs in or out,
  // because whether the post is liked depends on who's asking.
  useEffect(() => {
    if (sessionLoaded) dispatch(fetchLikes(post.id));
  }, [dispatch, post.id, sessionLoaded, userId]);

  if (!likes?.loaded) {
    return likes?.error ? (
      <p className="text-sm text-zinc-500">{likes.error}</p>
    ) : (
      <LikeButtonSkeleton />
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {user ? (
        <button
          type="button"
          aria-pressed={likes.liked}
          onClick={() =>
            dispatch(toggleLike({ postId: post.id, like: !likes.liked }))
          }
          className={heartClasses}
        >
          <HeartIcon filled={likes.liked} />
          <span className="sr-only">Like</span>
        </button>
      ) : (
        <Link
          href={`/login?next=${encodeURIComponent(`/posts/${post.slug}`)}`}
          className={heartClasses}
        >
          <HeartIcon filled={false} />
          <span className="sr-only">Log in to like this post</span>
        </Link>
      )}
      <span className="text-sm text-zinc-600 tabular-nums dark:text-zinc-400">
        {likes.count} {likes.count === 1 ? "like" : "likes"}
      </span>
      {likes.error && (
        <p role="alert" className="w-full text-sm text-red-600">
          {likes.error}
        </p>
      )}
    </div>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      className="size-5"
    >
      <path d="M12 20.5 4.2 12.9a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.8.8.8-.8a4.9 4.9 0 0 1 7 0 4.9 4.9 0 0 1 0 7z" />
    </svg>
  );
}
