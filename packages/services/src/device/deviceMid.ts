import { createUuid } from "@quin/shared";
import { mkdir, open, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { getAppConfigDir } from "../paths.js";

/**
 * 设备身份（deviceMid）的读写收口。
 *
 * deviceMid 不是遥测数据，而是**跨端共享的设备标识**：Quin Work endpoint 的 `X-Device-Mid`
 * header（`/api/v1/quin-plan/billing/balance` 把它当必填，缺了会返回 400 parameter error）、
 * 反馈与 onboarding 记录都读它。因此本模块不产生任何外发数据，只维护本地身份文件。
 *
 * 磁盘文件名沿用历史名称 `telemetry-state.json`：CLI、Desktop、远端 server 读写同一路径与字段，
 * 改名等于重置用户的设备身份，所以必须保持不变。
 */

const LOCK_RETRY_DELAY_MS = 10;
const LOCK_RETRY_COUNT = 200;
const LOCK_STALE_MS = 5 * 60 * 1000;

/** 身份文件里与本模块相关的字段；其余字段由其它进程维护，读改写时必须原样保留。 */
interface DeviceState {
  deviceMid?: string;
}

interface DeviceLockOwner {
  pid: number;
  createdAt: number;
}

const deviceMidCacheByStateFile = new Map<string, Promise<string>>();

function resolveDeviceStateFile(homeDir?: string): string {
  if (homeDir) {
    return join(homeDir, ".quin", "v2", "telemetry-state.json");
  }
  return join(getAppConfigDir(), "telemetry-state.json");
}

function resolveDeviceStateLockFile(homeDir?: string): string {
  if (homeDir) {
    return join(homeDir, ".quin", "v2", "telemetry-state.lock");
  }
  return join(getAppConfigDir(), "telemetry-state.lock");
}

async function readDeviceState(homeDir?: string): Promise<Record<string, unknown>> {
  try {
    const raw = await readFile(resolveDeviceStateFile(homeDir), "utf-8");
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === "object" && parsed ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function writeDeviceState(
  state: Record<string, unknown>,
  homeDir?: string,
): Promise<void> {
  const deviceStateFile = resolveDeviceStateFile(homeDir);
  await mkdir(dirname(deviceStateFile), { recursive: true });
  await writeFile(deviceStateFile, JSON.stringify(state, null, 2), "utf-8");
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function readDeviceLockOwner(lockFile: string): Promise<DeviceLockOwner | null> {
  try {
    const raw = await readFile(lockFile, "utf-8");
    const parsed = JSON.parse(raw) as Partial<DeviceLockOwner>;
    if (
      typeof parsed.pid === "number" &&
      Number.isInteger(parsed.pid) &&
      parsed.pid > 0 &&
      typeof parsed.createdAt === "number" &&
      Number.isFinite(parsed.createdAt)
    ) {
      return { pid: parsed.pid, createdAt: parsed.createdAt };
    }
  } catch {
    return null;
  }

  return null;
}

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (
      error instanceof Error && "code" in error && (error as NodeJS.ErrnoException).code !== "ESRCH"
    );
  }
}

async function removeStaleDeviceLockIfNeeded(
  lockFile: string,
  timestamp: number,
): Promise<boolean> {
  try {
    const metadata = await stat(lockFile);
    if (timestamp - metadata.mtimeMs < LOCK_STALE_MS) {
      const owner = await readDeviceLockOwner(lockFile);
      if (!owner || isProcessAlive(owner.pid)) {
        return false;
      }
    }

    await unlink(lockFile).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

/**
 * 在设备身份文件锁内执行一次读改写。
 *
 * 锁文件会写入 owner pid：崩溃/强退留下的孤儿锁按 mtime 与 pid 判定后自动回收，
 * 避免用户目录里一个陈旧文件把设备身份永久锁死。
 */
async function withDeviceStateLock<T>(
  homeDir: string | undefined,
  run: (state: Record<string, unknown>) => Promise<T>,
): Promise<T> {
  const lockFile = resolveDeviceStateLockFile(homeDir);
  await mkdir(dirname(lockFile), { recursive: true });

  for (let attempt = 0; attempt < LOCK_RETRY_COUNT; attempt += 1) {
    try {
      const handle = await open(lockFile, "wx");
      try {
        await handle.writeFile(
          JSON.stringify({ pid: process.pid, createdAt: Date.now() }),
          "utf-8",
        );
        const state = await readDeviceState(homeDir);
        return await run(state);
      } finally {
        await handle.close();
        await unlink(lockFile).catch(() => {});
      }
    } catch (error) {
      const isLockConflict =
        error instanceof Error &&
        "code" in error &&
        (error as NodeJS.ErrnoException).code === "EEXIST";
      if (!isLockConflict) {
        throw error;
      }

      const removedStaleLock = await removeStaleDeviceLockIfNeeded(lockFile, Date.now());
      if (removedStaleLock) {
        continue;
      }

      await sleep(LOCK_RETRY_DELAY_MS);
    }
  }

  throw new Error("Device state lock timeout");
}

export interface EnsureDeviceMidOptions {
  homeDir?: string;
  randomUUID?: () => string;
}

function rememberDeviceMid(deviceStateFile: string, deviceMid: string): string {
  deviceMidCacheByStateFile.set(deviceStateFile, Promise.resolve(deviceMid));
  return deviceMid;
}

/** 调用方必须已持有身份文件锁；只在 state 缺失 deviceMid 时生成并写回。 */
export async function ensureDeviceMidInLockedState(
  state: Record<string, unknown>,
  options: EnsureDeviceMidOptions,
): Promise<string> {
  const deviceStateFile = resolveDeviceStateFile(options.homeDir);
  const existing = (state as DeviceState).deviceMid;
  if (typeof existing === "string" && existing) {
    return rememberDeviceMid(deviceStateFile, existing);
  }

  const deviceMid = (options.randomUUID ?? createUuid)();
  state.deviceMid = deviceMid;
  await writeDeviceState(state, options.homeDir);
  return rememberDeviceMid(deviceStateFile, deviceMid);
}

/**
 * 确保身份文件里存在 deviceMid 并返回它。
 *
 * 远端 quin-server 所在主机没有 Desktop main 进程，过去没有任何进程会在那里写身份文件，
 * 而 `buildQuinSourceHeaders()` 只读不生成，于是远端发往 Quin Work endpoint 的请求永远缺
 * `X-Device-Mid`，billing/balance 被服务端拒绝为 parameter error。这里让远端 server 启动时
 * 调用本函数补写：同一个文件、同一个字段、同一把锁，与同机 CLI 得到同一个设备身份。
 */
export function ensureTelemetryDeviceMid(
  options: EnsureDeviceMidOptions = {},
): Promise<string> {
  const deviceStateFile = resolveDeviceStateFile(options.homeDir);
  const cached = deviceMidCacheByStateFile.get(deviceStateFile);
  if (cached) {
    return cached;
  }

  // 按 state 文件缓存读取 promise：高频调用不应每次都去抢身份文件锁。
  const pending = withDeviceStateLock(options.homeDir, async (state) =>
    ensureDeviceMidInLockedState(state, options),
  ).catch((error) => {
    if (deviceMidCacheByStateFile.get(deviceStateFile) === pending) {
      deviceMidCacheByStateFile.delete(deviceStateFile);
    }
    throw error;
  });
  deviceMidCacheByStateFile.set(deviceStateFile, pending);
  return pending;
}
