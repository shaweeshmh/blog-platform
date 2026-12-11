import { revalidateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSession } from "@/server/auth/session";
import { db } from "@/server/db";
import { del, get, patch, post } from "@test/requests";
import { DELETE, GET as getPost, PATCH } from "./[id]/route";
import { GET as listPosts, POST as createPost } from "./route";

// The real functions only work inside a running Next.js server.
vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));

type SignedIn = Awaited<ReturnType<typeof signIn>>;

async function signIn(name: string) {
  const user = await db.user.create({
    data: {
      name,
      email: `${name.toLowerCase()}@example.com`,
      passwordHash: "x",
    },
  });
  const { token } = await createSession(user.id);
  return { user, cookie: `session=${token}` };
}

function byId(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function publish(
  author: SignedIn,
  body: unknown = { title: "My first post", content: "Hello there" },
) {
  const response = await createPost(
    post("/api/posts", body, { cookie: author.cookie }),
    {},
  );
  return (await response.json()).post;
}

let alice: SignedIn;
let bob: SignedIn;

beforeEach(async () => {
  alice = await signIn("Alice");
  bob = await signIn("Bob");
});

describe("POST /api/posts", () => {
  it("creates a post for the signed-in user", async () => {
    const response = await createPost(
      post(
        "/api/posts",
        { title: "My first post", content: "Hello there" },
        { cookie: alice.cookie },
      ),
      {},
    );

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.post).toMatchObject({
      title: "My first post",
      content: "Hello there",
      author: { id: alice.user.id, name: "Alice" },
    });
    expect(body.post.slug).toMatch(/^my-first-post-[0-9a-f]{8}$/);
    expect(JSON.stringify(body)).not.toContain("passwordHash");
  });

  it("ignores an author id sent by the client", async () => {
    const created = await publish(alice, {
      title: "Sneaky",
      content: "Body",
      authorId: bob.user.id,
    });

    expect(created.author.id).toBe(alice.user.id);
  });

  it("returns 401 when signed out and creates nothing", async () => {
    const response = await createPost(
      post("/api/posts", { title: "Hello", content: "Body" }),
      {},
    );

    expect(response.status).toBe(401);
    expect(await db.post.count()).toBe(0);
  });

  it("returns 400 with an error for each invalid field", async () => {
    const response = await createPost(
      post("/api/posts", { title: " ", content: "" }, { cookie: alice.cookie }),
      {},
    );

    expect(response.status).toBe(400);
    const { error } = await response.json();
    expect(Object.keys(error.fields).sort()).toEqual(["content", "title"]);
  });
});

describe("GET /api/posts", () => {
  it("lists posts newest first, with an excerpt instead of the full content", async () => {
    for (const [title, createdAt] of [
      ["Older", "2026-12-01T10:00:00Z"],
      ["Newer", "2026-12-02T10:00:00Z"],
    ]) {
      await db.post.create({
        data: {
          title,
          slug: title.toLowerCase(),
          content: "Body",
          authorId: alice.user.id,
          createdAt: new Date(createdAt),
        },
      });
    }

    const response = await listPosts(get("/api/posts"), {});

    expect(response.status).toBe(200);
    const { posts, nextCursor } = await response.json();
    expect(posts.map((p: { title: string }) => p.title)).toEqual([
      "Newer",
      "Older",
    ]);
    expect(posts[0]).toMatchObject({
      excerpt: "Body",
      author: { name: "Alice" },
    });
    expect(posts[0]).not.toHaveProperty("content");
    expect(nextCursor).toBeNull();
  });

  it("pages through posts with a cursor", async () => {
    for (const title of ["One", "Two", "Three"]) {
      await publish(alice, { title, content: "Body" });
    }

    const first = await (await listPosts(get("/api/posts?limit=2"), {})).json();
    const second = await (
      await listPosts(get(`/api/posts?limit=2&cursor=${first.nextCursor}`), {})
    ).json();

    expect(first.posts).toHaveLength(2);
    expect(second.posts).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
  });

  it("returns 400 for an invalid limit", async () => {
    const response = await listPosts(get("/api/posts?limit=0"), {});

    expect(response.status).toBe(400);
    expect((await response.json()).error.fields).toHaveProperty("limit");
  });
});

