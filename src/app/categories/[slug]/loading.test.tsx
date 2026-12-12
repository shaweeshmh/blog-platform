import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CategoryLoading from "./loading";

const params = vi.hoisted(() => ({ slug: "books" }));
vi.mock("next/navigation", () => ({ useParams: () => params }));

describe("CategoryLoading", () => {
  it("shows the category being opened while its posts load", () => {
    params.slug = "books";
    render(<CategoryLoading />);

    expect(screen.getByRole("heading", { name: "Books" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Books" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading posts");
  });

  it("shows only the skeleton for a category that doesn't exist", () => {
    params.slug = "sports";
    render(<CategoryLoading />);

    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Loading posts");
  });
});
