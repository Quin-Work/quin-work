import { fork as nodeFork, type ForkOptions } from "node:child_process";

import { mintBrokerSocketPath, probeHelperHealth, type HelperHealth } from "@quin/cua/broker";
// Contract constants are single-sourced from the producer package: locally re-declared literals here had drifted risk — a rename in the
// producer would silently orphan these. Kept as aliases for existing callers.
import { HELPER_ADDON_ENV, WINDOWS_DEV_CONTROL_PROTOCOL } from "@quin/cua/broker/server";

import type { ServiceLogger } from "#src/logger/serviceLogger.js";
import type { WindowsCuaRuntime } from "#src/cua-permission-broker/windowsCuaDevRuntime.js";
import type { CuaActionAuditInput } from "#src/audit/cuaActionAudit.js";
import { resolveCuaSandboxRestriction } from "./cuaSandboxPolicy.js";
import { parseHelperTargetApp } from "./cuaHelperAuditMessages.js";
import type { SandboxPresetName } from "@quin/shared";

export const CONTROL_PROTOCOL = WINDOWS_DEV_CONTROL_PROTOCOL;
export const ADDON_ENV = HELPER_ADDON_ENV;

export interface WindowsCuaChild {
  readonly pid?: number;
  send(message: unknown): boolean;
  kill(): boolean;
  on(event: "message" | "error" | "exit", listener: (...args: unknown[]) => void): this;
  off(event: "message" | "error" | "exit", listener: (...args: unknown[]) => void): this;
}

export interface WindowsCuaChildProcessAdapter {
  /** command 是运行时 Node/Electron，argv[0] 是 Helper entry。 */
  fork(command: string, argv: string[], options: ForkOptions): WindowsCuaChild;
}

export interface WindowsCuaHelperHostOptions {
  runtime: WindowsCuaRuntime;
  childProcess?: WindowsCuaChildProcessAdapter;
  mintSocketPath?: () => string;
  mintPluginAuthority?: () => string;
  healthProbe?: (socketPath: string, timeoutMs: number) => Promise<HelperHealth>;
  startupTimeoutMs?: number;
  shutdownTimeoutMs?: number;
  logger?: ServiceLogger;
  /**
   * 权限判定：Helper 不自己判权限，收到 `permission_request` 时由这里回答。
   * 缺省用 {@link defaultCuaHelperPermissionPolicy}（只读放行、写动作拒绝）。
   */
  permissionPolicy?: (
    request: WindowsDevHelperPermissionRequest,
  ) => Promise<{ readonly allowed: boolean; readonly reason?: string }>;
  /** Ready Helper 意外退出后通知生命周期 owner，仅触发 Helper recovery。 */
  onUnexpectedExit?: (info: { generation: number; pid: number | undefined }) => void;
  /**
   * 每次动作的结果摘要（FR-7.9）：Helper 上报，宿主负责落审计日志。
   * 缺省 = 不记（纯 CLI 装配没有审计 sink）。
   */
  onActionAudit?: (input: CuaActionAuditInput) => void;
}

export interface Generation {
  id: number;
  child: WindowsCuaChild;
  socketPath: string;
  stopped: boolean;
  exitObserved: boolean;
  abort?: (error: Error) => void;
  terminationPromise?: Promise<void>;
  removeMainListeners(): void;
}

export const defaultChildProcess: WindowsCuaChildProcessAdapter = {
  fork(command, argv, options) {
    const [entryPath, ...args] = argv;
    if (!entryPath) throw new Error("Windows Computer Use Helper entry path is required");
    return nodeFork(entryPath, args, { ...options, execPath: command });
  },
};

export const defaultSocketPathFactory = mintBrokerSocketPath;
export const defaultHealthProbe = (
  socketPath: string,
  timeoutMs: number,
): Promise<HelperHealth> => probeHelperHealth(socketPath, { timeoutMs });

export class WindowsCuaChildLifecycle {
  constructor(private readonly logger: ServiceLogger) {}

