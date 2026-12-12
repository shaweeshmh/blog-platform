import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { createPost, listPosts } from "./service";

function createAuthor(name = "Alice") {
  return db.user.create({
    data: {
      name,
      email: `${name.toLowerCase()}@example.com`,
      passwordHash: "x",
    },
  });
}

describe("listPosts", () => {
  it("pages through posts created at the same moment without skipping or repeating any", async () => {
    const author = await createAuthor();
    const createdAt = new Date("2026-12-01T10:00:00Z");
    await db.post.createMany({
      data: Array.from({ length: 5 }, (_, i) => ({
        title: `Post ${i}`,
        slug: `post-${i}`,
        content: "Body",
        authorId: author.id,
        createdAt,
      })),
    });

    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await listPosts({ limit: 2, cursor });
      seen.push(...page.posts.map((post) => post.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);

    expect(seen).toHaveLength(5);
    expect(new Set(seen).size).toBe(5);
  });

  it("returns an empty page for a cursor that doesn't exist", async () => {
    const author = await createAuthor();
    await createPost(author.id, { title: "Hello", content: "Body" });

    expect(await listPosts({ limit: 10, cursor: "missing" })).toEqual({
      posts: [],
      nextCursor: null,
    });
  });

  it("shortens long content into a one-line excerpt", async () => {
    const author = await createAuthor();
    await createPost(author.id, {
      title: "Long",
      content: `First line\n\nSecond line ${"word ".repeat(100)}`,
    });

    const [post] = (await listPosts({ limit: 10 })).posts;

    expect(post.excerpt).toMatch(/^First line Second line word/);
    expect(post.excerpt).not.toContain("\n");
    expect(post.excerpt.endsWith("…")).toBe(true);
    expect(post.excerpt).toMatch(/ word…$/);
    expect(Array.from(post.excerpt).length).toBeLessThanOrEqual(201);
    expect(post).not.toHaveProperty("content");
  });

  it("counts each post's likes", async () => {
    const alice = await createAuthor("Alice");
    const bob = await createAuthor("Bob");
    const liked = await createPost(alice.id, { title: "Liked", content: "A" });
    await createPost(alice.id, { title: "Not liked", content: "B" });
    await db.like.createMany({
      data: [
        { postId: liked.id, userId: alice.id },
        { postId: liked.id, userId: bob.id },
      ],
    });

    const { posts } = await listPosts({ limit: 10 });

    expect(posts.map(({ title, likeCount }) => [title, likeCount])).toEqual([
      ["Not liked", 0],
      ["Liked", 2],
    ]);
    expect(posts[0]).not.toHaveProperty("_count");
  });

  it("counts each post's comments", async () => {
    const alice = await createAuthor("Alice");
    const discussed = await createPost(alice.id, {
      title: "Discussed",
      content: "A",
    });
    await createPost(alice.id, { title: "Quiet", content: "B" });
    await db.comment.createMany({
      data: ["First", "Second", "Third"].map((content) => ({
        content,
        postId: discussed.id,
        authorId: alice.id,
      })),
    });

    const { posts } = await listPosts({ limit: 10 });

    expect(
      posts.map(({ title, likeCount, commentCount }) => [
        title,
        likeCount,
        commentCount,
      ]),
    ).toEqual([
      ["Quiet", 0, 0],
      ["Discussed", 0, 3],
    ]);
  });
});

describe("createPost", () => {
  it("gives posts with the same title different slugs", async () => {
    const author = await createAuthor();

    const first = await createPost(author.id, { title: "Hi", content: "A" });
    const second = await createPost(author.id, { title: "Hi", content: "B" });

    expect(first.slug).not.toBe(second.slug);
  });
});

describe("deleting a user", () => {
  it("deletes their posts too", async () => {
    const author = await createAuthor();
    await createPost(author.id, { title: "Hello", content: "Body" });

    await db.user.delete({ where: { id: author.id } });

    expect(await db.post.count()).toBe(0);
  });
});
