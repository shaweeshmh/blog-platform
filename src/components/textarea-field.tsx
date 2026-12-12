import type { TextareaHTMLAttributes } from "react";
import { type ControlLook, controlClasses, Field } from "./field";

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hideLabel?: boolean;
  look?: ControlLook;
  name: string;
  hint?: string;
  error?: string;
};

export function TextareaField({
  label,
  hideLabel,
  look,
  hint,
  error,
  className = "min-h-80 resize-y leading-relaxed",
  ...textareaProps
}: TextareaFieldProps) {
  return (
    <Field label={label} hideLabel={hideLabel} hint={hint} error={error}>
      {(control) => (
        <textarea
          {...control}
          className={`${controlClasses(look)} ${className}`}
          {...textareaProps}
        />
      )}
    </Field>
  );
}
