"use client";

import { useEffect, useState } from "react";
import type { checkPasswordStrength } from "@/lib/password-strength";
import { MIN_PASSWORD_LENGTH } from "@/lib/schemas/auth";

type Props = {
  password: string;
  /** Words to count against the password, like the name and email. */
  userInputs: string[];
};

/** A strength bar and what to fix, once the password is long enough to judge.
 * Until then, and while the estimator downloads, it shows the length rule. */
export function PasswordStrength({ password, userInputs }: Props) {
  const check = useStrengthCheck();
  const result =
    check && password.length >= MIN_PASSWORD_LENGTH
      ? check(password, userInputs)
      : undefined;

  let message = `At least ${MIN_PASSWORD_LENGTH} characters. A few unrelated words work well.`;
  if (result) {
    message =
      result.problem ??
      (result.score === 4 ? "Strong password" : "Good password");
  }

  return (
    <>
      {result && (
        <span className="mb-1.5 flex gap-1" aria-hidden>
          {[1, 2, 3, 4].map((step) => (
            <span
              key={step}
              className={`h-1 flex-1 rounded-full ${
                step > Math.max(result.score, 1)
                  ? "bg-line"
                  : result.strongEnough
                    ? "bg-brand"
                    : "bg-danger"
              }`}
            />
          ))}
        </span>
      )}
      {/* Kept in the page from the start, so screen readers hear changes. */}
      <span aria-live="polite" className="block">
        {message}
      </span>
    </>
  );
}

function useStrengthCheck() {
  const [check, setCheck] = useState<typeof checkPasswordStrength>();
  useEffect(() => {
    // If the download fails the length hint stays, and submitting the form
    // reports the problem.
    import("@/lib/password-strength")
      .then((module) => setCheck(() => module.checkPasswordStrength))
      .catch(() => {});
  }, []);
  return check;
}
