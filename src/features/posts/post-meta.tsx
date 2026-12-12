import { Avatar } from "@/components/avatar";
import { formatDate } from "@/lib/format-date";

type PostMetaProps = {
  author: string;
  createdAt: Date | string;
  /** In minutes. Comments don't have one. */
  readingTime?: number;
  size?: "sm" | "md";
  className?: string;
};

export function PostMeta({
  author,
  createdAt,
  readingTime,
  size = "md",
  className = "",
}: PostMetaProps) {
  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      <Avatar name={author} size={size} />
      <div className="min-w-0 text-sm leading-snug">
        <p className="truncate font-bold">{author}</p>
        <p className="flex flex-wrap gap-x-3 text-muted">
          <time dateTime={new Date(createdAt).toISOString()}>
            {formatDate(createdAt)}
          </time>{" "}
          {readingTime !== undefined && <span>{readingTime} min read</span>}
        </p>
      </div>
    </div>
  );
}
