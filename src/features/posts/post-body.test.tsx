import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PostBody } from "./post-body";

describe("PostBody", () => {
  it("starts a new paragraph after a blank line and keeps single line breaks", () => {
    const { container } = render(
      <PostBody content={"First line\nSecond line\n\nNew paragraph"} />,
    );

    const paragraphs = container.querySelectorAll("p");
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0].textContent).toBe("First line\nSecond line");
    expect(paragraphs[1].textContent).toBe("New paragraph");
  });

  it("shows HTML in a post as text instead of running it", () => {
    const { container } = render(
      <PostBody content={'<script>alert("hi")</script> and <b>bold</b>'} />,
    );

    expect(
      screen.getByText('<script>alert("hi")</script> and <b>bold</b>'),
    ).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
  });
});
