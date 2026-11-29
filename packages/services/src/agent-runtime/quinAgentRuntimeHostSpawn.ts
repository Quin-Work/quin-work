import { spawn } from "node:child_process";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { createServiceLogger } from "#src/logger/serviceLogger.js";
import { shouldSpawnInDetachedProcessGroup } from "#src/process/processTreeTerminator.js";
import type { WindowsRuntimeHost } from "#src/windows-runtime-host/contract.js";
import { spawnWindowsRuntimeHost } from "#src/windows-runtime-host/index.js";

/** 显式关闭 Job host（E2E 夹具、排障、以及需要旧 taskkill 语义的部署）。 */
export const QUIN_RUNTIME_HOST_DISABLE_ENV = "QUIN_RUNTIME_HOST_DISABLE";

const hostLog = createServiceLogger("quin-agent");

export type QuinAgentRuntimeSpawnFallbackReason =
  | "unsupported-platform"
  | "disabled"
  | "host-unavailable";

export interface QuinAgentRuntimeSpawnRequest {
  command: string;
  args: string[];
  cwd: string;
  env: NodeJS.ProcessEnv;
  /** 启动 admission：abort 时必须让整个启动失败，而不是静默降级成回退进程。 */
  signal: AbortSignal;
  workspaceKey: string;
}

export interface QuinAgentRuntimeSpawnResult {
  child: ChildProcessWithoutNullStreams;
  /** 仅 Job host 路径存在；undefined 表示已回退到 `taskkill /T` 进程树回收。 */
  windowsRuntime?: WindowsRuntimeHost;
  /** CLI 根进程 PID。Job host 路径取自启动握手，回退路径取自 ChildProcess。 */
  runtimePid: number | undefined;
  /** 原生 helper 的 PID，只出现在 Job host 路径，不能当成 CLI 身份。 */
  runtimeHostPid: number | undefined;
  fallbackReason?: QuinAgentRuntimeSpawnFallbackReason;
}

function isRuntimeHostDisabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env[QUIN_RUNTIME_HOST_DISABLE_ENV]?.trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "yes";
}

/**
 * 回退路径：与 Job host 出现前完全一致的普通 spawn。
 * Windows 保持非 detached，回收仍由 `taskkill /T` 进程树完成。
 */
function spawnFallbackChild(
  request: QuinAgentRuntimeSpawnRequest,
): ChildProcessWithoutNullStreams {
  return spawn(request.command, request.args, {
    cwd: request.cwd,
    detached: shouldSpawnInDetachedProcessGroup(),
    env: request.env,
    stdio: ["pipe", "pipe", "pipe"],
  });
}

function logFallback(
  request: QuinAgentRuntimeSpawnRequest,
  reason: QuinAgentRuntimeSpawnFallbackReason,
  detail: { stage: string; error?: unknown },
): void {
  const payload = {
    workspaceKey: request.workspaceKey,
    reason,
    stage: detail.stage,
    command: request.command,
    ...(detail.error instanceof Error
      ? { errorName: detail.error.name, errorMessage: detail.error.message }
      : detail.error === undefined
        ? {}
        : { error: String(detail.error) }),
  };
  if (reason === "unsupported-platform") {
    // 非 Windows 本来就没有 Job host，这不是降级，不能按告警刷日志。
    hostLog.debug(undefined, "Quin Work agent runtime uses process group cleanup", payload);
    return;
  }
  hostLog.warn(
    undefined,
    "Quin Work agent runtime Job host unavailable; falling back to taskkill /T process tree cleanup",
    payload,
  );
}

function fallback(
  request: QuinAgentRuntimeSpawnRequest,
  reason: QuinAgentRuntimeSpawnFallbackReason,
  detail: { stage: string; error?: unknown },
): QuinAgentRuntimeSpawnResult {
  logFallback(request, reason, detail);
  const child = spawnFallbackChild(request);
  return {
    child,
    runtimePid: child.pid,
    runtimeHostPid: undefined,
    fallbackReason: reason,
  };
}

/**
 * 优先用 Job host 托管 CLI（Windows），任何一步失败都回退到普通 spawn + `taskkill /T`：
 * 非 Windows、显式禁用、helper 缺失、helper 进程起不来、控制握手失败/超时。
 *
 * 握手（`ready()`）在这里完成，因此返回时 CLI 根 PID 已知；CLI 仍处于 suspended，
 * 调用方安装完监听、确认 admission 之后才允许 `start()` resume。
 */
export async function spawnQuinAgentRuntime(
  request: QuinAgentRuntimeSpawnRequest,
): Promise<QuinAgentRuntimeSpawnResult> {
  // 取消不是「Job host 不可用」：必须整体失败，不能降级成回退进程继续跑。
  request.signal.throwIfAborted();
  if (process.platform !== "win32") {
    return fallback(request, "unsupported-platform", { stage: "platform" });
  }
  if (isRuntimeHostDisabled()) {
    return fallback(request, "disabled", { stage: "env" });
  }

  let windowsRuntime: WindowsRuntimeHost | undefined;
  try {
    windowsRuntime = await spawnWindowsRuntimeHost({
      command: request.command,
      args: request.args,
      cwd: request.cwd,
      env: request.env,
      signal: request.signal,
    });
    const runtimePid = await windowsRuntime.ready();
    return {
      child: windowsRuntime.child,
      windowsRuntime,
      runtimePid,
      runtimeHostPid: windowsRuntime.child.pid,
    };
  } catch (error) {
    request.signal.throwIfAborted();
    // helper 可能已启动但握手失败：先收回它，避免留下一个空转的原生进程。
    // 未归组的 suspended CLI 不存在——Job 归组发生在创建属性里，helper 消失即 Job 关闭。
    try {
      windowsRuntime?.child.kill();
    } catch {
      /* helper 已退出时 kill 会失败，这里不影响回退。 */
    }
    return fallback(request, "host-unavailable", { stage: "spawn", error });
  }
}

/** 只判定策略、不启动任何进程：供排障与测试断言「这个环境下会走哪条回收路径」。 */
export function resolveQuinAgentRuntimeSpawnStrategy(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
): "windows-runtime-host" | QuinAgentRuntimeSpawnFallbackReason {
  if (platform !== "win32") return "unsupported-platform";
  if (isRuntimeHostDisabled(env)) return "disabled";
  return "windows-runtime-host";
}
