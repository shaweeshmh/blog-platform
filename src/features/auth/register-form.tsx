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
import { registerSchema, type RegisterInput } from "@/lib/schemas/auth";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { register, selectCurrentUser } from "./auth-slice";
import { PasswordStrength } from "./password-strength";
import { SignedInNotice } from "./signed-in-notice";

export function RegisterForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof RegisterInput, string>>
  >({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [typed, setTyped] = useState({ name: "", email: "", password: "" });

  function handleChange(event: FormEvent<HTMLFormElement>) {
    const { name, value } = event.target as HTMLInputElement;
    setTyped((typed) => ({ ...typed, [name]: value }));
    // The strength bar takes over from an old error once the password changes.
    if (name === "password") {
      setFieldErrors((errors) => ({ ...errors, password: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    setSubmitting(true);

    const values = Object.fromEntries(new FormData(event.currentTarget));
    // The password check downloads its word lists, which can fail offline.
    const result = await registerSchema.safeParseAsync(values).catch(() => {
      setFormError(
        "Can't reach the server. Check your connection and try again.",
      );
      setSubmitting(false);
    });
    if (!result) return;
    if (!result.success) {
      setFieldErrors(firstFieldErrors(result.error));
      setSubmitting(false);
      return;
    }
    setFieldErrors({});

    try {
      await dispatch(register(result.data)).unwrap();
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(safeRedirectPath(next));
    } catch (error) {
      const { code, message } = error as SerializedError;
      // A taken email is a problem with one field, so show it there.
      if (code === "CONFLICT") setFieldErrors({ email: message });
      else setFormError(message);
      setSubmitting(false);
    }
  }

  if (user && !submitting) return <SignedInNotice name={user.name} />;

  return (
    <form
      onSubmit={handleSubmit}
      onChange={handleChange}
      noValidate
      className="space-y-4"
    >
      {formError && <FormAlert>{formError}</FormAlert>}
      <TextField
        label="Name"
        name="name"
        autoComplete="name"
        required
        error={fieldErrors.name}
      />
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
        autoComplete="new-password"
        required
        hint={
          !fieldErrors.password && (
            <PasswordStrength
              password={typed.password}
              userInputs={[typed.name, typed.email]}
            />
          )
        }
        error={fieldErrors.password}
      />
      <button
        type="submit"
        disabled={submitting}
        className={`${buttonClasses()} w-full`}
      >
        {submitting ? (
          <BusyLabel>Creating account</BusyLabel>
        ) : (
          "Create account"
        )}
      </button>
    </form>
  );
}
