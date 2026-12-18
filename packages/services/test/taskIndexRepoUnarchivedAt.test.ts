import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { QuinTaskMeta } from "@quin/shared";
import { getTasksIndexDatabasePath, setDataBaseDir } from "#src/paths.js";
import { TaskIndexRepo } from "#src/session/taskIndexRepo.js";
import { prepareTasksIndexStorage } from "#src/session/tasksDatabase/startup.js";

let repo: TaskIndexRepo;
let tempDir: string;

beforeEach(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "quin-task-index-unarchived-at-"));
  setDataBaseDir(tempDir);
  // unarchived_at 由项目组织态迁移添加；真实 Host 启动会先跑这一步，单独 new Repo 不会。
  await prepareTasksIndexStorage(getTasksIndexDatabasePath(), () => undefined);
  repo = new TaskIndexRepo();
});

afterEach(async () => {
  repo.close();
  setDataBaseDir(null);
  // Windows 需要等待 SQLite 释放文件句柄，避免临时目录清理出现 EPERM。
  await new Promise((resolve) => setTimeout(resolve, 50));
  rmSync(tempDir, { recursive: true, force: true });
});

const WORKSPACE_PATH = "/workspace/project";

function task(taskId: string): QuinTaskMeta {
  return {
    taskId,
    traceId: `trace-${taskId}`,
    title: taskId,
    workspacePath: WORKSPACE_PATH,
    createdAt: 10,
    updatedAt: 20,
    mode: "default",
    status: "running",
  };
}

function getRepoDatabase(target: TaskIndexRepo): {
  prepare(sql: string): { get(...params: unknown[]): unknown };
} {
  return (
    target as unknown as {
      getDatabase(): {
        prepare(sql: string): { get(...params: unknown[]): unknown };
      };
    }
  ).getDatabase();
}

function readUnarchivedAt(taskId: string): number | null {
  const row = getRepoDatabase(repo)
    .prepare("SELECT unarchived_at FROM tasks WHERE task_id=?")
    .get(taskId) as { unarchived_at: number | null } | undefined;
  return row?.unarchived_at ?? null;
}

async function setArchived(taskId: string, archived: boolean): Promise<void> {
  await repo.updateTaskState({
    workspacePath: WORKSPACE_PATH,
    taskId,
    patch: { archived },
  });
}

describe("TaskIndexRepo 取消归档时间戳", () => {
  it("真实的 1→0 取消归档写入 unarchived_at", async () => {
    const meta = task("unarchive-once");
    await repo.syncTaskMeta({ meta });
    await setArchived(meta.taskId, true);
    expect(readUnarchivedAt(meta.taskId)).toBeNull();

    await setArchived(meta.taskId, false);
    expect(readUnarchivedAt(meta.taskId)).toBeGreaterThan(0);
  });

  it("已经未归档时重复请求不刷新时间戳", async () => {
    const meta = task("unarchive-repeat");
    await repo.syncTaskMeta({ meta });
    await setArchived(meta.taskId, true);
    await setArchived(meta.taskId, false);
    const first = readUnarchivedAt(meta.taskId);

    await setArchived(meta.taskId, false);
    expect(readUnarchivedAt(meta.taskId)).toBe(first);
  });

  it("归档动作本身不写 unarchived_at", async () => {
    const meta = task("archive-only");
    await repo.syncTaskMeta({ meta });

    await setArchived(meta.taskId, true);
    expect(readUnarchivedAt(meta.taskId)).toBeNull();
  });

  it("未跑项目组织态迁移的库缺列时跳过记录，不中断取消归档", async () => {
    const bareDir = mkdtempSync(join(tmpdir(), "quin-task-index-bare-"));
    try {
      setDataBaseDir(bareDir);
      // 不走 prepareTasksIndexStorage：模拟只有 session 建表的旧库。
      const bare = new TaskIndexRepo();
      const meta = task("bare-unarchive");
      await bare.syncTaskMeta({ meta });
      await bare.updateTaskState({
        workspacePath: WORKSPACE_PATH,
        taskId: meta.taskId,
        patch: { archived: true },
      });

      await expect(
        bare.updateTaskState({
          workspacePath: WORKSPACE_PATH,
          taskId: meta.taskId,
          patch: { archived: false },
        }),
      ).resolves.toBeTruthy();
      bare.close();
    } finally {
      setDataBaseDir(tempDir);
      rmSync(bareDir, { recursive: true, force: true });
    }
  });
});
