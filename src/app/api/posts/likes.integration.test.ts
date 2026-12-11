import { revalidateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { del, get, put } from "@test/requests";
import { type SignedIn, signIn } from "@test/users";
import { DELETE, GET, PUT } from "./[id]/like/route";

// The real functions only work inside a running Next.js server.
vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));

const path = (id: string) => `/api/posts/${id}/like`;

function byId(id: string) {
  return { params: Promise.resolve({ id }) };
}

function like(id: string, { cookie }: SignedIn) {
  return PUT(put(path(id), undefined, { cookie }), byId(id));
}

function unlike(id: string, { cookie }: SignedIn) {
  return DELETE(del(path(id), { cookie }), byId(id));
}

async function likesSeenBy(id: string, viewer?: SignedIn) {
  const response = await GET(
    get(path(id), { cookie: viewer?.cookie }),
    byId(id),
  );
  return response.json();
}

let alice: SignedIn;
let bob: SignedIn;
let postId: string;

beforeEach(async () => {
  alice = await signIn("Alice");
  bob = await signIn("Bob");
  const post = await db.post.create({
    data: {
      title: "Liked post",
      slug: "liked-post-1a2b3c4d",
      content: "Body",
      authorId: alice.user.id,
    },
  });
  postId = post.id;
});

describe("GET /api/posts/:id/like", () => {
  it("shows the count to everyone and liked only to the user who liked it", async () => {
    await like(postId, bob);

    expect(await likesSeenBy(postId, bob)).toEqual({ count: 1, liked: true });
    expect(await likesSeenBy(postId, alice)).toEqual({
      count: 1,
      liked: false,
    });
    expect(await likesSeenBy(postId)).toEqual({ count: 1, liked: false });
  });

  it("starts at zero", async () => {
    expect(await likesSeenBy(postId)).toEqual({ count: 0, liked: false });
  });
});

describe("PUT /api/posts/:id/like", () => {
  it("likes the post and returns the new count", async () => {
    const response = await like(postId, bob);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ count: 1, liked: true });
  });

  it("counts each user once, however many times they like it", async () => {
    await like(postId, bob);
    const again = await like(postId, bob);

    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ count: 1, liked: true });
    expect(await db.like.count()).toBe(1);
  });

  it("counts one like when the same request arrives twice at once", async () => {
    const responses = await Promise.all([like(postId, bob), like(postId, bob)]);

    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(await db.like.count()).toBe(1);
  });

  it("adds up likes from different users", async () => {
    await like(postId, alice);
    const response = await like(postId, bob);

    expect(await response.json()).toEqual({ count: 2, liked: true });
  });

  it("needs a signed-in user", async () => {
    const response = await PUT(put(path(postId)), byId(postId));

    expect(response.status).toBe(401);
    expect(await db.like.count()).toBe(0);
  });
});

describe("DELETE /api/posts/:id/like", () => {
  it("removes only the user's own like", async () => {
    await like(postId, alice);
    await like(postId, bob);

    const response = await unlike(postId, bob);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ count: 1, liked: false });
    expect(await likesSeenBy(postId, alice)).toEqual({ count: 1, liked: true });
  });

  it("succeeds when there was no like to remove", async () => {
    const response = await unlike(postId, bob);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ count: 0, liked: false });
  });

  it("needs a signed-in user", async () => {
    await like(postId, bob);

    const response = await DELETE(del(path(postId)), byId(postId));

    expect(response.status).toBe(401);
    expect(await db.like.count()).toBe(1);
  });
});

describe("the cached post list", () => {
  it("is refreshed in the background when a like is added or removed", async () => {
    await like(postId, bob);
    await unlike(postId, bob);

    expect(revalidateTag).toHaveBeenCalledTimes(2);
    expect(revalidateTag).toHaveBeenCalledWith("posts", "max");
  });

  it("isn't refreshed when nothing changed", async () => {
    await like(postId, bob);
    vi.mocked(revalidateTag).mockClear();

    await like(postId, bob);
    await unlike(postId, alice);

    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe("a post that doesn't exist", () => {
  it.each([
    ["GET", () => GET(get(path("missing")), byId("missing"))],
    ["PUT", () => like("missing", bob)],
    ["DELETE", () => unlike("missing", bob)],
  ])("%s returns 404", async (_method, send) => {
    const response = await send();

    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("NOT_FOUND");
  });
});

it("removes a post's likes when the post is deleted", async () => {
  await like(postId, bob);

  await db.post.delete({ where: { id: postId } });

  expect(await db.like.count()).toBe(0);
});
