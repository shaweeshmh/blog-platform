import { vi } from "vitest";
import type { User } from "@/features/auth/auth-slice";

export const alice: User = {
  id: "user_1",
  name: "Alice",
  email: "alice@example.com",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

export const signedIn = { auth: { user: alice, session: "loaded" as const } };
export const signedOut = { auth: { user: null, session: "loaded" as const } };

export function apiError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

/** Answers the next fetch calls in order. Pass an Error to simulate going offline. */
export function mockFetch(...responses: Array<Response | Error>) {
  const fetchMock = vi.spyOn(globalThis, "fetch");
  for (const response of responses) {
    if (response instanceof Error) fetchMock.mockRejectedValueOnce(response);
    else fetchMock.mockResolvedValueOnce(response);
  }
  return fetchMock;
}
