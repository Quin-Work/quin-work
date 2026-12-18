import type { AppSettings, DatabaseMigrationFacts } from "@quin/shared";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
// 与既有 Repo 一致：避免构建器把 node:sqlite 改写成不存在的 npm sqlite 包。
const { DatabaseSync } = createRequire(import.meta.url)(
  "node:sqlite",
) as typeof import("node:sqlite");
import { TaskIndexRepo } from "#src/session/taskIndexRepo.js";
import { AutomationRepo } from "#src/session/automationRepo.js";
import { OffPeakTaskRepo } from "#src/session/offPeakTaskRepo.js";
import { projectStorage } from "#src/project-storage/index.js";
import { getQuinDataRootDir } from "#src/paths.js";
import { createServiceLogger } from "#src/logger/serviceLogger.js";
import {
  checkTasksIndexIntegrity,
  isNativeTasksStorageCorruption,
} from "#src/project-storage/startup-integrity.js";
import {
  runTasksDatabaseMigrations,
  inspectTasksMigrationKind,
} from "#src/session/tasksDatabase/migrations.js";
import {
  markTasksStorageMigrated,
  markTasksStoragePrepared,
} from "#src/session/tasksDatabase/prepared.js";

export type TasksStoragePhase =
  | "checking"
  | "waiting_for_lock"
  | "migrating"
  | "maintaining"
  | "committing"
  | "ready";
const LOCK_WAIT_MS = 60 * 60_000;
const log = createServiceLogger("tasks-storage-startup");

/** 启动前已拿到的完整性证据：unchecked=没有证据；wal=侧车里有帧；checked=Worker 已核验过。 */
export type TasksStorageIntegrityEvidence = "unchecked" | "wal" | "checked";

/** 项目组织态迁移的注入点；缺省值只在真正启动时展开，测试可整体替换。 */
export interface TasksStorageStartupOptions {
  /** 迁移备份落点；空数组会让 runner 直接拒绝，必须由调用方给足。 */
  backupDirectories?: readonly string[];
  /** 本机稳定标识；本地桌面固定 "local"，远端镜像才另填 Host 身份。 */
  hostId?: string;
  settings?: Pick<AppSettings, "lastWorkspaceSession" | "recentProjects">;
  warn?: (message: string, details?: Record<string, unknown>) => void;
}

/** ~/.quin/backup：与 storageCatalog 的 backups 分类同义，runner 自行建档并只保留最新一份。 */
export function getProjectMigrationBackupDirectories(): readonly string[] {
  return [join(getQuinDataRootDir(), "backup")];
}

/**
 * 项目组织态迁移：独立账本（schema_migration 的 0005-0007），与任务库 0001-0004 的
 * tasks_schema_migration 事务完全分离。任意一步失败都向上抛，避免出现"任务库已提交、
 * 项目组织态半迁移"的启动态。
 */
async function migrateProjectOrganization(
  path: string,
  options: TasksStorageStartupOptions,
): Promise<void> {
  const db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec("PRAGMA foreign_keys = ON");
    await projectStorage.migrate(db, {
      hostId: options.hostId ?? "local",
      backupDirectories: options.backupDirectories ?? getProjectMigrationBackupDirectories(),
      settings: options.settings,
      warn: options.warn,
    });
  } finally {
    // 不在 finally 里直接抛 close 失败：迁移异常才是首因，不能被关闭错误盖掉。
    try {
      db.close();
    } catch {
      /* 迁移结果已随原异常或正常返回决定，close 失败不改变结论。 */
    }
  }
}

function waitForTasksStorageLock(db: InstanceType<typeof DatabaseSync>, onWaiting: () => void) {
  const deadline = Date.now() + LOCK_WAIT_MS;
  return async (operation: string | (() => void)) => {
    let waiting = false;
    for (;;) {
      try {
        if (typeof operation === "string") db.exec(operation);
        else operation();
        return;
      } catch (error) {
        const code = (error as { errcode?: number }).errcode;
        if (typeof code !== "number" || (code & 0xff) !== 5) throw error;
        if (Date.now() >= deadline)
          throw Object.assign(new Error("Task storage lock wait expired", { cause: error }), {
            kind: "lock_timeout",
          });
        if (!waiting) {
          waiting = true;
          onWaiting();
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 100));
      }
    }
  };
}

/**
 * 启动前核验任务库：只允许「缺失的二级索引条目」这一种可重建损坏，重建后立即复查。
 * 主表或文件级损坏一律上抛（kind=corrupt），由上层决定是否走数据目录恢复。
 */
export async function verifyTasksIndexStorageIntegrity(
  path: string,
  report: (phase: TasksStoragePhase, migration?: DatabaseMigrationFacts) => void,
  { waitForLock = true }: { waitForLock?: boolean } = {},
): Promise<boolean> {
  report("checking");
  // 证据只授权核验已有主库。即使主库此时消失，也不允许 SQLite 隐式新建空库。
  const uri = pathToFileURL(path);
  uri.searchParams.set("mode", "rw");
  const db = new DatabaseSync(uri.href);
  let repaired: string[];
  let closeFailure: unknown;
  try {
    db.exec("PRAGMA busy_timeout = 25; PRAGMA trusted_schema = OFF");
    if (waitForLock) {
      const acquire = waitForTasksStorageLock(db, () => report("waiting_for_lock"));
      await acquire("BEGIN IMMEDIATE");
      report("checking");
    } else {
      // 选中迁移凭据校验持有设置锁，不在锁内排队等待其他数据库写者。
      db.exec("BEGIN IMMEDIATE");
    }
    // SQLite 获取写事务时先处理 WAL；不自行删 sidecar，也不备份或替换主库。
    repaired = checkTasksIndexIntegrity(db);
    db.exec("COMMIT");
  } finally {
    // 关闭未提交事务会回滚 REINDEX；close 失败不覆盖首次校验错误。
    try {
      db.close();
    } catch (error) {
      closeFailure = error;
    }
  }
  if (closeFailure) throw closeFailure;
  if (repaired.length)
    log.info(undefined, "Rebuilt verified task storage secondary indexes", {
      indexes: repaired,
    });
  return repaired.length > 0;
}