  async terminate(generation: Generation, context: string, timeoutMs: number): Promise<void> {
    if (generation.exitObserved) {
      generation.removeMainListeners();
      return;
    }
    // 先挂 wait listener 再发送 shutdown/kill，避免进程在 signal 的同一同步轮次退出而漏观测。
    const firstExit = this.waitForExit(generation, "first-wait", timeoutMs);
    this.sendShutdown(generation, context);
    if (await firstExit) {
      generation.removeMainListeners();
      return;
    }
    const secondExit = this.waitForExit(generation, "second-wait", timeoutMs);
    this.kill(generation, context);
    if (await secondExit) {
      generation.removeMainListeners();
      return;
    }
    const blocker = new Error(
      "Windows Computer Use Helper termination blocker: child did not exit after kill",
    );
    this.logFailure(generation.id, generation.child.pid, `${context}-termination-blocker`, blocker);
    throw blocker;
  }

  sendShutdown(generation: Generation, context: string): void {
    try {
      generation.child.send({ protocol: CONTROL_PROTOCOL, type: "shutdown" });
    } catch (error) {
      this.logFailure(generation.id, generation.child.pid, `${context}-send`, error);
    }
  }

  kill(generation: Generation, context: string): void {
    try {
      generation.child.kill();
    } catch (error) {
      this.logFailure(generation.id, generation.child.pid, `${context}-kill`, error);
    }
  }

  on(
    child: WindowsCuaChild,
    event: "message" | "error" | "exit",
    listener: (...args: unknown[]) => void,
    generation: number,
    errorClass: string,
  ): boolean {
    try {
      child.on(event, listener);
      return true;
    } catch (error) {
      this.logFailure(generation, child.pid, errorClass, error);
      return false;
    }
  }

  off(
    child: WindowsCuaChild,
    event: "message" | "error" | "exit",
    listener: (...args: unknown[]) => void,
    generation: number,
    errorClass: string,
  ): void {
    try {
      child.off(event, listener);
    } catch (error) {
      this.logFailure(generation, child.pid, errorClass, error);
    }
  }

  logFailure(
    generation: number,
    pid: number | undefined,
    errorClass: string,
    error: unknown,
  ): void {
    this.logger.warn(undefined, "Windows Computer Use Helper lifecycle failure", {
      generation,
      pid,
      errorClass,
      error: error instanceof Error ? error.name : typeof error,
    });
  }

