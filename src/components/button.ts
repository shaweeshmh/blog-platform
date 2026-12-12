const base =
  "inline-flex items-center justify-center rounded-lg font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-75";

const variants = {
  primary: "bg-brand text-on-brand hover:bg-brand-strong",
  secondary: "border border-line hover:border-muted",
  ghost: "hover:bg-brand-soft",
  danger: "bg-danger text-on-danger hover:bg-danger/85",
};

const sizes = {
  md: "px-3.5 py-2 text-sm",
  lg: "px-5 py-2.5 text-base",
};

// Shared by <button>s and by <Link>s that should look like buttons.
export function buttonClasses(
  variant: keyof typeof variants = "primary",
  size: keyof typeof sizes = "md",
) {
  return `${base} ${sizes[size]} ${variants[variant]}`;
}
