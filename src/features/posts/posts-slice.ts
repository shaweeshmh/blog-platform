import {
  createEntityAdapter,
  createSelector,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { apiRequest } from "@/lib/api-client";
import type { Category } from "@/lib/categories";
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

/** Which list a page shows: every post, or one category's. */
export type FeedKey = Category | "all";

type FeedList = {
  nextCursor: string | null;
  // The oldest post this list has loaded. Another list can bring older posts
  // into the store, but they aren't shown here until this list's own pages
  // reach them. Otherwise the list would skip the posts in between.
  oldest: { createdAt: string; id: string } | null;
  loadingMore: boolean;
  loadMoreError: string | null;
};

// The posts are stored once and shared by every list, so a post that's
// edited, moved to another category or deleted changes everywhere at once.
const initialState = feedAdapter.getInitialState({
  // A list is added when its page hands over its first page.
  lists: {} as Partial<Record<FeedKey, FeedList>>,
  // Posts deleted in this tab. The browser can still hold a copy of a page
  // from before the delete, and they mustn't come back from it.
  deletedIds: [] as string[],
});

type PostsState = typeof initialState;

export const fetchMorePosts = createAppAsyncThunk(
  "posts/fetchMore",
  async (key: FeedKey, { getState }) => {
    const params = new URLSearchParams({
      cursor: getState().posts.lists[key]?.nextCursor as string,
    });
    if (key !== "all") params.set("category", key);
    return apiRequest<PostPage>(`/api/posts?${params}`);
  },
  {
    condition: (key, { getState }) => {
      const list = getState().posts.lists[key];
      return (
        list !== undefined && list.nextCursor !== null && !list.loadingMore
      );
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
    // A page hands over the first page of its list that it got from the
    // server. Lists are kept for the whole visit, so coming back to a page
    // doesn't lose the pages loaded with "Load more".
    feedReceived: {
      reducer(
        state,
        action: PayloadAction<{
          key: FeedKey;
          posts: FeedPost[];
          nextCursor: string | null;
        }>,
      ) {
        const { key, posts, nextCursor } = action.payload;
        addPosts(state, posts);
        state.lists[key] ??= {
          nextCursor,
          oldest: oldestOf(posts),
          loadingMore: false,
          loadMoreError: null,
        };
      },
      prepare: (key: FeedKey, page: PostPage) => ({
        payload: {
          key,
          posts: page.posts.map(toFeedPost),
          nextCursor: page.nextCursor,
        },
      }),
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMorePosts.pending, (state, action) => {
        const list = state.lists[action.meta.arg] as FeedList;
        list.loadingMore = true;
        list.loadMoreError = null;
      })
      .addCase(fetchMorePosts.fulfilled, (state, action) => {
        const list = state.lists[action.meta.arg] as FeedList;
        const posts = action.payload.posts.map(toFeedPost);
        addPosts(state, posts);
        list.loadingMore = false;
        list.nextCursor = action.payload.nextCursor;
        list.oldest = oldestOf(posts) ?? list.oldest;
      })
      .addCase(fetchMorePosts.rejected, (state, action) => {
        const list = state.lists[action.meta.arg] as FeedList;
        list.loadingMore = false;
        list.loadMoreError = action.error.message ?? "Couldn't load more posts";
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
        const { id, title, excerpt, readingTime, category } = toPostSummary(
          action.payload,
        );
        feedAdapter.updateOne(state, {
          id,
          changes: { title, excerpt, readingTime, category },
        });
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        feedAdapter.removeOne(state, action.payload);
        state.deletedIds.push(action.payload);
      });
  },
  selectors: {
    selectFeed: createSelector(
      [
        feedAdapter.getSelectors().selectAll,
        (state: PostsState, key: FeedKey) => state.lists[key],
        (_: PostsState, key: FeedKey) => key,
      ],
      (posts, list, key) =>
        posts.filter(
          (post) =>
            (key === "all" || post.category === key) &&
            !isOlderThanLoaded(post, list),
        ),
    ),
    selectFeedLoaded: (state, key: FeedKey) => state.lists[key] !== undefined,
    selectHasMorePosts: (state, key: FeedKey) =>
      (state.lists[key]?.nextCursor ?? null) !== null,
    selectLoadingMore: (state, key: FeedKey) =>
      state.lists[key]?.loadingMore ?? false,
    selectLoadMoreError: (state, key: FeedKey) =>
      state.lists[key]?.loadMoreError ?? null,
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

// Pages come newest first, so the last post is the oldest.
function oldestOf(posts: FeedPost[]) {
  const last = posts.at(-1);
  return last ? { createdAt: last.createdAt, id: last.id } : null;
}

function isOlderThanLoaded(post: FeedPost, list: FeedList | undefined) {
  // A list with no more pages has every post it will ever show.
  if (!list?.oldest || list.nextCursor === null) return false;
  return (
    (compare(post.createdAt, list.oldest.createdAt) ||
      compare(post.id, list.oldest.id)) < 0
  );
}

function toFeedPost({
  id,
  title,
  slug,
  excerpt,
  readingTime,
  category,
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
    category,
    createdAt: new Date(createdAt).toISOString(),
    author,
    likeCount,
    commentCount,
  };
}
