import { screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { alice, apiError, mockFetch, signedOut } from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { selectCurrentUser } from "./auth-slice";
import { RegisterForm } from "./register-form";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function renderForm() {
  return renderWithStore(<RegisterForm />, signedOut);
}

// The form downloads the estimator after it renders. Loading it once here
// means each test doesn't wait for it.
beforeAll(() => import("@/lib/password-strength"));

describe("RegisterForm", () => {
  it("shows an error under each invalid field", async () => {
    const fetchMock = mockFetch();
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Email"), "nope");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(
      "Name is required",
    );
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Enter a valid email address",
    );
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
      "Password must be at least 8 characters",
    );
    expect(screen.getByLabelText("Name")).toBeInvalid();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rates the password while it's typed", async () => {
    const { user } = renderForm();
    const password = screen.getByLabelText("Password");

    expect(password).toHaveAccessibleDescription(
      "At least 8 characters. A few unrelated words work well.",
    );

    await user.type(password, "password123");
    expect(
      await screen.findByText(
        "This is a commonly used password. Add another word or two.",
      ),
    ).toBeInTheDocument();

    await user.clear(password);
    await user.type(password, "purple tea kettle");
    expect(await screen.findByText("Strong password")).toBeInTheDocument();
  });

  it("counts the name typed above against the password", async () => {
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Name"), "Layla Haddad");
    await user.type(screen.getByLabelText("Password"), "layla2026");

    expect(
      await screen.findByText(
        "Leave out your name, your email and the site's name. Add another word or two.",
      ),
    ).toBeInTheDocument();
  });

  it("won't send a password that's easy to guess", async () => {
    const fetchMock = mockFetch();
    const { user } = renderForm();
    const password = screen.getByLabelText("Password");

    await user.type(screen.getByLabelText("Name"), "Alice");
    await user.type(screen.getByLabelText("Email"), alice.email);
    await user.type(password, "password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(password).toHaveAccessibleDescription(
      "This is a commonly used password. Add another word or two.",
    );
    expect(password).toBeInvalid();
    expect(fetchMock).not.toHaveBeenCalled();

    await user.type(password, " kettle");
    expect(password).toBeValid();
  });

  it("creates the account, signs in and goes to the home page", async () => {
    mockFetch(Response.json({ user: alice }, { status: 201 }));
    const { user, store } = renderForm();

    await user.type(screen.getByLabelText("Name"), "Alice");
    await user.type(screen.getByLabelText("Email"), alice.email);
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(selectCurrentUser(store.getState())).toEqual(alice);
  });

  it("shows a taken email under the email field", async () => {
    mockFetch(
      apiError(409, "CONFLICT", "An account with this email already exists"),
    );
    const { user } = renderForm();

    await user.type(screen.getByLabelText("Name"), "Alice");
    await user.type(screen.getByLabelText("Email"), alice.email);
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "An account with this email already exists",
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).toBeEnabled();
  });
});
