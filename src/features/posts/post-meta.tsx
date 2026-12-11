import { formatDate } from "@/lib/format-date";

type PostMetaProps = {
  author: string;
  createdAt: Date | string;
  className?: string;
};

export function PostMeta({ author, createdAt, className = "" }: PostMetaProps) {
  return (
    <p className={`text-sm text-zinc-500 dark:text-zinc-400 ${className}`}>
      {author} ·{" "}
      <time dateTime={new Date(createdAt).toISOString()}>
        {formatDate(createdAt)}
      </time>
    </p>
  );
}
