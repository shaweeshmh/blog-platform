import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CommentCount } from "@/features/comments/comment-count";
import { CommentSection } from "@/features/comments/comment-section";
import { LikeButton } from "@/features/likes/like-button";
import { CategoryLink } from "@/features/posts/category-link";
import { PostActions } from "@/features/posts/post-actions";
import { PostBody } from "@/features/posts/post-body";
import { PostMeta } from "@/features/posts/post-meta";
import { decodeSlug } from "@/lib/decode-slug";
import { excerpt } from "@/lib/excerpt";
import { readingTime } from "@/lib/reading-time";
import {
  getLatestPosts,
  getPostComments,
  getPublishedPost,
} from "@/server/posts";

type Props = PageProps<"/posts/[slug]">;

// Next needs at least one slug to build. A Docker image is built without a
// database and a new site has no posts, so those builds get this one, which
// is never looked up and shows "not found".
const NO_POSTS_YET = "_";

// The newest posts are built with the site. Any other post is built on its
// first visit, with the skeleton shown meanwhile. Either way the finished page
// is stored and served to everyone until the post or its comments change.
export async function generateStaticParams() {
  if (process.env.SELF_HOSTED === "1") return [{ slug: NO_POSTS_YET }];
  const { posts } = await getLatestPosts();
  if (posts.length === 0) return [{ slug: NO_POSTS_YET }];
  return posts.map((post) => ({ slug: post.slug }));
}

async function findPost({ params }: Props) {
  const slug = decodeSlug((await params).slug);
  if (slug === NO_POSTS_YET) return null;
  return getPublishedPost(slug);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const post = await findPost(props);
  if (!post) return { title: "Post not found" };
  return { title: post.title, description: excerpt(post.content, 160) };
}

export default async function PostPage(props: Props) {
  const post = await findPost(props);
  if (!post) notFound();
  const comments = await getPostComments(post.id);

  return (
    <main className="page-column py-12">
      <Link
        href="/"
        className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm font-bold text-muted transition-colors hover:text-fg"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-4">
          <path
            d="M12.5 15 7.5 10l5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Back to all posts
      </Link>
      <article className="mt-6">
        <CategoryLink category={post.category} />
        <h1
          dir="auto"
          className="mt-3 text-3xl/tight font-extrabold tracking-tight wrap-break-word sm:text-4xl/tight"
        >
          {post.title}
        </h1>
        <PostMeta
          author={post.author.name}
          createdAt={post.createdAt}
          readingTime={readingTime(post.content)}
          className="mt-6"
        />
        {/* Likes, comments and the author's menu sit in one bar under the
            byline, so they're seen before the reader scrolls. */}
        <div className="mt-6 flex min-h-13 items-center justify-between gap-4 border-y border-line py-2">
          <div className="flex items-center gap-4">
            <LikeButton post={{ id: post.id, slug: post.slug }} />
            <a href="#comments" className="underline-offset-4 hover:underline">
              <CommentCount postId={post.id} count={comments.total} labelled />
            </a>
          </div>
          <PostActions
            post={{ id: post.id, slug: post.slug, authorId: post.author.id }}
          />
        </div>
        <div className="mt-10">
          <PostBody content={post.content} />
        </div>
      </article>
      <CommentSection
        post={{ id: post.id, slug: post.slug, authorId: post.author.id }}
        initialPage={comments}
      />
    </main>
  );
}
