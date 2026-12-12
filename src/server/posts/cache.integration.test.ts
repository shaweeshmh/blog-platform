import { cacheTag, revalidateTag } from "next/cache";
import { describe, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import {
  getLatestPosts,
  getPostComments,
  getPublishedPost,
  invalidatePostCache,
} from "./cache";
import { createPost } from "./service";

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));

async function createAuthor() {
  return db.user.create({
    data: { name: "Alice", email: "alice@example.com", passwordHash: "x" },
  });
}

describe("getLatestPosts", () => {
  it("returns the first page and tags it so a post change can clear it", async () => {
    const author = await createAuthor();
    for (let i = 1; i <= 11; i++) {
      await createPost(author.id, {
        category: "tech",
        title: `Post ${i}`,
        content: "Body",
      });
    }

    const { posts, nextCursor } = await getLatestPosts();

    expect(posts).toHaveLength(10);
    expect(nextCursor).not.toBeNull();
    expect(cacheTag).toHaveBeenCalledWith("posts");
  });
});

describe("getLatestPosts for a category", () => {
  it("lists only that category, under the same tag as the full list", async () => {
    const author = await createAuthor();
    await createPost(author.id, {
      title: "Coffee",
      content: "Body",
      category: "food",
    });
    await createPost(author.id, {
      title: "Code",
      content: "Body",
      category: "tech",
    });

    const { posts } = await getLatestPosts("food");

    expect(posts.map((post) => post.title)).toEqual(["Coffee"]);
    expect(cacheTag).toHaveBeenCalledWith("posts");
  });
});

describe("getPublishedPost", () => {
  it("finds a post by its slug and tags it with that slug", async () => {
    const author = await createAuthor();
    const created = await createPost(author.id, {
      category: "tech",
      title: "Hello",
      content: "Body",
    });

    const post = await getPublishedPost(created.slug);

    expect(post).toMatchObject({ id: created.id, content: "Body" });
    expect(cacheTag).toHaveBeenCalledWith(`post:${created.slug}`);
  });

  it("returns null for a slug that doesn't exist", async () => {
    expect(await getPublishedPost("missing")).toBeNull();
  });
});

describe("getPostComments", () => {
  it("returns the first page of a post's comments, tagged with the post's id", async () => {
    const author = await createAuthor();
    const post = await createPost(author.id, {
      category: "tech",
      title: "Hello",
      content: "Body",
    });
    await db.comment.createMany({
      data: Array.from({ length: 21 }, (_, i) => ({
        content: `Comment ${i + 1}`,
        postId: post.id,
        authorId: author.id,
      })),
    });

    const { comments, nextCursor, total } = await getPostComments(post.id);

    expect(comments).toHaveLength(20);
    expect(nextCursor).not.toBeNull();
    expect(total).toBe(21);
    expect(cacheTag).toHaveBeenCalledWith(`comments:${post.id}`);
  });
});

describe("invalidatePostCache", () => {
  it("only marks the list as out of date when likes change", () => {
    invalidatePostCache({ type: "liked", postId: "post_1" });

    expect(revalidateTag).toHaveBeenCalledTimes(1);
    expect(revalidateTag).toHaveBeenCalledWith("posts", "max");
  });

  it("clears that post's comments right away and refreshes the list's counts in the background", () => {
    invalidatePostCache({ type: "comment-deleted", postId: "post_1" });

    expect(revalidateTag).toHaveBeenCalledTimes(2);
    expect(revalidateTag).toHaveBeenCalledWith("comments:post_1", {
      expire: 0,
    });
    expect(revalidateTag).toHaveBeenCalledWith("posts", "max");
  });

  it("clears the list and the changed post right away", () => {
    invalidatePostCache({ type: "updated", slug: "hello-1234abcd" });

    expect(revalidateTag).toHaveBeenCalledWith("posts", { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith("post:hello-1234abcd", {
      expire: 0,
    });
  });
});
