import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { NotFoundIllustration } from "@/components/illustrations";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="page-column py-12">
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
