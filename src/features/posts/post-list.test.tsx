import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { apiError, mockFetch } from "@test/fixtures";
import { PostList } from "./post-list";
import type { PostSummary } from "./types";

function makePost(n: number): PostSummary {
  return {
    id: `post_${n}`,
    title: `Post ${n}`,
    slug: `post-${n}-1a2b3c4d`,
    excerpt: `Excerpt ${n}`,
    createdAt: "2026-12-11T10:00:00.000Z",
    author: { id: "user_1", name: "Alice" },
  };
}

function renderList(posts: PostSummary[], cursor: string | null) {
  const user = userEvent.setup();
  render(<PostList initialPosts={posts} initialCursor={cursor} />);
  return { user };
}

const loadMoreButton = () =>
  screen.queryByRole("button", { name: "Load more" });

describe("PostList", () => {
  it("links each post to its page", () => {
    renderList([makePost(1)], null);

    expect(screen.getByRole("link", { name: "Post 1" })).toHaveAttribute(
      "href",
      "/posts/post-1-1a2b3c4d",
    );
    expect(screen.getByText("Alice ·", { exact: false })).toBeInTheDocument();
  });

  it("says so when there are no posts", () => {
    renderList([], null);

    expect(screen.getByText("No posts yet.")).toBeInTheDocument();
    expect(loadMoreButton()).not.toBeInTheDocument();
  });

  it("loads the next page and hides the button after the last one", async () => {
    const fetchMock = mockFetch(
      Response.json({ posts: [makePost(2)], nextCursor: null }),
    );
    const { user } = renderList([makePost(1)], "post_1");

    await user.click(loadMoreButton()!);

    expect(
      await screen.findByRole("link", { name: "Post 2" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts?cursor=post_1",
      expect.objectContaining({ method: "GET" }),
    );
    expect(loadMoreButton()).not.toBeInTheDocument();
  });

  it("doesn't show a post twice if a page repeats it", async () => {
    mockFetch(
      Response.json({ posts: [makePost(1), makePost(2)], nextCursor: null }),
    );
    const { user } = renderList([makePost(1)], "post_1");

    await user.click(loadMoreButton()!);

    await screen.findByRole("link", { name: "Post 2" });
    expect(screen.getAllByRole("link", { name: "Post 1" })).toHaveLength(1);
  });

  it("shows the error and lets the reader try again", async () => {
    mockFetch(
      apiError(500, "INTERNAL_ERROR", "Something went wrong"),
      Response.json({ posts: [makePost(2)], nextCursor: null }),
    );
    const { user } = renderList([makePost(1)], "post_1");

    await user.click(loadMoreButton()!);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );

    await user.click(loadMoreButton()!);
    expect(
      await screen.findByRole("link", { name: "Post 2" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
