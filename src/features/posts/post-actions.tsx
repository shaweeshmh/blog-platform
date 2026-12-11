"use client";

import type { SerializedError } from "@reduxjs/toolkit";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonClasses } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { selectCurrentUser } from "@/features/auth/auth-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { deletePost } from "./posts-slice";

type PostActionsProps = {
  post: { id: string; slug: string; authorId: string };
};

// The post page is cached and the same for everyone, so whether to show these
// is decided here in the browser. Hiding them is only for looks: the API is
// what stops anyone else from editing or deleting the post.
export function PostActions({ post }: PostActionsProps) {
  const user = useAppSelector(selectCurrentUser);
  if (!user || user.id !== post.authorId) return null;

  return (
    <div className="mt-6 flex flex-wrap items-start gap-2">
      <Link
        href={`/posts/${post.slug}/edit`}
        className={buttonClasses("secondary")}
      >
        Edit
      </Link>
      <DeletePostButton postId={post.id} />
    </div>
  );
}

function DeletePostButton({ postId }: { postId: string }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string>();

  async function handleDelete() {
    setDeleting(true);
    setError(undefined);
    try {
      await dispatch(deletePost(postId)).unwrap();
      // replace, so Back doesn't lead to the post that's gone.
      router.replace("/");
    } catch (error) {
      setError((error as SerializedError).message);
      setDeleting(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={buttonClasses("secondary")}
      >
        Delete
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Confirm delete"
      className="flex basis-full flex-wrap items-center gap-2 rounded-md border border-red-200 p-3 dark:border-red-900"
    >
      <p className="w-full text-sm">
        Delete this post? This can&apos;t be undone.
      </p>
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className={buttonClasses("danger")}
      >
        {deleting ? "Deleting…" : "Yes, delete"}
      </button>
      {/* Focus lands on the safe choice, so pressing Enter twice by
          accident doesn't delete anything. */}
      <button
        type="button"
        autoFocus
        onClick={() => setConfirming(false)}
        disabled={deleting}
        className={buttonClasses("ghost")}
      >
        Cancel
      </button>
      {error && (
        <div className="w-full">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
    </div>
  );
}
