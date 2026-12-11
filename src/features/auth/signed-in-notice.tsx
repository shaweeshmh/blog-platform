import Link from "next/link";

export function SignedInNotice({ name }: { name: string }) {
  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-400">
      You&apos;re already signed in as{" "}
      <span className="font-medium text-zinc-900 dark:text-zinc-100">
        {name}
      </span>
      .{" "}
      <Link href="/" className="font-medium underline underline-offset-4">
        Go to the home page
      </Link>
    </p>
  );
}
