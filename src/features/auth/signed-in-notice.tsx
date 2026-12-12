import Link from "next/link";

export function SignedInNotice({ name }: { name: string }) {
  return (
    <p className="text-sm text-muted">
      You&apos;re already signed in as{" "}
      <span className="font-bold text-fg">{name}</span>.{" "}
      <Link href="/" className="font-medium underline underline-offset-4">
        Go to the home page
      </Link>
    </p>
  );
}
