import { vi } from "vitest";
import type { User } from "@/features/auth/auth-slice";
import type { Post } from "@/features/posts/types";
import { toPostSummary } from "@/lib/post-summary";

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

/** A post by Alice. Post 1 is the newest, and each higher number is a minute older. */
export function makePost(n: number, overrides: Partial<Post> = {}): Post {
  const date = new Date(Date.UTC(2026, 11, 11, 10) - n * 60_000).toISOString();
  return {
    id: `post_${n}`,
    title: `Post ${n}`,
    slug: `post-${n}-1a2b3c4d`,
    content: `Content of post ${n}`,
    category: "tech",
    createdAt: date,
    updatedAt: date,
    author: { id: alice.id, name: alice.name },
    ...overrides,
  };
}

/** The same post as the list shows it. */
export function makeSummary(n: number, likeCount = 0, commentCount = 0) {
  return { ...toPostSummary(makePost(n)), likeCount, commentCount };
}
