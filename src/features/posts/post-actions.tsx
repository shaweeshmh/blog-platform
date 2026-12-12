"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConfirmDelete } from "@/components/confirm-delete";
import { menuItemClasses, MoreMenu } from "@/components/menu";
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
    <MoreMenu label="Post options">
      <Link href={`/posts/${post.slug}/edit`} className={menuItemClasses()}>
        Edit
      </Link>
      <DeletePostButton postId={post.id} />
    </MoreMenu>
  );
}

function DeletePostButton({ postId }: { postId: string }) {
  const dispatch = useAppDispatch();
  const router = useRouter();

  return (
    <ConfirmDelete
      question="Delete this post?"
      label="Delete post"
      buttonClassName={menuItemClasses("danger")}
      onConfirm={async () => {
        await dispatch(deletePost(postId)).unwrap();
        // replace, so Back doesn't lead to the post that's gone.
        router.replace("/");
      }}
    />
  );
}
