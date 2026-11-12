import { describe, expect, it } from "vitest";
import { join, resolve } from "node:path";
import { getModelIoDir, getProjectMemoryRoot } from "../src/app/paths.js";

describe("getProjectMemoryRoot", () => {
  it("uses an opaque workspace identity and the canonical memory suffix", () => {
    const first = getProjectMemoryRoot(
      "/tmp/quin-cli",
      "/workspace/first",
      "  remote:ssh:host:/workspace/app  ",
    );
    const second = getProjectMemoryRoot(
      "/tmp/quin-cli",
      "/workspace/second",
      "remote:ssh:host:/workspace/app",
    );

    // 期望值按平台拼接：实现用 join/`${root}/${suffix}` 归一，Windows 上是反斜杠。
    expect(first).toBe(
      join("/tmp/quin-cli", "memories", "projects", "project-dce7d1610bbf24dd", "memory"),
    );
    expect(second).toBe(first);
  });

  it("normalizes the workspace path only when identity is absent", () => {
    const relativeRoot = getProjectMemoryRoot("/tmp/quin-cli", ".");
    const absoluteRoot = getProjectMemoryRoot("/tmp/quin-cli", resolve("."));
    const blankIdentityRoot = getProjectMemoryRoot("/tmp/quin-cli", ".", "   ");

    expect(relativeRoot).toBe(absoluteRoot);
    expect(blankIdentityRoot).toBe(absoluteRoot);
    expect(relativeRoot).toMatch(/[\\/]memories[\\/]projects[\\/].+[\\/]memory$/);
  });
});

describe("getModelIoDir", () => {
  it("derives debug and rollout from the configured CLI storage root", () => {
    expect(getModelIoDir("/custom/storage/cli", true)).toBe(
      join("/custom/storage/cli", "debug"),
    );
    expect(getModelIoDir("/custom/storage/cli", false)).toBe(
      join("/custom/storage/cli", "rollout"),
    );
  });
});
