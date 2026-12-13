import { revalidateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { del, get, post } from "@test/requests";
import { type SignedIn, signIn } from "@test/users";
import { DELETE } from "../comments/[id]/route";
import { GET, POST } from "./[id]/comments/route";

// The real functions only work inside a running Next.js server.
vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));

const path = (postId: string) => `/api/posts/${postId}/comments`;

function byId(id: string) {
  return { params: Promise.resolve({ id }) };
}

function addComment(postId: string, content: string, viewer?: SignedIn) {
  return POST(
    post(path(postId), { content }, { cookie: viewer?.cookie }),
    byId(postId),
  );
}

function deleteComment(id: string, viewer?: SignedIn) {
  return DELETE(
    del(`/api/comments/${id}`, { cookie: viewer?.cookie }),
    byId(id),
  );
}

async function listComments(postId: string, query = "") {
  const response = await GET(get(`${path(postId)}${query}`), byId(postId));
  return response.json();
}

async function commentIds(postId: string) {
  const { comments } = await listComments(postId);
  return comments.map((comment: { id: string }) => comment.id);
}

let alice: SignedIn;
let bob: SignedIn;
let carol: SignedIn;
let postId: string;

// Alice wrote the post. Bob and Carol are readers.
beforeEach(async () => {
  alice = await signIn("Alice");
  bob = await signIn("Bob");
  carol = await signIn("Carol");
  const created = await db.post.create({
    data: {
      title: "Post with comments",
      slug: "post-with-comments-1a2b3c4d",
      content: "Body",
      authorId: alice.user.id,
    },
  });
  postId = created.id;
});

describe("GET /api/posts/:id/comments", () => {
  it("lists comments oldest first, with their authors", async () => {
    await addComment(postId, "First", bob);
    await addComment(postId, "Second", carol);

    const { comments, nextCursor } = await listComments(postId);

    expect(comments).toMatchObject([
      { content: "First", author: { id: bob.user.id, name: "Bob" } },
      { content: "Second", author: { id: carol.user.id, name: "Carol" } },
    ]);
    expect(nextCursor).toBeNull();
  });

  it("pages through comments without skipping or repeating any, even ones made at the same moment", async () => {
    const createdAt = new Date("2026-12-12T10:00:00Z");
    await db.comment.createMany({
      data: ["c3", "c1", "c5", "c2", "c4"].map((id) => ({
        id,
        content: id,
        postId,
        authorId: bob.user.id,
        createdAt,
      })),
    });

    const first = await listComments(postId, "?limit=2");
    const second = await listComments(
      postId,
      `?limit=2&cursor=${first.nextCursor}`,
    );
    const third = await listComments(
      postId,
      `?limit=2&cursor=${second.nextCursor}`,
    );

    const ids = [first, second, third].flatMap((page) =>
      page.comments.map((comment: { id: string }) => comment.id),
    );
    expect(ids).toEqual(["c1", "c2", "c3", "c4", "c5"]);
    expect(third.nextCursor).toBeNull();
    // Every page counts all of the post's comments, not just its own.
    expect([first, second, third].map((page) => page.total)).toEqual([5, 5, 5]);
  });

  it("continues after the comment a page ended on, even once it's deleted", async () => {
    await db.comment.createMany({
      data: ["c1", "c2", "c3", "c4"].map((id, i) => ({
        id,
        content: id,
        postId,
        authorId: bob.user.id,
        createdAt: new Date(Date.UTC(2026, 11, 12, 10, i)),
      })),
    });

    const first = await listComments(postId, "?limit=2");
    // Bob deletes his comment while Carol has the first page open.
    expect((await deleteComment("c2", bob)).status).toBe(204);
    const second = await listComments(
      postId,
      `?limit=2&cursor=${first.nextCursor}`,
    );

    expect(
      second.comments.map((comment: { id: string }) => comment.id),
    ).toEqual(["c3", "c4"]);
  });

  it("returns 400 for a cursor that isn't one", async () => {
    const response = await GET(get(`${path(postId)}?cursor=c1`), byId(postId));

    expect(response.status).toBe(400);
    expect((await response.json()).error.fields.cursor).toEqual([
      "Invalid cursor",
    ]);
  });

  it("returns an empty list for a post nobody has commented on", async () => {
    expect(await listComments(postId)).toEqual({
      comments: [],
      nextCursor: null,
      total: 0,
    });
  });

  it("returns 404 for a post that doesn't exist", async () => {
    const response = await GET(get(path("missing")), byId("missing"));

    expect(response.status).toBe(404);
    expect((await response.json()).error.message).toBe("Post not found");
  });

  it("rejects a limit above 50", async () => {
    const response = await GET(get(`${path(postId)}?limit=51`), byId(postId));

    expect(response.status).toBe(400);
    expect((await response.json()).error.fields).toHaveProperty("limit");
  });
});

