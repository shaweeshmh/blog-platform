"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Menu, menuItemClasses } from "@/components/menu";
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

  return <PostMenu post={post} />;
}

// Edit and Delete are tucked behind a "…" button, so they don't sit in the
// middle of the post.
function PostMenu({ post }: PostActionsProps) {
  return (
    <Menu
      label="Post options"
      icon={
        <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-current">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      }
      buttonClassName="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-brand-soft hover:text-fg aria-expanded:bg-brand-soft aria-expanded:text-fg"
    >
      <Link
        href={`/posts/${post.slug}/edit`}
        className={`${menuItemClasses} hover:bg-brand-soft`}
      >
        Edit
      </Link>
      <DeletePostButton postId={post.id} />
    </Menu>
  );
}

function DeletePostButton({ postId }: { postId: string }) {
  const dispatch = useAppDispatch();
  const router = useRouter();

  return (
    <ConfirmDelete
      question="Delete this post?"
      label="Delete post"
      buttonClassName={`${menuItemClasses} text-danger hover:bg-danger/10`}
      onConfirm={async () => {
        await dispatch(deletePost(postId)).unwrap();
        // replace, so Back doesn't lead to the post that's gone.
        router.replace("/");
      }}
    />
  );
}
