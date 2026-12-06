import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, renameSync, rmSync } from "node:fs";
import { access, cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { appendPluginSourceCleanupError, cleanupPluginSourceBestEffort } from "./helpers.js";

/**
 * Windows 上刚写完的目录/文件常被杀毒与索引器短暂占用，`rename` 会抛 EPERM/EBUSY/EACCES。
 * 这类占用是瞬时的（几毫秒到几百毫秒），重试即可完成；POSIX 上几乎不会触发。
 */
async function renameWithRetry(
  from: string,
  to: string,
  attempts = 12,
  delayMs = 25,
): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      const transient = code === "EPERM" || code === "EBUSY" || code === "EACCES";
      if (!transient || attempt >= attempts) throw error;
      await new Promise((resolveDelay) => setTimeout(resolveDelay, delayMs * attempt));
    }
  }
}

export interface ActivateDirectoryAtomicallyInput {
  authorityPath?: string;
  prepare?: (stagedPath: string) => Promise<void>;
  signal?: AbortSignal;
  sourcePath?: string;
  targetPath: string;
}

export interface ReplaceDirectoryAtomicallyInput extends ActivateDirectoryAtomicallyInput {
  sourcePath: string;
}

export interface AtomicDirectoryActivation {
  finalize: () => Promise<void>;
  rollback: () => Promise<void>;
  transactionId: string;
}

interface AtomicTransactionRecordV1 {
  stageName: string;
  version: 1;
}

interface AtomicTransactionRecordV2 {
  authorityPath?: string;
  hadTarget: boolean;
  mode: "coordinated" | "standalone";
  ownerId: string;
  ownerPid: number;
  stageName: string;
  transactionId: string;
  version: 2;
}

type AtomicTransactionRecord = AtomicTransactionRecordV1 | AtomicTransactionRecordV2;

const atomicProcessOwnerId = randomUUID();
const activeAtomicReservations = new Set<string>();
const activeAtomicTargets = new Map<
  string,
  Pick<AtomicTransactionRecordV2, "authorityPath" | "hadTarget" | "mode" | "transactionId">
>();

function getAtomicRecoveryPaths(targetPath: string): {
  backupPath: string;
  transactionPath: string;
} {
  const parent = dirname(targetPath);
  const name = basename(targetPath);
  return {
    backupPath: join(parent, `.${name}.backup`),
    transactionPath: join(parent, `.${name}.transaction.json`),
  };
}

type AtomicGeneration = Pick<
  AtomicTransactionRecordV2,
  "authorityPath" | "hadTarget" | "mode" | "transactionId"
>;

/** 读取入口收集的磁盘事实。 */
interface AtomicTargetFacts {
  /** 本进程登记的活跃事务，否则为磁盘上的 v2 事务记录。 */
  generation?: AtomicGeneration;
  /** 事务仍由本进程或另一个存活进程持有。 */
  live: boolean;
  /** coordinated 事务的 transactionId 已写入权威状态。 */
  committed: boolean;
  targetExists: boolean;
  backupExists: boolean;
}

interface AtomicTargetDecision {
  /** 已提交的一代当前所在位置。 */
  read: "target" | "backup";
  /** 读的是 target，且没有仍在进行的未提交事务；只有 stable 的 target 可作为执行根。 */
  stable: boolean;
  /** 事务无人持有时的修复动作。 */
  repair: "none" | "restore_backup" | "drop_backup" | "drop_target";
}

/**
 * 原子事务的判定：所有读取入口只收集事实再调用这里，状态转换只有这一份。
 * 修复前各入口各写一套分支，同一磁盘状态下读到的一代或稳定性可能不同
 * （例如 writer 仍存活、权威状态已提交但 target 缺失时，一处返回不存在的 target，另一处返回 backup）。
 */
