import {
  createEntityAdapter,
  createSlice,
  type EntityState,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { apiRequest } from "@/lib/api-client";
import type { CreateCommentInput } from "@/lib/schemas/comments";
import { createAppAsyncThunk } from "@/store/create-app-async-thunk";
import type { Comment, CommentPage } from "./types";

// Redux state has to be plain data, so dates are stored as ISO strings.
type StoredComment = Comment & { createdAt: string };

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const commentsAdapter = createEntityAdapter<StoredComment>({
  // The API's order: oldest first, with the id breaking ties. Comments from
  // later pages and ones the user just posted land in the right place, and a
  // comment that arrives twice is only kept once.
  sortComparer: (a, b) =>
    compare(a.createdAt, b.createdAt) || compare(a.id, b.id),
});

type Thread = EntityState<StoredComment, string> & {
  nextCursor: string | null;
  // All of the post's comments, not just the ones loaded. It's the count
  // from when the post was opened, plus or minus the ones added or deleted
  // in this tab, so the home page can show it.
  total: number;
  loadingMore: boolean;
  loadMoreError: string | null;
  // Comments deleted in this tab. The browser can still hold a copy of the
  // post page from before the delete, and they mustn't come back from it.
  deletedIds: string[];
};

const initialState = { byPost: {} as Record<string, Thread> };

export const fetchMoreComments = createAppAsyncThunk(
  "comments/fetchMore",
  async (postId: string, { getState }) => {
    const cursor = getState().comments.byPost[postId].nextCursor as string;
    return apiRequest<CommentPage>(
      `/api/posts/${encodeURIComponent(postId)}/comments?cursor=${encodeURIComponent(cursor)}`,
    );
  },
  {
    condition: (postId, { getState }) => {
      const thread = selectCommentThread(getState(), postId);
      return (
        thread !== undefined &&
        thread.nextCursor !== null &&
        !thread.loadingMore
      );
    },
  },
);

export const addComment = createAppAsyncThunk(
  "comments/add",
  async ({ postId, content }: CreateCommentInput & { postId: string }) => {
    const { comment } = await apiRequest<{ comment: Comment }>(
      `/api/posts/${encodeURIComponent(postId)}/comments`,
      { method: "POST", body: { content } },
    );
    return comment;
  },
);

export const deleteComment = createAppAsyncThunk(
  "comments/delete",
  async ({ id }: { postId: string; id: string }) => {
    await apiRequest(`/api/comments/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
);

export const commentsSlice = createSlice({
  name: "comments",
  initialState,
  reducers: {
    // The post page hands over the first page it got from the server. The
    // comments are kept for the whole visit, so coming back to the post
    // doesn't lose the ones loaded with "Show more" or posted since.
    commentsReceived: {
      reducer(
        state,
        action: PayloadAction<{
          postId: string;
          comments: StoredComment[];
          nextCursor: string | null;
          total: number;
        }>,
      ) {
        const { postId, comments, nextCursor, total } = action.payload;
        state.byPost[postId] = addComments(
          state.byPost[postId] ?? newThread(nextCursor, total),
          comments,
        );
      },
      prepare: (postId: string, page: CommentPage) => ({
        payload: {
          postId,
          comments: page.comments.map(toStoredComment),
          nextCursor: page.nextCursor,
          total: page.total,
        },
      }),
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMoreComments.pending, (state, action) => {
        const thread = state.byPost[action.meta.arg];
        thread.loadingMore = true;
        thread.loadMoreError = null;
      })
      .addCase(fetchMoreComments.fulfilled, (state, action) => {
        const thread = state.byPost[action.meta.arg];
        thread.loadingMore = false;
        addComments(thread, action.payload.comments.map(toStoredComment));
        thread.nextCursor = action.payload.nextCursor;
      })
      .addCase(fetchMoreComments.rejected, (state, action) => {
        const thread = state.byPost[action.meta.arg];
        thread.loadingMore = false;
        thread.loadMoreError =
          action.error.message ?? "Couldn't load more comments";
      })
      .addCase(addComment.fulfilled, (state, action) => {
        const thread = state.byPost[action.meta.arg.postId];
        if (thread) {
          commentsAdapter.addOne(thread, toStoredComment(action.payload));
          thread.total += 1;
        }
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        const { postId, id } = action.meta.arg;
        const thread = state.byPost[postId];
        if (!thread) return;
        // The next page starts after the comment in nextCursor. Once that
        // comment is gone the server can't find it, so the page starts after
        // the one before it instead.
        if (thread.nextCursor === id) {
          const index = thread.ids.indexOf(id);
          thread.nextCursor = index > 0 ? thread.ids[index - 1] : null;
        }
        commentsAdapter.removeOne(thread, id);
        thread.deletedIds.push(id);
        thread.total -= 1;
      });
  },
  selectors: {
    selectCommentThread: (state, postId: string): Thread | undefined =>
      state.byPost[postId],
  },
});

export const { commentsReceived } = commentsSlice.actions;
export const { selectCommentThread } = commentsSlice.selectors;
export const { selectAll: selectThreadComments } =
  commentsAdapter.getSelectors();

function newThread(nextCursor: string | null, total: number): Thread {
  return {
    ...commentsAdapter.getInitialState(),
    nextCursor,
    total,
    loadingMore: false,
    loadMoreError: null,
    deletedIds: [],
  };
}

// A new thread isn't an Immer draft yet, and the adapter only changes drafts
// in place. For anything else it returns an updated copy, so the result is
// what the caller has to keep.
function addComments(thread: Thread, comments: StoredComment[]) {
  return commentsAdapter.addMany(
    thread,
    comments.filter((comment) => !thread.deletedIds.includes(comment.id)),
  );
}

function toStoredComment({
  id,
  content,
  createdAt,
  author,
}: Comment): StoredComment {
  return {
    id,
    content,
    createdAt: new Date(createdAt).toISOString(),
    author,
  };
}
