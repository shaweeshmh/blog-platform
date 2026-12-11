"use client";

import { HeartIcon } from "@/components/heart-icon";
import { useAppSelector } from "@/store/hooks";
import { selectPostLikes } from "./likes-slice";

type LikeCountProps = { postId: string; count: number };

export function LikeCount({ postId, count }: LikeCountProps) {
  // The count in the list is from when the list was loaded. Once the post has
  // been opened, its like button keeps the count up to date, including the
  // reader's own like, so that one is shown instead.
  const likes = useAppSelector((state) => selectPostLikes(state, postId));
  const current = likes?.loaded ? likes.count : count;

  return (
    <span className="inline-flex items-center gap-1 text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
      <HeartIcon className="size-4" />
      {current}
      <span className="sr-only"> {current === 1 ? "like" : "likes"}</span>
    </span>
  );
}
