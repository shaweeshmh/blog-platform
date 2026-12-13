import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { get, post, sessionCookie } from "@test/requests";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";
import { GET as me } from "./me/route";
import { POST as register } from "./register/route";

const alice = {
  name: "Alice",
  email: "alice@example.com",
  password: "correct horse",
};

async function signUp() {
  const response = await register(post("/api/auth/register", alice), {});
  return { response, cookie: sessionCookie(response) };
}

async function currentUser(cookie?: string) {
  const response = await me(get("/api/auth/me", { cookie }), {});
  return (await response.json()).user;
}

describe("POST /api/auth/register", () => {
  it("creates the account and signs the user in", async () => {
    const { response, cookie } = await signUp();

    expect(response.status).toBe(201);
    const { user } = await response.json();
    expect(user).toMatchObject({ name: "Alice", email: "alice@example.com" });
    expect(user).not.toHaveProperty("passwordHash");
    expect(await currentUser(cookie)).toMatchObject({ id: user.id });
  });

  it("sets the session cookie so page scripts and other sites can't use it", async () => {
    const { response } = await signUp();

    const header = response.headers.get("set-cookie");
    expect(header).toMatch(/HttpOnly/i);
    expect(header).toMatch(/SameSite=lax/i);
    expect(header).toMatch(/Path=\//);
  });

  it("marks the cookie Secure only when the site is served over HTTPS", async () => {
    const overHttps = await register(
      new NextRequest("https://blog.example/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(alice),
      }),
      {},
    );
    // The Docker setup serves plain HTTP, where a Secure cookie can be dropped.
    const overHttp = await login(post("/api/auth/login", alice), {});

    expect(overHttps.headers.get("set-cookie")).toMatch(/; Secure/i);
    expect(overHttp.headers.get("set-cookie")).not.toMatch(/Secure/i);
  });

  it("returns 409 when the email is taken", async () => {
    await signUp();

    const response = await register(post("/api/auth/register", alice), {});

    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toBe(
      "An account with this email already exists",
    );
  });

  it("returns 400 with an error for each invalid field", async () => {
    const response = await register(
      post("/api/auth/register", {
        name: "",
        email: "nope",
        password: "short",
      }),
      {},
    );

    expect(response.status).toBe(400);
    const { error } = await response.json();
    expect(Object.keys(error.fields).sort()).toEqual([
      "email",
      "name",
      "password",
    ]);
  });

  it("returns 400 when the password is easy to guess", async () => {
    const response = await register(
      post("/api/auth/register", { ...alice, password: "password123" }),
      {},
    );

    expect(response.status).toBe(400);
    expect((await response.json()).error.fields).toEqual({
      password: ["This is a commonly used password. Add another word or two."],
    });
    expect(await db.user.count()).toBe(0);
  });

  it("returns 415 when the body isn't sent as JSON", async () => {
    const request = new NextRequest("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify(alice),
    });

    const response = await register(request, {});

    expect(response.status).toBe(415);
    expect(await db.user.count()).toBe(0);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await signUp();
  });

  it("signs in with the right password", async () => {
    const response = await login(
      post("/api/auth/login", {
        email: alice.email,
        password: alice.password,
      }),
      {},
    );

    expect(response.status).toBe(200);
    expect(await currentUser(sessionCookie(response))).toMatchObject({
      email: alice.email,
    });
  });

  it("accepts the email in any case and with spaces around it", async () => {
    const response = await login(
      post("/api/auth/login", {
        email: "  ALICE@example.com ",
        password: alice.password,
      }),
      {},
    );

    expect(response.status).toBe(200);
  });

  it.each([
    ["a wrong password", { email: alice.email, password: "wrong horse" }],
    ["an unknown email", { email: "bob@example.com", password: "whatever1" }],
  ])("returns the same 401 for %s", async (_case, credentials) => {
    const response = await login(post("/api/auth/login", credentials), {});

    expect(response.status).toBe(401);
    expect(sessionCookie(response)).toBeUndefined();
    expect((await response.json()).error.message).toBe(
      "Invalid email or password",
    );
  });
});

describe("GET /api/auth/me", () => {
  it("returns null when nobody is signed in", async () => {
    expect(await currentUser()).toBeNull();
  });

  it("returns null for a forged cookie", async () => {
    expect(await currentUser("session=forged")).toBeNull();
  });
});

describe("POST /api/auth/logout", () => {
  it("ends the session and clears the cookie", async () => {
    const { cookie } = await signUp();

    const response = await logout(
      post("/api/auth/logout", undefined, { cookie }),
      {},
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toMatch(/Max-Age=0/i);
    expect(await currentUser(cookie)).toBeNull();
  });

  it("leaves the user's other devices signed in", async () => {
    const { cookie: laptop } = await signUp();
    const phone = sessionCookie(
      await login(
        post("/api/auth/login", {
          email: alice.email,
          password: alice.password,
        }),
        {},
      ),
    );

    await logout(post("/api/auth/logout", undefined, { cookie: laptop }), {});

    expect(await currentUser(laptop)).toBeNull();
    expect(await currentUser(phone)).toMatchObject({ email: alice.email });
  });

  it("succeeds even when nobody is signed in", async () => {
    const response = await logout(post("/api/auth/logout"), {});

    expect(response.status).toBe(204);
  });
});
