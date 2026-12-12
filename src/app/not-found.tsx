import Link from "next/link";
import { buttonClasses } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { NotFoundIllustration } from "@/components/illustrations";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <EmptyState
        illustration={<NotFoundIllustration />}
        heading="h1"
        title="Page not found"
        action={
          <Link href="/" className={buttonClasses()}>
            Go to the home page
          </Link>
        }
      >
        There&apos;s nothing at this address.
      </EmptyState>
    </main>
  );
}
