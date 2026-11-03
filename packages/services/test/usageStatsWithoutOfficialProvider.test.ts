import assert from "node:assert/strict";
import test from "node:test";
import type { AppUsageSnapshot } from "@quin/shared";
import type { IQuinAgentService } from "../src/agent-runtime/quinAgent.js";
import { createUsageStatsService } from "../src/usage-stats/usageStatsService.js";

/**
 * 官方额度面下线后的 usage-stats 契约（PRD FR-4.14 / D3）。
 *
 * 这一批用例钉的不是"happy path"，而是**各条官方方法各自的空值形态与错误码**：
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

type UsageAgentService = Pick<IQuinAgentService, "getAppUsageStats">;

/** App Usage 走 agent 账本；这里用"被调用即抛"的桩，确保官方用例不会偷偷走到本地链路。 */
function createAgentService(overrides: Partial<UsageAgentService> = {}): UsageAgentService {
  const notExpected = async (): Promise<never> => {
    throw new Error("agent_service_should_not_be_called");
  };
  return {
    getAppUsageStats: notExpected,
    ...overrides,
  };
}

function createService(overrides: Partial<UsageAgentService> = {}) {
  return createUsageStatsService({
    quinAgentService: createAgentService(overrides),
    credentialService: createCredentialService(),
  });
}

/** 官方额度用例不触碰凭据链路；这里给一个空内存实现满足依赖。 */
function createCredentialService() {
  const values = new Map<string, string>();
  return {
    load: async (key: string) => values.get(key) ?? null,
    save: async (key: string, value: string) => {
      values.set(key, value);
    },
    delete: async (key: string) => {
      values.delete(key);
    },
  };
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

test("本地链路不受影响：App Usage 原样转发给 agent 账本", async () => {
  const seen: unknown[] = [];
  const snapshot = { range: "7d", source: "agent-db" } as unknown as AppUsageSnapshot;
  const service = createService({
    getAppUsageStats: async (params) => {
      seen.push(params);
      return snapshot;
    },
  });

  assert.equal(
    await service.getAppUsageSnapshot({ range: "7d", timeZone: "Asia/Shanghai" }),
    snapshot,
  );

  assert.deepEqual(seen, [{ range: "7d", timeZone: "Asia/Shanghai" }]);
});
