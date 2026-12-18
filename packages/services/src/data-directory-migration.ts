/* 数据目录迁移：把 <base>/.quin/v2 复制到新根，并在唯一提交点原子替换 bootstrap 设置指针。 */
import { mkdir, open, realpath } from "node:fs/promises";
import { constants } from "node:fs";
import { randomUUID } from "node:crypto";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import {
  classifyDatabaseStartupError,
  QUIN_FILE_LOCK_TIMEOUT_ERROR_CODE,
} from "@quin/shared";
import {
  atomicWriteJson,
  readJsonObjectFileForUpdate,
  withAtomicFileLock,
  type AtomicWriteTextOptions,
} from "#src/fs/atomicFileUtils.js";
import { createServiceLogger } from "#src/logger/serviceLogger.js";
import {
  copyVerifiedMigrationFile,
  rejectMigrationSymlink,
  walkMigrationSource,
  type MigrationSourceVisitor,
} from "#src/project-storage/migration-source-walk.js";
import {
  archiveCompletedReceipt,
  cleanInactiveMigration,
  isExcludedMigrationFile,
  MIGRATION_RECEIPT,
  readMigrationReceipt,
  recoveryDirectory,
  removeReceipt,
  samePath,
  selectionIdSchema,
  isRelativeMigrationPath,
  verifyReceiptDatabase,
} from "#src/project-storage/migration-receipt.js";
import {
  CorruptDataDirectoryTarget,
  assertTaskDatabasePathIdentity,
  checkSidecars,
  commitTaskDatabaseSnapshot,
  fingerprint,
  identity,
  inspect,
  inspectFile,
  isMissing,
  loadSqlite,
  openWritableTaskDatabase,
  readTaskDatabaseDataVersion,
  reconcileRecoveryGroup,
  statStamp,
  verificationError,
  verifyMigrationTarget,
  verifyTaskDatabase,
  TASKS_INDEX_FILE,
} from "#src/project-storage/task-index-file-recovery.js";

export { CorruptDataDirectoryTarget };

const migrationLog = createServiceLogger("dataDirectoryMigration");

async function canonicalPath(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error) {
    if (!isMissing(error)) throw error;
    const parent = dirname(path);
    if (parent === path) throw error;
    return join(await canonicalPath(parent), basename(path));
  }
}

export function appConfigPath(base: string): Promise<string> {
  return canonicalPath(resolve(base, ".quin", "v2"));
}

async function readDataDirectorySelection(bootstrap: string) {
  const raw = await readJsonObjectFileForUpdate(bootstrap);
  const base = raw.dataBaseDir;
  if (base !== undefined && (typeof base !== "string" || !base.trim())) {
    throw verificationError("Invalid data directory pointer");
  }
  const selectionId = selectionIdSchema.safeParse(raw.dataDirectorySelectionId);
  return { raw, base: base ?? bootstrapDefaultBase(bootstrap), selectionId: selectionId.data };
}

function bootstrapDefaultBase(bootstrap: string): string {
  return dirname(dirname(dirname(bootstrap)));
}

function isInside(path: string, parent: string): boolean {
  const suffix = relative(parent, path);
  return suffix !== "" && suffix !== ".." && !suffix.startsWith(`..${sep}`) && !isAbsolute(suffix);
}

/**
 * 启动时核验「当前生效的数据目录」是否由一次已完成的迁移提交而来。
 * 只读证据：指针、凭据、库身份都必须互相印证；任何不一致都保留原文件并向上抛。
 */
export async function verifyDataDirectoryMigrationOnStartup(
  activeBaseDir: string,
  bootstrapSettingsFile: string,
  onCheck?: () => void,
  onCorruptSelected?: (path: string) => Promise<void>,
): Promise<void> {
  try {
    const target = await appConfigPath(activeBaseDir);
    if (!(await inspect(join(target, MIGRATION_RECEIPT)))) return;
    onCheck?.();
    const bootstrap = resolve(bootstrapSettingsFile);
    await withAtomicFileLock(bootstrap, async () => {
      const receipt = await readMigrationReceipt(target, bootstrap);
      if (!receipt) return;
      const { base, selectionId } = await readDataDirectorySelection(bootstrap);
      if (!samePath(await appConfigPath(base), target))
        throw verificationError("Migration target does not match the bootstrap settings");
      if (receipt.complete?.previousSelectionId && selectionId !== receipt.header.id)
        throw verificationError("Migration receipt does not match the bootstrap selection");
      await verifyReceiptDatabase(receipt, target, onCorruptSelected);
      // 指针和数据库都已验证；仅清理失败不能把已提交的迁移降级成打不开。
      await removeReceipt(receipt.path, receipt.file).catch((error) => {
        migrationLog.warn(undefined, "Unable to clear verified data directory migration receipt", {
          kind: classifyDatabaseStartupError(error),
        });
      });
    });
  } catch (error) {
    const kind = classifyDatabaseStartupError(error);
    migrationLog.warn(undefined, "Unable to verify selected data directory migration", { kind });
    if (kind !== "sql_failed") throw error;
    const native = error as { code?: string; errcode?: number } | undefined;
    const locked =
      native?.code === QUIN_FILE_LOCK_TIMEOUT_ERROR_CODE ||
      (typeof native?.errcode === "number" && (native.errcode & 0xff) === 6);
    throw verificationError(
      "Unable to verify selected data directory migration",
      locked ? "lock_timeout" : "open_failed",
      error,
    );
  }
}

