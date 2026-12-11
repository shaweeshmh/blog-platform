import { describe, expect, it, vi } from "vitest";
import { notifyPostChange, onPostChange } from "./events";

const change = { type: "created", slug: "hello-1234abcd" } as const;

describe("post change events", () => {
  it("tells every listener about a change", () => {
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = onPostChange(first);
    const stopSecond = onPostChange(second);

    notifyPostChange(change);

    expect(first).toHaveBeenCalledWith(change);
    expect(second).toHaveBeenCalledWith(change);
    stopFirst();
    stopSecond();
  });

  it("stops calling a listener once it unsubscribes", () => {
    const listener = vi.fn();
    const stop = onPostChange(listener);

    stop();
    notifyPostChange(change);

    expect(listener).not.toHaveBeenCalled();
  });

  it("keeps going when one listener fails", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const stopBroken = onPostChange(() => {
      throw new Error("cache is down");
    });
    const healthy = vi.fn();
    const stopHealthy = onPostChange(healthy);

    expect(() => notifyPostChange(change)).not.toThrow();
    expect(healthy).toHaveBeenCalledWith(change);
    expect(error).toHaveBeenCalled();
    stopBroken();
    stopHealthy();
  });
});
