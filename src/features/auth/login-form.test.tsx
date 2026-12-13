import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  alice,
  apiError,
  mockFetch,
  signedIn,
  signedOut,
} from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { selectCurrentUser } from "./auth-slice";
import { LoginForm } from "./login-form";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

function renderForm() {
  return renderWithStore(<LoginForm />, signedOut);
}

describe("LoginForm", () => {
  it("shows what's wrong without calling the API", async () => {
    const fetchMock = mockFetch();
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Enter a valid email address",
    );
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
      "Password is required",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs in and goes to the home page", async () => {
    const fetchMock = mockFetch(Response.json({ user: alice }));
    const { user, store } = renderForm();

    await user.type(screen.getByLabelText("Email"), " Alice@Example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({
        body: JSON.stringify({
          email: "alice@example.com",
          password: "correct horse",
        }),
      }),
    );
    expect(selectCurrentUser(store.getState())).toEqual(alice);
    expect(screen.getByRole("button", { name: "Logging in" })).toBeDisabled();
  });

  it.each([
    ["/posts/new", "/posts/new"],
    ["https://evil.example", "/"],
  ])("after signing in with ?next=%s, goes to %s", async (next, expected) => {
    window.history.replaceState(null, "", `/login?next=${next}`);
    mockFetch(Response.json({ user: alice }));
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Email"), alice.email);
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(expected));
  });

  it("shows the API's error and lets the user try again", async () => {
    mockFetch(apiError(401, "UNAUTHORIZED", "Invalid email or password"));
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Email"), alice.email);
    await user.type(screen.getByLabelText("Password"), "wrong horse");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("explains when the server can't be reached", async () => {
    mockFetch(new TypeError("Failed to fetch"));
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Email"), alice.email);
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Can't reach the server",
    );
  });

  it("tells a signed-in user instead of showing the form", () => {
    renderWithStore(<LoginForm />, signedIn);

    expect(screen.getByText(/already signed in as/)).toHaveTextContent("Alice");
    expect(screen.queryByRole("button", { name: "Log in" })).toBeNull();
  });
});
