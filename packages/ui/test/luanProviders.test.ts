import { describe, expect, it } from "vitest";
import {
  shouldHideLuanSessionForkAction,
  supportsLuanSessionFork,
} from "../src/lib/luanProviders.js";

describe("supportsLuanSessionFork", () => {
  it("所有 provider 都开放 session fork 入口", () => {
    expect(supportsLuanSessionFork("glm")).toBe(true);
    expect(supportsLuanSessionFork("claude")).toBe(true);
    expect(supportsLuanSessionFork("codex")).toBe(true);
    expect(supportsLuanSessionFork("gemini")).toBe(true);
    expect(supportsLuanSessionFork("opencode")).toBe(true);
  });
});

describe("shouldHideLuanSessionForkAction", () => {
  it("所有 provider 都不再隐藏 fork UI 入口", () => {
    expect(shouldHideLuanSessionForkAction("glm")).toBe(false);
    expect(shouldHideLuanSessionForkAction("claude")).toBe(false);
    expect(shouldHideLuanSessionForkAction("codex")).toBe(false);
    expect(shouldHideLuanSessionForkAction("gemini")).toBe(false);
    expect(shouldHideLuanSessionForkAction("opencode")).toBe(false);
  });
});
