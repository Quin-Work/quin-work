import { access, rename, rm, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { dirname, join } from "node:path";

const DEFAULT_RETRY_DURATION_MS = 1_500;
const RETRY_DELAYS_MS = [25, 50, 100] as const;
const RETRY_ATTEMPTS_FIELD = "quinOfficialPluginCacheAttempts";
const TRANSIENT_ERROR_CODES = new Set(["EACCES", "EBUSY", "EEXIST", "ENOTEMPTY", "EPERM"]);

export interface OfficialPluginCacheRetryBudget {
  signal?: AbortSignal;
  deadlineAt: number;
  now: () => number;
  sleep: (delayMs: number) => void | Promise<void>;
}

export function createOfficialPluginCacheRetryBudget(input?: {
  signal?: AbortSignal;
  durationMs?: number;
  now?: () => number;
  sleep?: (delayMs: number) => void | Promise<void>;
}): OfficialPluginCacheRetryBudget {
  const now = input?.now ?? Date.now;
  return {
    signal: input?.signal,
    deadlineAt: now() + (input?.durationMs ?? DEFAULT_RETRY_DURATION_MS),
    now,
    // 重试等待必须可被启动预算打断：同步 Atomics.wait 期间定时器不会执行，
    // 超时信号只能事后判定。带 signal 的 delay 让 abort 立刻结束等待。
    sleep: input?.sleep ?? ((delayMs) => delay(delayMs, undefined, { signal: input?.signal })),
  };
}

export function isTransientOfficialPluginCacheFsError(
  error: unknown,
): error is NodeJS.ErrnoException {
  return (
    typeof error === "object" &&
    error !== null &&
    TRANSIENT_ERROR_CODES.has(String((error as NodeJS.ErrnoException).code))
  );
}

export function getOfficialPluginCacheRetryAttempts(error: unknown): number {
  if (typeof error !== "object" || error === null) return 1;
  const attempts = (error as Record<string, unknown>)[RETRY_ATTEMPTS_FIELD];
  return typeof attempts === "number" && Number.isFinite(attempts) ? attempts : 1;
}

export async function retryOfficialPluginCacheFs<T>(
  operation: () => T | Promise<T>,
  options?: {
    budget?: OfficialPluginCacheRetryBudget;
  },
): Promise<T> {
  const budget = options?.budget ?? createOfficialPluginCacheRetryBudget();
  let attempts = 0;
  while (true) {
    budget.signal?.throwIfAborted();
    attempts += 1;
    try {
      return await operation();
    } catch (error) {
      setRetryAttempts(error, attempts);
      const delayMs = RETRY_DELAYS_MS[attempts - 1];
      if (
        !isTransientOfficialPluginCacheFsError(error) ||
        delayMs === undefined ||
        budget.now() + delayMs > budget.deadlineAt
      ) {
        throw error;
      }
      await budget.sleep(delayMs);
    }
  }
}

export async function removeOfficialPluginCacheDirectory(
  path: string,
  budget = createOfficialPluginCacheRetryBudget(),
): Promise<void> {
  await retryOfficialPluginCacheFs(
    async () => {
      await rm(path, {
        force: true,
        maxRetries: 3,
        recursive: true,
        retryDelay: 25,
      });
    },
    { budget },
  );
}

export async function renameOfficialPluginCachePath(
  fromPath: string,
  toPath: string,
  budget: OfficialPluginCacheRetryBudget,
): Promise<void> {
  await retryOfficialPluginCacheFs(async () => await rename(fromPath, toPath), { budget });
}

export async function writeTextFileAtomicallyWithRetry(
  filePath: string,
  contents: string,
  budget: OfficialPluginCacheRetryBudget,
): Promise<void> {
  const temporaryPath = join(
    dirname(filePath),
    `.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  );
  try {
    await retryOfficialPluginCacheFs(async () => await writeFile(temporaryPath, contents), {
      budget,
    });
    await renameOfficialPluginCachePath(temporaryPath, filePath, budget);
  } catch (error) {
    try {
      await rm(temporaryPath, { force: true });
    } catch {
      // 清理临时文件失败不能覆盖真正的写入错误；下次启动会使用新的唯一临时文件。
    }
    throw error;
  }
}

/** 访问性探测：seed 源解析用它替代 existsSync，让每个探测点之间都能让出并复查取消信号。 */
export async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function setRetryAttempts(error: unknown, attempts: number): void {
  if (typeof error !== "object" || error === null) return;
  try {
    Object.defineProperty(error, RETRY_ATTEMPTS_FIELD, {
      configurable: true,
      value: attempts,
      writable: true,
    });
  } catch {
    // 某些第三方错误对象可能被冻结；此时日志退回 attempts=1，不改变原始异常。
  }
}
