import { afterEach, describe, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { createPost } from "@/server/posts/service";
import { generateMetadata, generateStaticParams } from "./page";

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));

async function publishPosts(...titles: string[]) {
  const author = await db.user.create({
    data: { name: "Alice", email: "alice@example.com", passwordHash: "x" },
  });
  const posts = [];
  for (const title of titles) {
    posts.push(
      await createPost(author.id, { title, content: "Body", category: "tech" }),
    );
  }
  return posts;
}

describe("generateStaticParams", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("builds the newest posts with the site", async () => {
    const posts = await publishPosts("First", "Second");

    const params = await generateStaticParams();

    expect(params).toHaveLength(2);
    expect(params).toEqual(
      expect.arrayContaining(posts.map((post) => ({ slug: post.slug }))),
    );
  });

  it("gives Next a placeholder when there are no posts yet", async () => {
    expect(await generateStaticParams()).toEqual([{ slug: "_" }]);
  });

  it("doesn't read the database when building the Docker image", async () => {
    vi.stubEnv("SELF_HOSTED", "1");
    await publishPosts("First");

    expect(await generateStaticParams()).toEqual([{ slug: "_" }]);
  });

  it("shows the placeholder as a post that doesn't exist", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "_" }),
      searchParams: Promise.resolve({}),
    });

    expect(metadata).toEqual({ title: "Post not found" });
  });
});
