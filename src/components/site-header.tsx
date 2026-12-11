import Link from "next/link";
import { UserMenu } from "@/features/auth/user-menu";

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-4 px-4">
        <Link href="/" className="shrink-0 font-semibold tracking-tight">
          Blog Platform
        </Link>
        <UserMenu />
      </div>
    </header>
  );
}
