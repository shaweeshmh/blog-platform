"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { buttonClasses } from "@/components/button";
import { Menu, menuItemClasses } from "@/components/menu";
import { BusyLabel } from "@/components/spinner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logout, selectCurrentUser, selectSessionLoaded } from "./auth-slice";

export function UserMenu() {
  const user = useAppSelector(selectCurrentUser);
  const sessionLoaded = useAppSelector(selectSessionLoaded);

  if (!sessionLoaded) {
    return (
      <div aria-hidden className="flex items-center gap-3">
        <div className="h-5 w-16 skeleton rounded" />
        <div className="size-8 skeleton rounded-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <nav aria-label="Account" className="flex items-center gap-1">
        <Link href="/login" className={buttonClasses("ghost")}>
          Log in
        </Link>
        <Link href="/register" className={buttonClasses()}>
          Sign up
        </Link>
      </nav>
    );
  }

  // A quiet Write link, and the avatar opens a menu with who's signed in and
  // Log out, so the bar stays uncluttered.
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link
        href="/posts/new"
        className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-bold text-muted transition-colors hover:bg-brand-soft hover:text-fg"
      >
        <PencilIcon />
        Write
      </Link>
      <Menu
        label="Account menu"
        icon={<Avatar name={user.name} size="sm" />}
        buttonClassName="flex rounded-full ring-brand/40 ring-offset-2 ring-offset-page transition-shadow hover:ring-2 aria-expanded:ring-2"
      >
        <div className="px-3 py-2">
          <p className="truncate font-bold">{user.name}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <div className="my-1.5 border-t border-line" />
        <LogoutButton />
      </Menu>
    </div>
  );
}

function PencilIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="m13 7 4 4" />
    </svg>
  );
}

function LogoutButton() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    setPending(true);
    setFailed(false);
    try {
      await dispatch(logout()).unwrap();
      router.push("/");
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className={`${menuItemClasses} hover:bg-brand-soft disabled:opacity-60`}
      >
        {pending ? <BusyLabel>Logging out</BusyLabel> : "Log out"}
      </button>
      {failed && (
        <p role="alert" className="px-3 pt-1 pb-2 text-sm text-danger">
          Couldn&apos;t log out. Try again.
        </p>
      )}
    </>
  );
}
