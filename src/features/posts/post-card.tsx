import Link from "next/link";
import { CommentCount } from "@/features/comments/comment-count";
import { LikeCount } from "@/features/likes/like-count";
import { PostMeta } from "./post-meta";
import type { PostSummary } from "./types";

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="py-6">
      <h2
        dir="auto"
        className="text-xl font-semibold tracking-tight wrap-break-word"
      >
        <Link href={`/posts/${post.slug}`} className="hover:underline">
          {post.title}
        </Link>
      </h2>
      <div className="mt-1 flex flex-wrap items-center gap-x-3">
        <PostMeta
          author={post.author.name}
          createdAt={post.createdAt}
          readingTime={post.readingTime}
        />
        <LikeCount postId={post.id} count={post.likeCount} />
        <CommentCount postId={post.id} count={post.commentCount} />
      </div>
      <p
        dir="auto"
        className="mt-3 wrap-break-word text-zinc-700 dark:text-zinc-300"
      >
        {post.excerpt}
      </p>
    </article>
  );
}
