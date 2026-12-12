"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClasses } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { BrokenPencilIllustration } from "@/components/illustrations";

type ErrorPageProps = { error: unknown; retry: () => void };

// Shown in place of a page that fails while rendering, for example when the
// database can't be reached. The header above it keeps working.
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <EmptyState
        illustration={<BrokenPencilIllustration />}
        heading="h1"
        title="Something went wrong"
        action={
          <>
            <button type="button" onClick={retry} className={buttonClasses()}>
              Try again
            </button>
            <Link href="/" className={buttonClasses("ghost")}>
              Go to the home page
            </Link>
          </>
        }
      >
        This page couldn&apos;t load. Try again, or come back in a minute.
      </EmptyState>
    </main>
  );
}
