import { describe, expect, it } from "vitest";
import { createSession } from "@/server/auth/session";
import { db } from "@/server/db";
import { get } from "@test/requests";
import { withErrorHandling } from "./handler";
import { withAuth } from "./with-auth";

const whoAmI = withErrorHandling(
  withAuth(async (_request, { user }) => Response.json({ id: user.id })),
);

async function signedInCookie() {
  const user = await db.user.create({
    data: { name: "Alice", email: "alice@example.com", passwordHash: "x" },
  });
  const { token } = await createSession(user.id);
  return { user, cookie: `session=${token}` };
}

describe("withAuth", () => {
  it("rejects a request with no session", async () => {
    const response = await whoAmI(get("/api/test"), {});

    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHORIZED");
  });

  it("rejects a session token that doesn't exist", async () => {
    const response = await whoAmI(
      get("/api/test", { cookie: "session=forged" }),
      {},
    );

    expect(response.status).toBe(401);
  });

  it("passes the signed-in user to the handler", async () => {
    const { user, cookie } = await signedInCookie();

    const response = await whoAmI(get("/api/test", { cookie }), {});

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: user.id });
  });

  it("keeps the route's own context, such as URL params", async () => {
    const { cookie } = await signedInCookie();
    const route = withErrorHandling(
      withAuth<{ params: Promise<{ id: string }> }>(
        async (_request, { params, user }) =>
          Response.json({ postId: (await params).id, userName: user.name }),
      ),
    );

    const response = await route(get("/api/posts/42", { cookie }), {
      params: Promise.resolve({ id: "42" }),
    });

    expect(await response.json()).toEqual({ postId: "42", userName: "Alice" });
  });
});
