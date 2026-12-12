import { act, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import { apiError, makeSummary, mockFetch } from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { commentsReceived } from "@/features/comments/comments-slice";
import { PostList } from "./post-list";
import type { PostSummary } from "./types";

function renderList(posts: PostSummary[], cursor: string | null) {
  return renderWithStore(
    <PostList initialPosts={posts} initialCursor={cursor} />,
  );
}

const loadMoreButton = () =>
  screen.queryByRole("button", { name: "Load more" });

describe("PostList", () => {
  it("links each post to its page", () => {
    renderList([makeSummary(1)], null);

    expect(screen.getByRole("link", { name: "Post 1" })).toHaveAttribute(
      "href",
      "/posts/post-1-1a2b3c4d",
    );
    expect(screen.getByText("Alice")).toBeInTheDocument();
  });

  it("links each post's category to that category's page", () => {
    renderList([makeSummary(1)], null);

    expect(screen.getByRole("link", { name: "Tech" })).toHaveAttribute(
      "href",
      "/categories/tech",
    );
  });

  it("shows how long each post takes to read", () => {
    renderList([{ ...makeSummary(1), readingTime: 4 }], null);

    expect(screen.getByRole("article")).toHaveTextContent("4 min read");
  });

  it("shows how many likes each post has", () => {
    renderList([makeSummary(1, 3), makeSummary(2, 1)], null);

    const [first, second] = screen.getAllByRole("article");
    expect(first).toHaveTextContent("3 likes");
    expect(second).toHaveTextContent("1 like");
    expect(second).not.toHaveTextContent("1 likes");
  });

  it("shows the newer count once the post has been opened and liked", () => {
    renderWithStore(
      <PostList initialPosts={[makeSummary(1, 3)]} initialCursor={null} />,
      {
        likes: {
          byPost: {
            post_1: {
              count: 4,
              liked: true,
              loaded: true,
              saving: false,
              error: null,
              fetchId: null,
            },
          },
        },
      },
    );

    expect(screen.getByRole("article")).toHaveTextContent("4 likes");
  });

  it("shows how many comments each post has", () => {
    renderList([makeSummary(1, 0, 2), makeSummary(2, 0, 1)], null);

    const [first, second] = screen.getAllByRole("article");
    expect(first).toHaveTextContent("2 comments");
    expect(second).toHaveTextContent("1 comment");
    expect(second).not.toHaveTextContent("1 comments");
  });

  it("shows the newer comment count once the post has been opened", () => {
    const { store } = renderList([makeSummary(1, 0, 2)], null);

    act(() => {
      store.dispatch(
        commentsReceived("post_1", {
          comments: [],
          nextCursor: null,
          total: 5,
        }),
      );
    });

    expect(screen.getByRole("article")).toHaveTextContent("5 comments");
  });

  it("says so when there are no posts", () => {
    renderList([], null);

    expect(
      screen.getByRole("heading", { name: "No posts yet" }),
    ).toBeInTheDocument();
    expect(loadMoreButton()).not.toBeInTheDocument();
  });

  it("offers to write the first post in an empty category", () => {
    renderWithStore(
      <PostList initialPosts={[]} initialCursor={null} category="travel" />,
    );

    expect(screen.getByText(/published in Travel so far/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Write a post" })).toHaveAttribute(
      "href",
      "/posts/new",
    );
  });

  it("loads a category's next page from that category", async () => {
    const fetchMock = mockFetch(
      Response.json({ posts: [makeSummary(2)], nextCursor: null }),
    );
    const { user } = renderWithStore(
      <PostList
        initialPosts={[makeSummary(1)]}
        initialCursor="post_1"
        category="tech"
      />,
    );

    await user.click(loadMoreButton()!);

    expect(
      await screen.findByRole("link", { name: "Post 2" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts?cursor=post_1&category=tech",
      expect.anything(),
    );
  });

  it("loads the next page and hides the button after the last one", async () => {
    const fetchMock = mockFetch(
      Response.json({ posts: [makeSummary(2)], nextCursor: null }),
    );
    const { user } = renderList([makeSummary(1)], "post_1");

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
      Response.json({
        posts: [makeSummary(1), makeSummary(2)],
        nextCursor: null,
      }),
    );
    const { user } = renderList([makeSummary(1)], "post_1");

    await user.click(loadMoreButton()!);

    await screen.findByRole("link", { name: "Post 2" });
    expect(screen.getAllByRole("link", { name: "Post 1" })).toHaveLength(1);
  });

  it("shows the error and lets the reader try again", async () => {
    mockFetch(
      apiError(500, "INTERNAL_ERROR", "Something went wrong"),
      Response.json({ posts: [makeSummary(2)], nextCursor: null }),
    );
    const { user } = renderList([makeSummary(1)], "post_1");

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

  it("still shows the loaded pages after going to a post and back", async () => {
    mockFetch(Response.json({ posts: [makeSummary(2)], nextCursor: null }));
    const { user, store, unmount } = renderList([makeSummary(1)], "post_1");
    await user.click(loadMoreButton()!);
    await screen.findByRole("link", { name: "Post 2" });

    unmount();
    render(
      <Provider store={store}>
        <PostList initialPosts={[makeSummary(1)]} initialCursor="post_1" />
      </Provider>,
    );

    expect(screen.getByRole("link", { name: "Post 2" })).toBeInTheDocument();
    expect(loadMoreButton()).not.toBeInTheDocument();
  });
});