function decideAtomicState(facts: AtomicTargetFacts): AtomicTargetDecision {
  const { generation, live, committed, targetExists, backupExists } = facts;
  const repair = (action: AtomicTargetDecision["repair"]) => (live ? "none" : action);
  if (committed) {
    // 权威状态已带本事务：target 是新一代；target 异常缺失时退回完整的 backup。
    if (targetExists || !backupExists)
      return {
        read: "target",
        stable: true,
        repair: repair(backupExists ? "drop_backup" : "none"),
      };
    return { read: "backup", stable: false, repair: repair("restore_backup") };
  }
  if (live || generation?.mode === "coordinated") {
    // 未提交：backup 是上一代；没有 backup 时，事务开始前已存在的 target 仍是上一代。
    if (backupExists) return { read: "backup", stable: false, repair: repair("restore_backup") };
    if (generation?.hadTarget || !targetExists)
      return { read: "target", stable: !live, repair: "none" };
    // 首次安装尚未提交：target 不是已提交的一代。
    return { read: "backup", stable: false, repair: repair("drop_target") };
  }
  // 没有事务、v1 记录或无人持有的 standalone 事务：rename 本身就是提交点。
  if (targetExists || !backupExists)
    return { read: "target", stable: true, repair: backupExists ? "drop_backup" : "none" };
  return { read: "backup", stable: false, repair: "restore_backup" };
}

export function recoverAtomicTargetSync(targetPath: string): string {
  const parent = dirname(targetPath);
  const name = basename(targetPath);
  const { backupPath, transactionPath } = getAtomicRecoveryPaths(targetPath);
  const active = activeAtomicTargets.get(resolve(targetPath));

  const transaction = parseAtomicTransactionValue(
    (() => {
      try {
        return JSON.parse(readFileSync(transactionPath, "utf8")) as Partial<AtomicTransactionRecord>;
      } catch {
        return undefined;
      }
    })(),
  );

  const generation = active ?? (transaction?.version === 2 ? transaction : undefined);
  // marker 只表示事务已经开始，不能证明 writer 已退出。普通 overview/discovery
  // 读取若恢复仍活跃的事务，会抢走 rollback backup，甚至删除 writer 的 staging。
  // 读取活跃事务时返回“已提交的一代”：权威状态未带 transactionId 时读 backup，带 id 后读 target。
  const live =
    Boolean(active) || (transaction?.version === 2 && isAtomicTransactionOwnerAlive(transaction));
  const decision = decideAtomicState({
    generation,
    live,
    committed:
      generation?.mode === "coordinated" &&
      typeof generation.authorityPath === "string" &&
      authorityContainsTransactionSync(generation.authorityPath, generation.transactionId),
    targetExists: existsSync(targetPath),
    backupExists: existsSync(backupPath),
  });

  // 仍活跃的事务归 writer 所有：只回报已提交的一代，不清理 marker、staging 或 backup。
  if (live) return decision.read === "backup" ? backupPath : targetPath;

  if (decision.repair === "drop_backup") rmSync(backupPath, { force: true, recursive: true });
  if (decision.repair === "drop_target" || decision.repair === "restore_backup")
    rmSync(targetPath, { force: true, recursive: true });
  if (decision.repair === "restore_backup") renameSync(backupPath, targetPath);
  if (transaction?.stageName.startsWith(`.${name}.stage-`)) {
    rmSync(join(parent, transaction.stageName), { force: true, recursive: true });
  }
  rmSync(transactionPath, { force: true });
  return targetPath;
}

/**
 * 只读版本的原子目标解析：**不做修复**（不清理 marker/staging/backup）。
 * 配置加载器每次热重读都要读已安装插件根，读配置的路径上不能出现写盘动作；
 * 修复仍只发生在同步的 `recoverAtomicTargetSync`（发现/安装路径）。
 *
 * `files` 是这个目标依赖的事务记录（含协调事务的权威状态），加载器把它并进 watcher 的监听集合：
 * 原子安装提交时先写权威状态、再 rename，两处事件都要能把配置源叫醒。
 */
