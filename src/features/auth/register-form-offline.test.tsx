import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mockFetch, signedOut } from "@test/fixtures";
import { renderWithStore } from "@test/render";
import { RegisterForm } from "./register-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
// As if the connection dropped before the password check downloaded.
vi.mock("@/lib/password-strength", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

describe("RegisterForm without a connection", () => {
  it("says so instead of hanging when the password check can't load", async () => {
    const fetchMock = mockFetch();
    const { user } = renderWithStore(<RegisterForm />, signedOut);

    await user.type(screen.getByLabelText("Password"), "purple tea kettle");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Can't reach the server. Check your connection and try again.",
    );
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).toBeEnabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
