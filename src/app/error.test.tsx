import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithStore } from "@test/render";
import ErrorPage from "./error";

describe("ErrorPage", () => {
  it("says something went wrong and logs the error", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("Database unreachable");

    renderWithStore(<ErrorPage error={error} retry={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Go to the home page" }),
    ).toHaveAttribute("href", "/");
    expect(log).toHaveBeenCalledWith(error);
  });

  it("tries the page again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    const { user } = renderWithStore(
      <ErrorPage error={new Error()} retry={retry} />,
    );

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledOnce();
  });
});
