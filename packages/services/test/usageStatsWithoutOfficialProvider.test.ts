import assert from "node:assert/strict";
import test from "node:test";
import type { AppUsageSnapshot } from "@luan/shared";
import type { ILuanAgentService } from "../src/agent-runtime/luanAgent.js";
import { createUsageStatsService } from "../src/usage-stats/usageStatsService.js";

/**
 * 官方额度面下线后的 usage-stats 契约（PRD FR-4.14 / D3）。
 *
 * 这一批用例钉的不是"happy path"，而是**七条官方方法各自的空值形态与错误码**：
 * 删掉 provider 之后，最容易出的错不是编译不过，而是实现者"顺手"给调用方编一个
 * 看起来无害的返回值——空快照会被读成"查过，结果是零"，`{ used: true }` 会被读成
 * "重置已生效"。两者都在对用户说假话，所以必须逐条锁死。
 */

const PROVIDER_ID = "bigmodelCodingPlan";
const ACCOUNT_ACCESS = {
  type: "zhipu-account",
  accountType: "bigmodel",
  mode: "individual-coding-plan",
  entitled: true,
} as const;

const UNAVAILABLE_ERROR = "usage_stats_unavailable";

type UsageAgentService = Pick<
  ILuanAgentService,
  "exportAppUsageStats" | "getAppUsageStats" | "recostAppUsageStats"
>;

/** App Usage 三条本地方法走 agent 账本；这里用"被调用即抛"的桩，确保官方用例不会偷偷走到本地链路。 */
function createAgentService(overrides: Partial<UsageAgentService> = {}): UsageAgentService {
  const notExpected = async (): Promise<never> => {
    throw new Error("agent_service_should_not_be_called");
  };
  return {
    getAppUsageStats: notExpected,
    exportAppUsageStats: notExpected,
    recostAppUsageStats: notExpected,
    ...overrides,
  };
}

function createService(overrides: Partial<UsageAgentService> = {}) {
  return createUsageStatsService({ luanAgentService: createAgentService(overrides) });
}

async function rejectsWithUnavailableError(run: () => Promise<unknown>): Promise<void> {
  await assert.rejects(run, (error: unknown) => {
    assert.ok(error instanceof Error, "抛出的必须是 Error");
    assert.equal(error.message, UNAVAILABLE_ERROR);
    return true;
  });
}

test("getEntitlementSnapshot：自托管实例返回 authenticated=false + unavailableReason=unavailable 的类型化空快照", async () => {
  const snapshot = await createService().getEntitlementSnapshot();

  assert.equal(snapshot.authenticated, false);
  // 不用 not_configured / not_authenticated：那会把"本构建不提供官方额度面"说成用户配置问题。
  assert.equal(snapshot.unavailableReason, "unavailable");
  assert.equal(snapshot.provider, null);
  assert.equal(snapshot.remaining, null);
  assert.equal(snapshot.subscription, null);
  assert.equal(snapshot.quota, null);
  assert.equal(Number.isFinite(snapshot.generatedAt), true);
});

test("getEntitlementSnapshot：不抛错——消费方要拿到空态快照而不是失败态", async () => {
  const snapshot = await createService().getEntitlementSnapshot({
    preferredProviderId: PROVIDER_ID,
  });
  assert.equal(snapshot.unavailableReason, "unavailable");
});

test("getCodingPlanResetStatus：返回自然的『没有可用重置』空值，而不是抛错", async () => {
  const status = await createService().getCodingPlanResetStatus({
    preferredProviderId: PROVIDER_ID,
    accountAccess: ACCOUNT_ACCESS,
  });

  assert.deepEqual(status, {
    availableFiveHourResets: [],
    availableWeekResets: [],
    latestFiveHourResetHistory: null,
    latestWeekResetHistory: null,
    hasUnreadHistory: false,
  });
});

test("requestCodingPlanResetOpportunity：返回 grants=false / nextTryAt=null（不发放且无可奉告的下次时间）", async () => {
  const result = await createService().requestCodingPlanResetOpportunity({
    preferredProviderId: PROVIDER_ID,
    accountAccess: ACCOUNT_ACCESS,
    idempotencyKey: "test-key",
  });

  assert.deepEqual(result, { granted: false, nextTryAt: null });
});

test("markCodingPlanResetHistoryRead：no-op 且正常 resolve（没有官方历史游标可清）", async () => {
  await createService().markCodingPlanResetHistoryRead({
    preferredProviderId: PROVIDER_ID,
    accountAccess: ACCOUNT_ACCESS,
  });
});

test("getCodingPlanUsageSnapshot：抛稳定错误码 usage_stats_unavailable（该类型没有「不可用」变体，编空快照会让人以为查到过数据）", async () => {
  await rejectsWithUnavailableError(() =>
    createService().getCodingPlanUsageSnapshot({
      range: "7d",
      preferredProviderId: PROVIDER_ID,
      accountAccess: ACCOUNT_ACCESS,
    }),
  );
});

test("useCodingPlanReset：抛稳定错误码 usage_stats_unavailable（CodingPlanResetUseResult 只有 used:true，没有「未获准」的自然结果）", async () => {
  await rejectsWithUnavailableError(() =>
    createService().useCodingPlanReset({
      preferredProviderId: PROVIDER_ID,
      accountAccess: ACCOUNT_ACCESS,
      idempotencyKey: "test-key",
      resetType: "FIVE_HOUR",
    }),
  );
});

test("getSnapshot：抛稳定错误码 usage_stats_unavailable，不返回带 source=local 的空快照", async () => {
  await rejectsWithUnavailableError(() =>
    createService().getSnapshot({ range: "all", dataSource: "monitor" }),
  );
});

test("本地链路不受影响：三条 App Usage 方法原样转发给 agent 账本", async () => {
  const seen: unknown[] = [];
  const snapshot = { range: "7d", source: "agent-db" } as unknown as AppUsageSnapshot;
  const service = createService({
    getAppUsageStats: async (params) => {
      seen.push(["get", params]);
      return snapshot;
    },
    exportAppUsageStats: async (params) => {
      seen.push(["export", params]);
      return { content: "", format: "csv", kind: "text", rowCount: 0, truncated: false };
    },
    recostAppUsageStats: async (params) => {
      seen.push(["recost", params]);
      return {
        applied: false,
        scanned: 0,
        updated: 0,
        unchanged: 0,
        skippedNoPricing: 0,
        skippedNoUsage: 0,
      };
    },
  });

  assert.equal(
    await service.getAppUsageSnapshot({ range: "7d", timeZone: "Asia/Shanghai" }),
    snapshot,
  );
  await service.exportAppUsageCost({ format: "csv", kind: "media", since: 1, until: 2 });
  await service.recostAppUsageCost({ apply: true, limit: 10, since: 3, until: 4 });

  assert.deepEqual(seen, [
    ["get", { range: "7d", timeZone: "Asia/Shanghai" }],
    ["export", { format: "csv", kind: "media", since: 1, until: 2 }],
    ["recost", { apply: true, limit: 10, since: 3, until: 4 }],
  ]);
});
