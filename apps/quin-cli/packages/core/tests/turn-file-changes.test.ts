import { describe, expect, it } from "vitest";
import type { DiffHunk } from "@quin/contracts";
import {
  buildTurnFileChangeSummary,
  recordTurnFileChange,
} from "../src/runtime/helpers/turn-file-changes.js";
import type { RuntimeTurnFileChangeMap } from "../src/runtime/types.js";

const PATCH: DiffHunk[] = [
  { oldStart: 1, oldLines: 2, newStart: 1, newLines: 3, lines: ["-a", "+b", "+c"] },
];

describe("turn file changes", () => {
  it("按消息分组，同路径不同消息不互相覆盖", () => {
    const changes: RuntimeTurnFileChangeMap = new Map();
    recordTurnFileChange(changes, {
      afterContent: "b",
      beforeContent: "a",
      messageId: "m1",
      path: "/w/a.ts",
      structuredPatch: PATCH,
      toolName: "Edit",
    });
    recordTurnFileChange(changes, {
      afterContent: "c",
      beforeContent: "b",
      messageId: "m2",
      path: "/w/a.ts",
      structuredPatch: PATCH,
      toolName: "Edit",
    });

    expect(buildTurnFileChangeSummary(changes, "m1")?.items).toHaveLength(1);
    expect(buildTurnFileChangeSummary(changes, "m2")?.items).toHaveLength(1);
    expect(buildTurnFileChangeSummary(changes, "m3")?.items).toHaveLength(0);
  });

  it("同一消息多次写入合并计数并累加版本", () => {
    const changes: RuntimeTurnFileChangeMap = new Map();
    for (const after of ["b", "c"]) {
      recordTurnFileChange(changes, {
        afterContent: after,
        beforeContent: "a",
        messageId: "m1",
        path: "/w/a.ts",
        structuredPatch: PATCH,
        toolName: "Edit",
      });
    }

    const summary = buildTurnFileChangeSummary(changes, "m1");
    expect(summary?.items[0]?.writeCount).toBe(2);
    // version 是该消息所有写入次数之和，回退按版本拒绝过期证明。
    expect(summary?.version).toBe(2);
    expect(summary?.items[0]?.toolNames).toEqual(["Edit"]);
  });

  it("外部写入夹在两次工具修改之间时标记 discontinuous 并回落到 patch 统计", () => {
    const changes: RuntimeTurnFileChangeMap = new Map();
    recordTurnFileChange(changes, {
      afterContent: "after-1",
      beforeContent: "a",
      messageId: "m1",
      path: "/w/a.ts",
      structuredPatch: PATCH,
      toolName: "Edit",
    });
    recordTurnFileChange(changes, {
      // beforeContent 不再等于上一笔的 afterContent：中间有外部写入。
      afterContent: "after-2",
      beforeContent: "external",
      messageId: "m1",
      path: "/w/a.ts",
      structuredPatch: PATCH,
      toolName: "Edit",
    });

    const summary = buildTurnFileChangeSummary(changes, "m1");
    expect(summary?.discontinuous).toBe(true);
    expect(summary?.items[0]?.discontinuous).toBe(true);
    // 跨外部内容不能算净 diff，只能用两笔 patch 的原始行数。
    expect(summary?.additions).toBe(4);
    expect(summary?.deletions).toBe(2);
  });

  it("删除（afterContent 为 null）不会被上一次内容吞掉", () => {
    const changes: RuntimeTurnFileChangeMap = new Map();
    recordTurnFileChange(changes, {
      afterContent: "content",
      beforeContent: "a",
      messageId: "m1",
      path: "/w/a.ts",
      structuredPatch: PATCH,
      toolName: "Edit",
    });
    recordTurnFileChange(changes, {
      afterContent: null,
      beforeContent: "content",
      messageId: "m1",
      path: "/w/a.ts",
      structuredPatch: [],
      toolName: "Bash",
    });

    expect(buildTurnFileChangeSummary(changes, "m1")?.files).toBe(1);
  });
});
