import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mockFetch, signedIn, signedOut } from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { selectCurrentUser } from "./auth-slice";
import { UserMenu } from "./user-menu";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("UserMenu", () => {
  it("shows neither state while the session is still loading", () => {
    renderWithStore(<UserMenu />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers to log in or sign up when signed out", () => {
    renderWithStore(<UserMenu />, signedOut);

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute(
      "href",
      "/register",
    );
  });

  it("links to writing a post", () => {
    renderWithStore(<UserMenu />, signedIn);

    expect(screen.getByRole("link", { name: "Write" })).toHaveAttribute(
      "href",
      "/posts/new",
    );
  });

  it("keeps who's signed in and Log out behind the avatar", async () => {
    const { user } = renderWithStore(<UserMenu />, signedIn);

    expect(screen.queryByText("Alice")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Account menu" }));

    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });

  it("logs the user out", async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }));
    const { user, store } = renderWithStore(<UserMenu />, signedIn);

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(screen.getByRole("button", { name: "Log out" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/logout",
      expect.objectContaining({ method: "POST" }),
    );
    expect(selectCurrentUser(store.getState())).toBeNull();
    expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  });

  it("stays signed in and says so when logging out fails", async () => {
    mockFetch(new TypeError("Failed to fetch"));
    const { user } = renderWithStore(<UserMenu />, signedIn);

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(screen.getByRole("button", { name: "Log out" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't log out");
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log out" })).toBeEnabled();
  });
});