describe("POST /api/posts/:id/comments", () => {
  it("adds the comment, trimmed, and returns it with its author", async () => {
    const response = await addComment(postId, "  Nice post  ", bob);

    expect(response.status).toBe(201);
    const { comment } = await response.json();
    expect(comment).toMatchObject({
      content: "Nice post",
      author: { id: bob.user.id, name: "Bob" },
    });
    expect(await commentIds(postId)).toEqual([comment.id]);
  });

  it("clears the cached comments of that post right away", async () => {
    await addComment(postId, "Nice post", bob);

    expect(revalidateTag).toHaveBeenCalledWith(`comments:${postId}`, {
      expire: 0,
    });
  });

  it("returns 401 when signed out", async () => {
    const response = await addComment(postId, "Nice post");

    expect(response.status).toBe(401);
    expect(await commentIds(postId)).toEqual([]);
  });

  it("rejects an empty comment", async () => {
    const response = await addComment(postId, "   ", bob);

    expect(response.status).toBe(400);
    expect((await response.json()).error.fields).toEqual({
      content: ["Comment is required"],
    });
  });

  it("returns 404 for a post that doesn't exist", async () => {
    const response = await addComment("missing", "Nice post", bob);

    expect(response.status).toBe(404);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/comments/:id", () => {
  async function commentBy(viewer: SignedIn) {
    const response = await addComment(postId, "A comment", viewer);
    const { comment } = await response.json();
    vi.mocked(revalidateTag).mockClear();
    return comment.id as string;
  }

  it("lets the comment's author delete it", async () => {
    const id = await commentBy(bob);

    const response = await deleteComment(id, bob);

    expect(response.status).toBe(204);
    expect(await commentIds(postId)).toEqual([]);
    expect(revalidateTag).toHaveBeenCalledWith(`comments:${postId}`, {
      expire: 0,
    });
  });

  it("lets the post's author delete anyone's comment on their post", async () => {
    const id = await commentBy(bob);

    const response = await deleteComment(id, alice);

    expect(response.status).toBe(204);
    expect(await commentIds(postId)).toEqual([]);
  });

  it("returns 404 to anyone else and keeps the comment", async () => {
    const id = await commentBy(bob);

    const response = await deleteComment(id, carol);

    expect(response.status).toBe(404);
    expect((await response.json()).error.message).toBe("Comment not found");
    expect(await commentIds(postId)).toEqual([id]);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("doesn't let a post's author delete comments on other people's posts", async () => {
    const carolsPost = await db.post.create({
      data: {
        title: "Carol's post",
        slug: "carols-post-1a2b3c4d",
        content: "Body",
        authorId: carol.user.id,
      },
    });
    const response = await addComment(carolsPost.id, "On Carol's post", bob);
    const { comment } = await response.json();

    expect((await deleteComment(comment.id, alice)).status).toBe(404);
    expect(await commentIds(carolsPost.id)).toEqual([comment.id]);
  });

  it("returns 404 for a comment that doesn't exist", async () => {
    expect((await deleteComment("missing", bob)).status).toBe(404);
  });

  it("returns 401 when signed out", async () => {
    const id = await commentBy(bob);

    expect((await deleteComment(id)).status).toBe(401);
    expect(await commentIds(postId)).toEqual([id]);
  });
});

describe("when a post or user is deleted", () => {
  it("deletes the post's comments", async () => {
    await addComment(postId, "Nice post", bob);

    await db.post.delete({ where: { id: postId } });

    expect(await db.comment.count()).toBe(0);
  });

  it("deletes the user's comments", async () => {
    await addComment(postId, "Nice post", bob);
    await addComment(postId, "Me too", carol);

    await db.user.delete({ where: { id: bob.user.id } });

    const comments = await db.comment.findMany({ select: { content: true } });
    expect(comments).toEqual([{ content: "Me too" }]);
  });
});
