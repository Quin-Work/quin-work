import assert from "node:assert/strict";
import test from "node:test";
import type { QuinSessionInfo } from "@quin/shared";
import { isAuxiliarySessionKind, isReadonlyAgentSessionKind } from "@quin/shared";
import { repairSubagentTaskIndex } from "../src/agent-runtime/repairSubagentTaskIndex.js";

/**
 * 子任务索引修复的辅助会话判定。
 *
 * 旧实现只认 `subagent_child`，导致工作流子会话与侧边对话留在主列表里；
 * 但 `fork` / `workflow_parent` 是独立任务，绝不能因为带 parentSessionId 就被软删。
 */

const target = { workspacePath: "/workspace/project" };

type RepairParams = Parameters<typeof repairSubagentTaskIndex>[0];

const makeSession = (
  sessionId: string,
  sessionKind: QuinSessionInfo["sessionKind"],
  workspacePath = target.workspacePath,
): QuinSessionInfo =>
  ({
    sessionId,
    workspace: { workspacePath, workspaceKey: workspacePath },
    sessionKind,
    title: sessionId,
    mode: "build",
    status: "idle",
    createdAt: 1,
    updatedAt: 1,
  }) as QuinSessionInfo;

/** 只记录被软删的 taskId，其余 repo 行为不参与断言。 */
const createRepo = (taskIds: readonly string[]) => {
  const deleted: string[] = [];
  const repo = {
    listTaskMetas: async () =>
      taskIds.map((taskId) => ({ taskId })) as unknown as Awaited<
        ReturnType<RepairParams["taskIndexRepo"]["listTaskMetas"]>
      >,
    updateTaskState: async (params: { taskId: string }) => {
      deleted.push(params.taskId);
      return {} as Awaited<ReturnType<RepairParams["taskIndexRepo"]["updateTaskState"]>>;
    },
  } as unknown as RepairParams["taskIndexRepo"];
  return { repo, deleted };
};

const runRepair = async (sessions: readonly QuinSessionInfo[]) => {
  const { repo, deleted } = createRepo(sessions.map((session) => session.sessionId));
  let removed = 0;
  await repairSubagentTaskIndex({
    target,
    visibleSessionIds: new Set<string>(),
    agentService: {
      listSessions: async () => [...sessions],
    } as unknown as RepairParams["agentService"],
    taskIndexRepo: repo,
    isCurrent: () => true,
    onRemoved: () => {
      removed += 1;
    },
  });
  return { deleted, removed };
};

test("四类辅助会话都被清理", async () => {
  const sessions = [
    makeSession("subagent", "subagent_child"),
    makeSession("workflow-child", "workflow_child"),
    makeSession("nested-workflow-child", "nested_workflow_child"),
    makeSession("side-chat", "selection_side_chat"),
  ];
  const { deleted, removed } = await runRepair(sessions);
  assert.deepEqual(deleted.sort(), [
    "nested-workflow-child",
    "side-chat",
    "subagent",
    "workflow-child",
  ]);
  assert.equal(removed, 4);
});

test("fork / workflow_parent / interactive 不命中清理", async () => {
  const sessions = [
    makeSession("fork", "fork"),
    makeSession("workflow-parent", "workflow_parent"),
    makeSession("interactive", "interactive"),
  ];
  const { deleted, removed } = await runRepair(sessions);
  assert.deepEqual(deleted, []);
  assert.equal(removed, 0);
});

test("跨工作区的辅助会话不清理", async () => {
  const sessions = [makeSession("other-workspace", "subagent_child", "/workspace/other")];
  const { deleted } = await runRepair(sessions);
  assert.deepEqual(deleted, []);
});

test("判定函数：只读三种属于 readonly 与 auxiliary，selection_side_chat 仅属于 auxiliary", () => {
  for (const kind of ["subagent_child", "workflow_child", "nested_workflow_child"]) {
    assert.equal(isReadonlyAgentSessionKind(kind), true, kind);
    assert.equal(isAuxiliarySessionKind(kind), true, kind);
  }
  assert.equal(isReadonlyAgentSessionKind("selection_side_chat"), false);
  assert.equal(isAuxiliarySessionKind("selection_side_chat"), true);
  for (const kind of ["interactive", "fork", "workflow_parent", undefined]) {
    assert.equal(isReadonlyAgentSessionKind(kind), false, String(kind));
    assert.equal(isAuxiliarySessionKind(kind), false, String(kind));
  }
});
