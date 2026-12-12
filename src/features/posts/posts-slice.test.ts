import { describe, expect, it } from "vitest";
import { apiError, makePost, makeSummary, mockFetch } from "@test/fixtures";
import { makeStore, type AppStore } from "@/store/store";
import {
  createPost,
  deletePost,
  feedReceived,
  fetchMorePosts,
  selectFeed,
  selectHasMorePosts,
  selectLoadMoreError,
  updatePost,
} from "./posts-slice";

const titles = (store: AppStore) =>
  selectFeed(store.getState()).map((post) => post.title);

// A store whose list came from the server, with more pages to load.
function storeWithPosts(...numbers: number[]) {
  const store = makeStore();
  store.dispatch(
    feedReceived({
      posts: numbers.map((n) => makeSummary(n)),
      nextCursor: `post_${numbers.at(-1)}`,
    }),
  );
  return store;
}

describe("the post list", () => {
  it("starts from the page the server rendered, with dates as strings", () => {
    const store = makeStore();

    store.dispatch(
      feedReceived({
        posts: [
          { ...makeSummary(1), createdAt: new Date("2026-12-11T09:59:00Z") },
        ],
        nextCursor: "post_1",
      }),
    );

    expect(selectFeed(store.getState())).toEqual([
      expect.objectContaining({
        id: "post_1",
        createdAt: "2026-12-11T09:59:00.000Z",
      }),
    ]);
    expect(selectHasMorePosts(store.getState())).toBe(true);
  });

  it("keeps the pages loaded with Load more when the home page is shown again", async () => {
    const store = storeWithPosts(1);
    mockFetch(Response.json({ posts: [makeSummary(2)], nextCursor: null }));
    await store.dispatch(fetchMorePosts());

    store.dispatch(feedReceived({ posts: [makeSummary(1)], nextCursor: "x" }));

    expect(titles(store)).toEqual(["Post 1", "Post 2"]);
    expect(selectHasMorePosts(store.getState())).toBe(false);
  });

  it("adds posts published since the list was loaded, newest first", () => {
    const store = storeWithPosts(2, 3);

    store.dispatch(
      feedReceived({
        posts: [makeSummary(1), makeSummary(2), makeSummary(3)],
        nextCursor: null,
      }),
    );

    expect(titles(store)).toEqual(["Post 1", "Post 2", "Post 3"]);
  });

  it("doesn't load another page when there isn't one", async () => {
    const fetchMock = mockFetch();
    const store = makeStore();
    store.dispatch(feedReceived({ posts: [makeSummary(1)], nextCursor: null }));

    await store.dispatch(fetchMorePosts());

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the error until the next try", async () => {
    mockFetch(
      apiError(500, "INTERNAL_ERROR", "Something went wrong"),
      Response.json({ posts: [makeSummary(2)], nextCursor: null }),
    );
    const store = storeWithPosts(1);

    await store.dispatch(fetchMorePosts());
    expect(selectLoadMoreError(store.getState())).toBe("Something went wrong");

    await store.dispatch(fetchMorePosts());
    expect(selectLoadMoreError(store.getState())).toBeNull();
    expect(titles(store)).toEqual(["Post 1", "Post 2"]);
  });
});

describe("changing posts", () => {
  it("puts a new post at the top", async () => {
    const fetchMock = mockFetch(
      Response.json(
        { post: makePost(0, { content: "Hello there" }) },
        { status: 201 },
      ),
    );
    const store = storeWithPosts(1);

    await store.dispatch(createPost({ title: "Post 0", content: "Hello" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts",
      expect.objectContaining({ method: "POST" }),
    );
    expect(selectFeed(store.getState())[0]).toMatchObject({
      title: "Post 0",
      excerpt: "Hello there",
    });
  });

  it("updates the title, excerpt and reading time of an edited post", async () => {
    const fetchMock = mockFetch(
      Response.json({
        post: makePost(1, { title: "New title", content: "New content" }),
      }),
    );
    const store = storeWithPosts(1);

    await store.dispatch(
      updatePost({ id: "post_1", changes: { title: "New title" } }),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ title: "New title" }),
      }),
    );
    expect(selectFeed(store.getState())[0]).toMatchObject({
      title: "New title",
      excerpt: "New content",
      readingTime: 1,
    });
  });

  it("removes a deleted post", async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }));
    const store = storeWithPosts(1, 2);

    await store.dispatch(deletePost("post_1"));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(titles(store)).toEqual(["Post 2"]);
  });

  it("keeps the post when deleting fails", async () => {
    mockFetch(apiError(404, "NOT_FOUND", "Post not found"));
    const store = storeWithPosts(1);

    const result = store.dispatch(deletePost("post_1")).unwrap();

    await expect(result).rejects.toMatchObject({ message: "Post not found" });
    expect(titles(store)).toEqual(["Post 1"]);
  });

  // The browser can keep a copy of the home page from before the change, and
  // showing it again mustn't undo what the user just did.
  it("doesn't undo an edit with an older copy of the list", async () => {
    mockFetch(Response.json({ post: makePost(1, { title: "Edited" }) }));
    const store = storeWithPosts(1);
    await store.dispatch(
      updatePost({ id: "post_1", changes: { title: "Edited" } }),
    );

    store.dispatch(feedReceived({ posts: [makeSummary(1)], nextCursor: null }));

    expect(titles(store)).toEqual(["Edited"]);
  });

  it("doesn't bring back a deleted post from an older copy of the list", async () => {
    mockFetch(new Response(null, { status: 204 }));
    const store = storeWithPosts(1, 2);
    await store.dispatch(deletePost("post_1"));

    store.dispatch(
      feedReceived({
        posts: [makeSummary(1), makeSummary(2)],
        nextCursor: null,
      }),
    );

    expect(titles(store)).toEqual(["Post 2"]);
  });
});
