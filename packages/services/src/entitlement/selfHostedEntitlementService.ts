import { createServiceLogger } from "../logger/serviceLogger.js";
import {
  selfHostedEntitlementSnapshotSchema,
  unconfiguredEntitlementSnapshot,
  type ISelfHostedEntitlementService,
  type SelfHostedEntitlementSnapshot,
} from "./selfHostedEntitlement.js";

/**
 * 自托管权益/额度的**实现**（PRD FR-4.15）。
 *
 * 三条刻意的取舍：
 * - **读设置决定"配置了没"**：没有 `selfHostedEntitlement.baseUrl` 就是没配置，
 *   直接返回空态——不去探测、也不猜一个默认地址（猜一个等于默认连接一个可能不属于用户的服务器）；
 * - **失败不抛**：返回带 `error` 的快照。界面要展示的是"读不到，因为 X"，
 *   而不是一个 0（0 会被读成"额度用完"）；
 * - **严格校验远端响应**（zod `.strict()`）：自托管实例版本可能落后于客户端，
 *   形状不对时宁可报"响应不认识"，也不把半个对象画成账单。
 */

const log = createServiceLogger("self-hosted-entitlement");

const REQUEST_TIMEOUT_MS = 8_000;

export interface SelfHostedEntitlementSettings {
  readonly baseUrl?: string | undefined;
  /** 自托管实例的 Bearer 令牌（可选：回环部署可能不需要）。 */
  readonly token?: string | undefined;
}

export interface SelfHostedEntitlementServiceDeps {
  readonly readSettings: () => Promise<SelfHostedEntitlementSettings>;
  /** 注入 fetch（测试与桌面/服务端环境各自实现）。 */
  readonly fetchImpl: typeof fetch;
  readonly now?: (() => number) | undefined;
}

export function createSelfHostedEntitlementService(
  deps: SelfHostedEntitlementServiceDeps,
): ISelfHostedEntitlementService {
  const now = deps.now ?? Date.now;

  async function readSnapshot(): Promise<SelfHostedEntitlementSnapshot> {
    let settings: SelfHostedEntitlementSettings;
    try {
      settings = await deps.readSettings();
    } catch (error) {
      return {
        configured: false,
        error: `读设置失败：${error instanceof Error ? error.message : String(error)}`,
        plan: null,
        quota: null,
      };
    }
    const baseUrl = settings.baseUrl?.trim();
    if (baseUrl === undefined || baseUrl === "") return unconfiguredEntitlementSnapshot();

    const url = `${baseUrl.replace(/\/$/u, "")}/api/entitlement`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await deps.fetchImpl(url, {
        headers: {
          accept: "application/json",
          ...(settings.token === undefined || settings.token === ""
            ? {}
            : { authorization: `Bearer ${settings.token}` }),
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        return {
          configured: true,
          error: `自托管服务返回 ${response.status}`,
          plan: null,
          quota: null,
        };
      }
      const parsed = selfHostedEntitlementSnapshotSchema.safeParse(await response.json());
      if (!parsed.success) {
        const first = parsed.error.issues[0];
        return {
          configured: true,
          error: `响应格式不认识：${first?.path.join(".") ?? ""} ${first?.message ?? ""}`.trim(),
          plan: null,
          quota: null,
        };
      }
      // 远端说"没配置"时也要如实返回（自托管实例可以用它表达"这个账号没有权益"）。
      return { ...parsed.data, configured: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log.warn("读取自托管权益失败", { error: message, atMs: now() });
      return {
        configured: true,
        error: controller.signal.aborted ? "自托管服务响应超时" : `请求失败：${message}`,
        plan: null,
        quota: null,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    read: readSnapshot,
    refresh: readSnapshot,
  };
}
