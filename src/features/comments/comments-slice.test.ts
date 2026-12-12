import { describe, expect, it } from "vitest";
import { apiError, mockFetch } from "@test/fixtures";
import { makeStore } from "@/store/store";
import {
  addComment,
  commentsReceived,
  deleteComment,
  fetchMoreComments,
  selectCommentThread,
  selectThreadComments,
} from "./comments-slice";
import type { Comment } from "./types";

const postId = "post_1";

type Store = ReturnType<typeof makeStore>;

/** Comment n was written n minutes after 10:00, so a lower number is older. */
function makeComment(n: number): Comment {
  return {
    id: `comment_${n}`,
    content: `Comment ${n}`,
    createdAt: new Date(Date.UTC(2026, 11, 12, 10, n)),
    author: { id: "user_2", name: "Bob" },
  };
}

function page(
  numbers: number[],
  nextCursor: string | null = null,
  total = numbers.length,
) {
  return { comments: numbers.map(makeComment), nextCursor, total };
}

function storeWith(
  numbers: number[],
  nextCursor: string | null = null,
  total = numbers.length,
) {
  const store = makeStore();
  store.dispatch(commentsReceived(postId, page(numbers, nextCursor, total)));
  return store;
}

function threadOf(store: Store) {
  return selectCommentThread(store.getState(), postId);
}

function contentsOf(store: Store) {
  const thread = threadOf(store);
  return thread ? selectThreadComments(thread).map((c) => c.content) : [];
}

const deleted = () => new Response(null, { status: 204 });

describe("commentsReceived", () => {
  it("stores the page oldest first, with dates as strings", () => {
    const store = storeWith([2, 1]);

    expect(contentsOf(store)).toEqual(["Comment 1", "Comment 2"]);
    const [first] = selectThreadComments(threadOf(store)!);
    expect(first.createdAt).toBe("2026-12-12T10:01:00.000Z");
  });

  it("keeps the visit's copy when an older copy of the page arrives", () => {
    const store = storeWith([1, 2], "comment_2");

    store.dispatch(commentsReceived(postId, page([1, 2, 3])));

    expect(contentsOf(store)).toEqual(["Comment 1", "Comment 2", "Comment 3"]);
    expect(threadOf(store)?.nextCursor).toBe("comment_2");
  });

  it("doesn't bring back a comment deleted in this tab", async () => {
    const store = storeWith([1, 2]);
    mockFetch(deleted());
    await store.dispatch(deleteComment({ postId, id: "comment_1" }));

    store.dispatch(commentsReceived(postId, page([1, 2])));

    expect(contentsOf(store)).toEqual(["Comment 2"]);
  });
});

describe("fetchMoreComments", () => {
  it("adds the next page after the comments already there", async () => {
    const store = storeWith([1, 2], "comment_2");
    const fetchMock = mockFetch(Response.json(page([3, 4])));

    await store.dispatch(fetchMoreComments(postId));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1/comments?cursor=comment_2",
      expect.objectContaining({ method: "GET" }),
    );
    expect(contentsOf(store)).toEqual([
      "Comment 1",
      "Comment 2",
      "Comment 3",
      "Comment 4",
    ]);
    expect(threadOf(store)?.nextCursor).toBeNull();
  });

  it("keeps a comment that arrives twice only once, in the right place", async () => {
    const store = storeWith([1, 2], "comment_2");
    mockFetch(
      Response.json({ comment: makeComment(5) }, { status: 201 }),
      Response.json(page([3, 4, 5])),
    );
    await store.dispatch(addComment({ postId, content: "Comment 5" }));

    await store.dispatch(fetchMoreComments(postId));

    expect(contentsOf(store)).toEqual([
      "Comment 1",
      "Comment 2",
      "Comment 3",
      "Comment 4",
      "Comment 5",
    ]);
  });

  it("doesn't ask when there are no more comments, or while a page is loading", async () => {
    const fetchMock = mockFetch(Response.json(page([2])));
    await storeWith([1]).dispatch(fetchMoreComments(postId));
    expect(fetchMock).not.toHaveBeenCalled();

    const store = storeWith([1], "comment_1");
    const first = store.dispatch(fetchMoreComments(postId));
    store.dispatch(fetchMoreComments(postId));
    await first;

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the comments and shows an error when loading fails", async () => {
    const store = storeWith([1], "comment_1");
    mockFetch(new TypeError("Failed to fetch"));

    await store.dispatch(fetchMoreComments(postId));

    expect(contentsOf(store)).toEqual(["Comment 1"]);
    expect(threadOf(store)).toMatchObject({
      loadingMore: false,
      loadMoreError:
        "Can't reach the server. Check your connection and try again.",
      nextCursor: "comment_1",
    });
  });
});

