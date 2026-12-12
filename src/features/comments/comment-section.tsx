"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClasses } from "@/components/button";
import { ConfirmDelete } from "@/components/confirm-delete";
import { FormAlert } from "@/components/form-alert";
import {
  selectCurrentUser,
  selectSessionLoaded,
} from "@/features/auth/auth-slice";
import { PostMeta } from "@/features/posts/post-meta";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { CommentForm } from "./comment-form";
import { CommentListSkeleton } from "./comment-list-skeleton";
import {
  commentsReceived,
  deleteComment,
  fetchMoreComments,
  selectCommentThread,
  selectThreadComments,
} from "./comments-slice";
import type { Comment } from "./types";

type CommentSectionProps = {
  post: { id: string; slug: string; authorId: string };
  initialComments: Comment[];
  initialCursor: string | null;
};

// Works like the post list: the first page comes with the cached post page,
// so it's already in the HTML, and the store takes over from there.
export function CommentSection({
  post,
  initialComments,
  initialCursor,
}: CommentSectionProps) {
  const dispatch = useAppDispatch();
  const thread = useAppSelector((state) => selectCommentThread(state, post.id));
  const user = useAppSelector(selectCurrentUser);
  const sessionLoaded = useAppSelector(selectSessionLoaded);

  useEffect(() => {
    dispatch(
      commentsReceived(post.id, {
        comments: initialComments,
        nextCursor: initialCursor,
      }),
    );
  }, [dispatch, post.id, initialComments, initialCursor]);

  const comments = thread ? selectThreadComments(thread) : initialComments;
  const hasMore = thread ? thread.nextCursor !== null : initialCursor !== null;

  // Hiding the button is only for looks: the API decides who can delete.
  const canDelete = (comment: Comment) =>
    user !== null &&
    (user.id === comment.author.id || user.id === post.authorId);

  return (
    <section aria-labelledby="comments-heading" className="mt-12">
      <h2
        id="comments-heading"
        className="text-xl font-semibold tracking-tight"
      >
        Comments
      </h2>

      {comments.length === 0 ? (
        <p className="mt-4 text-zinc-600 dark:text-zinc-400">
          No comments yet.
        </p>
      ) : (
        <ol className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
          {comments.map((comment) => (
            <li key={comment.id} className="py-4">
              <PostMeta
                author={comment.author.name}
                createdAt={comment.createdAt}
              />
              <p
                dir="auto"
                className="mt-1 wrap-break-word whitespace-pre-line"
              >
                {comment.content}
              </p>
              {canDelete(comment) && (
                <div className="mt-3">
                  <ConfirmDelete
                    question="Delete this comment?"
                    label={`Delete comment by ${comment.author.name}`}
                    onConfirm={() =>
                      dispatch(
                        deleteComment({ postId: post.id, id: comment.id }),
                      ).unwrap()
                    }
                  />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      {thread?.loadingMore && <CommentListSkeleton />}
      {thread?.loadMoreError && (
        <div className="mt-4">
          <FormAlert>{thread.loadMoreError}</FormAlert>
        </div>
      )}
      {hasMore && (
        // aria-disabled instead of disabled, so the button keeps focus.
        <button
          type="button"
          onClick={() => dispatch(fetchMoreComments(post.id))}
          aria-disabled={thread?.loadingMore}
          className={`${buttonClasses("secondary")} mt-4 w-full aria-disabled:opacity-60`}
        >
          Show more comments
        </button>
      )}

      {/* Nothing until the session check is done, so a signed-in reader
          doesn't see "Log in" flash before the form. */}
      {sessionLoaded && (
        <div className="mt-8">
          {user ? (
            <CommentForm postId={post.id} />
          ) : (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              <Link
                href={`/login?next=${encodeURIComponent(`/posts/${post.slug}`)}`}
                className="font-medium text-zinc-900 underline dark:text-zinc-100"
              >
                Log in
              </Link>{" "}
              to comment.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
