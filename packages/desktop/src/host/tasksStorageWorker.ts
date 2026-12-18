import { parentPort, workerData } from "node:worker_threads";
import { realpath } from "node:fs/promises";
import { z } from "zod";
import {
  hasTasksIndexWalFrames,
  prepareTasksIndexStorage,
  verifyConfiguredDataDirectoryMigrationOnStartup,
  verifyTasksIndexStorageIntegrity,
} from "@quin/services/storage-startup";
import {
  classifyDatabaseStartupError,
  databaseStartupErrorDetails,
  databaseMigrationFactsSchema,
} from "@quin/shared";

const data = z
  .object({ path: z.string().min(1) })
  .strict()
  .parse(workerData);
try {
  const onProgress: Parameters<typeof prepareTasksIndexStorage>[1] = (phase, migration) =>
    parentPort?.postMessage({ type: "progress", phase, migration });
  // 必须在任何开库动作之前读 WAL 证据：SQLite 一开库就会恢复并回收侧车。
  const hasWalFrames = await hasTasksIndexWalFrames(data.path);
  let checked = false;
  // 迁移凭据可能落后于启动路径；只在验证方确认选中目录和主库身份后才就地修复目标库。
  await verifyConfiguredDataDirectoryMigrationOnStartup(
    () => onProgress("checking"),
    async (path) => {
      const [selectedPath, workerPath] = await Promise.all([realpath(path), realpath(data.path)]);
      const matches =
        process.platform === "win32"
          ? selectedPath.toLowerCase() === workerPath.toLowerCase()
          : selectedPath === workerPath;
      if (!matches) {
        throw Object.assign(new Error("Verified task storage does not match the worker database"), {
          kind: "open_failed",
        });
      }
      await verifyTasksIndexStorageIntegrity(path, onProgress, { waitForLock: false });
      checked = true;
    },
  );
  await prepareTasksIndexStorage(
    data.path,
    onProgress,
    {},
    checked ? "checked" : hasWalFrames ? "wal" : "unchecked",
  );
  parentPort?.postMessage({ type: "done" });
} catch (error) {
  const migration = databaseMigrationFactsSchema.safeParse(
    error && typeof error === "object"
      ? (error as { startupMigration?: unknown }).startupMigration
      : undefined,
  );
  parentPort?.postMessage({
    type: "failed",
    migration: migration.success ? migration.data : undefined,
    errorCode: classifyDatabaseStartupError(error),
    ...databaseStartupErrorDetails(error),
  });
} finally {
  parentPort?.close();
}