describe("GET /api/posts/:id", () => {
  it("returns the full post", async () => {
    const created = await publish(alice);

    const response = await getPost(
      get(`/api/posts/${created.id}`),
      byId(created.id),
    );

    expect(response.status).toBe(200);
    expect((await response.json()).post).toEqual(created);
  });

  it("returns 404 for a post that doesn't exist", async () => {
    const response = await getPost(get("/api/posts/missing"), byId("missing"));

    expect(response.status).toBe(404);
    expect((await response.json()).error.message).toBe("Post not found");
  });
});

describe("PATCH /api/posts/:id", () => {
  it("lets the author change the title without changing the URL", async () => {
    const created = await publish(alice);

    const response = await PATCH(
      patch(
        `/api/posts/${created.id}`,
        { title: "Renamed" },
        { cookie: alice.cookie },
      ),
      byId(created.id),
    );

    expect(response.status).toBe(200);
    expect((await response.json()).post).toMatchObject({
      title: "Renamed",
      content: created.content,
      slug: created.slug,
    });
  });

  it("returns 404 for someone else's post and leaves it unchanged", async () => {
    const created = await publish(alice);

    const response = await PATCH(
      patch(
        `/api/posts/${created.id}`,
        { title: "Hacked" },
        { cookie: bob.cookie },
      ),
      byId(created.id),
    );

    expect(response.status).toBe(404);
    const stored = await db.post.findUniqueOrThrow({
      where: { id: created.id },
    });
    expect(stored.title).toBe("My first post");
  });

  it("returns 400 when there's nothing to update", async () => {
    const created = await publish(alice);

    const response = await PATCH(
      patch(`/api/posts/${created.id}`, {}, { cookie: alice.cookie }),
      byId(created.id),
    );

    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toBe("Nothing to update");
  });

  it("returns 401 when signed out", async () => {
    const created = await publish(alice);

    const response = await PATCH(
      patch(`/api/posts/${created.id}`, { title: "Renamed" }),
      byId(created.id),
    );

    expect(response.status).toBe(401);
  });
});

describe("DELETE /api/posts/:id", () => {
  it("lets the author delete the post", async () => {
    const created = await publish(alice);

    const response = await DELETE(
      del(`/api/posts/${created.id}`, { cookie: alice.cookie }),
      byId(created.id),
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    const after = await getPost(
      get(`/api/posts/${created.id}`),
      byId(created.id),
    );
    expect(after.status).toBe(404);
  });

  it("returns 404 for someone else's post and keeps it", async () => {
    const created = await publish(alice);

    const response = await DELETE(
      del(`/api/posts/${created.id}`, { cookie: bob.cookie }),
      byId(created.id),
    );

    expect(response.status).toBe(404);
    expect(await db.post.count()).toBe(1);
  });

  it("returns 401 when signed out", async () => {
    const created = await publish(alice);

    const response = await DELETE(
      del(`/api/posts/${created.id}`),
      byId(created.id),
    );

    expect(response.status).toBe(401);
    expect(await db.post.count()).toBe(1);
  });
});

describe("keeping cached pages fresh", () => {
  it("clears the post list and the post page after each change", async () => {
    const created = await publish(alice);
    expect(revalidateTag).toHaveBeenCalledWith("posts", { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith(`post:${created.slug}`, {
      expire: 0,
    });

    vi.mocked(revalidateTag).mockClear();
    await PATCH(
      patch(
        `/api/posts/${created.id}`,
        { title: "Renamed" },
        { cookie: alice.cookie },
      ),
      byId(created.id),
    );
    expect(revalidateTag).toHaveBeenCalledWith(`post:${created.slug}`, {
      expire: 0,
    });

    vi.mocked(revalidateTag).mockClear();
    await DELETE(
      del(`/api/posts/${created.id}`, { cookie: alice.cookie }),
      byId(created.id),
    );
    expect(revalidateTag).toHaveBeenCalledWith(`post:${created.slug}`, {
      expire: 0,
    });
  });

  it("leaves the cache alone when a change is rejected", async () => {
    const created = await publish(alice);
    vi.mocked(revalidateTag).mockClear();

    await PATCH(
      patch(
        `/api/posts/${created.id}`,
        { title: "Hacked" },
        { cookie: bob.cookie },
      ),
      byId(created.id),
    );

    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
