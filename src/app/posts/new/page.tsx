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
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">New post</h1>
      <div className="mt-8">
        {/* Only the part that checks the session waits for the request. The
            heading is sent straight away. */}
        <Suspense fallback={<PostFormSkeleton />}>
          <NewPostForm />
        </Suspense>
      </div>
    </main>
  );
}

async function NewPostForm() {
  const user = await requireUser("/posts/new");
  // A draft belongs to whoever wrote it. If someone else signs in on this
  // browser, the key gives them a new, empty form.
  return <PostForm key={user.id} />;
}
