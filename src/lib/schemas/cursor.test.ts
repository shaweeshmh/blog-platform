import { describe, expect, it } from "vitest";
import { cursorSchema, encodeCursor } from "./cursor";

describe("cursors", () => {
  it("reads back the date and id they were made from", () => {
    const row = { createdAt: new Date("2026-12-13T09:30:15.123Z"), id: "cm1" };

    expect(cursorSchema.parse(encodeCursor(row))).toEqual(row);
  });

  it("keeps an id that has an underscore in it", () => {
    const row = { createdAt: new Date("2026-12-13T09:30:00Z"), id: "post_1" };

    expect(cursorSchema.parse(encodeCursor(row))).toEqual(row);
  });

  it.each([
    "missing",
    "post_1",
    "2026-12-13T09:30:00.000Z",
    "2026-12-13T09:30:00.000Z_",
    "2026-13-45T09:30:00.000Z_cm1",
    "2026-12-13_cm1",
  ])("rejects %s", (cursor) => {
    const result = cursorSchema.safeParse(cursor);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Invalid cursor");
  });
});
