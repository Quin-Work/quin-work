import { describe, expect, it } from "vitest";

import {
  buildCompactTaskStatusEntries,
  canReadBackgroundOutputFile,
} from "../src/runtime/helpers/compact-task-status.js";
import type { RuntimeTaskSnapshot } from "../src/runtime-task/registry.js";

const NOW = new Date(1_000_000);

function task(overrides: Partial<RuntimeTaskSnapshot>): RuntimeTaskSnapshot {
  return {
    agentId: "agent-1",
    agentType: "general",
    description: "在后台跑测试",
    startedAt: new Date(900_000),
    status: "running",
    taskId: "task-1",
    type: "local_agent",
    ...overrides,
  };
}

describe("compaction 后补回后台任务状态", () => {
  it("运行中的后台 agent 提示不要重复派发，并给出 SendMessage 追问路径", () => {
    const entries = buildCompactTaskStatusEntries({
      canContinueAgent: true,
      canReadOutputFile: true,
      branchGeneration: 1,
      now: NOW,
      tasks: [task({ branchGeneration: 1 })],
    });

    expect(entries).toHaveLength(1);
    expect(entries[0]?.metadata).toMatchObject({ source: "task_status" });
    expect(entries[0]?.content).toContain('Background agent "在后台跑测试" (task-1) is still running.');
    expect(entries[0]?.content).toContain("Do NOT spawn a duplicate");
    expect(entries[0]?.content).toContain("SendMessage");
  });

  it("刚结束的 agent 仍补回，超过窗口后不再补回", () => {
    const completed = task({ completedAt: new Date(NOW.getTime() - 5_000), status: "completed" });
    const stale = task({
      completedAt: new Date(NOW.getTime() - 31_000),
      status: "completed",
      taskId: "task-2",
    });

    const fresh = buildCompactTaskStatusEntries({
      canContinueAgent: false,
      canReadOutputFile: false,
      branchGeneration: 1,
      now: NOW,
      tasks: [completed],
    });
    expect(fresh[0]?.content).toContain("(status: completed)");
    expect(fresh[0]?.content).not.toContain("SendMessage");

    expect(
      buildCompactTaskStatusEntries({
        canContinueAgent: false,
        canReadOutputFile: false,
        branchGeneration: 1,
        now: NOW,
        tasks: [stale],
      }),
    ).toEqual([]);
  });

  it("运行中的后台 shell 只在能读输出文件时给出输出路径", () => {
    const shell = task({
      isBackgrounded: true,
      taskId: "bash-1",
      type: "local_bash",
    });

    const readable = buildCompactTaskStatusEntries({
      canContinueAgent: false,
      canReadOutputFile: true,
      branchGeneration: 1,
      now: NOW,
      tasks: [{ ...shell, outputFile: "/tmp/quin-bash-out.txt" }],
    });
    expect(readable[0]?.content).toContain("Background shell bash-1");
    expect(readable[0]?.content).toContain("Do not start it again");
    expect(readable[0]?.content).toContain("/tmp/quin-bash-out.txt");

    // 没有 Read / Bash 工具时不给路径：模型读不到，写了也只是噪音。
    const unreadable = buildCompactTaskStatusEntries({
      canContinueAgent: false,
      canReadOutputFile: canReadBackgroundOutputFile(["TaskOutput"]),
      branchGeneration: 1,
      now: NOW,
      tasks: [{ ...shell, outputFile: "/tmp/quin-bash-out.txt" }],
    });
    expect(unreadable[0]?.content).not.toContain("/tmp/quin-bash-out.txt");
  });

  it("其它分支代际的任务不补回", () => {
    expect(
      buildCompactTaskStatusEntries({
        canContinueAgent: true,
        canReadOutputFile: true,
        branchGeneration: 2,
        now: NOW,
        tasks: [task({ branchGeneration: 1 })],
      }),
    ).toEqual([]);
  });

  it("Read 或 Bash 任一存在即可读输出文件", () => {
    expect(canReadBackgroundOutputFile(["Read"])).toBe(true);
    expect(canReadBackgroundOutputFile(["Bash"])).toBe(true);
    expect(canReadBackgroundOutputFile(["Grep", "Glob"])).toBe(false);
    expect(canReadBackgroundOutputFile(undefined)).toBe(false);
  });
});
