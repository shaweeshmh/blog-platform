import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { logout } from "@/features/auth/auth-slice";
import { apiError, mockFetch, signedIn, signedOut } from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { LikeButton } from "./like-button";

const post = { id: "post_1", slug: "post-1-1a2b3c4d" };
const likePath = "/api/posts/post_1/like";

function likes(count: number, liked: boolean) {
  return Response.json({ count, liked });
}

describe("LikeButton", () => {
  it("waits for the session check before loading the likes", () => {
    const fetchMock = mockFetch();

    renderWithStore(<LikeButton post={post} />, {
      auth: { user: null, session: "loading" },
    });

    expect(screen.getByRole("status")).toHaveTextContent("Loading likes");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the count and whether you liked the post", async () => {
    mockFetch(likes(3, true));

    renderWithStore(<LikeButton post={post} />, signedIn);

    expect(await screen.findByText("3 likes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Like" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it('says "1 like", not "1 likes"', async () => {
    mockFetch(likes(1, false));

    renderWithStore(<LikeButton post={post} />, signedIn);

    expect(await screen.findByText("1 like")).toBeInTheDocument();
  });

  it("likes the post", async () => {
    const fetchMock = mockFetch(likes(3, false), likes(4, true));
    const { user } = renderWithStore(<LikeButton post={post} />, signedIn);
    const button = await screen.findByRole("button", { name: "Like" });
    expect(button).toHaveAttribute("aria-pressed", "false");

    await user.click(button);

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("4 likes")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      likePath,
      expect.objectContaining({ method: "PUT" }),
    );
  });

  it("unlikes a post you liked", async () => {
    const fetchMock = mockFetch(likes(3, true), likes(2, false));
    const { user } = renderWithStore(<LikeButton post={post} />, signedIn);

    await user.click(await screen.findByRole("button", { name: "Like" }));

    expect(await screen.findByText("2 likes")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      likePath,
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("goes back and says why when the like can't be saved", async () => {
    mockFetch(likes(3, false), apiError(404, "NOT_FOUND", "Post not found"));
    const { user } = renderWithStore(<LikeButton post={post} />, signedIn);
    const button = await screen.findByRole("button", { name: "Like" });

    await user.click(button);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Post not found",
    );
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("3 likes")).toBeInTheDocument();
  });

  it("asks visitors to log in, and brings them back to the post", async () => {
    mockFetch(likes(3, false));

    renderWithStore(<LikeButton post={post} />, signedOut);

    expect(
      await screen.findByRole("link", { name: "Log in to like this post" }),
    ).toHaveAttribute("href", "/login?next=%2Fposts%2Fpost-1-1a2b3c4d");
    expect(screen.getByText("3 likes")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("loads the likes again after logging out", async () => {
    const fetchMock = mockFetch(
      likes(3, true),
      new Response(null, { status: 204 }),
      likes(3, false),
    );
    const { store } = renderWithStore(<LikeButton post={post} />, signedIn);
    await screen.findByRole("button", { name: "Like" });

    await store.dispatch(logout());

    expect(
      await screen.findByRole("link", { name: "Log in to like this post" }),
    ).toBeInTheDocument();
    const likeRequests = fetchMock.mock.calls.filter(
      ([path]) => path === likePath,
    );
    expect(likeRequests).toHaveLength(2);
  });

  it("explains when the likes can't be loaded", async () => {
    mockFetch(new TypeError("Failed to fetch"));

    renderWithStore(<LikeButton post={post} />, signedIn);

    expect(
      await screen.findByText(/can't reach the server/i),
    ).toBeInTheDocument();
  });
});
