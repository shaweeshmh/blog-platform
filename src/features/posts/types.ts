import type { Category } from "@/lib/categories";

// Dates are Date objects when a server component reads the database, and ISO
// strings when the browser gets them from the API as JSON.
export type PostSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  /** In minutes. */
  readingTime: number;
  category: Category;
  createdAt: Date | string;
  author: { id: string; name: string };
  likeCount: number;
  commentCount: number;
};

export type PostPage = {
  posts: PostSummary[];
  nextCursor: string | null;
};

/** A full post, as the API returns it. */
export type Post = {
  id: string;
  title: string;
  slug: string;
  content: string;
  category: Category;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string };
};