interface DataDirectoryMigrationOptions {
  bootstrapSettingsFile: string;
  /** 指针提交前的副作用（上游用于把系统密钥登记到新根；Quin 的 safeStorage 不按路径分条目）。 */
  prepareCommit?: () => Promise<void>;
  commit: (
    selectionId: string | undefined,
    runRename?: AtomicWriteTextOptions["runRename"],
  ) => Promise<void>;
  confirmedTarget?: CorruptDataDirectoryTarget;
}

/** 调用者持有启动设置锁；唯一提交点是设置文件的原子替换。 */
export async function copyDataDirectory(
  oldBaseDir: string,
  newBaseDir: string,
  options: DataDirectoryMigrationOptions,
): Promise<void> {
  const source = await appConfigPath(oldBaseDir);
  const target = await appConfigPath(newBaseDir);
  const bootstrap = resolve(options.bootstrapSettingsFile);
  const selection = await readDataDirectorySelection(bootstrap);
  if (!samePath(await appConfigPath(selection.base), source)) {
    throw verificationError("A data directory change is already pending restart");
  }
  if (samePath(source, target)) {
    if (options.confirmedTarget)
      throw verificationError("Confirmed target now refers to the source");
    await options.prepareCommit?.();
    await options.commit(selection.selectionId);
    return;
  }
  if (isInside(target, source) || isInside(source, target))
    throw verificationError("Migration data directories must not overlap");
  const walkSource = (visit?: MigrationSourceVisitor) =>
    walkMigrationSource(
      source,
      (path) => isExcludedMigrationFile(path, !visit),
      (path) => isRelativeMigrationPath(path),
      visit,
    );
  await walkSource();

  const sourceDb = join(source, TASKS_INDEX_FILE);
  const targetDb = join(target, TASKS_INDEX_FILE);
  const receiptPath = join(target, MIGRATION_RECEIPT);
  let prior = await readMigrationReceipt(target, bootstrap);
  // 当前路径即使又指回源，也不能证明旧目标从未启动；只有未变化的已落盘代数才是新凭据的证据。
  if (
    prior &&
    (!prior.complete ||
      (prior.complete.previousSelectionId &&
        prior.complete.previousSelectionId === selection.selectionId))
  ) {
    if (!samePath(prior.header.source, source))
      throw verificationError("Previous migration source has changed");
    if (prior.complete || prior.artifacts.length > 0) {
      if (options.confirmedTarget)
        throw verificationError("Target migration changed while awaiting confirmation");
      // 先验证旧库整组已归档，再清理由未完成迁移独占创建的文件。若删除凭据后中断，原件仍完整。
      if (prior.recovery)
        await reconcileRecoveryGroup(
          target,
          recoveryDirectory(target, prior.header.id),
          prior.recovery,
          true,
        );
      await cleanInactiveMigration(prior, target);
      prior = null;
    }
  }
  const resumed = prior?.recovery && !prior.complete ? prior : null;
  if (resumed && options.confirmedTarget)
    throw verificationError("Target already has a different recovery intent");
  // 探测先于目标写入；确认请求沿异常退出设置写队列，再从同一保存重入核对。
  const verifiedTarget = resumed
    ? { database: null, recovery: resumed.recovery }
    : await verifyMigrationTarget(
        source,
        target,
        { stamp: statStamp(prior?.file ?? null), database: prior?.complete?.database },
        options.confirmedTarget,
      );
  let database = verifiedTarget.database;
  const recovery = verifiedTarget.recovery;
  const sourceFile = await inspectFile(sourceDb);
  const sourceSidecars = await checkSidecars(sourceDb);
  if (!sourceFile && sourceSidecars)
    throw verificationError("Source task database sidecar has no main file");
  let snapshotSource: import("node:sqlite").DatabaseSync | undefined;
  let runRename: AtomicWriteTextOptions["runRename"];
  let journal: Awaited<ReturnType<typeof open>> | undefined;
  let committed = false;
  let failed = false;
  const onCleanupError = (error: unknown) => {
    if (!committed && !failed) throw error;
    migrationLog.warn(undefined, "Data directory migration resource release failed", {
      kind: classifyDatabaseStartupError(error),
    });
  };
  try {
    if (
      recovery &&
      (!sourceFile ||
        !sourceFile.ino ||
        (await verifyTaskDatabase(sourceDb)) !== identity(sourceFile))
    ) {
      throw verificationError("No verified source task database for the selected recovery");
    }
    // 缺少代数不能作为证据（旧版本可能丢弃新字段）；先持设置锁落盘，路径保持不变。
    const previousSelectionId = selection.selectionId ?? randomUUID();
    if (!selection.selectionId) {
      await atomicWriteJson(
        bootstrap,
        { ...selection.raw, dataDirectorySelectionId: previousSelectionId },
        { useFileLock: false },
      );
    }
    await mkdir(target, { recursive: true });
    if (prior?.complete) await archiveCompletedReceipt(prior);
    else if (prior && !resumed) await removeReceipt(prior.path, prior.file);
    const header = resumed?.header ?? {
      event: "begin" as const,
      id: randomUUID(),
      source,
      target,
      bootstrap,
    };
    const receipt = (journal = await open(
      receiptPath,
      resumed ? constants.O_WRONLY | constants.O_APPEND : "wx",
      0o600,
    ));
    const receiptFile = await receipt.stat({ bigint: true });
    const record = (event: unknown) => receipt.writeFile(`${JSON.stringify(event)}\n`);
    if (resumed) {
      if (statStamp(receiptFile) !== statStamp(resumed.file)) {
        throw verificationError("Recovery receipt changed before resuming");
      }
    } else {
      await record(header);
      if (recovery) await record({ event: "recover", files: recovery });
      await receipt.sync();
    }
    if (recovery)
      await reconcileRecoveryGroup(target, recoveryDirectory(target, header.id), recovery);
    const createOwned = async (
      path: string,
      relativePath: string,
      mode: number,
      write: (file: Awaited<ReturnType<typeof open>>) => Promise<void>,
    ) => {
      await record({ event: "create", path: relativePath });
      const file = await open(path, "wx", mode);
      let owner: string;
      try {
        owner = identity(await file.stat({ bigint: true }));
        await record({ event: "own", identity: owner });
        await write(file);
      } finally {
        await file.close();
      }
      const finished = await inspectFile(path);
      if (!finished || identity(finished) !== owner)
        throw verificationError(`Migration artifact was replaced: ${path}`);
      await record({ event: "seal", fingerprint: fingerprint(finished) });
    };
    const existing = database ? [TASKS_INDEX_FILE] : [];
    await walkSource(async (path, directory) => {
      const from = join(source, path);
      const to = join(target, path);
      const targetInfo = await inspect(to);
      if (targetInfo && !(directory && targetInfo.isDirectory())) {
        existing.push(path);
        return false;
      }
      if (directory) {
        if (!targetInfo) await mkdir(to);
        return;
      }
      const sourceInfo = await inspect(from);
      if (sourceInfo?.isSymbolicLink()) rejectMigrationSymlink();
      if (!sourceInfo?.isFile())
        throw verificationError(`Source file changed while copying: ${from}`);
      await createOwned(to, path, Number(sourceInfo.mode & 0o777n), (file) =>
        copyVerifiedMigrationFile(from, to, sourceInfo, file),
      );
    });
    await options.prepareCommit?.();
    if (!database && sourceFile) {
      const { backup } = loadSqlite();
      await createOwned(targetDb, TASKS_INDEX_FILE, 0o600, async () => {
        assertTaskDatabasePathIdentity(sourceDb, sourceFile);
        const db = (snapshotSource = openWritableTaskDatabase(sourceDb));
        db.exec("PRAGMA busy_timeout = 0");
        assertTaskDatabasePathIdentity(sourceDb, sourceFile);
        if (db.prepare("PRAGMA page_count").get()?.page_count === 0)
          throw verificationError("Source task database has not been initialized");
        // data_version 只能在同一连接上比较；连接在备份期间保持空闲，不持有写事务。
        const version = readTaskDatabaseDataVersion(db);
        await backup(db, targetDb);
        // 已提交 WAL 包含在唯一的快照中；SQLite 负责收口日志，不手动复制 sidecar。
        const snapshot = openWritableTaskDatabase(targetDb);
        try {
          snapshot.exec("PRAGMA journal_mode = DELETE");
        } finally {
          snapshot.close();
        }
        runRename = (_rename, renameOnceSync) =>
          commitTaskDatabaseSnapshot(db, sourceDb, sourceFile, version, renameOnceSync);
      });
      database = await verifyTaskDatabase(targetDb);
      if (!database) throw verificationError("SQLite backup did not create a task database");
    }
    const currentSource = await inspectFile(sourceDb);
    if (
      sourceFile
        ? !currentSource || identity(sourceFile) !== identity(currentSource)
        : currentSource || (await checkSidecars(sourceDb))
    ) {
      throw verificationError("Source task database changed during migration");
    }
    const currentTarget = await inspectFile(targetDb);
    if (database !== (currentTarget ? identity(currentTarget) : null)) {
      throw verificationError("Target task database changed during migration");
    }
    await record({ event: "complete", existing, database, previousSelectionId });
    await receipt.sync();
    await receipt.close();
    journal = undefined;
    await options.commit(header.id, runRename);
    committed = true;
    // 已提交后清理失败不能回滚。下次启动只核验指针实际选中的目标和完成凭据。
    await removeReceipt(receiptPath, receiptFile).catch((error) => {
      migrationLog.warn(undefined, "Committed migration receipt will be verified on next startup", {
        kind: classifyDatabaseStartupError(error),
      });
    });
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    try {
      await journal?.close().catch(onCleanupError);
    } finally {
      try {
        snapshotSource?.close();
      } catch (error) {
        onCleanupError(error);
      }
    }
  }
}
