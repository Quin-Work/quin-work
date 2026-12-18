/* 数据目录迁移凭据：逐条追加的事件账本，只用于证明目标目录里哪些文件由本次迁移独占创建。 */
import { copyFile, open, readFile, unlink } from "node:fs/promises";
import { constants, type BigIntStats } from "node:fs";
import { randomUUID } from "node:crypto";
import { join, relative } from "node:path";
import { z } from "zod";
import { classifyDatabaseStartupError } from "@quin/shared";
import {
  assertReceiptDatabaseIdentity,
  checkSidecars,
  fingerprint,
  identity,
  inspect,
  inspectFile,
  recoveryGroupSchema,
  statStamp,
  verificationError,
  verifyTaskDatabase,
  TASKS_INDEX_FILE,
  TASKS_INDEX_SIDECARS,
  type RecoveryGroup,
} from "#src/project-storage/task-index-file-recovery.js";

export const MIGRATION_RECEIPT = ".data-directory-migration.jsonl";
export const selectionIdSchema = z.uuid();
const relativeFile = z
  .string()
  .refine((path) =>
    path
      .split("/")
      .every(
        (part) =>
          part &&
          part !== "." &&
          part !== ".." &&
          (process.platform !== "win32" || !/[\\:]|[ .]$/.test(part)),
      ),
  );
const migrationEventSchema = z.discriminatedUnion("event", [
  z.object({
    event: z.literal("begin"),
    id: z.uuid(),
    source: z.string(),
    target: z.string(),
    bootstrap: z.string(),
  }),
  z.object({ event: z.literal("recover"), files: recoveryGroupSchema }).strict(),
  z.object({ event: z.literal("create"), path: relativeFile }),
  z.object({ event: z.literal("own"), identity: z.string() }),
  z.object({ event: z.literal("seal"), fingerprint: z.string() }),
  z.object({
    event: z.literal("complete"),
    existing: z.array(relativeFile),
    database: z.string().nullable(),
    previousSelectionId: selectionIdSchema.optional(),
  }),
]);
type MigrationEvent = z.infer<typeof migrationEventSchema>;
export type MigrationHeader = Extract<MigrationEvent, { event: "begin" }>;
export type MigrationCompletion = Extract<MigrationEvent, { event: "complete" }>;
export interface MigrationArtifact {
  path: string;
  identity?: string;
  fingerprint?: string;
}

export function samePath(a: string, b: string): boolean {
  return relative(a, b) === "";
}

/** 凭据里的相对路径必须逐段合法：拒绝空段、`.`/`..`，Windows 还拒绝反斜杠、盘符与结尾点/空格。 */
export function isRelativeMigrationPath(path: string): boolean {
  return relativeFile.safeParse(path).success;
}

export async function readMigrationReceipt(target: string, bootstrap: string) {
  const path = join(target, MIGRATION_RECEIPT);
  const file = await inspectFile(path);
  if (!file) return null;
  const raw = await readFile(path, "utf8");
  if (statStamp(file) !== statStamp(await inspectFile(path))) {
    throw verificationError("Data directory migration receipt changed during verification");
  }
  const artifacts: MigrationArtifact[] = [];
  const seen = new Set<string>();
  let header: MigrationHeader | undefined;
  let complete: MigrationCompletion | undefined;
  let recovery: RecoveryGroup | undefined;
  try {
    // 追加记录总在下一项文件操作之前；尾部被截断时不猜测是否执行了该操作。
    if (!raw.endsWith("\n")) throw new Error("Unterminated migration receipt");
    for (const line of raw.slice(0, -1).split("\n")) {
      const entry = migrationEventSchema.parse(JSON.parse(line));
      const last = artifacts.at(-1);
      if (complete) throw new Error("Unexpected event after completion");
      if (!header) {
        if (
          entry.event !== "begin" ||
          !samePath(entry.target, target) ||
          !samePath(entry.bootstrap, bootstrap) ||
          samePath(entry.source, target)
        ) {
          throw new Error("Invalid migration roots");
        }
        header = entry;
        continue;
      }
      switch (entry.event) {
        case "recover":
          if (recovery || last) throw new Error("Misplaced database recovery intent");
          recovery = entry.files;
          break;
        case "create": {
          const key = process.platform === "win32" ? entry.path.toLowerCase() : entry.path;
          if (
            seen.has(key) ||
            (last && last.fingerprint === undefined) ||
            isExcludedMigrationFile(entry.path, true)
          )
            throw new Error("Invalid migration artifact");
          seen.add(key);
          artifacts.push({ path: entry.path });
          break;
        }
        case "own":
          if (!last || last.identity !== undefined) throw new Error("Missing artifact intent");
          last.identity = entry.identity;
          break;
        case "seal":
          if (!last?.identity || last.fingerprint !== undefined)
            throw new Error("Missing artifact ownership");
          last.fingerprint = entry.fingerprint;
          break;
        case "complete":
          if (last && last.fingerprint === undefined)
            throw new Error("Incomplete migration artifact");
          if (entry.previousSelectionId === header.id)
            throw new Error("Invalid migration selection generation");
          complete = entry;
          break;
        default:
          throw new Error("Unexpected migration header");
      }
    }
  } catch (error) {
    throw verificationError(
      "Cannot verify the data directory migration receipt",
      "open_failed",
      error,
    );
  }
  if (!header) throw verificationError("Missing data directory migration header");
  return { path, file, header, artifacts, complete, recovery };
}

