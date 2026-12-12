import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CommentSection } from "@/features/comments/comment-section";
import { LikeButton } from "@/features/likes/like-button";
import { PostActions } from "@/features/posts/post-actions";
import { PostBody } from "@/features/posts/post-body";
import { PostMeta } from "@/features/posts/post-meta";
import { decodeSlug } from "@/lib/decode-slug";
import { excerpt } from "@/lib/excerpt";
import { readingTime } from "@/lib/reading-time";
import { getPostComments, getPublishedPost } from "@/server/posts";

type Props = PageProps<"/posts/[slug]">;

async function findPost({ params }: Props) {
  return getPublishedPost(decodeSlug((await params).slug));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const post = await findPost(props);
  if (!post) return {};
  return { title: post.title, description: excerpt(post.content, 160) };
}

export default async function PostPage(props: Props) {
  const post = await findPost(props);
  if (!post) notFound();
  const comments = await getPostComments(post.id);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <article>
        <h1
          dir="auto"
          className="text-3xl font-semibold tracking-tight wrap-break-word sm:text-4xl"
        >
          {post.title}
        </h1>
        <PostMeta
          author={post.author.name}
          createdAt={post.createdAt}
          readingTime={readingTime(post.content)}
          className="mt-3"
        />
        <PostActions
          post={{ id: post.id, slug: post.slug, authorId: post.author.id }}
        />
        <div className="mt-8">
          <PostBody content={post.content} />
        </div>
        <footer className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <LikeButton post={{ id: post.id, slug: post.slug }} />
        </footer>
      </article>
      <CommentSection
        post={{ id: post.id, slug: post.slug, authorId: post.author.id }}
        initialPage={comments}
      />
      <Link
        href="/"
        className="mt-12 inline-block text-sm text-zinc-600 hover:underline dark:text-zinc-400"
      >
        &larr; All posts
      </Link>
    </main>
  );
}
