import { z } from "zod";
import { CATEGORY_SLUGS } from "@/lib/categories";
import { cursorSchema } from "./cursor";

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

const category = z.enum(CATEGORY_SLUGS, { error: "Choose a category" });

export const createPostSchema = z.object({ title, content, category });

export const updatePostSchema = createPostSchema
  .partial()
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    "Nothing to update",
  );

export const POSTS_PAGE_SIZE = 10;

export const listPostsQuerySchema = z.object({
  cursor: cursorSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(POSTS_PAGE_SIZE),
  category: z.enum(CATEGORY_SLUGS, { error: "Unknown category" }).optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;
