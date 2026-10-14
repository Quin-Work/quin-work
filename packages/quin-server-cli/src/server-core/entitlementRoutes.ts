import type { Hono } from "hono";
import type { AccountAuthService } from "@quin/services/node";
import { resolveCoreCallerIdentity } from "./authGate.js";

/**
 * 自托管权益与额度（PRD FR-4.15 的"接口位" + FR-10.5/10.6 的数据）。
 *
 * 客户端（桌面/Web）把套餐与额度看板指向这里，而不是指向官方订阅服务。
 * 三条刻意的取舍：
 *
 * 1. **`plan` 诚实为 `null`**：自托管实例没有"套餐"这个概念，编一个（"自托管版"）只是
 *    给界面凑一行字。界面已经会显示"没有套餐信息"——那比一个假套餐名好。
 * 2. **`quota` 来自本地预算**（FR-10.6 的 warn/block 阈值）：没配预算就是 `null`，
 *    而不是 0——**0 会被读成"额度用完"**（与客户端那一侧的约定一致）。
 * 3. **要认证，但不要求管理员**：这是"我自己的额度"，任何已登录成员都能看自己的；
 *    闸门（`/api/*`）已经做了认证，这里再确认一次调用者身份可用，避免匿名路径。
 */

export const ENTITLEMENT_PATH = "/api/entitlement";

export interface EntitlementBudget {
  /** 预算上限（微单位，1 美元 = 1_000_000）。 */
  readonly limitMicroUnits: number;
  /** 下次重置（Unix ms）；不重置就缺省。 */
  readonly resetAtMs?: number | undefined;
}

export interface EntitlementRouteOptions {
  accountAuth?: AccountAuthService | undefined;
  /** 读当前预算（FR-10.6）；缺省 = 这个实例还没接预算数据。 */
  readBudget?: (() => Promise<EntitlementBudget | null>) | undefined;
  /** 读已用金额（微单位，FR-10.5 的成本账本）；缺省 = 未知。 */
  readUsedMicroUnits?: (() => Promise<number | null>) | undefined;
}

export interface EntitlementSnapshotBody {
  configured: true;
  plan: null;
  quota: { limitMicroUnits: number; usedMicroUnits: number; resetAtMs?: number } | null;
}

/**
 * 组装快照（纯函数，便于单测）：预算缺失或用量未知时 `quota` 一律 `null`。
 *
 * 为什么"用量未知"也返回 null 而不是只填 limit：只给上限不给已用，界面会画成
 * "已用 0 / 上限 X"——那正是我们要避免的那种撒谎。
 */
export function buildEntitlementBody(input: {
  readonly budget: EntitlementBudget | null;
  readonly usedMicroUnits: number | null;
}): EntitlementSnapshotBody {
  const { budget, usedMicroUnits } = input;
  if (budget === null || usedMicroUnits === null) {
    return { configured: true, plan: null, quota: null };
  }
  return {
    configured: true,
    plan: null,
    quota: {
      limitMicroUnits: budget.limitMicroUnits,
      ...(budget.resetAtMs === undefined ? {} : { resetAtMs: budget.resetAtMs }),
      usedMicroUnits,
    },
  };
}

export function registerEntitlementRoutes(app: Hono, options: EntitlementRouteOptions): void {
  app.get(ENTITLEMENT_PATH, async (context) => {
    const identity = resolveCoreCallerIdentity(context, {
      accountAuth: options.accountAuth,
    });
    if (identity.kind === "none") {
      return context.json({ error: "authentication required" }, 401);
    }

    let budget: EntitlementBudget | null = null;
    let used: number | null = null;
    try {
      budget = options.readBudget === undefined ? null : await options.readBudget();
      used = options.readUsedMicroUnits === undefined ? null : await options.readUsedMicroUnits();
    } catch {
      // 读不到就返回"没有额度信息"（客户端会显示"没有额度信息"，而不是 0）。
      budget = null;
      used = null;
    }
    return context.json(buildEntitlementBody({ budget, usedMicroUnits: used }));
  });
}
