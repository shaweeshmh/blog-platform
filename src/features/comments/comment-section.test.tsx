import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { User } from "@/features/auth/auth-slice";
import {
  alice,
  apiError,
  mockFetch,
  signedIn,
  signedOut,
} from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { CommentSection } from "./comment-section";
import type { Comment } from "./types";

// Alice wrote the post. Bob and Carol are readers.
const bob: User = {
  ...alice,
  id: "user_2",
  name: "Bob",
  email: "bob@example.com",
};
const carol: User = {
  ...alice,
  id: "user_3",
  name: "Carol",
  email: "carol@example.com",
};
const signedInAs = (user: User) => ({
  auth: { user, session: "loaded" as const },
});

const post = { id: "post_1", slug: "post-1-1a2b3c4d", authorId: alice.id };

function makeComment(n: number, author: User = bob): Comment {
  return {
    id: `comment_${n}`,
    content: `Comment ${n}`,
    createdAt: new Date(Date.UTC(2026, 11, 12, 10, n)).toISOString(),
    author: { id: author.id, name: author.name },
  };
}

function renderSection(
  comments: Comment[],
  state: Parameters<typeof renderWithStore>[1] = signedIn,
  nextCursor: string | null = null,
) {
  return renderWithStore(
    <CommentSection
      post={post}
      initialPage={{ comments, nextCursor, total: comments.length }}
    />,
    state,
  );
}

function shownComments() {
  return screen
    .queryAllByRole("listitem")
    .map((item) => within(item).getByText(/^Comment \d+$/).textContent);
}

describe("CommentSection", () => {
  it("shows the comments oldest first, with who wrote them and when", () => {
    renderSection([makeComment(1), makeComment(2, carol)]);

    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("Bob");
    expect(first).toHaveTextContent("Dec 12, 2026");
    expect(first).toHaveTextContent("Comment 1");
    expect(second).toHaveTextContent("Carol");
  });

  it("says so when nobody has commented yet", () => {
    renderSection([]);

    expect(screen.getByText("No comments yet.")).toBeInTheDocument();
  });

  it("asks visitors to log in, and brings them back to the post", () => {
    renderSection([], signedOut);

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fposts%2Fpost-1-1a2b3c4d",
    );
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("shows neither the form nor the login link until the session check is done", () => {
    renderSection([], { auth: { user: null, session: "loading" } });

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Log in" }),
    ).not.toBeInTheDocument();
  });

  it("posts a comment, shows it at the end and empties the box", async () => {
    const fetchMock = mockFetch(
      Response.json({ comment: makeComment(2) }, { status: 201 }),
    );
    const { user } = renderSection([makeComment(1)], signedInAs(bob));

    expect(
      screen.getByRole("heading", { name: "Comments (1)" }),
    ).toBeInTheDocument();
    await user.type(
      screen.getByRole("textbox", { name: "Add a comment" }),
      "Comment 2",
    );
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(await screen.findByText("Comment 2")).toBeInTheDocument();
    expect(shownComments()).toEqual(["Comment 1", "Comment 2"]);
    expect(
      screen.getByRole("heading", { name: "Comments (2)" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Add a comment" })).toHaveValue(
      "",
    );
    expect(screen.getByRole("button", { name: "Post comment" })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1/comments",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ content: "Comment 2" }),
      }),
    );
  });

  it("keeps Post comment off until there's something to post", async () => {
    const { user } = renderSection([], signedInAs(bob));
    const button = screen.getByRole("button", { name: "Post comment" });

    expect(button).toBeDisabled();
    await user.type(screen.getByRole("textbox"), "   ");
    expect(button).toBeDisabled();
    await user.type(screen.getByRole("textbox"), "Hi");
    expect(button).toBeEnabled();
  });

  it("says why a comment that is too long can't be posted", async () => {
    const fetchMock = mockFetch();
    const { user } = renderSection([], signedInAs(bob));

    await user.click(screen.getByRole("textbox"));
    await user.paste("a".repeat(2_001));
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(
      screen.getByText("Comment must be 2,000 characters or less"),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the text and explains what to do when the session ran out", async () => {
    mockFetch(apiError(401, "UNAUTHORIZED", "Log in to continue"));
    const { user } = renderSection([], signedInAs(bob));

    await user.type(screen.getByRole("textbox"), "My thoughts");
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You've been signed out. Log in again in another tab, then post.",
    );
    expect(screen.getByRole("textbox")).toHaveValue("My thoughts");
    expect(shownComments()).toEqual([]);
  });

  it("shows the server's message when posting fails", async () => {
    mockFetch(apiError(404, "NOT_FOUND", "Post not found"));
    const { user } = renderSection([], signedInAs(bob));

    await user.type(screen.getByRole("textbox"), "My thoughts");
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Post not found",
    );
    expect(screen.getByRole("textbox")).toHaveValue("My thoughts");
  });

  it("lets a reader delete their own comment, after confirming", async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }));
    const { user } = renderSection(
      [makeComment(1), makeComment(2, carol)],
      signedInAs(bob),
    );

    expect(
      screen.queryByRole("button", { name: "Options for comment by Carol" }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Options for comment by Bob" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Delete comment by Bob" }),
    );
    const confirm = screen.getByRole("group", { name: "Confirm delete" });
    await user.click(
      within(confirm).getByRole("button", { name: "Yes, delete" }),
    );

    expect(shownComments()).toEqual(["Comment 2"]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/comments/comment_1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("lets the post's author delete anyone's comment", async () => {
    const { user } = renderSection(
      [makeComment(1), makeComment(2, carol)],
      signedInAs(alice),
    );

    await user.click(
      screen.getByRole("button", { name: "Options for comment by Bob" }),
    );
    expect(
      screen.getByRole("button", { name: "Delete comment by Bob" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Options for comment by Carol" }),
    );
    expect(
      screen.getByRole("button", { name: "Delete comment by Carol" }),
    ).toBeInTheDocument();
  });

  it("shows no delete buttons to other readers or visitors", () => {
    const { unmount } = renderSection([makeComment(1)], signedInAs(carol));
    expect(
      screen.queryByRole("button", { name: /Options|Delete/ }),
    ).not.toBeInTheDocument();
    unmount();

    renderSection([makeComment(1)], signedOut);
    expect(
      screen.queryByRole("button", { name: /Options|Delete/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps the comment and shows why when the delete fails", async () => {
    mockFetch(apiError(404, "NOT_FOUND", "Comment not found"));
    const { user } = renderSection([makeComment(1)], signedInAs(bob));

    await user.click(screen.getByRole("button", { name: /Options/ }));
    await user.click(screen.getByRole("button", { name: /Delete/ }));
    await user.click(screen.getByRole("button", { name: "Yes, delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Comment not found",
    );
    expect(shownComments()).toEqual(["Comment 1"]);
  });

  it("loads more comments until there are none left", async () => {
    const fetchMock = mockFetch(
      Response.json({ comments: [makeComment(3)], nextCursor: null }),
    );
    const { user } = renderSection(
      [makeComment(1), makeComment(2)],
      signedOut,
      "comment_2",
    );

    await user.click(
      screen.getByRole("button", { name: "Show more comments" }),
    );

    expect(await screen.findByText("Comment 3")).toBeInTheDocument();
    expect(shownComments()).toEqual(["Comment 1", "Comment 2", "Comment 3"]);
    expect(
      screen.queryByRole("button", { name: "Show more comments" }),
    ).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/posts/post_1/comments?cursor=comment_2",
      expect.anything(),
    );
  });
});
