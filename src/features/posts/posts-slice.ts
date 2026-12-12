import {
  createEntityAdapter,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { apiRequest } from "@/lib/api-client";
import { toPostSummary } from "@/lib/post-summary";
import type { CreatePostInput, UpdatePostInput } from "@/lib/schemas/posts";
import { createAppAsyncThunk } from "@/store/create-app-async-thunk";
import type { Post, PostPage, PostSummary } from "./types";

// Redux state has to be plain data, so dates are stored as ISO strings.
type FeedPost = PostSummary & { createdAt: string };

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const feedAdapter = createEntityAdapter<FeedPost>({
  // The API's order: newest first, with the id breaking ties.
  sortComparer: (a, b) =>
    compare(b.createdAt, a.createdAt) || compare(b.id, a.id),
});

const initialState = feedAdapter.getInitialState({
  loaded: false,
  nextCursor: null as string | null,
  loadingMore: false,
  loadMoreError: null as string | null,
  // Posts deleted in this tab. The browser can still hold a copy of the home
  // page from before the delete, and they mustn't come back from it.
  deletedIds: [] as string[],
});

type PostsState = typeof initialState;

export const fetchMorePosts = createAppAsyncThunk(
  "posts/fetchMore",
  async (_: void, { getState }) => {
    const cursor = getState().posts.nextCursor as string;
    return apiRequest<PostPage>(
      `/api/posts?cursor=${encodeURIComponent(cursor)}`,
    );
  },
  {
    condition: (_, { getState }) => {
      const { nextCursor, loadingMore } = getState().posts;
      return nextCursor !== null && !loadingMore;
    },
  },
);

export const createPost = createAppAsyncThunk(
  "posts/create",
  async (input: CreatePostInput) => {
    const { post } = await apiRequest<{ post: Post }>("/api/posts", {
      method: "POST",
      body: input,
    });
    return post;
  },
);

export const updatePost = createAppAsyncThunk(
  "posts/update",
  async ({ id, changes }: { id: string; changes: UpdatePostInput }) => {
    const { post } = await apiRequest<{ post: Post }>(
      `/api/posts/${encodeURIComponent(id)}`,
      { method: "PATCH", body: changes },
    );
    return post;
  },
);

export const deletePost = createAppAsyncThunk(
  "posts/delete",
  async (id: string) => {
    await apiRequest(`/api/posts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return id;
  },
);

export const postsSlice = createSlice({
  name: "posts",
  initialState,
  reducers: {
    // The home page hands over the first page it got from the server. The
    // list is kept for the whole visit, so coming back to the home page
    // doesn't lose the pages loaded with "Load more".
    feedReceived: {
      reducer(
        state,
        action: PayloadAction<{
          posts: FeedPost[];
          nextCursor: string | null;
        }>,
      ) {
        addPosts(state, action.payload.posts);
        if (!state.loaded) {
          state.loaded = true;
          state.nextCursor = action.payload.nextCursor;
        }
      },
      prepare: (page: PostPage) => ({
        payload: {
          posts: page.posts.map(toFeedPost),
          nextCursor: page.nextCursor,
        },
      }),
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMorePosts.pending, (state) => {
        state.loadingMore = true;
        state.loadMoreError = null;
      })
      .addCase(fetchMorePosts.fulfilled, (state, action) => {
        state.loadingMore = false;
        addPosts(state, action.payload.posts.map(toFeedPost));
        state.nextCursor = action.payload.nextCursor;
      })
      .addCase(fetchMorePosts.rejected, (state, action) => {
        state.loadingMore = false;
        state.loadMoreError =
          action.error.message ?? "Couldn't load more posts";
      })
      .addCase(createPost.fulfilled, (state, action) => {
        const post = {
          ...toPostSummary(action.payload),
          likeCount: 0,
          commentCount: 0,
        };
        feedAdapter.addOne(state, toFeedPost(post));
      })
      .addCase(updatePost.fulfilled, (state, action) => {
        const { id, title, excerpt, readingTime } = toPostSummary(
          action.payload,
        );
        feedAdapter.updateOne(state, {
          id,
          changes: { title, excerpt, readingTime },
        });
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        feedAdapter.removeOne(state, action.payload);
        state.deletedIds.push(action.payload);
      });
  },
  selectors: {
    selectFeed: feedAdapter.getSelectors().selectAll,
    selectFeedLoaded: (state) => state.loaded,
    selectHasMorePosts: (state) => state.nextCursor !== null,
    selectLoadingMore: (state) => state.loadingMore,
    selectLoadMoreError: (state) => state.loadMoreError,
  },
});

export const { feedReceived } = postsSlice.actions;
export const {
  selectFeed,
  selectFeedLoaded,
  selectHasMorePosts,
  selectLoadingMore,
  selectLoadMoreError,
} = postsSlice.selectors;

// Posts already in the list are left as they are. The copy that just arrived
// can be older than ours: the browser may have cached the home page before the
// user edited one of its posts.
function addPosts(state: PostsState, posts: FeedPost[]) {
  feedAdapter.addMany(
    state,
    posts.filter((post) => !state.deletedIds.includes(post.id)),
  );
}

function toFeedPost({
  id,
  title,
  slug,
  excerpt,
  readingTime,
  createdAt,
  author,
  likeCount,
  commentCount,
}: PostSummary): FeedPost {
  return {
    id,
    title,
    slug,
    excerpt,
    readingTime,
    createdAt: new Date(createdAt).toISOString(),
    author,
    likeCount,
    commentCount,
  };
}
