import { formatDate } from "@/lib/format-date";

type PostMetaProps = {
  author: string;
  createdAt: Date | string;
  /** In minutes. Comments don't have one. */
  readingTime?: number;
  className?: string;
};

export function PostMeta({
  author,
  createdAt,
  readingTime,
  className = "",
}: PostMetaProps) {
  return (
    <p className={`text-sm text-zinc-500 dark:text-zinc-400 ${className}`}>
      {author} ·{" "}
      <time dateTime={new Date(createdAt).toISOString()}>
        {formatDate(createdAt)}
      </time>
      {readingTime !== undefined && ` · ${readingTime} min read`}
    </p>
  );
}
