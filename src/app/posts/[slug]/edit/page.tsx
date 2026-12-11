import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostForm } from "@/features/posts/post-form";
import { PostFormSkeleton } from "@/features/posts/post-form-skeleton";
import { decodeSlug } from "@/lib/decode-slug";
import { requireUser } from "@/server/auth/current-user";
import { findPostBySlug } from "@/server/posts";

type Props = PageProps<"/posts/[slug]/edit">;

export const metadata: Metadata = {
  title: "Edit post",
  robots: { index: false },
};

export default function EditPostPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Edit post</h1>
      <div className="mt-8">
        <Suspense fallback={<PostFormSkeleton />}>
          <EditPostForm params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function EditPostForm({ params }: Pick<Props, "params">) {
  const slug = decodeSlug((await params).slug);
  const user = await requireUser(`/posts/${slug}/edit`);
  // Read straight from the database, not the page cache: editing an old copy
  // and saving it would undo any change made since.
  const post = await findPostBySlug(slug);

  // Someone else's post gets the same 404 as a missing one, like the API.
  if (!post || post.author.id !== user.id) notFound();

  return (
    <PostForm
      post={{
        id: post.id,
        slug: post.slug,
        title: post.title,
        content: post.content,
      }}
    />
  );
}
