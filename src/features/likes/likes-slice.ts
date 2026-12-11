import { createSlice } from "@reduxjs/toolkit";
import { apiRequest } from "@/lib/api-client";
import { createAppAsyncThunk } from "@/store/create-app-async-thunk";

type Likes = { count: number; liked: boolean };

type PostLikes = Likes & {
  /** False until the first answer from the server arrives. */
  loaded: boolean;
  saving: boolean;
  error: string | null;
  /** The newest count request. Answers to older ones are out of date. */
  fetchId: string | null;
};

const initialState: { byPost: Record<string, PostLikes> } = { byPost: {} };

const likePath = (postId: string) =>
  `/api/posts/${encodeURIComponent(postId)}/like`;

export const fetchLikes = createAppAsyncThunk(
  "likes/fetch",
  (postId: string) => apiRequest<Likes>(likePath(postId)),
  {
    condition: (postId, { getState }) =>
      !getState().likes.byPost[postId]?.saving,
  },
);

export const toggleLike = createAppAsyncThunk(
  "likes/toggle",
  ({ postId, like }: { postId: string; like: boolean }) =>
    apiRequest<Likes>(likePath(postId), { method: like ? "PUT" : "DELETE" }),
  {
    // One like or unlike per post at a time, so their answers can't arrive in
    // the wrong order. A click while one is saving is ignored.
    condition: ({ postId, like }, { getState }) => {
      const likes = getState().likes.byPost[postId];
      return !!likes?.loaded && !likes.saving && likes.liked !== like;
    },
  },
);

export const likesSlice = createSlice({
  name: "likes",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchLikes.pending, (state, action) => {
        const likes = (state.byPost[action.meta.arg] ??= {
          count: 0,
          liked: false,
          loaded: false,
          saving: false,
          error: null,
          fetchId: null,
        });
        likes.fetchId = action.meta.requestId;
      })
      .addCase(fetchLikes.fulfilled, (state, action) => {
        const likes = state.byPost[action.meta.arg];
        if (likes.fetchId !== action.meta.requestId) return;
        Object.assign(likes, action.payload);
        likes.loaded = true;
        likes.error = null;
        likes.fetchId = null;
      })
      .addCase(fetchLikes.rejected, (state, action) => {
        const likes = state.byPost[action.meta.arg];
        if (likes.fetchId !== action.meta.requestId) return;
        likes.fetchId = null;
        // A count that's already showing is better than an error.
        if (!likes.loaded) {
          likes.error = action.error.message ?? "Couldn't load likes";
        }
      })
      // Optimistic update: the heart changes straight away, before the server
      // answers, and changes back if the request fails.
      .addCase(toggleLike.pending, (state, action) => {
        const { postId, like } = action.meta.arg;
        const likes = state.byPost[postId];
        likes.liked = like;
        likes.count += like ? 1 : -1;
        likes.saving = true;
        likes.error = null;
        // A count requested before this change would undo it.
        likes.fetchId = null;
      })
      .addCase(toggleLike.fulfilled, (state, action) => {
        // The server's count also includes likes from other people.
        const likes = state.byPost[action.meta.arg.postId];
        Object.assign(likes, action.payload);
        likes.saving = false;
      })
      .addCase(toggleLike.rejected, (state, action) => {
        const { postId, like } = action.meta.arg;
        const likes = state.byPost[postId];
        likes.liked = !like;
        likes.count -= like ? 1 : -1;
        likes.saving = false;
        likes.error = action.error.message ?? "Couldn't save your like";
      });
  },
  selectors: {
    selectPostLikes: (state, postId: string): PostLikes | undefined =>
      state.byPost[postId],
  },
});

export const { selectPostLikes } = likesSlice.selectors;
