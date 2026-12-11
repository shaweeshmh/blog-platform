import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  alice,
  apiError,
  makeSummary,
  mockFetch,
  signedIn,
  signedOut,
} from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { PostActions } from "./post-actions";
import { feedReceived, selectFeed } from "./posts-slice";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const post = { id: "post_1", slug: "post-1-1a2b3c4d", authorId: alice.id };
const someoneElse = {
  auth: { user: { ...alice, id: "user_2" }, session: "loaded" as const },
};

function renderAsAuthor() {
  return renderWithStore(<PostActions post={post} />, signedIn);
}

describe("PostActions", () => {
  it.each([
    ["while the session is loading", undefined],
    ["to visitors who aren't signed in", signedOut],
    ["to other users", someoneElse],
  ])("shows nothing %s", (_case, state) => {
    renderWithStore(<PostActions post={post} />, state);

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("lets the author edit the post", () => {
    renderAsAuthor();

    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/posts/post-1-1a2b3c4d/edit",
    );
  });

  it("asks before deleting, and Cancel keeps the post", async () => {
    const fetchMock = mockFetch();
    const { user } = renderAsAuthor();

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(
      screen.getByRole("group", { name: "Confirm delete" }),
    ).toHaveTextContent("This can't be undone");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("group")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("deletes the post and goes to the home page", async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }));
    const { user, store } = renderAsAuthor();
    store.dispatch(feedReceived({ posts: [makeSummary(1)], nextCursor: null }));

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(selectFeed(store.getState())).toEqual([]);
    expect(router.replace).toHaveBeenCalledWith("/");
  });

  it("says why deleting failed and lets the author try again", async () => {
    mockFetch(apiError(500, "INTERNAL_ERROR", "Something went wrong"));
    const { user } = renderAsAuthor();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getByRole("button", { name: "Yes, delete" })).toBeEnabled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
