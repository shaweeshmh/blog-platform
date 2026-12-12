import type { Metadata } from "next";
import { Suspense } from "react";
import { PostForm } from "@/features/posts/post-form";
import { PostFormSkeleton } from "@/features/posts/post-form-skeleton";
import { requireUser } from "@/server/auth/current-user";

export const metadata: Metadata = {
  title: "New post",
  robots: { index: false },
};

export default function NewPostPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16">
      {/* The form brings its own heading, in the bar with Publish. */}
      <Suspense fallback={<PostFormSkeleton />}>
        <NewPostForm />
      </Suspense>
    </main>
  );
}

async function NewPostForm() {
  const user = await requireUser("/posts/new");
  // A draft belongs to whoever wrote it. If someone else signs in on this
  // browser, the key gives them a new, empty form.
  return <PostForm key={user.id} />;
}
