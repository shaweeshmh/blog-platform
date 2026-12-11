import { describe, expect, it } from "vitest";
import { alice, apiError, mockFetch } from "@test/fixtures";
import { makeStore } from "@/store/store";
import {
  fetchCurrentUser,
  login,
  logout,
  register,
  selectCurrentUser,
  selectSessionLoaded,
} from "./auth-slice";

const credentials = { email: alice.email, password: "correct horse" };

describe("fetchCurrentUser", () => {
  it("stores the signed-in user", async () => {
    mockFetch(Response.json({ user: alice }));
    const store = makeStore();

    await store.dispatch(fetchCurrentUser());

    expect(selectCurrentUser(store.getState())).toEqual(alice);
    expect(selectSessionLoaded(store.getState())).toBe(true);
  });

  it("treats a failed check as signed out", async () => {
    mockFetch(new TypeError("Failed to fetch"));
    const store = makeStore();

    await store.dispatch(fetchCurrentUser());

    expect(selectCurrentUser(store.getState())).toBeNull();
    expect(selectSessionLoaded(store.getState())).toBe(true);
  });

  it("sends only one request when dispatched twice", async () => {
    const fetchMock = mockFetch(Response.json({ user: alice }));
    const store = makeStore();

    await Promise.all([
      store.dispatch(fetchCurrentUser()),
      store.dispatch(fetchCurrentUser()),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("doesn't overwrite a login that finished first", async () => {
    let answerSessionCheck!: (response: Response) => void;
    const fetchMock = mockFetch();
    fetchMock
      .mockImplementationOnce(
        () => new Promise((resolve) => (answerSessionCheck = resolve)),
      )
      .mockResolvedValueOnce(Response.json({ user: alice }));
    const store = makeStore();

    const sessionCheck = store.dispatch(fetchCurrentUser());
    await store.dispatch(login(credentials));
    answerSessionCheck(Response.json({ user: null }));
    await sessionCheck;

    expect(selectCurrentUser(store.getState())).toEqual(alice);
  });
});

describe("login, register and logout", () => {
  it.each([
    ["login", () => login(credentials)],
    ["register", () => register({ ...credentials, name: alice.name })],
  ])("%s stores the user", async (_name, action) => {
    mockFetch(Response.json({ user: alice }));
    const store = makeStore();

    await store.dispatch(action());

    expect(selectCurrentUser(store.getState())).toEqual(alice);
  });

  it("a failed login leaves the user signed out and reports why", async () => {
    mockFetch(apiError(401, "UNAUTHORIZED", "Invalid email or password"));
    const store = makeStore();

    const result = store.dispatch(login(credentials)).unwrap();

    await expect(result).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Invalid email or password",
    });
    expect(selectCurrentUser(store.getState())).toBeNull();
  });

  it("logout clears the user", async () => {
    mockFetch(new Response(null, { status: 204 }));
    const store = makeStore({ auth: { user: alice, session: "loaded" } });

    await store.dispatch(logout());

    expect(selectCurrentUser(store.getState())).toBeNull();
  });
});
