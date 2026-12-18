import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { prepareTasksIndexStorage } from "../src/session/tasksDatabase/startup.js";
import { runTasksDatabaseMigrations } from "../src/session/tasksDatabase/migrations.js";

const PROJECT_MIGRATION_IDS = [
  "0005_projects",
  "0006_default_workspace_tasks",
  "0007_initial_workspace_order",
  "0008_remote_entry_deleted_cache",
  "0009_session_creation_commands",
  "0010_remote_task_ownership",
  "0011_task_worktree_root",
  "0012_task_permanent_deletion",
  "0013_task_unarchived_at",
];

/** 造一个"上一版本"的库：只有任务库 0001-0004，没有任何项目组织态表。 */
async function createLegacyTasksDatabase(dir: string): Promise<string> {
  const path = join(dir, "tasks-index.sqlite");
  const db = new DatabaseSync(path);
  try {
    await runTasksDatabaseMigrations(db);
    db.prepare(
      `INSERT INTO tasks(workspace_key, workspace_path, task_id, title, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run("D:\\projects\\demo", "D:\\projects\\demo", "task-1", "旧任务", 1, 2);
  } finally {
    db.close();
  }
  return path;
}

function readLedger(path: string, table: string): Array<{ id: string }> {
  const db = new DatabaseSync(path);
  try {
    return db.prepare(`SELECT id FROM ${table} ORDER BY id`).all() as Array<{ id: string }>;
  } finally {
    db.close();
  }
}

it("把只有 0001-0004 的旧库升级到项目组织态，且不改写任务库账本", async () => {
  const dir = await mkdtemp(join(tmpdir(), "quin-project-upgrade-"));
  const backupDirectories = [join(dir, "backup")];
  try {
    const path = await createLegacyTasksDatabase(dir);
    const tasksLedgerBefore = readLedger(path, "tasks_schema_migration");
    await prepareTasksIndexStorage(path, () => {}, { backupDirectories });

    expect(readLedger(path, "schema_migration").map((row) => row.id)).toEqual(
      PROJECT_MIGRATION_IDS,
    );
    // 任务库账本逐字节冻结：项目迁移只写自己的 schema_migration。
    expect(readLedger(path, "tasks_schema_migration")).toEqual(tasksLedgerBefore);

    const db = new DatabaseSync(path);
    try {
      expect(
        db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='projects'").get(),
      ).toBeTruthy();
      const task = db.prepare("SELECT title, project_id FROM tasks WHERE task_id='task-1'").get();
      // 任务事实由项目迁移接管归属；标题等既有列不被改写。
      expect(task?.title).toBe("旧任务");
    } finally {
      db.close();
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("重复启动幂等：第二次不再执行迁移，也不再产生备份", async () => {
  const dir = await mkdtemp(join(tmpdir(), "quin-project-idempotent-"));
  const backupDirectories = [join(dir, "backup")];
  try {
    const path = await createLegacyTasksDatabase(dir);
    await prepareTasksIndexStorage(path, () => {}, { backupDirectories });
    const firstBackups = await readdir(backupDirectories[0]!);
    expect(firstBackups.length).toBeGreaterThan(0);

    const second: Array<{ phase: string }> = [];
    await prepareTasksIndexStorage(path, (phase) => second.push({ phase }), { backupDirectories });

    expect(readLedger(path, "schema_migration").map((row) => row.id)).toEqual(
      PROJECT_MIGRATION_IDS,
    );
    expect(await readdir(backupDirectories[0]!)).toEqual(firstBackups);
    expect(second.at(-1)?.phase).toBe("ready");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("首次启动会创建注入的备份目录并留下带元数据的备份", async () => {
  const dir = await mkdtemp(join(tmpdir(), "quin-project-backup-"));
  const backupDirectories = [join(dir, "nested", "backup")];
  try {
    const path = await createLegacyTasksDatabase(dir);
    expect(existsSync(backupDirectories[0]!)).toBe(false);
    await prepareTasksIndexStorage(path, () => {}, { backupDirectories });

    expect(existsSync(backupDirectories[0]!)).toBe(true);
    const [snapshot] = await readdir(backupDirectories[0]!);
    expect(snapshot).toBeDefined();
    expect(
      existsSync(join(backupDirectories[0]!, snapshot!, "backup.json")),
    ).toBe(true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("备份目录缺失时迁移失败会中止启动，而不是静默跳过", async () => {
  const dir = await mkdtemp(join(tmpdir(), "quin-project-fail-"));
  try {
    const path = await createLegacyTasksDatabase(dir);
    await expect(
      prepareTasksIndexStorage(path, () => {}, { backupDirectories: [] }),
    ).rejects.toThrow("backup directory");
    // 失败后项目账本不得半迁移：schema_migration 表要么不存在，要么没有记录。
    const db = new DatabaseSync(path);
    try {
      const exists = db
        .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='schema_migration'")
        .get();
      expect(exists ? db.prepare("SELECT count(*) AS n FROM schema_migration").get()?.n : 0).toBe(0);
    } finally {
      db.close();
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("注入的本机 hostId 落到项目归属，不写远端镜像", async () => {
  const dir = await mkdtemp(join(tmpdir(), "quin-project-host-"));
  const backupDirectories = [join(dir, "backup")];
  try {
    const path = await createLegacyTasksDatabase(dir);
    await prepareTasksIndexStorage(path, () => {}, { backupDirectories, hostId: "local" });
    const db = new DatabaseSync(path);
    try {
      const hosts = db.prepare("SELECT host_id FROM hosts").all() as Array<{ host_id: string }>;
      expect(hosts.map((row) => row.host_id)).toEqual(["local"]);
    } finally {
      db.close();
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
