import { randomUUID } from "node:crypto";

import { CUA_ACTION_CONFIRMATION_CHANNEL } from "@luan/shared";
import { createServiceLogger } from "../logger/serviceLogger.js";
import {
  type CuaActionConfirmationDecision,
  type CuaPendingActionConfirmation,
  type ICuaActionConfirmationService,
} from "./cuaActionConfirmation.js";
import { describeCuaAction } from "./cuaActionPreview.js";
import type { WindowsDevHelperPermissionRequest } from "./windowsCuaHelperHostSupport.js";

export type {
  CuaActionConfirmationDecision,
  CuaPendingActionConfirmation,
} from "./cuaActionConfirmation.js";
// 描述符 const 与同名 interface 分属值与类型两个声明空间，这里只能整体转发一次：
// 再叠一条 `export type { ICuaActionConfirmationService }` 会被 TS 判成重复标识符。
export { ICuaActionConfirmationService } from "./cuaActionConfirmation.js";

/**
 * Computer Use 动作前确认（PRD FR-7.7）。
 *
 * 场景：agent 想在某应用里点一下/输一段，而那个应用**还没有被授权**。这时候不该只回一句"拒绝"
 * （用户不知道发生了什么，也不知道怎么允许），而应该把动作说清楚、当场问一次：
 * 「Luan 想操作 记事本：单击左键（820, 460）｜允许一次 / 始终允许 / 拒绝」。
 *
 * 这一层是"待确认动作"的账本 + RPC 面：
 * - **宿主侧**（`requestConfirmation`）在权限策略里调用它，等一个决定；
 * - **界面侧**（`listPending` / `respond`）列出待确认、给出决定。
 *
 * 四条刻意的取舍：
 * - **超时即拒绝**（fail-closed）：人不在，动作就不该发生——默认 2 分钟；
 * - **`allow-always` 由界面负责写授权表**：这里只回决定，不偷偷改设置（权限的持久化要可见）；
 * - **待确认有上限**（默认 8）并带 TTL：没人应答时不会无限堆积；
 * - **新待确认会广播**（`state:cua-action-confirmation`）：界面不必轮询，多窗口也能一致。
 */

export interface CuaActionConfirmationServiceOptions {
  /** 广播出口（可缺省：没有广播时界面只能靠 listPending 轮询）。 */
  readonly broadcast?:
    | { send(message: { channel: string; payload: unknown }): Promise<void> }
    | undefined;
  /** 默认等待时长：人不在就不做（fail-closed）。 */
  readonly defaultTimeoutMs?: number | undefined;
  readonly maxPending?: number | undefined;
  readonly now?: (() => number) | undefined;
  readonly randomId?: (() => string) | undefined;
  readonly logger?: ReturnType<typeof createServiceLogger> | undefined;
}

export interface CuaActionConfirmationService extends ICuaActionConfirmationService {
  /**
   * 宿主侧：问一次（策略钩子用）。超时/上限/无人应答一律拒绝。
   *
   * `rememberAlways` 只在用户点了"始终允许"时为真，由调用方决定怎么记住
   * （这里不写授权表：改设置是用户可见的动作，归宿主那条链路做）。
   */
  requestConfirmation(input: {
    readonly request: WindowsDevHelperPermissionRequest;
    readonly timeoutMs?: number | undefined;
  }): Promise<{
    readonly allowed: boolean;
    readonly reason?: string;
    readonly rememberAlways?: boolean;
  }>;
}

const DEFAULT_TIMEOUT_MS = 120_000;
const DEFAULT_MAX_PENDING = 8;

export function createCuaActionConfirmationService(
  options: CuaActionConfirmationServiceOptions = {},
): CuaActionConfirmationService {
  const now = options.now ?? Date.now;
  const randomId = options.randomId ?? randomUUID;
  const defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxPending = options.maxPending ?? DEFAULT_MAX_PENDING;
  const logger = options.logger ?? createServiceLogger("cua-action-confirmation");
  const pending = new Map<
    string,
    CuaPendingActionConfirmation & {
      resolve(decision: CuaActionConfirmationDecision | null): void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();

  const prune = (atMs: number): void => {
    for (const [id, entry] of pending) {
      if (entry.expiresAtMs > atMs) continue;
      clearTimeout(entry.timer);
      pending.delete(id);
      // 过期 = 拒绝：人不在就不做（与"审批编号过期"同一条道理）。
      entry.resolve(null);
    }
  };

  return {
    async listPending() {
      prune(now());
      return [...pending.values()].map(({ resolve: _resolve, timer: _timer, ...view }) => view);
    },

    async respond({ id, decision }) {
      prune(now());
      const entry = pending.get(id);
      if (entry === undefined) return false;
      clearTimeout(entry.timer);
      pending.delete(id);
      entry.resolve(decision);
      return true;
    },

    async requestConfirmation({ request, timeoutMs }) {
      prune(now());
      // 上限：待确认堆太多说明没人应答，这时**不该**继续排队（排队等于无限期挂住 agent）。
      if (pending.size >= maxPending) {
        return {
          allowed: false,
          reason: `已有 ${pending.size} 个待确认动作没人处理，这次不再排队（请先在界面上处理它们）。`,
        };
      }
      const preview = describeCuaAction({ request });
      const id = randomId();
      const atMs = now();
      const waitMs = timeoutMs ?? defaultTimeoutMs;
      const view: CuaPendingActionConfirmation = {
        id,
        method: request.method,
        ...(preview === undefined ? {} : { preview }),
        requestedAtMs: atMs,
        expiresAtMs: atMs + waitMs,
        ...(request.targetApp === undefined ? {} : { targetExePath: request.targetApp.exePath }),
      };

      const decisionPromise = new Promise<CuaActionConfirmationDecision | null>((resolve) => {
        const timer = setTimeout(() => {
          const entry = pending.get(id);
          if (entry === undefined) return;
          pending.delete(id);
          logger.info(`动作前确认超时（${Math.round(waitMs / 1000)} 秒）：按拒绝处理`, {
            method: request.method,
          });
          resolve(null);
        }, waitMs);
        timer.unref?.();
        pending.set(id, { ...view, resolve, timer });
      });

      // **先广播再等**：广播必须在等待决定之前发出去，否则界面要等用户答完才被通知——
      // 那就成了一个永远弹不出来的确认框（这条是被用例逼出来的：第一版写成了"等完再广播"）。
      try {
        await options.broadcast?.send({ channel: CUA_ACTION_CONFIRMATION_CHANNEL, payload: view });
      } catch (error) {
        // 广播失败不影响这次确认：界面仍可通过 listPending 拿到（只是不会自动弹）。
        logger.warn("动作前确认广播失败", {
          error: error instanceof Error ? error.message : String(error),
        });
      }

      const decision = await decisionPromise;

      if (decision === null) {
        return { allowed: false, reason: "动作前确认超时或被取消，已按拒绝处理。" };
      }
      if (decision === "deny") {
        return { allowed: false, reason: "你在确认框里拒绝了这次操作。" };
      }
      // `allow-always` 的持久化交给调用方（写授权表是用户可见的动作，不该在这一层偷偷做）：
      // 这里只如实把"用户选了始终允许"带出去，由宿主写授权表并广播。
      return decision === "allow-always"
        ? { allowed: true, rememberAlways: true }
        : { allowed: true };
    },
  };
}