/** 由 Host Worker 调用，SQL 和迁移后修复与旧 Repo 共用，只有获取写锁异步等待。 */
export async function prepareTasksIndexStorage(
  path: string,
  onProgress: (phase: TasksStoragePhase, migration?: DatabaseMigrationFacts) => void,
  options: TasksStorageStartupOptions = {},
  integrity: TasksStorageIntegrityEvidence = "unchecked",
): Promise<void> {
  // 侧车里已有帧：先核验再迁移，避免把「SQLite 恢复出来的半个库」当健康库继续写。
  if (integrity === "wal") await verifyTasksIndexStorageIntegrity(path, onProgress);
  let migration: DatabaseMigrationFacts | undefined;
  let maintenanceStarted = false;
  // 回调拿到的是当时事实，不共享后续执行会继续递增的内部对象。
  const report = (phase: TasksStoragePhase, facts?: DatabaseMigrationFacts) => {
    if (phase === "maintaining") maintenanceStarted = true;
    if (facts) migration = { ...facts };
    onProgress(phase, facts ? { ...facts } : undefined);
  };
  try {
    await prepareTasksIndex(path, report, options);
  } catch (error) {
    // 原生损坏错误也是证据。进入维护后可能已有写入，不能只看迁移账本便重放启动。
    if (
      integrity !== "unchecked" ||
      maintenanceStarted ||
      migration?.executedCount ||
      !isNativeTasksStorageCorruption(error)
    )
      throw error;
    if (!(await verifyTasksIndexStorageIntegrity(path, (phase) => report(phase, migration))))
      throw error;
    await prepareTasksIndex(path, report, options);
  }
}

async function prepareTasksIndex(
  path: string,
  report: (phase: TasksStoragePhase, migration?: DatabaseMigrationFacts) => void,
  options: TasksStorageStartupOptions,
): Promise<void> {
  report("checking");
  await mkdir(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  let failure: unknown;
  let closeError: unknown;
  let migration: DatabaseMigrationFacts | undefined;
  try {
    db.exec("PRAGMA busy_timeout = 25");
    db.exec("PRAGMA foreign_keys = ON");
    // 预检前后可分别遇锁；确认迁移后的等待需要重新发布可见状态。
    const acquire = waitForTasksStorageLock(db, () =>
      report("waiting_for_lock", migration),
    );
    await acquire("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA synchronous = NORMAL");
    await acquire(() => {
      migration = { kind: inspectTasksMigrationKind(db), executedCount: 0, committedCount: 0 };
    });
    report("checking", migration);
    await acquire("BEGIN IMMEDIATE");
    // 迁移已异步化：必须等它连同 COMMIT 一起落定，否则 finally 会关掉仍在跑的库连接。
    await runTasksDatabaseMigrations(db, { transactionOpen: true, migration, onProgress: report });
    // COMMIT 已成功，先发布事实；后续 close 失败不能把已提交误报为未提交。
    report("maintaining", migration);
  } catch (error) {
    failure = error;
    // 失败事实随原异常交给 Worker，不倒退发布 checking/migrating，也不覆盖首因。
    if (migration && error && typeof error === "object") {
      try {
        Object.assign(error, { startupMigration: { ...migration } });
      } catch {
        /* 不可扩展异常仍保留原错误。 */
      }
    }
    throw error;
  } finally {
    try {
      db.close();
    } catch (error) {
      // 不在 finally 里直接抛（no-unsafe-finally：会掩盖在途异常）——先记下，
      // 只有成功路径（没有 failure）在退出 finally 后再补抛 close 的失败。
      closeError = failure ? undefined : error;
    }
  }
  if (closeError !== undefined) throw closeError;
  markTasksStorageMigrated(path);
  // 0001-0004 已提交；项目组织态走自己的账本与事务，失败在此中止启动（不吞错）。
  await migrateProjectOrganization(path, options);
  const repos = [
    new TaskIndexRepo(undefined, undefined, path, LOCK_WAIT_MS),
    new AutomationRepo(path, LOCK_WAIT_MS),
    new OffPeakTaskRepo(path, LOCK_WAIT_MS),
  ];
  let preparationFailure: unknown;
  let preparationCloseFailure: unknown;
  try {
    // 这些是原本就在初始化时执行的修复，不创建新的迁移或改变已有事务边界。
    for (const repo of repos) await repo.ensureReady();
  } catch (error) {
    preparationFailure = error;
    throw error;
  } finally {
    // 不在 finally 里直接抛（no-unsafe-finally：会掩盖在途异常）——先记下，
    // 只有成功路径（没有 preparationFailure）在 finally 之后再补抛。
    let closeFailure: unknown;
    for (const repo of repos) {
      try {
        repo.close({ throwOnError: true });
      } catch (error) {
        closeFailure ??= error;
      }
    }
    if (!preparationFailure) {
      preparationCloseFailure = closeFailure;
    }
  }
  if (preparationCloseFailure) throw preparationCloseFailure;
  markTasksStoragePrepared(path);
  report("ready", migration);
}
