import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CategoryNav } from "./category-nav";

const links = () =>
  within(screen.getByRole("navigation", { name: "Categories" })).getAllByRole(
    "link",
  );

describe("CategoryNav", () => {
  it("links to every post and to each category", () => {
    render(<CategoryNav />);

    expect(links().map((link) => link.getAttribute("href"))).toEqual([
      "/",
      "/categories/tech",
      "/categories/food",
      "/categories/travel",
      "/categories/books",
      "/categories/life",
    ]);
  });

  it("marks All on the home page", () => {
    render(<CategoryNav />);

    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("marks the category being shown, and nothing else", () => {
    render(<CategoryNav current="food" />);

    const current = links().filter((link) => link.hasAttribute("aria-current"));
    expect(current).toEqual([
      screen.getByRole("link", { name: "Food & Drink" }),
    ]);
  });
});