  private waitForExit(
    generation: Generation,
    errorClass: string,
    timeoutMs: number,
  ): Promise<boolean> {
    if (generation.exitObserved) return Promise.resolve(true);
    return new Promise((resolve) => {
      let done = false;
      const finish = (exited: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this.off(generation.child, "exit", onExit, generation.id, `${errorClass}-off`);
        resolve(exited);
      };
      const onExit = () => {
        generation.exitObserved = true;
        finish(true);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      timer.unref?.();
      if (!this.on(generation.child, "exit", onExit, generation.id, `${errorClass}-on`))
        finish(false);
      // send() 后、临时 listener 注册前 child 可能已经触发主 exit listener；再次读取
      // generation 事实，避免把已退出 H1 错当成超时并留下不存在的 termination blocker。
      else if (generation.exitObserved) finish(true);
    });
  }
}

export type WindowsDevHelperControlMessage =
  | { protocol: typeof CONTROL_PROTOCOL; type: "transport_ready"; socketPath: string; pid: number }
  | { protocol: typeof CONTROL_PROTOCOL; type: "ready"; socketPath: string; pid: number }
  | { protocol: typeof CONTROL_PROTOCOL; type: "error"; message: string };

/**
 * Parse a `quin-cua-windows-dev/v1` control message from the helper child.
 *
 * "transport_ready" means the named pipe is bound and authenticated, while
 * "ready" remains the full health handshake. "error" is the helper's OWN startup-failure
 * report (windowsDevHelperMain.ts sends `{protocol, type:"error", message}`
 * before exiting 1/2) — previously this fell through to null and the host
 * misclassified it as "Invalid Windows Computer Use Helper control message"
 * (malformed-message), discarding the diagnostic string.
 * Any future additive message type parses as "ignore" (forward-compatible)
 * instead of failing the generation.
 */
export function parseReadyMessage(
  message: unknown,
): WindowsDevHelperControlMessage | "ignore" | null {
  if (!message || typeof message !== "object") return null;
  const value = message as Record<string, unknown>;
  if (value.protocol !== CONTROL_PROTOCOL) return "ignore";
  if (value.type === "error") {
    if (typeof value.message !== "string" || value.message.length === 0) {
      return null;
    }
    return { protocol: CONTROL_PROTOCOL, type: "error", message: value.message };
  }
  if (value.type !== "ready" && value.type !== "transport_ready") return "ignore";
  if (
    typeof value.socketPath !== "string" ||
    !value.socketPath ||
    !Number.isInteger(value.pid) ||
    (value.pid as number) <= 0
  )
    return null;
  return {
    protocol: CONTROL_PROTOCOL,
    type: value.type,
    socketPath: value.socketPath,
    pid: value.pid as number,
  };
}

/** Helper 报上来的"这个动作会落到哪个应用"（按可执行文件路径授权，比 pid 稳定）。 */
export interface WindowsDevHelperTargetApp {
  readonly exePath: string;
  readonly name: string;
  readonly processId: number;
}

/** Helper 的权限询问：`{protocol, type:"permission_request", id, method, params?, isReadOnly?, targetApp?}`。 */
export interface WindowsDevHelperPermissionRequest {
  readonly id: string;
  readonly isReadOnly: boolean;
  readonly method: string;
  readonly params: Record<string, unknown>;
  /** 写动作会带上它；拿不到身份时缺省（策略据此拒绝写动作）。 */
  readonly targetApp?: WindowsDevHelperTargetApp | undefined;
}

/**
 * 解析 Helper 发来的权限询问。
 *
 * 为什么必须有这一层：Helper **自己不判权限**（见 `windowsDevHelper` 的说明），它把决定权交回宿主。
 * 宿主此前只认 `ready` / `error`（未知类型一律 `"ignore"`），于是这条询问被丢掉、Helper 超时后拒绝——
 * 表现就是"Computer Use 怎么点都不动"。这一层把那条断掉的回路接上。
 */
export function parseHelperPermissionRequest(
  message: unknown,
): WindowsDevHelperPermissionRequest | "ignore" | null {
  if (!message || typeof message !== "object") return null;
  const value = message as Record<string, unknown>;
  if (value.protocol !== CONTROL_PROTOCOL) return "ignore";
  // **别的类型一律 `"ignore"`**（不是 null）：ready / error / transport_ready 都要继续走它们自己的分支，
  // 返回 null 会被上层当成"坏消息"直接把这一代判死——那会让 CUA 永远起不来（这条差点写错）。
  if (value.type !== "permission_request") return "ignore";
  const id = typeof value.id === "string" ? value.id.trim() : "";
  const method = typeof value.method === "string" ? value.method.trim() : "";
  if (id === "" || method === "") return null;
  const params =
    value.params && typeof value.params === "object"
      ? (value.params as Record<string, unknown>)
      : {};
  const rawApp = value.targetApp;
  const targetApp = parseHelperTargetApp(rawApp);
  return {
    id,
    isReadOnly: value.isReadOnly === true,
    method,
    params,
    ...(targetApp === undefined ? {} : { targetApp }),
  };
}

import type { CuaActionPreview } from "./cuaActionPreview.js";
import { describeCuaAction } from "./cuaActionPreview.js";

/** 一条应用授权：按可执行文件路径（大小写不敏感）。 */
export interface CuaAppGrant {
  readonly exePath: string;
  /** 授权到什么时候（毫秒）；缺省 = 不限期（由用户在设置里撤）。 */
  readonly expiresAtMs?: number | undefined;
}

export function cuaAppGrantKey(exePath: string): string {
  // Windows 路径大小写不敏感：归一化后再比对，否则同一个程序会被当成两个应用（授权了却仍然被拒）。
  return exePath.trim().toLowerCase();
}

/**
 * 判断某次调用是否被应用授权表放行（PRD FR-7.6）。
 *
 * 三条刻意的取舍：
 * - **只读不看授权表**：看一眼不改变系统状态，问一次"能不能"就够了；
 * - **写动作必须匹配到具体应用**：拿不到 `targetApp` 就拒绝——"授权了一个说不清的对象"比拒绝更危险；
 * - **过期即失效**：和审批编号同一条道理，旧的授权不该因为文件还在就继续有效。
 */
export function decideCuaAppGranted(input: {
  readonly grants: readonly CuaAppGrant[];
  readonly nowMs: number;
  readonly request: WindowsDevHelperPermissionRequest;
}): { readonly allowed: boolean; readonly reason?: string } {
  if (input.request.isReadOnly) {
    return { allowed: true };
  }
  const target = input.request.targetApp;
  if (target === undefined) {
    return {
      allowed: false,
      reason: "拿不到这次动作的目标应用（没有可读的可执行文件路径），因此不授权。",
    };
  }
  const key = cuaAppGrantKey(target.exePath);
  const grant = input.grants.find((entry) => cuaAppGrantKey(entry.exePath) === key);
  if (grant === undefined) {
    return {
      allowed: false,
      reason: `应用尚未授权：${target.name || target.exePath}。请在 Computer Use 设置里允许它。`,
    };
  }
  if (grant.expiresAtMs !== undefined && input.nowMs >= grant.expiresAtMs) {
    return {
      allowed: false,
      reason: `对 ${target.name || target.exePath} 的授权已过期，请重新允许。`,
    };
  }
  return { allowed: true };
}

/**
 * 逐应用授权策略（PRD FR-7.6）：读一张授权表来决定写动作能不能做。
 *
 * `readGrants` 由宿主注入（生产从设置里读；这里是端口，便于单测与将来换存储）。
 * **不注入就是"没有授权表"**：那时按 {@link defaultCuaHelperPermissionPolicy} 全拒——
 * 这比"默认全权"安全得多，也让"还没接设置"这种中间状态不会变成一次静默放行。
 */
export function createCuaAppGrantPolicy(deps: {
  readonly now?: (() => number) | undefined;
  readonly readGrants: () => Promise<readonly CuaAppGrant[]>;
  /**
   * 没有授权时的**当场确认**（FR-7.7 的动作前预览）：把预览交给界面，
   * 用户点"允许"就放行（并可由调用方记住一条授权）。
   *
   * 不提供这个钩子时行为与以前一致（没有授权 = 拒绝）——**默认不会因为"没人接预览"就放行**。
   * 钩子抛错或超时由调用方负责，这里只把异常当作"拒绝并说明原因"。
   */
  readonly confirmUngranted?:
    | ((input: {
        readonly preview: CuaActionPreview | undefined;
        readonly request: WindowsDevHelperPermissionRequest;
      }) => Promise<{
        readonly allowed: boolean;
        readonly reason?: string;
        readonly rememberAlways?: boolean;
      }>)
    | undefined;
  /**
   * 用户在确认框里选了"始终允许"时，把这条授权记下来（FR-7.6 的授权表）。
   *
   * 为什么由宿主写而不是界面写：授权表就是设置里的那份数据（可见、可撤销、会被下一次询问立刻读到），
   * 让界面各写一份必然漂移。**不注入就没有"始终允许"**——那时只放行这一次，
   * 这与"没有授权表就不放行"是同一条取舍：不假装记住了。
   */
  readonly rememberGrant?:
    | ((input: { readonly exePath: string; readonly name: string }) => Promise<void>)
    | undefined;
  /**
   * 会话的沙箱档位（FR-7.11）：`read-only` / `strict` 下 Computer Use 的写动作直接拒绝，
   * **不查授权表、也不弹确认框**——档位是会话级硬边界，用户的"始终允许"不该越过它（FR-6.6：只能收紧）。
   * 不注入就等于"没有档位约束"（纯 CLI 装配），行为与以前一致。
   */
  readonly readSandboxPresets?: (() => Promise<readonly SandboxPresetName[]>) | undefined;
  readonly logger?: { warn(message: string, meta?: unknown): void } | undefined;
}): (
  request: WindowsDevHelperPermissionRequest,
) => Promise<{ readonly allowed: boolean; readonly reason?: string; readonly ruleId?: string }> {
  const now = deps.now ?? Date.now;
  return async (request) => {
    // 档位先判：它回答的是"这次会话允许动手吗"，与"用户允许这个应用吗"是两个问题。
    const sandbox = deps.readSandboxPresets
      ? resolveCuaSandboxRestriction({
          presets: await deps.readSandboxPresets(),
          request,
        })
      : undefined;
    if (sandbox !== undefined) {
      return { allowed: false, reason: sandbox.reason, ruleId: sandbox.ruleId };
    }
    if (request.isReadOnly) return { allowed: true };
    const grants = await deps.readGrants();
    const decision = decideCuaAppGranted({ grants, nowMs: now(), request });
    if (decision.allowed || deps.confirmUngranted === undefined) {
      return decision;
    }
    // 只对"缺授权"这一种情况请求当场确认：拿不到目标应用的请求仍然直接拒绝
    // （连对象都说不清的动作不该弹窗让人点"允许"）。
    if (request.targetApp === undefined) {
      return decision;
    }
    try {
      const outcome = await deps.confirmUngranted({
        preview: describeCuaAction({ request }),
        request,
      });
      const target = request.targetApp;
      if (outcome.allowed && outcome.rememberAlways === true && target !== undefined) {
        if (deps.rememberGrant === undefined) {
          // 没人接"记住"这件事：如实记一条，别让"始终允许"悄悄退化成"只允许这一次"。
          deps.logger?.warn("用户选择了始终允许，但没有配置授权表写入端口，本次只放行一次", {
            exePath: target.exePath,
          });
        } else {
          try {
            await deps.rememberGrant({ exePath: target.exePath, name: target.name });
          } catch (error) {
            // 记不住不影响这次已经答应的放行，但要让用户能在日志里看到"下次还会再问"。
            deps.logger?.warn("写入应用授权失败，下次还会再问一次", {
              exePath: target.exePath,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        }
      }
      return {
        allowed: outcome.allowed,
        ...(outcome.reason === undefined ? {} : { reason: outcome.reason }),
      };
    } catch (error) {
      return {
        allowed: false,
        reason: `确认失败：${error instanceof Error ? error.message : String(error)}`,
      };
    }
  };
}

/**
 * 默认权限策略：**只读放行，写动作拒绝**（没有授权表时的兜底）。
 *
 * 为什么写动作默认拒绝：写动作会真的改用户机器上的东西。与其拿一个笼统的
 * "已启用 Computer Use"当全权许可，不如明确拒绝并说明原因；接上
 * {@link createCuaAppGrantPolicy} 之后，用户在设置里允许过的应用才会放行。
 */
export async function defaultCuaHelperPermissionPolicy(
  request: WindowsDevHelperPermissionRequest,
): Promise<{ readonly allowed: boolean; readonly reason?: string }> {
  if (request.isReadOnly) {
    return { allowed: true };
  }
  const target = request.targetApp;
  return {
    allowed: false,
    reason:
      target === undefined
        ? "写动作需要逐应用授权（PRD FR-7.6）：这次动作没有可识别的目标应用，因此拒绝。"
        : `写动作需要逐应用授权（PRD FR-7.6）：${target.name || target.exePath} 还没有被允许。`,
  };
}

/** 回给 Helper 的权限答复（`allowed` 为 false 时**必须**带原因，否则用户只能看"没动"猜）。 */
export function buildHelperPermissionResponse(input: {
  readonly allowed: boolean;
  readonly id: string;
  readonly reason?: string | undefined;
  /**
   * 拒绝来自哪条规则（FR-6.9 / FR-7.11 的规则号）。
   * 为什么让它随响应回去：Helper 的审计行只有这一个是"为什么被拒"的可聚合事实，
   * 靠 reason 文本去匹配等于把判定逻辑散进正则里。
   */
  readonly ruleId?: string | undefined;
}): Record<string, unknown> {
  return {
    allowed: input.allowed,
    id: input.id,
    protocol: CONTROL_PROTOCOL,
    ...(input.allowed === false && input.reason !== undefined ? { reason: input.reason } : {}),
    ...(input.allowed === false && input.ruleId !== undefined ? { ruleId: input.ruleId } : {}),
    type: "permission_response",
  };
}

export function isExactHealthPid(
  health: HelperHealth,
  childPid: number | undefined,
): health is HelperHealth & { pid: number } {
  return Number.isInteger(health.pid) && (health.pid as number) > 0 && health.pid === childPid;
}

export function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
