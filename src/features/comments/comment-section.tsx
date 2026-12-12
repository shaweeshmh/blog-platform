"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClasses } from "@/components/button";
import { ConfirmDelete } from "@/components/confirm-delete";
import { FormAlert } from "@/components/form-alert";
import { Menu, menuItemClasses } from "@/components/menu";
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
import type { Comment, CommentPage } from "./types";

type CommentSectionProps = {
  post: { id: string; slug: string; authorId: string };
  initialPage: CommentPage;
};

// Works like the post list: the first page comes with the cached post page,
// so it's already in the HTML, and the store takes over from there.
export function CommentSection({ post, initialPage }: CommentSectionProps) {
  const dispatch = useAppDispatch();
  const thread = useAppSelector((state) => selectCommentThread(state, post.id));
  const user = useAppSelector(selectCurrentUser);
  const sessionLoaded = useAppSelector(selectSessionLoaded);

  useEffect(() => {
    dispatch(commentsReceived(post.id, initialPage));
  }, [dispatch, post.id, initialPage]);

  const comments = thread ? selectThreadComments(thread) : initialPage.comments;
  const hasMore = (thread ?? initialPage).nextCursor !== null;
  const total = (thread ?? initialPage).total;

  // Hiding the button is only for looks: the API decides who can delete.
  const canDelete = (comment: Comment) =>
    user !== null &&
    (user.id === comment.author.id || user.id === post.authorId);

  return (
    <section
      id="comments"
      aria-labelledby="comments-heading"
      className="mt-14 scroll-mt-24 border-t border-line pt-12"
    >
      <h2
        id="comments-heading"
        className="text-2xl font-extrabold tracking-tight"
      >
        Comments ({total})
      </h2>

      {/* The box to write in comes first. Nothing shows until
          the session check is done, so a signed-in reader doesn't see
          "Log in" flash before the form. */}
      {sessionLoaded && (
        <div className="mt-8">
          {user ? (
            <CommentForm postId={post.id} userName={user.name} />
          ) : (
            <p className="text-muted">
              <Link
                href={`/login?next=${encodeURIComponent(`/posts/${post.slug}`)}`}
                className="font-bold text-brand underline-offset-4 hover:underline"
              >
                Log in
              </Link>{" "}
              to comment.
            </p>
          )}
        </div>
      )}

      {comments.length === 0 ? (
        <p className="mt-10 text-muted">No comments yet.</p>
      ) : (
        <ol className="mt-10 divide-y divide-line border-t border-line">
          {comments.map((comment) => (
            <li key={comment.id} className="py-6">
              <div className="flex items-start justify-between gap-3">
                <PostMeta
                  author={comment.author.name}
                  createdAt={comment.createdAt}
                />
                {canDelete(comment) && (
                  <CommentMenu
                    authorName={comment.author.name}
                    onDelete={() =>
                      dispatch(
                        deleteComment({ postId: post.id, id: comment.id }),
                      ).unwrap()
                    }
                  />
                )}
              </div>
              <p
                dir="auto"
                className="mt-3 text-[17px]/7 wrap-break-word whitespace-pre-line"
              >
                {comment.content}
              </p>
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
    </section>
  );
}

// Delete sits behind a "…" button, like the post's own menu.
function CommentMenu({
  authorName,
  onDelete,
}: {
  authorName: string;
  onDelete: () => Promise<unknown>;
}) {
  return (
    <Menu
      label={`Options for comment by ${authorName}`}
      icon={
        <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-current">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      }
      buttonClassName="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-brand-soft hover:text-fg aria-expanded:bg-brand-soft aria-expanded:text-fg"
    >
      <ConfirmDelete
        question="Delete this comment?"
        label={`Delete comment by ${authorName}`}
        buttonClassName={`${menuItemClasses} text-danger hover:bg-danger/10`}
        onConfirm={onDelete}
      />
    </Menu>
  );
}
