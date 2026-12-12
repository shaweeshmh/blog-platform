import Link from "next/link";
import type { ComponentProps } from "react";

// A link inside a sentence, like "No account yet? Sign up".
export function TextLink({
  className = "",
  ...linkProps
}: ComponentProps<typeof Link>) {
  return (
    <Link
      className={`font-bold text-brand underline-offset-4 hover:underline ${className}`}
      {...linkProps}
    />
  );
}
