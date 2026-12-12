import Link from "next/link";
import { UserMenu } from "@/features/auth/user-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-page/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Blog Platform"
          className="flex shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-tight"
        >
          <span
            aria-hidden
            className="grid size-8 place-items-center rounded-lg bg-brand text-on-brand"
          >
            B
          </span>
          {/* On phones there's only room for the mark and the buttons. */}
          <span className="hidden sm:inline">Blog Platform</span>
        </Link>
        <UserMenu />
      </div>
    </header>
  );
}
