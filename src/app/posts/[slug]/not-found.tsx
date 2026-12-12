import Link from "next/link";
import { buttonClasses } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { NotFoundIllustration } from "@/components/illustrations";

export default function PostNotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <EmptyState
        illustration={<NotFoundIllustration />}
        heading="h1"
        title="Post not found"
        action={
          <Link href="/" className={buttonClasses()}>
            See all posts
          </Link>
        }
      >
        It may have been deleted, or the link might be wrong.
      </EmptyState>
    </main>
  );
}
