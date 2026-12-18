import type { DatabaseSync } from "node:sqlite";
import { ProjectRepository } from "#src/project-storage/project-repository.js";
import { sqliteMigrations } from "@quin/shared/sqlite-migrations";
import type { ProjectStorageContract } from "#src/project-storage/contract.js";
import {
  admitTaskIdentity,
  reconcileLegacy,
  REMOTE_TASK_OWNERSHIP_MIGRATION,
  repairRemoteTaskOwnership,
} from "#src/project-storage/legacy-tasks.js";
import { migrateProjects } from "#src/project-storage/migrate-projects.js";
import {
  INITIAL_WORKSPACE_ORDER_SQL,
  migrateInitialWorkspaceOrder,
} from "#src/project-storage/migration-order/migration.js";
import {
  DEFAULT_WORKSPACE_CANDIDATES_SQL,
  migrateDefaultWorkspaceTasks,
} from "#src/project-storage/default-workspace/migration.js";
import {
  PROJECT_MIGRATION_TABLES,
  PROJECT_SCHEMA_SQL,
  REMOTE_ENTRY_DELETED_CACHE_SQL,
  SESSION_CREATION_COMMANDS_SQL,
  TASK_PROJECT_COLUMNS,
  TASK_PERMANENT_DELETION_SQL,
  TASK_PURGE_TABLE_SQL,
  TASK_UNARCHIVED_AT_SQL,
  TASK_WORKTREE_ROOT_SQL,
  ensureTaskPurgeGuards,
} from "#src/project-storage/schema.js";
import type { ProjectDataRepositoryContract } from "#src/project-storage/purge/contract.js";

export type {
  ProjectMigrationContext,
  ProjectStorageContract,
} from "#src/project-storage/contract.js";
export type { ProjectDataRepositoryContract } from "#src/project-storage/purge/contract.js";

/** 彻底删除项目数据的行操作；与 repository() 同一 Host 范围（规格见 purge/contract.ts）。 */
export function createProjectDataRepository(
  db: DatabaseSync,
  hostId?: string,
): ProjectDataRepositoryContract {
  return new ProjectRepository(db, hostId);
}

/**
 * 迁移编号续接 Quin 任务库的 0001-0004，落在独立的 schema_migration 账本里：
 * tasks_schema_migration 只由 session 模块的 runner 独占（0001-0004 的 checksum 逐字节冻结），
 * 这里既不新增也不改写它的记录。
 */
export const projectStorage: ProjectStorageContract = {
  migrate: async (db, context) => {
    let firstProjectMigration = false;
    const result = await sqliteMigrations.migrate(
      db,
      [
        {
          id: "0005_projects",
          previousIds: ["0001_projects"],
          appVersion: "3.15.1",
          touchedTables: PROJECT_MIGRATION_TABLES,
          sql: `${PROJECT_SCHEMA_SQL}\n-- tasks columns: ${JSON.stringify(TASK_PROJECT_COLUMNS)}\n-- v3 workspace/group first assignment and CLI intent handoff`,
          apply: (database) => {
            migrateProjects(database, context);
            firstProjectMigration = true;
          },
        },
        {
          id: "0006_default_workspace_tasks",
          appVersion: "3.15.1",
          touchedTables: ["tasks", "projects"],
          sql: `${DEFAULT_WORKSPACE_CANDIDATES_SQL}\n-- v1 clear project ownership and soft-delete the unedited system container; preserve task facts`,
          apply: (database) => migrateDefaultWorkspaceTasks(database, context),
        },
        {
          id: "0007_initial_workspace_order",
          appVersion: "3.15.1",
          touchedTables: ["projects", "remote_project_entries"],
          sql: `${INITIAL_WORKSPACE_ORDER_SQL}\n-- seed mixed order only when 0005 runs in this transaction`,
          apply: (database) => {
            database.exec(INITIAL_WORKSPACE_ORDER_SQL);
            if (firstProjectMigration) migrateInitialWorkspaceOrder(database, context);
          },
        },
        {
          // 远端项目删除态缓存：在线刷新写入、离线回退读取，避免已删项目以缓存行复现。
          id: "0008_remote_entry_deleted_cache",
          appVersion: "3.15.1",
          touchedTables: ["remote_project_entries"],
          sql: REMOTE_ENTRY_DELETED_CACHE_SQL,
        },
        {
          // 旧客户端没有预分配 ID；身份分配与任务预留共用事务，重启不能重新生成。
          id: "0009_session_creation_commands",
          appVersion: "3.15.1",
          touchedTables: ["session_creation_commands"],
          sql: SESSION_CREATION_COMMANDS_SQL,
        },
        {
          // 远端 NULL 归属：优先按 fork 父归属，否则唯一未删除 root；本地未归类保持不变。
          id: "0010_remote_task_ownership",
          appVersion: "1.0.0",
          touchedTables: ["tasks"],
          sql: REMOTE_TASK_OWNERSHIP_MIGRATION,
          apply: (database) => repairRemoteTaskOwnership(database),
        },
        {
          // 受管 worktree 任务：root_path 记 cwd、worktree_root 记受管根，workspace_path 仍是项目主目录。
          id: "0011_task_worktree_root",
          appVersion: "1.1.0",
          touchedTables: ["tasks"],
          sql: TASK_WORKTREE_ROOT_SQL,
          // 空库首次安装时 tasks 由 session 模块的建表脚本后置创建，此时没有可加的列。
          apply: (database) => {
            if (database.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='tasks'").get())
              database.exec(TASK_WORKTREE_ROOT_SQL);
          },
        },
        {
          // 任务永久删除：删除凭据 + 「pending 不能取消归档」与「已删 ID 不能复活」两条守护。
          id: "0012_task_permanent_deletion",
          appVersion: "1.1.0",
          touchedTables: ["task_purge"],
          sql: TASK_PERMANENT_DELETION_SQL,
          apply: (database) => {
            // 空库首次安装时 tasks 可能尚未建表：先建凭据表，守护触发器由 ensureTaskPurgeGuards 补。
            database.exec(TASK_PURGE_TABLE_SQL);
          },
        },
        {
          // 手动取消归档：记录一次 1→0 用户活动，避免超期任务被下一轮自动归档又写回 archived=1。
          id: "0013_task_unarchived_at",
          appVersion: "2.3.0",
          touchedTables: ["tasks"],
          sql: TASK_UNARCHIVED_AT_SQL,
          // 空库首次安装时 tasks 由 session 模块的建表脚本后置创建，此时没有可加的列。
          apply: (database) => {
            if (database.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='tasks'").get())
              database.exec(TASK_UNARCHIVED_AT_SQL);
          },
        },
      ],
      {
        database: "tasks_index",
        backupDirectories: context.backupDirectories,
        now: context.now,
        onBackupSkipped: () => context.warn?.("项目迁移备份因可写卷空间不足跳过"),
      },
    );
    ensureTaskPurgeGuards(db);
    reconcileLegacy(db, context.hostId);
    return result;
  },
  admitTaskIdentity,
  repository: (db, hostId) => new ProjectRepository(db, hostId),
};
