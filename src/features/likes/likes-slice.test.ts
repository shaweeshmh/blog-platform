import { describe, expect, it, vi } from "vitest";
import { apiError, mockFetch } from "@test/fixtures";
import { makeStore } from "@/store/store";
import { fetchLikes, selectPostLikes, toggleLike } from "./likes-slice";

const postId = "post_1";

/** A fetch answer the test sends when it's ready, to control the order. */
function heldResponse() {
  let send!: (response: Response) => void;
  const response = new Promise<Response>((resolve) => (send = resolve));
  return { response, send };
}

function likesOf(store: ReturnType<typeof makeStore>) {
  return selectPostLikes(store.getState(), postId);
}

async function storeWithLikes(count: number, liked: boolean) {
  const store = makeStore();
  mockFetch(Response.json({ count, liked }));
  await store.dispatch(fetchLikes(postId));
  vi.restoreAllMocks();
  return store;
}

describe("fetchLikes", () => {
  it("stores the count and whether the user liked the post", async () => {
    const fetchMock = mockFetch(Response.json({ count: 3, liked: true }));
    const store = makeStore();

    await store.dispatch(fetchLikes(postId));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1/like",
      expect.objectContaining({ method: "GET" }),
    );
    expect(likesOf(store)).toMatchObject({
      count: 3,
      liked: true,
      loaded: true,
    });
  });

  it("shows an error when the first load fails", async () => {
    mockFetch(new TypeError("Failed to fetch"));
    const store = makeStore();

    await store.dispatch(fetchLikes(postId));

    expect(likesOf(store)).toMatchObject({ loaded: false });
    expect(likesOf(store)?.error).toMatch(/can't reach the server/i);
  });

  it("keeps the count it has when loading it again fails", async () => {
    const store = await storeWithLikes(3, false);
    mockFetch(new TypeError("Failed to fetch"));

    await store.dispatch(fetchLikes(postId));

    expect(likesOf(store)).toMatchObject({ count: 3, error: null });
  });

  it("uses only the newest answer when loaded twice", async () => {
    const first = heldResponse();
    const fetchMock = mockFetch();
    fetchMock
      .mockReturnValueOnce(first.response)
      .mockResolvedValueOnce(Response.json({ count: 3, liked: true }));
    const store = makeStore();

    const older = store.dispatch(fetchLikes(postId));
    await store.dispatch(fetchLikes(postId));
    first.send(Response.json({ count: 3, liked: false }));
    await older;

    expect(likesOf(store)).toMatchObject({ count: 3, liked: true });
  });
});

describe("toggleLike", () => {
  it("shows the like before the server answers", async () => {
    const store = await storeWithLikes(3, false);
    const answer = heldResponse();
    const fetchMock = mockFetch();
    fetchMock.mockReturnValueOnce(answer.response);

    const saving = store.dispatch(toggleLike({ postId, like: true }));

    expect(likesOf(store)).toMatchObject({ count: 4, liked: true });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1/like",
      expect.objectContaining({ method: "PUT" }),
    );
    answer.send(Response.json({ count: 4, liked: true }));
    await saving;
  });

  it("takes the server's count when it answers", async () => {
    const store = await storeWithLikes(3, false);
    // Someone else liked the post in the meantime.
    mockFetch(Response.json({ count: 5, liked: true }));

    await store.dispatch(toggleLike({ postId, like: true }));

    expect(likesOf(store)).toMatchObject({
      count: 5,
      liked: true,
      saving: false,
    });
  });

  it("unlikes with DELETE", async () => {
    const store = await storeWithLikes(3, true);
    const fetchMock = mockFetch(Response.json({ count: 2, liked: false }));

    const saving = store.dispatch(toggleLike({ postId, like: false }));

    expect(likesOf(store)).toMatchObject({ count: 2, liked: false });
    await saving;
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1/like",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("puts everything back and explains when saving fails", async () => {
    const store = await storeWithLikes(3, false);
    mockFetch(apiError(401, "UNAUTHORIZED", "You need to sign in to do that"));

    await store.dispatch(toggleLike({ postId, like: true }));

    expect(likesOf(store)).toMatchObject({
      count: 3,
      liked: false,
      saving: false,
      error: "You need to sign in to do that",
    });
  });

  it("ignores another click while one is saving", async () => {
    const store = await storeWithLikes(3, false);
    const answer = heldResponse();
    const fetchMock = mockFetch();
    fetchMock.mockReturnValueOnce(answer.response);

    const saving = store.dispatch(toggleLike({ postId, like: true }));
    await store.dispatch(toggleLike({ postId, like: false }));
    answer.send(Response.json({ count: 4, liked: true }));
    await saving;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(likesOf(store)).toMatchObject({ count: 4, liked: true });
  });

  it("does nothing before the likes have loaded", async () => {
    const fetchMock = mockFetch();
    const store = makeStore();

    await store.dispatch(toggleLike({ postId, like: true }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(likesOf(store)).toBeUndefined();
  });

  it("isn't undone by a count requested before the click", async () => {
    const store = await storeWithLikes(3, false);
    const staleCount = heldResponse();
    const fetchMock = mockFetch();
    fetchMock
      .mockReturnValueOnce(staleCount.response)
      .mockResolvedValueOnce(Response.json({ count: 4, liked: true }));

    const loading = store.dispatch(fetchLikes(postId));
    await store.dispatch(toggleLike({ postId, like: true }));
    staleCount.send(Response.json({ count: 3, liked: false }));
    await loading;

    expect(likesOf(store)).toMatchObject({ count: 4, liked: true });
  });

  it("doesn't ask for the count while a like is saving", async () => {
    const store = await storeWithLikes(3, false);
    const answer = heldResponse();
    const fetchMock = mockFetch();
    fetchMock.mockReturnValueOnce(answer.response);

    const saving = store.dispatch(toggleLike({ postId, like: true }));
    await store.dispatch(fetchLikes(postId));
    answer.send(Response.json({ count: 4, liked: true }));
    await saving;

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