export async function readAtomicTarget(targetPath: string): Promise<{
  path: string;
  stable: boolean;
  files: string[];
}> {
  const { backupPath, transactionPath } = getAtomicRecoveryPaths(targetPath);
  const files = [transactionPath];
  const transaction = await readFile(transactionPath, "utf8")
    .then((text) => parseAtomicTransactionValue(JSON.parse(text) as Partial<AtomicTransactionRecord>))
    .catch(() => undefined);
  const active = activeAtomicTargets.get(resolve(targetPath));
  const generation = active ?? (transaction?.version === 2 ? transaction : undefined);
  let committed = false;
  if (generation?.mode === "coordinated" && generation.authorityPath) {
    const authority = await readAtomicTarget(generation.authorityPath);
    files.push(generation.authorityPath, ...authority.files);
    committed = await containsCacheTransactionId(authority.path, generation.transactionId);
  }
  const decision = decideAtomicState({
    generation,
    live:
      Boolean(active) || (transaction?.version === 2 && isAtomicTransactionOwnerAlive(transaction)),
    committed,
    targetExists: await pathExists(targetPath),
    backupExists: await pathExists(backupPath),
  });
  // backup 只是提交前的读取视图，不能成为 cwd、环境变量或命令里的执行根。
  return {
    path: decision.read === "backup" ? backupPath : targetPath,
    stable: decision.stable,
    files,
  };
}

/** 事务记录的唯一解析口径：同步/异步两个读取入口共用，避免一处放宽一处收紧。 */
function parseAtomicTransactionValue(
  parsed: Partial<AtomicTransactionRecord> | undefined,
): AtomicTransactionRecord | undefined {
  if (!parsed) return undefined;
  if (parsed.version === 1 && typeof parsed.stageName === "string") {
    return { stageName: parsed.stageName, version: 1 };
  }
  if (
    parsed.version === 2 &&
    typeof parsed.stageName === "string" &&
    typeof parsed.transactionId === "string" &&
    typeof parsed.ownerId === "string" &&
    Number.isSafeInteger(parsed.ownerPid) &&
    (parsed.ownerPid ?? 0) > 0 &&
    typeof parsed.hadTarget === "boolean" &&
    (parsed.mode === "coordinated" || parsed.mode === "standalone") &&
    (parsed.authorityPath === undefined || typeof parsed.authorityPath === "string")
  ) {
    return parsed as AtomicTransactionRecordV2;
  }
  return undefined;
}

/** 与同步版 `authorityContainsTransactionSync` 同一遍历口径，但不触发修复。 */
async function containsCacheTransactionId(
  targetPath: string,
  transactionId: string,
): Promise<boolean> {
  let value: unknown;
  try {
    value = JSON.parse(await readFile(targetPath, "utf8")) as unknown;
  } catch {
    return false;
  }
  const pending: unknown[] = [value];
  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || typeof current !== "object") continue;
    if (!Array.isArray(current) && "cacheTransactionId" in current) {
      const record = current as { cacheTransactionId?: unknown };
      if (record.cacheTransactionId === transactionId) return true;
    }
    pending.push(...(Array.isArray(current) ? current : Object.values(current)));
  }
  return false;
}

function isAtomicTransactionOwnerAlive(transaction: AtomicTransactionRecordV2): boolean {
  if (transaction.ownerPid === process.pid) {
    return transaction.ownerId === atomicProcessOwnerId;
  }
  try {
    process.kill(transaction.ownerPid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

function authorityContainsTransactionSync(authorityPath: string, transactionId: string): boolean {
  const readableAuthorityPath = recoverAtomicTargetSync(authorityPath);
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(readableAuthorityPath, "utf8")) as unknown;
  } catch {
    return false;
  }
  const pending: unknown[] = [value];
  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || typeof current !== "object") continue;
    if (!Array.isArray(current) && "cacheTransactionId" in current) {
      const record = current as { cacheTransactionId?: unknown };
      if (record.cacheTransactionId === transactionId) return true;
    }
    pending.push(...(Array.isArray(current) ? current : Object.values(current)));
  }
  return false;
}

