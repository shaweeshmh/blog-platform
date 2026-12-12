import type { InputHTMLAttributes, ReactNode } from "react";
import { type ControlLook, controlClasses, Field } from "./field";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hideLabel?: boolean;
  look?: ControlLook;
  name: string;
  hint?: ReactNode;
  error?: string;
};

export function TextField({
  label,
  hideLabel,
  look,
  hint,
  error,
  className = "",
  ...inputProps
}: TextFieldProps) {
  return (
    <Field label={label} hideLabel={hideLabel} hint={hint} error={error}>
      {(control) => (
        <input
          {...control}
          className={`${controlClasses(look)} ${className}`}
          {...inputProps}
        />
      )}
    </Field>
  );
}
