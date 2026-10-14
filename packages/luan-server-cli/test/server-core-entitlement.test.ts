import assert from "node:assert/strict";
import test from "node:test";
import { Hono } from "hono";
import type { AccountAuthService } from "@luan/services/node";
import { CORE_SESSION_COOKIE_NAME } from "../src/server-core/authRoutes.js";
import {
  ENTITLEMENT_PATH,
  buildEntitlementBody,
  registerEntitlementRoutes,
} from "../src/server-core/entitlementRoutes.js";

/**
 * 自托管权益/额度端点（PRD FR-4.15 的接口位）。
 *
 * 这一层的价值全在"没有数据时返回什么"，用例因此聚焦三种情形：
 *   ① 没配预算 / 用量未知 → `quota: null`（**不是 0**：0 会被读成"额度用完"）；
 *   ② 都齐 → 额度按微单位原样给出；
 *   ③ 未认证 → 401（这是"我自己的额度"，但不该是匿名可读的）。
 * 另外 `plan` 诚实为 `null`——自托管实例没有"套餐"这个概念，编一个只是给界面凑一行字。
 */

function accountAuthResolving(token: string): AccountAuthService {
  return {
    resolveSession: (presented) =>
      presented === token
        ? ({ session: { sessionId: "s1" }, user: { userId: "u1", username: "member" } } as never)
        : undefined,
  } as AccountAuthService;
}

async function requestEntitlement(input: {
  readonly accountAuth?: AccountAuthService | undefined;
  readonly cookie?: string;
  readonly readBudget?:
    | (() => Promise<{ limitMicroUnits: number; resetAtMs?: number } | null>)
    | undefined;
  readonly readUsed?: (() => Promise<number | null>) | undefined;
}): Promise<{ body: unknown; status: number }> {
  const app = new Hono();
  registerEntitlementRoutes(app, {
    accountAuth: input.accountAuth,
    ...(input.readBudget === undefined ? {} : { readBudget: input.readBudget }),
    ...(input.readUsed === undefined ? {} : { readUsedMicroUnits: input.readUsed }),
  });
  const response = await app.request(ENTITLEMENT_PATH, {
    headers: input.cookie === undefined ? {} : { cookie: input.cookie },
  });
  return { body: await response.json(), status: response.status };
}

test("组装：预算或用量任一缺失就返回 quota: null（绝不返回 0 假装额度用完）", () => {
  assert.deepEqual(buildEntitlementBody({ budget: null, usedMicroUnits: 1 }), {
    configured: true,
    plan: null,
    quota: null,
  });
  assert.deepEqual(buildEntitlementBody({ budget: { limitMicroUnits: 5 }, usedMicroUnits: null }), {
    configured: true,
    plan: null,
    quota: null,
  });
  assert.deepEqual(
    buildEntitlementBody({
      budget: { limitMicroUnits: 20_000_000, resetAtMs: 1_700_000_000_000 },
      usedMicroUnits: 3_000_000,
    }),
    {
      configured: true,
      plan: null,
      quota: {
        limitMicroUnits: 20_000_000,
        resetAtMs: 1_700_000_000_000,
        usedMicroUnits: 3_000_000,
      },
    },
  );
  assert.deepEqual(buildEntitlementBody({ budget: { limitMicroUnits: 5 }, usedMicroUnits: 0 }), {
    configured: true,
    plan: null,
    quota: { limitMicroUnits: 5, usedMicroUnits: 0 },
  });
});

test("端点：认证后返回快照；未认证 401", async () => {
  const accountAuth = accountAuthResolving("tk");
  const authed = await requestEntitlement({
    accountAuth,
    cookie: `${CORE_SESSION_COOKIE_NAME}=tk`,
    readBudget: async () => ({ limitMicroUnits: 1_000_000 }),
    readUsed: async () => 250_000,
  });
  assert.equal(authed.status, 200);
  assert.deepEqual(authed.body, {
    configured: true,
    plan: null,
    quota: { limitMicroUnits: 1_000_000, usedMicroUnits: 250_000 },
  });

  const anonymous = await requestEntitlement({ accountAuth });
  assert.equal(anonymous.status, 401);
});

test("端点：读取失败按「没有额度信息」处理（不让一次读失败把看板变成 0）", async () => {
  const result = await requestEntitlement({
    accountAuth: accountAuthResolving("tk"),
    cookie: `${CORE_SESSION_COOKIE_NAME}=tk`,
    readBudget: async () => {
      throw new Error("budget store unavailable");
    },
    readUsed: async () => 123,
  });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { configured: true, plan: null, quota: null });
});
