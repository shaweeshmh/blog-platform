import { screen, waitFor } from "@testing-library/react";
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

async function openMenu() {
  const result = renderAsAuthor();
  await result.user.click(screen.getByRole("button", { name: "Post options" }));
  return result;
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

  it("keeps Edit and Delete in a menu that starts closed", () => {
    renderAsAuthor();

    const button = screen.getByRole("button", { name: "Post options" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
  });

  it("lets the author edit the post", async () => {
    await openMenu();

    expect(
      screen.getByRole("button", { name: "Post options" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/posts/post-1-1a2b3c4d/edit",
    );
  });

  it("closes the menu on Escape and goes back to its button", async () => {
    const { user } = await openMenu();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
    expect(screen.getByRole("button", { name: "Post options" })).toHaveFocus();
  });

  it("closes the menu on a click anywhere else", async () => {
    const { user } = await openMenu();

    await user.click(document.body);

    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
  });

  it("asks before deleting, and Cancel keeps the post", async () => {
    const fetchMock = mockFetch();
    const { user } = await openMenu();

    await user.click(screen.getByRole("button", { name: "Delete post" }));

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
    const { user, store } = await openMenu();
    store.dispatch(
      feedReceived("all", { posts: [makeSummary(1)], nextCursor: null }),
    );

    await user.click(screen.getByRole("button", { name: "Delete post" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(selectFeed(store.getState(), "all")).toEqual([]);
  });

  it("says why deleting failed and lets the author try again", async () => {
    mockFetch(apiError(500, "INTERNAL_ERROR", "Something went wrong"));
    const { user } = await openMenu();

    await user.click(screen.getByRole("button", { name: "Delete post" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getByRole("button", { name: "Yes, delete" })).toBeEnabled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
