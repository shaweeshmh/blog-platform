import { z } from "zod";
import { cursorSchema } from "./cursor";

export const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Comment is required")
    .max(2_000, "Comment must be 2,000 characters or less"),
});

export const COMMENTS_PAGE_SIZE = 20;

export const listCommentsQuerySchema = z.object({
  cursor: cursorSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(COMMENTS_PAGE_SIZE),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type ListCommentsQuery = z.infer<typeof listCommentsQuerySchema>;
