// Dates are Date objects when a server component reads the database, and ISO
// strings when the browser gets them from the API as JSON.
export type Comment = {
  id: string;
  content: string;
  createdAt: Date | string;
  author: { id: string; name: string };
};

export type CommentPage = {
  comments: Comment[];
  nextCursor: string | null;
  total: number;
};
