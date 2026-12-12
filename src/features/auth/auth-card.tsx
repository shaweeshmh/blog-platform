import type { ReactNode } from "react";

type AuthCardProps = {
  title: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthCard({ title, children, footer }: AuthCardProps) {
  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-4 py-12 sm:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      <div className="mt-6">{children}</div>
      <p className="mt-6 text-sm text-muted">{footer}</p>
    </main>
  );
}
