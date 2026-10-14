import { describe, expect, it } from "vitest";
import {
  consumeQuinJwtInvalidRestartMarker,
  markQuinJwtInvalidRestart,
} from "../src/root/quinJwtInvalidRestartMarker.js";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    removeItem: (key: string) => values.delete(key),
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

describe("quin JWT invalid restart marker", () => {
  it("is consumed exactly once after relaunch", () => {
    const storage = createStorage();
    markQuinJwtInvalidRestart(storage);

    expect(consumeQuinJwtInvalidRestartMarker(storage)).toBe(true);
    expect(consumeQuinJwtInvalidRestartMarker(storage)).toBe(false);
  });
});
