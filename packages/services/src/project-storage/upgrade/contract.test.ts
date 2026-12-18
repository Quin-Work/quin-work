import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { runTasksDatabaseMigrations } from "#src/session/tasksDatabase/migrations.js";
import { projectStorage } from "#src/project-storage/index.js";

/** 用真实的 0001-0004 runner 造一个"已发布的旧库"，不手写 schema 以免与被测代码漂移。 */
const directories: string[] = [];
const databases: DatabaseSync[] = [];

afterEach(async () => {
  for (const db of databases.splice(0)) db.close();
  await Promise.all(
    directories.splice(0).map((path) => rm(path, { recursive: true, force: true })),
  );
});

async function legacyDatabase() {
  const directory = await mkdtemp(join(tmpdir(), "quin-project-upgrade-"));
  directories.push(directory);
  const db = new DatabaseSync(":memory:");
  databases.push(db);
  await runTasksDatabaseMigrations(db);
  db.exec(`INSERT INTO tasks(workspace_key,workspace_path,workspace_identity,task_id,title,task_status,provider,created_at,updated_at)
      VALUES ('/work/a','/work/a',NULL,'t1','任务一','completed','glm',100,200),
             ('/work/a','/work/a',NULL,'t2','任务二',NULL,'glm',110,210),
             ('/work/b','/work/b',NULL,'t3','任务三','error','glm',120,220),
             ('/work/b','/work/b',NULL,'t4','已归档','completed','glm',130,230);
    UPDATE tasks SET archived=1,pinned=1,unread_at=7 WHERE task_id='t4';`);
  return {
    db,
    context: {
      backupDirectories: [directory],
      now: () => 1_000,
      settings: {
        recentProjects: ["/work/b"],
        lastWorkspaceSession: [
          { kind: "local" as const, workspacePath: "/work/a" },
          { kind: "local" as const, workspacePath: "/work/b" },
        ],
      },
    },
  };
}

function ledger(db: DatabaseSync, table: string) {
  return db.prepare(`SELECT id,checksum FROM ${table} ORDER BY id`).all();
}

function facts(db: DatabaseSync) {
  return db
    .prepare(
      "SELECT task_id,workspace_key,workspace_path,title,task_status,provider,created_at,updated_at,archived,pinned,unread_at FROM tasks ORDER BY task_id",
    )
    .all();
}

describe("旧任务库（0001-0004）升级到项目 schema", () => {
  it("保留全部任务事实、既有迁移 checksum 逐字节不变，并归入 default 项目", async () => {
    const { db, context } = await legacyDatabase();
    const taskLedgerBefore = ledger(db, "tasks_schema_migration");
    const factsBefore = facts(db);
    // tasks 库现在按 base / controller-remote / source-server 三 scope 建账（0001-0004 + source-server 0005）。
    expect(taskLedgerBefore).toHaveLength(5);

    const result = await projectStorage.migrate(db, context);

    expect(result.applied).toEqual([
      "0005_projects",
      "0006_default_workspace_tasks",
      "0007_initial_workspace_order",
      "0008_remote_entry_deleted_cache",
      "0009_session_creation_commands",
      "0010_remote_task_ownership",
      "0011_task_worktree_root",
      "0012_task_permanent_deletion",
      "0013_task_unarchived_at",
    ]);
    // 有历史表可保护时必须真的落盘备份，不能静默跳过。
    expect(result.backupSkipped).toBe(false);
    expect(result.backupPath).toBeTruthy();
    // 0001-0004 的账本既没有被新增 0005，也没有被改写 checksum。
    expect(ledger(db, "tasks_schema_migration")).toEqual(taskLedgerBefore);
    expect(ledger(db, "schema_migration").map((row) => row.id)).toEqual([
      "0005_projects",
      "0006_default_workspace_tasks",
      "0007_initial_workspace_order",
      "0008_remote_entry_deleted_cache",
      "0009_session_creation_commands",
      "0010_remote_task_ownership",
      "0011_task_worktree_root",
      "0012_task_permanent_deletion",
      "0013_task_unarchived_at",
    ]);
    expect(facts(db)).toEqual(factsBefore);
    expect(db.prepare("SELECT count(*) AS n FROM tasks").get()?.n).toBe(4);

    // 默认归入按目录唯一匹配的项目；归档/置顶/未读等组织态不变。
    const projects = db
      .prepare(
        "SELECT p.project_id,p.name,p.position,r.root_path FROM projects p JOIN project_roots r USING(project_id) ORDER BY p.name",
      )
      .all();
    expect(projects.map((row) => [row.name, row.root_path])).toEqual([
      ["a", "/work/a"],
      ["b", "/work/b"],
    ]);
    expect(
      db
        .prepare(
          "SELECT t.task_id,p.name FROM tasks t JOIN projects p USING(project_id) ORDER BY t.task_id",
        )
        .all(),
    ).toEqual([
      { task_id: "t1", name: "a" },
      { task_id: "t2", name: "a" },
      { task_id: "t3", name: "b" },
      { task_id: "t4", name: "b" },
    ]);
    expect(
      db.prepare("SELECT archived,pinned,unread_at FROM tasks WHERE task_id='t4'").get(),
    ).toEqual({ archived: 1, pinned: 1, unread_at: 7 });
    expect(
      db
        .prepare(
          "SELECT host_id,root_path,cli_title,cli_updated_at,cli_last_outcome FROM tasks WHERE task_id='t3'",
        )
        .get(),
    ).toEqual({
      host_id: "local",
      root_path: "/work/b",
      cli_title: "任务三",
      cli_updated_at: 220,
      cli_last_outcome: "error",
    });
  });

  it("重复启动幂等：不再应用、不再备份、不改任何行", async () => {
    const { db, context } = await legacyDatabase();
    await projectStorage.migrate(db, context);
    const snapshot = () =>
      createHash("sha256")
        .update(
          JSON.stringify(
            ["tasks", "projects", "project_roots", "hosts", "remote_project_entries"].map((table) =>
              db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all(),
            ),
          ),
        )
        .digest("hex");
    const before = snapshot();
    const second = await projectStorage.migrate(db, context);
    expect(second.applied).toEqual([]);
    expect(second.backupPath).toBeUndefined();
    expect(second.backupSkipped).toBe(false);
    expect(snapshot()).toBe(before);
    expect(db.prepare("SELECT count(*) AS n FROM schema_migration").get()?.n).toBe(9);
  });

  it("checksum 漂移会被拒绝且不写入任何项目表", async () => {
    const { db, context } = await legacyDatabase();
    await projectStorage.migrate(db, context);
    db.exec("UPDATE schema_migration SET checksum='corrupt' WHERE id='0005_projects'");
    const before = db.prepare("SELECT * FROM tasks ORDER BY task_id").all();
    await expect(projectStorage.migrate(db, context)).rejects.toThrow(/checksum/i);
    expect(db.prepare("SELECT * FROM tasks ORDER BY task_id").all()).toEqual(before);
  });

  it("空库首次安装只建结构，不伪造项目或任务", async () => {
    const directory = await mkdtemp(join(tmpdir(), "quin-project-empty-"));
    directories.push(directory);
    const db = new DatabaseSync(":memory:");
    databases.push(db);
    const result = await projectStorage.migrate(db, {
      backupDirectories: [directory],
      now: () => 1,
    });
    expect(result.backupSkipped).toBe(false);
    expect(db.prepare("SELECT count(*) AS n FROM projects").get()?.n).toBe(0);
    expect(db.prepare("SELECT count(*) AS n FROM schema_migration").get()?.n).toBe(9);
  });
});
