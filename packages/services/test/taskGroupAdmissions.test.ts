// D12 分组 admission：借鉴上游 task_group_admissions 的「只登记第一次」语义。
// 这里只验证 Quin 的 workspace 级分组服务在两条真实回归路径上的行为：
// 1) 用户手动把 task 移出系统分组后，重开索引的自愈刷新不得把它拉回去；
// 2) 迟到的创建回包（草稿提升）不得覆盖用户之后的整理。
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OFF_PEAK_DEFAULT_GROUP_ID, type QuinTaskMeta } from "@quin/shared";
import { setDataBaseDir } from "#src/paths.js";
import { TaskIndexRepo } from "#src/session/taskIndexRepo.js";

const WORKSPACE_PATH = "/workspace/project";
let tempDir: string;
const allRepos: TaskIndexRepo[] = [];

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), "quin-task-group-admissions-"));
  setDataBaseDir(tempDir);
});

afterEach(async () => {
  // 先释放 SQLite 连接，Windows 上句柄未关会 EPERM。
  for (const repo of allRepos.splice(0)) repo.close();
  setDataBaseDir(null);
  await new Promise((resolve) => setTimeout(resolve, 50));
  rmSync(tempDir, { recursive: true, force: true });
});

function createRepo(): TaskIndexRepo {
  const repo = new TaskIndexRepo();
  allRepos.push(repo);
  return repo;
}

function createTask(taskId: string, overrides: Partial<QuinTaskMeta> = {}): QuinTaskMeta {
  return {
    taskId,
    traceId: `trace-${taskId}`,
    title: taskId,
    workspacePath: WORKSPACE_PATH,
    createdAt: 10,
    updatedAt: 20,
    mode: "default",
    status: "completed",
    ...overrides,
  };
}

function taskRef(taskId: string) {
  return { workspacePath: WORKSPACE_PATH, taskId };
}

interface TestDatabase {
  prepare(sql: string): {
    run(...params: unknown[]): unknown;
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Array<Record<string, unknown>>;
  };
  exec(sql: string): void;
}

function getRepoDatabase(target: TaskIndexRepo): TestDatabase {
  return (
    target as unknown as {
      getDatabase(): TestDatabase;
    }
  ).getDatabase();
}

function membership(target: TaskIndexRepo, taskId: string) {
  return getRepoDatabase(target)
    .prepare(
      `SELECT group_id FROM task_group_members
      WHERE workspace_key = ? AND task_id = ?`,
    )
    .get(WORKSPACE_PATH, taskId);
}

function admission(target: TaskIndexRepo, taskId: string) {
  return getRepoDatabase(target)
    .prepare(
      `SELECT group_id, system_kind, user_organized, creation_id
      FROM task_group_admissions
      WHERE workspace_key = ? AND task_id = ?`,
    )
    .get(WORKSPACE_PATH, taskId);
}

function topLevelOrder(target: TaskIndexRepo, taskId: string) {
  return getRepoDatabase(target)
    .prepare(
      `SELECT sort_order FROM task_group_view_node_orders
      WHERE node_type = 'task' AND node_key = ?`,
    )
    .get(JSON.stringify([WORKSPACE_PATH, taskId]));
}

describe("task group admissions (D12)", () => {
  it("用户把系统分组的 task 移出后，重开索引的自愈刷新不再自动归组", async () => {
    const repo = createRepo();
    await repo.syncTaskMeta({ meta: createTask("off-1", { offPeakTaskId: "offpeak-1" }) });

    expect(membership(repo, "off-1")).toEqual({ group_id: OFF_PEAK_DEFAULT_GROUP_ID });
    expect(admission(repo, "off-1")).toMatchObject({
      system_kind: "off-peak",
      user_organized: 0,
    });

    // 用户把 task 拖出系统分组、放到顶层。
    await repo.applyGroupedTaskViewOrder({
      workspaceScopes: [{ workspacePath: WORKSPACE_PATH }],
      topLevelNodes: [{ type: "task", task: taskRef("off-1") }],
      groups: [],
    });
    expect(membership(repo, "off-1")).toBeUndefined();
    expect(admission(repo, "off-1")).toMatchObject({
      system_kind: "off-peak",
      user_organized: 1,
      group_id: null,
    });

    // 重开索引会跑存量闲时归组回填（每次 ensureReady 都自愈），不得把用户移出的 task 拉回。
    repo.close();
    const reopened = createRepo();
    await reopened.ensureReady();

    expect(membership(reopened, "off-1")).toBeUndefined();
    expect(admission(reopened, "off-1")).toMatchObject({ user_organized: 1 });
  });

  it("迟到创建回包不覆盖用户后续整理，同一 task 只登记一次创建凭据", async () => {
    const repo = createRepo();
    const group = await repo.createTaskGroup({ title: "目标分组" });
    await repo.syncTaskMeta({ meta: createTask("created-1") });

    // 创建回包（草稿提升）先落到组内首位。
    await repo.applyGroupedTaskViewOrder({
      workspaceScopes: [{ workspacePath: WORKSPACE_PATH }],
      topLevelNodes: [],
      groups: [],
      promotedPlacements: [
        { task: taskRef("created-1"), groupId: group.id, creationId: "draft-1" },
      ],
    });
    expect(membership(repo, "created-1")).toEqual({ group_id: group.id });
    expect(admission(repo, "created-1")).toMatchObject({
      group_id: group.id,
      creation_id: "draft-1",
      user_organized: 1,
    });

    // 用户随后把 task 移到顶层。
    await repo.applyGroupedTaskViewOrder({
      workspaceScopes: [{ workspacePath: WORKSPACE_PATH }],
      topLevelNodes: [{ type: "task", task: taskRef("created-1") }],
      groups: [],
    });
    expect(membership(repo, "created-1")).toBeUndefined();
    expect(topLevelOrder(repo, "created-1")).toBeTruthy();

    // 迟到的回包（重试同一 draft / 另一份旧 draft）都不得再把 task 拉回分组。
    for (const creationId of ["draft-1", "draft-late"]) {
      await repo.applyGroupedTaskViewOrder({
        workspaceScopes: [{ workspacePath: WORKSPACE_PATH }],
        topLevelNodes: [],
        groups: [],
        promotedPlacements: [
          { task: taskRef("created-1"), groupId: group.id, creationId },
        ],
      });
    }
    expect(membership(repo, "created-1")).toBeUndefined();
    expect(admission(repo, "created-1")).toMatchObject({
      group_id: null,
      creation_id: "draft-1",
      user_organized: 1,
    });
  });

  it("重复同步与重复初始化不产生重复 admission 行，也不改首次登记", async () => {
    const repo = createRepo();
    await repo.syncTaskMeta({ meta: createTask("cron-1", { cronAutomationId: "auto-1" }) });
    await repo.syncTaskMeta({ meta: createTask("cron-1", { cronAutomationId: "auto-1" }) });
    repo.close();

    const reopened = createRepo();
    await reopened.ensureReady();
    const rows = getRepoDatabase(reopened)
      .prepare(
        `SELECT workspace_key, task_id, system_kind FROM task_group_admissions WHERE task_id = ?`,
      )
      .all("cron-1");
    expect(rows).toEqual([{ workspace_key: WORKSPACE_PATH, task_id: "cron-1", system_kind: "cron" }]);
  });
});
