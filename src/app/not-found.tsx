import Link from "next/link";
import { buttonClasses } from "@/components/button";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        There&apos;s nothing at this address.
      </p>
      <Link href="/" className={`${buttonClasses()} mt-6`}>
        Go to the home page
      </Link>
    </main>
  );
}
