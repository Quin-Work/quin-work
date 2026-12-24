/**
 * 「从应用导入」的会话归属决策单测。
 *
 * 这里锁的是**归属的真实性**：UI 上"能挂回各自的原项目"的条数，必须与落库时真正匹配上的
 * 条数同源。曾经拿"来源端记了 cwd"当命中，于是 UI 说"都能挂回各自的原项目"，
 * 实际那些路径一个都没匹配上、全部落进用户选的默认项目。
 */
import { describe, expect, it, vi } from "vitest";
import type { ExternalImportedSessionCandidate } from "@quin/shared";
import {
  ensureSessionWorkspaceProjects,
  normalizeWorkspacePath,
  resolveSessionImportTargets,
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
  it("来源记了工作目录的会话都算可归入原项目；根本没记 cwd 的才算未匹配", () => {
    const summary = summarizeSessions([
      candidate({ sessionId: "matched", workspacePath: "D:/open-proj" }),
      // 来源记了 cwd，但 Quin 里还没登记项目——导入时会自动按该目录登记项目并归入。
      candidate({ sessionId: "new-project", workspacePath: "D:\\other-proj" }),
      // 来源根本没记 cwd。
      candidate({ sessionId: "no-cwd" }),
      candidate({ sessionId: "blank-cwd", workspacePath: "   " }),
      // 空壳会话不算可导入。
      candidate({ sessionId: "empty", workspacePath: "D:\\open-proj", messageCount: 0 }),
    ]);

    expect(summary).toEqual({ total: 4, matched: 2 });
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

  it("来源工作目录未登记时导入前幂等登记为项目，并返回规范 root 作为目标", async () => {
    const saveProject = vi.fn(async (input: { roots?: string[] }) => ({
      id: "p1",
      roots: (input.roots ?? []).map((rootPath) => ({ rootPath })),
    }));
    const targets = await resolveSessionImportTargets({
      candidates: [
        candidate({ sessionId: "snow-1", workspacePath: "C:\\Users\\me\\Desktop\\snow-shot" }),
        candidate({ sessionId: "snow-2", workspacePath: "c:/users/me/desktop/snow-shot/" }),
        candidate({ sessionId: "known", workspacePath: "D:\\open-proj" }),
        candidate({ sessionId: "no-cwd" }),
      ],
      workspaceIndex: indexOf("D:\\open-proj"),
      unmatchedTarget: "D:\\fallback-proj",
      projectService: { saveProject } as never,
    });
    expect(saveProject).toHaveBeenCalledTimes(2);
    expect(saveProject).toHaveBeenCalledWith({
      roots: ["C:\\Users\\me\\Desktop\\snow-shot"],
      reuseExistingRoot: true,
    });
    // 已打开工作区（d:/open-proj/）也幂等登记：tab 不等于已保存项目，不补登记会话就没有 project_id。
    expect(saveProject).toHaveBeenCalledWith({
      roots: ["D:\\open-proj"],
      reuseExistingRoot: true,
    });
    expect(targets).toEqual([
      { sessionId: "snow-1", workspacePath: "C:\\Users\\me\\Desktop\\snow-shot" },
      { sessionId: "snow-2", workspacePath: "C:\\Users\\me\\Desktop\\snow-shot" },
      { sessionId: "known", workspacePath: "D:\\open-proj" },
      { sessionId: "no-cwd", workspacePath: "D:\\fallback-proj" },
    ]);
  });

  it("登记项目失败时保持未匹配并回落到目标工作区", async () => {
    const saveProject = vi.fn(async () => {
      throw new Error("project.directory-required");
    });
    const targets = await resolveSessionImportTargets({
      candidates: [candidate({ sessionId: "gone", workspacePath: "D:\\gone-proj" })],
      workspaceIndex: new Map(),
      unmatchedTarget: "D:\\fallback-proj",
      projectService: { saveProject } as never,
    });
    expect(saveProject).toHaveBeenCalledWith({
      roots: ["D:\\gone-proj"],
      reuseExistingRoot: true,
    });
    expect(targets).toEqual([{ sessionId: "gone", workspacePath: "D:\\fallback-proj" }]);
  });

  it("ensureSessionWorkspaceProjects 不修改入参索引，也没有项目服务时原样返回", async () => {
    const original = indexOf("D:\\open-proj");
    const unchanged = await ensureSessionWorkspaceProjects({
      candidates: [candidate({ workspacePath: "D:\\new-proj" })],
      workspaceIndex: original,
      projectService: null,
    });
    expect([...unchanged.entries()]).toEqual([...original.entries()]);

    const saveProject = vi.fn(async () => ({
      id: "p1",
      roots: [{ rootPath: "D:\\new-proj" }],
    }));
    const index = await ensureSessionWorkspaceProjects({
      candidates: [candidate({ workspacePath: "D:\\new-proj" })],
      workspaceIndex: original,
      projectService: { saveProject } as never,
    });
    expect(saveProject).toHaveBeenCalledWith({ roots: ["D:\\new-proj"], reuseExistingRoot: true });
    expect(index.get(normalizeWorkspacePath("D:\\new-proj"))).toBe("D:\\new-proj");
    expect(original.has(normalizeWorkspacePath("D:\\new-proj"))).toBe(false);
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
