"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/button";
import { ConfirmDelete } from "@/components/confirm-delete";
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

  return (
    <ConfirmDelete
      question="Delete this post?"
      onConfirm={async () => {
        await dispatch(deletePost(postId)).unwrap();
        // replace, so Back doesn't lead to the post that's gone.
        router.replace("/");
      }}
    />
  );
}
