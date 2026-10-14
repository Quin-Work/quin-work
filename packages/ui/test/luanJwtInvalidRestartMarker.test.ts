import { describe, expect, it } from "vitest";
import {
  consumeLuanJwtInvalidRestartMarker,
  markLuanJwtInvalidRestart,
} from "../src/root/luanJwtInvalidRestartMarker.js";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    removeItem: (key: string) => values.delete(key),
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

describe("luan JWT invalid restart marker", () => {
  it("is consumed exactly once after relaunch", () => {
    const storage = createStorage();
    markLuanJwtInvalidRestart(storage);

    expect(consumeLuanJwtInvalidRestartMarker(storage)).toBe(true);
    expect(consumeLuanJwtInvalidRestartMarker(storage)).toBe(false);
  });
});
