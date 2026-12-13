import { z } from "zod";

/** Where a page ended: its last row's date and id. */
export type Cursor = { createdAt: Date; id: string };

// The next page is the rows after this date and id in the list's order. That
// still works once the row itself is deleted, which an id alone wouldn't.
export function encodeCursor({ createdAt, id }: Cursor) {
  return `${createdAt.toISOString()}_${id}`;
}

export const cursorSchema = z.string().transform((value, ctx): Cursor => {
  // An ISO date has no "_", so the first one ends it.
  const split = value.indexOf("_");
  const date = value.slice(0, split);
  const createdAt = new Date(date);
  const id = value.slice(split + 1);
  if (
    split < 0 ||
    !id ||
    Number.isNaN(createdAt.getTime()) ||
    createdAt.toISOString() !== date
  ) {
    ctx.addIssue({ code: "custom", message: "Invalid cursor" });
    return z.NEVER;
  }
  return { createdAt, id };
});
