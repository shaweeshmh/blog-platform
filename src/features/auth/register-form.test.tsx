import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { alice, apiError, mockFetch, signedOut } from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { selectCurrentUser } from "./auth-slice";
import { RegisterForm } from "./register-form";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function renderForm() {
  return renderWithStore(<RegisterForm />, signedOut);
}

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
      "Password must be at least 8 characters At least 8 characters",
    );
    expect(screen.getByLabelText("Name")).toBeInvalid();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates the account, signs in and goes to the home page", async () => {
    mockFetch(Response.json({ user: alice }, { status: 201 }));
    const { user, store } = renderForm();

    await user.type(screen.getByLabelText("Name"), "Alice");
    await user.type(screen.getByLabelText("Email"), alice.email);
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(selectCurrentUser(store.getState())).toEqual(alice);
    expect(router.replace).toHaveBeenCalledWith("/");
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