async function writeAtomicTransaction(
  targetPath: string,
  stagePath: string,
  input: Pick<AtomicTransactionRecordV2, "authorityPath" | "hadTarget" | "mode" | "transactionId">,
): Promise<void> {
  const { transactionPath } = getAtomicRecoveryPaths(targetPath);
  const record: AtomicTransactionRecordV2 = {
    ...(input.authorityPath ? { authorityPath: resolve(input.authorityPath) } : {}),
    hadTarget: input.hadTarget,
    mode: input.mode,
    ownerId: atomicProcessOwnerId,
    ownerPid: process.pid,
    stageName: basename(stagePath),
    transactionId: input.transactionId,
    version: 2,
  };
  try {
    // in-process reservation 无法覆盖 CLI/Desktop 等多进程 writer。
    // marker 必须排他创建，避免第二个进程覆写仍存活事务的 owner 与 rollback 快照。
    await writeFile(transactionPath, `${JSON.stringify(record)}\n`, {
      encoding: "utf8",
      flag: "wx",
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw new Error(`Atomic directory activation is already active: ${targetPath}`, {
        cause: error,
      });
    }
    throw error;
  }
}

export async function replaceDirectoryAtomically(
  input: ReplaceDirectoryAtomicallyInput,
): Promise<void> {
  const activation = await activateDirectoryAtomically(input);
  await activation.finalize();
}

export async function activateDirectoryAtomically(
  input: ActivateDirectoryAtomicallyInput,
): Promise<AtomicDirectoryActivation> {
  throwIfAborted(input.signal);
  const parent = dirname(input.targetPath);
  const name = basename(input.targetPath);
  await mkdir(parent, { recursive: true });
  recoverAtomicTargetSync(input.targetPath);
  const stagingContainer = await mkdtemp(join(parent, `.${name}.stage-`));
  const stagedPath = join(stagingContainer, "content");
  const { backupPath, transactionPath } = getAtomicRecoveryPaths(input.targetPath);
  const targetKey = resolve(input.targetPath);
  const transactionId = randomUUID();
  let targetMoved = false;
  let committed = false;
  let transactionWritten = false;
  let ownershipActive = false;
  let reservationActive = false;

  try {
    // 固定 backup/marker 只能支持 single writer。允许第二个 activation
    // 覆盖内存 owner，并在失败清理时删除第一个事务的 marker，最终让 rollback 丢失快照。
    if (activeAtomicReservations.has(targetKey) || activeAtomicTargets.has(targetKey)) {
      throw new Error(`Atomic directory activation is already active: ${input.targetPath}`);
    }
    activeAtomicReservations.add(targetKey);
    reservationActive = true;
    // URL/settings marketplace 只有规范化 manifest，没有可复制的 source tree；
    // 仍需复用同一套 authority generation 与 rollback，不能退回直接覆盖 active 文件。
    if (input.sourcePath) {
      await cp(input.sourcePath, stagedPath, { force: true, recursive: true });
    } else {
      await mkdir(stagedPath, { recursive: true });
    }
    await input.prepare?.(stagedPath);
    throwIfAborted(input.signal);

    // 旧流程先 rm target 再 cp，下载后复制失败或取消会把最后可用缓存删掉。
    // staging 已完整准备后才进入提交点；提交点之后完成 rename/状态落盘，不再响应取消。
    const hadTarget = await pathExists(input.targetPath);
    activeAtomicTargets.set(targetKey, {
      ...(input.authorityPath ? { authorityPath: resolve(input.authorityPath) } : {}),
      hadTarget,
      mode: input.authorityPath ? "coordinated" : "standalone",
      transactionId,
    });
    ownershipActive = true;
    await writeAtomicTransaction(input.targetPath, stagingContainer, {
      ...(input.authorityPath ? { authorityPath: input.authorityPath } : {}),
      hadTarget,
      mode: input.authorityPath ? "coordinated" : "standalone",
      transactionId,
    });
    transactionWritten = true;
    if (hadTarget) {
      await renameWithRetry(input.targetPath, backupPath);
      targetMoved = true;
    }
    try {
      await renameWithRetry(stagedPath, input.targetPath);
      committed = true;
    } catch (error) {
      if (targetMoved && !(await pathExists(input.targetPath))) {
        try {
          await rename(backupPath, input.targetPath);
          targetMoved = false;
        } catch (rollbackError) {
          throw appendPluginSourceCleanupError(error, rollbackError);
        }
      }
      await cleanupPluginSourceBestEffort(async () => {
        await rm(transactionPath, { force: true });
      });
      transactionWritten = false;
      activeAtomicTargets.delete(targetKey);
      ownershipActive = false;
      throw error;
    }
    await cleanupPluginSourceBestEffort(async () => {
      await rm(stagingContainer, { force: true, recursive: true });
    });
    let settled = false;
    return {
      finalize: async () => {
        if (settled) return;
        settled = true;
        try {
          if (targetMoved) {
            // 权威状态带同一 transactionId 落盘后才删除 backup。
            await cleanupPluginSourceBestEffort(async () => {
              await rm(backupPath, { force: true, recursive: true });
            });
          }
          await cleanupPluginSourceBestEffort(async () => {
            await rm(transactionPath, { force: true });
          });
        } finally {
          activeAtomicTargets.delete(targetKey);
          activeAtomicReservations.delete(targetKey);
          ownershipActive = false;
          reservationActive = false;
        }
      },
      rollback: async () => {
        if (settled) return;
        try {
          // 依赖 closure 的后续插件或 installed state 写入失败时，撤销已激活目录。
          await rm(input.targetPath, { force: true, recursive: true });
          if (targetMoved) await rename(backupPath, input.targetPath);
          await cleanupPluginSourceBestEffort(async () => {
            await rm(transactionPath, { force: true });
          });
          settled = true;
        } finally {
          activeAtomicTargets.delete(targetKey);
          activeAtomicReservations.delete(targetKey);
          ownershipActive = false;
          reservationActive = false;
        }
      },
      transactionId,
    };
  } finally {
    if (!committed) {
      await cleanupPluginSourceBestEffort(async () => {
        await rm(stagingContainer, { force: true, recursive: true });
      });
      if (transactionWritten && !targetMoved) {
        await cleanupPluginSourceBestEffort(async () => {
          await rm(transactionPath, { force: true });
        });
      }
      if (ownershipActive) activeAtomicTargets.delete(targetKey);
      if (reservationActive) activeAtomicReservations.delete(targetKey);
    }
  }
}

export async function writeFileAtomically(path: string, data: string | Uint8Array): Promise<void> {
  const parent = dirname(path);
  const name = basename(path);
  await mkdir(parent, { recursive: true });
  recoverAtomicTargetSync(path);
  const temporaryPath = join(parent, `.${name}.stage-${randomUUID()}`);
  const { backupPath, transactionPath } = getAtomicRecoveryPaths(path);
  const transactionId = randomUUID();
  let targetMoved = false;
  let committed = false;
  try {
    await writeFile(temporaryPath, data);
    try {
      // POSIX 可直接原子替换同目录文件，不制造 target 缺失窗口。
      // Windows 若拒绝覆盖已有目标，再进入带确定性 backup 的可恢复路径。
      await renameWithRetry(temporaryPath, path);
      committed = true;
      return;
    } catch (replaceError) {
      if (!(await pathExists(path))) throw replaceError;
    }
    await writeAtomicTransaction(path, temporaryPath, {
      hadTarget: true,
      mode: "standalone",
      transactionId,
    });
    await rename(path, backupPath);
    targetMoved = true;
    try {
      await rename(temporaryPath, path);
      committed = true;
    } catch (error) {
      if (targetMoved && !(await pathExists(path))) {
        try {
          await rename(backupPath, path);
          targetMoved = false;
        } catch (rollbackError) {
          throw appendPluginSourceCleanupError(error, rollbackError);
        }
      }
      throw error;
    }
  } finally {
    await cleanupPluginSourceBestEffort(async () => {
      await rm(temporaryPath, { force: true });
    });
    if (committed && targetMoved) {
      await cleanupPluginSourceBestEffort(async () => {
        await rm(backupPath, { force: true });
      });
    }
    if (committed || !targetMoved) {
      await cleanupPluginSourceBestEffort(async () => {
        await rm(transactionPath, { force: true });
      });
    }
  }
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function throwIfAborted(signal: AbortSignal | undefined): void {
  if (!signal?.aborted) return;
  const error = new Error("Plugin operation cancelled");
  error.name = "AbortError";
  throw error;
}
