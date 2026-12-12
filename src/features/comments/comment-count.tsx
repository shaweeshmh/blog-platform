"use client";

import { CommentIcon } from "@/components/comment-icon";
import { useAppSelector } from "@/store/hooks";
import { selectCommentThread } from "./comments-slice";

type CommentCountProps = { postId: string; count: number };

export function CommentCount({ postId, count }: CommentCountProps) {
  // Same as the like count: once the post has been opened, its comment
  // section knows the newer total, including the reader's own comments.
  const thread = useAppSelector((state) => selectCommentThread(state, postId));
  const current = thread ? thread.total : count;

  return (
    <span className="inline-flex items-center gap-1 text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
      <CommentIcon className="size-4" />
      {current}
      <span className="sr-only"> {current === 1 ? "comment" : "comments"}</span>
    </span>
  );
}
