// role="alert" makes screen readers announce the message as soon as it appears.
export function FormAlert({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      {children}
    </p>
  );
}