describe("addComment", () => {
  it("sends the comment and adds it at the end", async () => {
    const store = storeWith([1, 2]);
    const fetchMock = mockFetch(
      Response.json({ comment: makeComment(3) }, { status: 201 }),
    );

    await store.dispatch(addComment({ postId, content: "Comment 3" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1/comments",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ content: "Comment 3" }),
      }),
    );
    expect(contentsOf(store)).toEqual(["Comment 1", "Comment 2", "Comment 3"]);
  });
});

describe("deleteComment", () => {
  it("removes the comment once the server has deleted it", async () => {
    const store = storeWith([1, 2]);
    const fetchMock = mockFetch(deleted());

    await store.dispatch(deleteComment({ postId, id: "comment_1" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/comments/comment_1",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(contentsOf(store)).toEqual(["Comment 2"]);
  });

  it("keeps the comment when the delete fails", async () => {
    const store = storeWith([1, 2]);
    mockFetch(apiError(404, "NOT_FOUND", "Comment not found"));

    const result = store.dispatch(deleteComment({ postId, id: "comment_1" }));

    await expect(result.unwrap()).rejects.toMatchObject({
      message: "Comment not found",
    });
    expect(contentsOf(store)).toEqual(["Comment 1", "Comment 2"]);
  });

  it("starts the next page after the comment before, when the one it started after is deleted", async () => {
    const store = storeWith([1, 2], "comment_2");
    const fetchMock = mockFetch(deleted(), Response.json(page([3])));

    await store.dispatch(deleteComment({ postId, id: "comment_2" }));
    await store.dispatch(fetchMoreComments(postId));

    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/posts/post_1/comments?cursor=comment_1",
      expect.anything(),
    );
    expect(contentsOf(store)).toEqual(["Comment 1", "Comment 3"]);
  });
});

describe("the comment total", () => {
  const totalOf = (store: Store) => threadOf(store)?.total;

  it("starts from the server's count of all the post's comments", () => {
    const store = storeWith([1, 2], "comment_2", 30);

    expect(totalOf(store)).toBe(30);
  });

  it("counts comments added and deleted in this tab, not pages loaded", async () => {
    const store = storeWith([1, 2], "comment_2", 4);
    mockFetch(
      Response.json({ comment: makeComment(5) }, { status: 201 }),
      Response.json(page([3, 4, 5], null, 5)),
      deleted(),
    );

    await store.dispatch(addComment({ postId, content: "Comment 5" }));
    expect(totalOf(store)).toBe(5);

    await store.dispatch(fetchMoreComments(postId));
    expect(totalOf(store)).toBe(5);

    await store.dispatch(deleteComment({ postId, id: "comment_1" }));
    expect(totalOf(store)).toBe(4);
  });

  it("keeps the visit's total when an older copy of the page arrives", async () => {
    const store = storeWith([1, 2]);
    mockFetch(Response.json({ comment: makeComment(3) }, { status: 201 }));
    await store.dispatch(addComment({ postId, content: "Comment 3" }));

    store.dispatch(commentsReceived(postId, page([1, 2])));

    expect(totalOf(store)).toBe(3);
  });

  it("doesn't change when saving fails", async () => {
    const store = storeWith([1, 2]);
    mockFetch(
      apiError(404, "NOT_FOUND", "Post not found"),
      apiError(404, "NOT_FOUND", "Comment not found"),
    );

    await store.dispatch(addComment({ postId, content: "Comment 3" }));
    await store.dispatch(deleteComment({ postId, id: "comment_1" }));

    expect(totalOf(store)).toBe(2);
  });
});
