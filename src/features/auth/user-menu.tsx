"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonClasses } from "@/components/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logout, selectCurrentUser, selectSessionLoaded } from "./auth-slice";

export function UserMenu() {
  const user = useAppSelector(selectCurrentUser);
  const sessionLoaded = useAppSelector(selectSessionLoaded);

  if (!sessionLoaded) {
    return (
      <div
        aria-hidden
        className="h-9 w-36 animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-800"
      />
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

  return (
    <div className="flex min-w-0 items-center gap-3">
      {/* On phones there's only room for the two buttons. */}
      <span className="hidden truncate text-sm text-zinc-600 sm:block dark:text-zinc-400">
        {user.name}
      </span>
      <Link href="/posts/new" className={`${buttonClasses()} shrink-0`}>
        Write a post
      </Link>
      <LogoutButton />
    </div>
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
      {failed && (
        <span role="alert" className="text-sm text-red-600">
          Couldn&apos;t log out
        </span>
      )}
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className={`${buttonClasses("secondary")} shrink-0`}
      >
        {pending ? "Logging out…" : "Log out"}
      </button>
    </>
  );
}
