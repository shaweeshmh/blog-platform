import { z } from "zod";

const title = z
  .string()
  .trim()
  .min(1, "Title is required")
  .max(120, "Title must be 120 characters or less");

const content = z
  .string()
  .trim()
  .min(1, "Content is required")
  .max(20_000, "Content must be 20,000 characters or less");

export const createPostSchema = z.object({ title, content });

export const updatePostSchema = createPostSchema
  .partial()
  .refine(
    (input) => input.title !== undefined || input.content !== undefined,
    "Nothing to update",
  );

export const POSTS_PAGE_SIZE = 10;

export const listPostsQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(POSTS_PAGE_SIZE),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;
