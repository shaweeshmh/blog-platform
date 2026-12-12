"use client";

import type { SerializedError } from "@reduxjs/toolkit";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { BusyLabel } from "@/components/spinner";
import { TextField } from "@/components/text-field";
import { firstFieldErrors } from "@/lib/form-errors";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { loginSchema, type LoginInput } from "@/lib/schemas/auth";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { login, selectCurrentUser } from "./auth-slice";
import { SignedInNotice } from "./signed-in-notice";

export function LoginForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof LoginInput, string>>
  >({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);

    // The same rules the API checks, so most mistakes are caught without a
    // round trip. The API still checks again: the browser can't be trusted.
    const result = loginSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!result.success) {
      setFieldErrors(firstFieldErrors(result.error));
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
      await dispatch(login(result.data)).unwrap();
      // Read when needed instead of with useSearchParams(), which would make
      // the page wait for the URL before it could show the form.
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(safeRedirectPath(next));
      // `submitting` stays true so the form stays disabled while the next
      // page loads.
    } catch (error) {
      setFormError((error as SerializedError).message);
      setSubmitting(false);
    }
  }

  if (user && !submitting) return <SignedInNotice name={user.name} />;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <FormAlert>{formError}</FormAlert>}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={fieldErrors.email}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={fieldErrors.password}
      />
      <button
        type="submit"
        disabled={submitting}
        className={`${buttonClasses()} w-full`}
      >
        {submitting ? <BusyLabel>Logging in</BusyLabel> : "Log in"}
      </button>
    </form>
  );
}
