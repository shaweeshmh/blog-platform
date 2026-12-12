import type { TextareaHTMLAttributes } from "react";
import { controlClasses, Field } from "./field";

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  name: string;
  hint?: string;
  error?: string;
};

export function TextareaField({
  label,
  hint,
  error,
  className = "min-h-80",
  ...textareaProps
}: TextareaFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <textarea
          {...control}
          className={`${controlClasses} resize-y leading-relaxed ${className}`}
          {...textareaProps}
        />
      )}
    </Field>
  );
}
