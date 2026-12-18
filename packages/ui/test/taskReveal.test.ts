import { describe, expect, it } from "vitest";
import { matchesRevealTask } from "@/project-sidebar/task-reveal.js";

describe("task-reveal", () => {
  const target = { taskId: "task-1", workspacePath: "/workspace/project" };

  it("同一工作区与任务 ID 才匹配", () => {
    expect(matchesRevealTask({ taskId: "task-1", workspacePath: "/workspace/project" }, target)).toBe(
      true,
    );
    expect(matchesRevealTask({ taskId: "task-2", workspacePath: "/workspace/project" }, target)).toBe(
      false,
    );
    expect(matchesRevealTask({ taskId: "task-1", workspacePath: "/workspace/other" }, target)).toBe(
      false,
    );
  });

  it("远程工作区按 identity 而不是路径比较", () => {
    const remoteTarget = {
      taskId: "task-1",
      workspacePath: "/workspace/project",
      workspaceIdentity: "device:/workspace/project",
    };

    // 有 identity 时工作区键就是 identity，路径本身不参与比较。
    expect(
      matchesRevealTask(
        {
          taskId: "task-1",
          workspacePath: "/workspace/project/",
          workspaceIdentity: "device:/workspace/project",
        },
        remoteTarget,
      ),
    ).toBe(true);
    // 缺 identity 的裸路径与会话所在设备不同，不能把别的设备上的同路径当成目标。
    expect(matchesRevealTask({ taskId: "task-1", workspacePath: "/workspace/project" }, remoteTarget)).toBe(
      false,
    );
  });
});
