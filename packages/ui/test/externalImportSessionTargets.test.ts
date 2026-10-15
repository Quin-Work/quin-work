/**
 * 「从应用导入」的会话归属决策单测。
 *
 * 这里锁的是**归属的真实性**：UI 上"能挂回各自的原项目"的条数，必须与落库时真正匹配上的
 * 条数同源。曾经拿"来源端记了 cwd"当命中，于是 UI 说"都能挂回各自的原项目"，
 * 实际那些路径一个都没匹配上、全部落进用户选的默认项目。
 */
import { describe, expect, it } from "vitest";
import type { ExternalImportedSessionCandidate } from "@quin/shared";
import {
  normalizeWorkspacePath,
  resolveTargetWorkspacePath,
  summarizeSessions,
} from "@/settings/externalImportSessionTargets.js";

function candidate(
  overrides: Partial<ExternalImportedSessionCandidate> = {},
): ExternalImportedSessionCandidate {
  return {
    sourceId: "claude-code",
    sessionId: "session-a",
    sourcePath: "/origin/a.jsonl",
    createdAt: 0,
    updatedAt: 0,
    messageCount: 2,
    ...overrides,
  };
}

function indexOf(...paths: string[]): Map<string, string> {
  return new Map(paths.map((path) => [normalizeWorkspacePath(path), path]));
}

describe("外部来源会话的工作区归属", () => {
  it("只有原路径命中已打开的项目才算「挂回原项目」", () => {
    const summary = summarizeSessions(
      [
        candidate({ sessionId: "matched", workspacePath: "D:/open-proj" }),
        // 来源记了 cwd，但那个目录不在当前打开的项目里——它会落到用户选的目标项目。
        candidate({ sessionId: "unmatched", workspacePath: "D:\\other-proj" }),
        // 来源根本没记 cwd。
        candidate({ sessionId: "no-cwd" }),
        // 空壳会话不算可导入。
        candidate({ sessionId: "empty", workspacePath: "D:\\open-proj", messageCount: 0 }),
      ],
      indexOf("D:\\open-proj"),
    );

    expect(summary).toEqual({ total: 3, matched: 1 });
  });

  it("命中时用索引里的规范路径，而不是来源日志里的原串", () => {
    expect(
      resolveTargetWorkspacePath({
        candidate: candidate({ workspacePath: "d:/open-proj/" }),
        workspaceIndex: indexOf("D:\\open-proj"),
        unmatchedTarget: "D:\\fallback-proj",
      }),
    ).toBe("D:\\open-proj");
  });

  it("没命中就落到用户指定的目标工作区；一个都没有则如实返回 null", () => {
    const workspaceIndex = indexOf("D:\\open-proj");

    expect(
      resolveTargetWorkspacePath({
        candidate: candidate({ workspacePath: "D:\\other-proj" }),
        workspaceIndex,
        unmatchedTarget: "D:\\fallback-proj",
      }),
    ).toBe("D:\\fallback-proj");

    expect(
      resolveTargetWorkspacePath({
        candidate: candidate(),
        workspaceIndex,
        unmatchedTarget: "",
      }),
    ).toBeNull();
  });
});
