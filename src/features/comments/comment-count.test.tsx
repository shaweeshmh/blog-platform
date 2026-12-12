import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithStore } from "@test/render";
import { CommentCount } from "./comment-count";
import { commentsReceived } from "./comments-slice";

describe("CommentCount", () => {
  it("shows the number, with the word only for screen readers", () => {
    renderWithStore(<CommentCount postId="post_1" count={2} />);

    expect(screen.getByText("comments")).toHaveClass("sr-only");
    expect(screen.getByText("2", { exact: false })).toBeInTheDocument();
  });

  it("shows the word too when it's labelled", () => {
    renderWithStore(<CommentCount postId="post_1" count={1} labelled />);

    expect(screen.getByText("comment")).not.toHaveClass("sr-only");
  });

  it("switches to the comment section's total once the post is open", () => {
    const { store } = renderWithStore(
      <CommentCount postId="post_1" count={2} labelled />,
    );

    act(() => {
      store.dispatch(
        commentsReceived("post_1", {
          comments: [],
          nextCursor: null,
          total: 5,
        }),
      );
    });

    expect(screen.getByText("5", { exact: false })).toBeInTheDocument();
  });
});
