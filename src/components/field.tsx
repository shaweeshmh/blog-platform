import { useId, type ReactNode } from "react";

const looks = {
  /** An outlined box, for forms. */
  boxed:
    "rounded-lg border border-line bg-page px-3 py-2 text-base focus:border-brand focus:ring-3 focus:ring-brand/20 aria-invalid:border-danger",
  /** A soft grey box with no outline until it's focused. */
  filled:
    "rounded-lg border border-transparent bg-line/50 px-3 py-2 text-base placeholder:text-muted focus:border-brand focus:bg-page focus:ring-3 focus:ring-brand/20 aria-invalid:border-danger",
  /** Just the text on the page, for the post editor. A line at the left
   * shows which field has focus. The text size is up to the caller. */
  bare: "-ml-4.5 border-l-2 border-transparent bg-transparent pl-4 placeholder:text-muted focus:border-brand aria-invalid:border-danger",
};

export type ControlLook = keyof typeof looks;

export function controlClasses(look: ControlLook = "boxed") {
  return `w-full outline-none transition-colors ${looks[look]}`;
}

type ControlProps = {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

type FieldProps = {
  label: string;
  /** Keeps the label for screen readers only, when the page already makes
   * clear what the field is for. */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: string;
  children: (control: ControlProps) => ReactNode;
};

/** A label, a hint and an error wired to whatever input `children` renders. */
export function Field({ label, hideLabel, hint, error, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  // Screen readers read the hint and the error when the input is focused.
  const describedBy =
    [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className={hideLabel ? "sr-only" : "block text-sm font-bold"}
      >
        {label}
      </label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
