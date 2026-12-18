import type { DatabaseSync } from "node:sqlite";

export const PROJECT_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS hosts (
 host_id TEXT PRIMARY KEY, kind TEXT NOT NULL, target_json TEXT, membership_id TEXT,
 position INTEGER NOT NULL DEFAULT 0, last_connection_status TEXT, last_connection_error TEXT, last_opened_at INTEGER);
CREATE TABLE IF NOT EXISTS projects (
 project_id TEXT PRIMARY KEY, host_id TEXT NOT NULL REFERENCES hosts(host_id), name TEXT NOT NULL,
 name_overridden INTEGER NOT NULL DEFAULT 0, position INTEGER NOT NULL, pinned INTEGER NOT NULL DEFAULT 0,
 pinned_at INTEGER, deleted INTEGER NOT NULL DEFAULT 0, deleted_at INTEGER,
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS project_roots (
 project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
 root_path TEXT NOT NULL, position INTEGER NOT NULL, is_primary INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(project_id,root_path));
CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_host_name ON projects(host_id,name) WHERE deleted=0;
CREATE TABLE IF NOT EXISTS remote_project_entries (
 entry_id TEXT PRIMARY KEY, host_id TEXT NOT NULL REFERENCES hosts(host_id) ON DELETE CASCADE,
 remote_project_id TEXT, cached_name TEXT NOT NULL, cached_roots_json TEXT NOT NULL DEFAULT '[]',
 legacy_workspace_json TEXT, last_synced_at INTEGER, UNIQUE(host_id,remote_project_id));
`;

/** 远端项目删除态缓存；在线刷新写入，离线回退读取，避免已删项目以缓存行复现。 */
export const REMOTE_ENTRY_DELETED_CACHE_SQL =
  "ALTER TABLE remote_project_entries ADD COLUMN cached_deleted INTEGER NOT NULL DEFAULT 0";

export const TASK_PROJECT_COLUMNS: Readonly<Record<string, string>> = {
  host_id: "TEXT",
  root_path: "TEXT",
  project_id: "TEXT",
  execution_directories: "TEXT",
  sort_order: "INTEGER",
  cli_title: "TEXT",
  handoff_pending: "INTEGER NOT NULL DEFAULT 0",
  cli_title_source: "TEXT",
  cli_created_at: "INTEGER",
  cli_updated_at: "INTEGER",
  cli_last_outcome: "TEXT",
  cli_deleted: "INTEGER",
};

export const PROJECT_MIGRATION_TABLES = [
  "tasks",
  "task_groups",
  "task_group_members",
  "task_group_view_node_orders",
  "task_group_workspace_bootstraps",
  "automations",
  "off_peak_tasks",
  "hosts",
  "projects",
  "project_roots",
  "remote_project_entries",
  // 0009 引入；备份与变更检测必须覆盖它，否则恢复会漏掉预分配的会话身份。
  "session_creation_commands",
  // 0012 引入；删除凭据必须是迁移表的一部分，否则备份/恢复会丢掉"已删除"这件事。
  "task_purge",
] as const;

export function tableExists(db: DatabaseSync, table: string): boolean {
  return Boolean(
    db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table),
  );
}

function ensureColumns(
  db: DatabaseSync,
  table: string,
  columns: Readonly<Record<string, string>>,
): void {
  if (!tableExists(db, table)) return;
  const existing = new Set(
    (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((row) => row.name),
  );
  for (const [column, definition] of Object.entries(columns)) {
    if (!existing.has(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function addProjectSchema(db: DatabaseSync): void {
  db.exec(PROJECT_SCHEMA_SQL);
  ensureColumns(db, "hosts", { membership_id: "TEXT" });
  ensureColumns(db, "tasks", TASK_PROJECT_COLUMNS);
  for (const table of ["automations", "off_peak_tasks"]) {
    ensureColumns(db, table, {
      project_id: "TEXT",
      host_id: "TEXT",
      additional_directories: "TEXT",
    });
  }
  if (tableExists(db, "tasks"))
    db.exec(
      "CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id,archived,cli_updated_at DESC) WHERE deleted=0",
    );
}
/** 旧客户端没有预分配 ID；身份分配与任务预留必须共用事务，重启不能重新生成。 */
export const SESSION_CREATION_COMMANDS_SQL = `
CREATE TABLE IF NOT EXISTS session_creation_commands (
  workspace_key TEXT NOT NULL,
  client_id TEXT NOT NULL,
  command_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  PRIMARY KEY (workspace_key, client_id, command_id)
);`;

/**
 * 受管 worktree 任务的 worktree 根目录（docs/git/worktree.md §6.6.1）。只由 Host 在
 * reserveCreatedTask 时与 root_path 一起写入一次；NULL 表示不是 worktree 任务。
 * 部分索引供"哪些任务在用这个 worktree"精确匹配，旧行全部为 NULL，不需要回填。
 */
export const TASK_WORKTREE_ROOT_SQL = `
ALTER TABLE tasks ADD COLUMN worktree_root TEXT;
CREATE INDEX IF NOT EXISTS idx_tasks_host_worktree ON tasks(host_id, worktree_root) WHERE worktree_root IS NOT NULL;`;

/**
 * 任务永久删除的删除凭据与两条守护（0012）。
 * - pending 期间禁止取消归档：删除预检后用户不能把任务改回未归档来干扰流程；
 * - 已删除的 task_id 不能被重新插入：迟到同步或重放的 ACK 不能把任务复活。
 */
export const TASK_PURGE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS task_purge (
  workspace_key TEXT NOT NULL, task_id TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','deleted')),
  PRIMARY KEY(workspace_key,task_id)
);`;

/** 两条守护要挂在 tasks 上；tasks 由会话模块后置建表时这里可能还不存在。 */
export const TASK_PURGE_GUARD_TRIGGERS_SQL = `
CREATE TRIGGER IF NOT EXISTS task_purge_restore_guard BEFORE UPDATE OF archived ON tasks
WHEN new.archived=0 AND EXISTS(SELECT 1 FROM task_purge WHERE workspace_key=new.workspace_key AND task_id=new.task_id)
BEGIN SELECT RAISE(ABORT, 'task.permanent-deletion-pending'); END;
CREATE TRIGGER IF NOT EXISTS task_purge_insert_guard BEFORE INSERT ON tasks
WHEN EXISTS(SELECT 1 FROM task_purge WHERE workspace_key=new.workspace_key AND task_id=new.task_id AND state='deleted')
BEGIN SELECT RAISE(ABORT, 'task.permanently-deleted'); END;`;

/** 冻结 SQL（checksum 输入）= 表 + 两条守护；执行走 apply 的拆分版本。 */
export const TASK_PERMANENT_DELETION_SQL = `${TASK_PURGE_TABLE_SQL}
${TASK_PURGE_GUARD_TRIGGERS_SQL}`;

/**
 * 手动取消归档的时间戳（0013）。
 * 自动归档判据只看 CLI 最后活动时间，而取消归档不改它；没有这一列，超期任务被手动
 * 取消归档后，下一轮扫描（5 分钟 / 设置补扫 / 重启）立刻又会写回 archived=1。
 * 记一次真实的 1→0 用户活动，自动归档同时要求它早于保留期。
 */
export const TASK_UNARCHIVED_AT_SQL = `ALTER TABLE tasks ADD COLUMN unarchived_at INTEGER;`;

/**
 * 补建守护触发器（幂等）：空库首次安装时 tasks 还不存在，0012 只能建表；
 * 每次迁移收尾调一次，tasks 已就绪就把两条守卫挂上。
 */
export function ensureTaskPurgeGuards(db: DatabaseSync): void {
  if (!tableExists(db, "tasks")) return;
  db.exec(TASK_PURGE_GUARD_TRIGGERS_SQL);
}