export type MigrationReceipt = NonNullable<Awaited<ReturnType<typeof readMigrationReceipt>>>;

export async function removeReceipt(path: string, expected: BigIntStats): Promise<void> {
  const file = await inspectFile(path);
  if (!file) return;
  if (identity(file) !== identity(expected) || file.ino === 0n || file.nlink !== 1n) {
    throw verificationError("Cannot establish migration receipt ownership");
  }
  await unlink(path);
}

export function recoveryDirectory(target: string, id: string): string {
  return join(target, `${MIGRATION_RECEIPT}.recovery-${id}`);
}

export function isExcludedMigrationFile(path: string, includeDatabase = false): boolean {
  const name = process.platform === "win32" ? path.toLowerCase() : path;
  const file = name.split("/").at(-1)!;
  // 内置模型缓存刷新会在扫描后释放锁或替换临时文件；它们不是可迁移的业务数据。
  const providerWriteArtifact =
    name.startsWith("runtime/provider/") &&
    /^\.?quin-builtin(?:-refresh)?\.json\.(?:lock|.+\.tmp)$/.test(file);
  return (
    providerWriteArtifact ||
    file === "setting.json" ||
    file.startsWith("setting.json.") ||
    name === MIGRATION_RECEIPT ||
    name.startsWith(`${MIGRATION_RECEIPT}.`) ||
    (!includeDatabase && name === TASKS_INDEX_FILE) ||
    TASKS_INDEX_SIDECARS.some((suffix) => name === `${TASKS_INDEX_FILE}${suffix}`)
  );
}

async function artifactPath(root: string, path: string): Promise<string> {
  const parts = path.split("/");
  let parent = root;
  for (const part of parts.slice(0, -1)) {
    parent = join(parent, part);
    const info = await inspect(parent);
    if (info && !info.isDirectory())
      throw verificationError(`Invalid migration directory: ${parent}`);
  }
  return join(parent, parts.at(-1)!);
}

export async function verifyReceiptDatabase(
  receipt: MigrationReceipt,
  target: string,
  onCorruptSelected?: (path: string) => Promise<void>,
) {
  const path = join(target, TASKS_INDEX_FILE);
  const file = await inspectFile(path);
  const expected = assertReceiptDatabaseIdentity(receipt.complete?.database, file);
  let actual: string | null;
  try {
    actual = await verifyTaskDatabase(path);
  } catch (error) {
    if (
      !onCorruptSelected ||
      !expected ||
      file?.nlink !== 1n ||
      classifyDatabaseStartupError(error) !== "corrupt"
    ) {
      throw error;
    }
    // 先证明仍是完成凭据所指的原库；替换文件即使也坏了，也不能进入原库修复流程。
    const current = await inspectFile(path);
    if (current?.nlink !== 1n || statStamp(file) !== statStamp(current)) {
      throw verificationError("Selected task database changed during verification");
    }
    await onCorruptSelected(path);
    actual = await verifyTaskDatabase(path);
  }
  if (expected !== actual) {
    throw verificationError("Selected task database does not match its migration receipt");
  }
}

export async function cleanInactiveMigration(
  receipt: MigrationReceipt,
  target: string,
): Promise<void> {
  const owned: { path: string; artifact: MigrationArtifact }[] = [];
  for (const artifact of receipt.artifacts) {
    const path = await artifactPath(target, artifact.path);
    const file = await inspectFile(path);
    if (artifact.path === TASKS_INDEX_FILE && (await checkSidecars(path))) {
      throw verificationError("Cannot establish ownership of target SQLite sidecars");
    }
    if (!file) continue;
    if (
      file.ino === 0n ||
      file.nlink !== 1n ||
      artifact.identity !== identity(file) ||
      (artifact.fingerprint !== undefined && artifact.fingerprint !== fingerprint(file))
    ) {
      throw verificationError(`Cannot establish ownership of migration artifact: ${path}`);
    }
    if (artifact.path === TASKS_INDEX_FILE && artifact.fingerprint !== undefined)
      await verifyTaskDatabase(path);
    owned.push({ path, artifact });
  }
  // 确认所有产物后才清理。调用者持有启动设置锁，且已证明凭据从未生效。
  for (const { path, artifact } of owned) {
    const file = await inspectFile(path);
    if (!file) continue;
    if (
      file.nlink !== 1n ||
      artifact.identity !== identity(file) ||
      (artifact.fingerprint !== undefined && artifact.fingerprint !== fingerprint(file))
    ) {
      throw verificationError(`Migration artifact changed: ${path}`);
    }
    await unlink(path);
  }
  await removeReceipt(receipt.path, receipt.file);
}

export async function archiveCompletedReceipt(receipt: MigrationReceipt): Promise<void> {
  // 指针现在指回源，不证明已完成的旧目标从未使用过。保留凭据与旧产物，不走半成品清理。
  const archive = `${receipt.path}.${receipt.header.id}-${randomUUID()}.record`;
  await copyFile(receipt.path, archive, constants.COPYFILE_EXCL);
  const file = await open(archive, "r+");
  try {
    await file.sync();
  } finally {
    await file.close();
  }
  if (statStamp(await inspectFile(receipt.path)) !== statStamp(receipt.file)) {
    throw verificationError("Completed migration receipt changed while archiving");
  }
  await removeReceipt(receipt.path, receipt.file);
}
