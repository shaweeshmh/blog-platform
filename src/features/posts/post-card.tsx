import Link from "next/link";
import { CommentCount } from "@/features/comments/comment-count";
import { LikeCount } from "@/features/likes/like-count";
import { CategoryLink } from "./category-link";
import { PostMeta } from "./post-meta";
import type { PostSummary } from "./types";

// The whole card opens the post, not just the title, which can be as short as
// one character. The title link stretches over the card with ::after, so
// there's still only one link for screen readers and keyboards.
export function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="group relative py-8">
      <PostMeta
        author={post.author.name}
        createdAt={post.createdAt}
        readingTime={post.readingTime}
        size="sm"
      />
      <h2
        dir="auto"
        className="mt-4 text-2xl/tight font-extrabold tracking-tight wrap-break-word"
      >
        <Link
          href={`/posts/${post.slug}`}
          // Like the category links: the default prefetch skips anything tied
          // to the slug, so the post would only load after the click. Post
          // pages are stored once built, so this comes from the CDN.
          prefetch={true}
          className="transition-colors group-hover:text-brand after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand"
        >
          {post.title}
        </Link>
      </h2>
      <p dir="auto" className="mt-2 text-reading wrap-break-word text-muted">
        {post.excerpt}
      </p>
      <div className="mt-4 flex items-center gap-5">
        {/* Above the stretched title link, so it can be clicked too. */}
        <CategoryLink category={post.category} className="relative z-10" />
        <LikeCount postId={post.id} count={post.likeCount} />
        <CommentCount postId={post.id} count={post.commentCount} />
      </div>
    </article>
  );
}
