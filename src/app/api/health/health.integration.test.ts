import { expect, it, vi } from "vitest";
import { GET } from "./route";

// connection() only works inside a real Next.js request. Everything else,
// including the database query, runs for real.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

it("reports ok when the database is reachable", async () => {
  const response = await GET();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
