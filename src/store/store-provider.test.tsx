import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { alice, mockFetch } from "@test/fixtures";
import { UserMenu } from "@/features/auth/user-menu";
import { StoreProvider } from "./store-provider";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

it("checks the session once when the app starts", async () => {
  const fetchMock = mockFetch(Response.json({ user: alice }));

  // Strict Mode runs effects twice, like `next dev` does.
  render(
    <StoreProvider>
      <UserMenu />
    </StoreProvider>,
    { reactStrictMode: true },
  );

  expect(
    await screen.findByRole("button", { name: "Account menu" }),
  ).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith("/api/auth/me", expect.anything());
});
