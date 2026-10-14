import { describe, expect, it } from "vitest";
import {
  shouldHideQuinSessionForkAction,
  supportsQuinSessionFork,
} from "../src/lib/quinProviders.js";

describe("supportsQuinSessionFork", () => {
  it("所有 provider 都开放 session fork 入口", () => {
    expect(supportsQuinSessionFork("glm")).toBe(true);
    expect(supportsQuinSessionFork("claude")).toBe(true);
    expect(supportsQuinSessionFork("codex")).toBe(true);
    expect(supportsQuinSessionFork("gemini")).toBe(true);
    expect(supportsQuinSessionFork("opencode")).toBe(true);
  });
});

describe("shouldHideQuinSessionForkAction", () => {
  it("所有 provider 都不再隐藏 fork UI 入口", () => {
    expect(shouldHideQuinSessionForkAction("glm")).toBe(false);
    expect(shouldHideQuinSessionForkAction("claude")).toBe(false);
    expect(shouldHideQuinSessionForkAction("codex")).toBe(false);
    expect(shouldHideQuinSessionForkAction("gemini")).toBe(false);
    expect(shouldHideQuinSessionForkAction("opencode")).toBe(false);
  });
});
