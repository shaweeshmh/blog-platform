import type { ReactNode } from "react";

type EmptyStateProps = {
  illustration: ReactNode;
  /** h1 when it's the whole page, h3 when it sits under a page's own headings. */
  heading: "h1" | "h3";
  title: string;
  /** One sentence under the title. */
  children: ReactNode;
  action?: ReactNode;
};

// For a page or a list with nothing to show: a drawing, a title, one
// sentence, and what to do next.
export function EmptyState({
  illustration,
  heading: Heading,
  title,
  children,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <div className="w-52 sm:w-60">{illustration}</div>
      <Heading
        className={`mt-4 font-extrabold tracking-tight ${Heading === "h1" ? "text-3xl" : "text-2xl"}`}
      >
        {title}
      </Heading>
      <p className="mt-2 max-w-sm text-balance text-muted">{children}</p>
      {action && (
        <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>
      )}
    </div>
  );
}
