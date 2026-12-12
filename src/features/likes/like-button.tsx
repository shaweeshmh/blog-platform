"use client";

import Link from "next/link";
import { useEffect } from "react";
import { HeartIcon } from "@/components/heart-icon";
import {
  selectCurrentUser,
  selectSessionLoaded,
} from "@/features/auth/auth-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { LikeButtonSkeleton } from "./like-button-skeleton";
import { fetchLikes, selectPostLikes, toggleLike } from "./likes-slice";

const heartClasses =
  "inline-flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-love/10 hover:text-love aria-pressed:text-love";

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
      <p className="text-sm text-muted">{likes.error}</p>
    ) : (
      <LikeButtonSkeleton />
    );
  }

  return (
    <div className="-ml-2 flex flex-wrap items-center gap-1">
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
      <span className="text-sm text-muted tabular-nums">
        {likes.count} {likes.count === 1 ? "like" : "likes"}
      </span>
      {likes.error && (
        <p role="alert" className="w-full text-sm text-danger">
          {likes.error}
        </p>
      )}
    </div>
  );
}
