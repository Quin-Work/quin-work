import assert from "node:assert/strict";
import test from "node:test";
import { createSelfHostedEntitlementService } from "../src/entitlement/selfHostedEntitlementService.js";
import { ENTITLEMENT_MICRO_UNITS_PER_USD } from "../src/entitlement/selfHostedEntitlement.js";

/**
 * 自托管权益/额度（PRD FR-4.15 的接口位）。
 *
 * 这一层的价值全在"读不到时显示什么"，所以用例盯的是三种非正常态：
 *   ① **没配置** → 空态（界面给配置引导），不能显示 0（0 会被读成"额度用完"）；
 *   ② **配置了但服务不认识/超时/非 2xx** → 带原因的错误快照，绝不把半个对象画成账单；
 *   ③ **响应形状不对** → 报"格式不认识"，而不是猜字段。
 */

function jsonResponse(body: unknown, init: { status?: number } = {}) {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status: init.status ?? 200,
  });
}

const validSnapshot = {
  configured: true,
  plan: { expiresAtMs: 1_700_000_000_000, id: "team-1", name: "团队版" },
  quota: {
    limitMicroUnits: 20 * ENTITLEMENT_MICRO_UNITS_PER_USD,
    resetAtMs: 1_700_000_000_000,
    usedMicroUnits: 3 * ENTITLEMENT_MICRO_UNITS_PER_USD,
  },
};

test("没配置 baseUrl：返回空态，且不去探测任何地址", async () => {
  let called = 0;
  const service = createSelfHostedEntitlementService({
    fetchImpl: (async () => {
      called += 1;
      return jsonResponse(validSnapshot);
    }) as typeof fetch,
    readSettings: async () => ({}),
  });
  assert.deepEqual(await service.read(), { configured: false, plan: null, quota: null });
  assert.equal(called, 0, "没配置就不该发请求（猜一个默认地址等于默认连别人的服务器）");
});

test("配置了且响应合法：原样带回套餐与额度（金额是微单位整数）", async () => {
  const service = createSelfHostedEntitlementService({
    fetchImpl: (async (url: string, init: RequestInit) => {
      assert.equal(url, "https://team.example.com/api/entitlement");
      assert.equal((init.headers as Record<string, string>).authorization, "Bearer tk");
      return jsonResponse(validSnapshot);
    }) as typeof fetch,
    readSettings: async () => ({ baseUrl: "https://team.example.com/", token: "tk" }),
  });
  const snapshot = await service.read();
  assert.equal(snapshot.configured, true);
  assert.equal(snapshot.plan?.name, "团队版");
  assert.equal(snapshot.quota?.limitMicroUnits, 20_000_000);
  assert.equal(snapshot.quota?.usedMicroUnits, 3_000_000);
});

test("配置了但失败：带原因的 error，plan/quota 一律 null（不显示 0 假装是账单）", async () => {
  const cases = [
    { body: {}, status: 500, match: /500/u },
    {
      body: { configured: true, plan: { id: "", name: "" }, quota: null },
      status: 200,
      match: /格式不认识/u,
    },
  ] as const;
  for (const scenario of cases) {
    const service = createSelfHostedEntitlementService({
      fetchImpl: (async () =>
        jsonResponse(scenario.body, { status: scenario.status })) as typeof fetch,
      readSettings: async () => ({ baseUrl: "https://team.example.com" }),
    });
    const snapshot = await service.read();
    assert.equal(snapshot.configured, true);
    assert.equal(snapshot.plan, null);
    assert.equal(snapshot.quota, null);
    assert.match(snapshot.error ?? "", scenario.match);
  }
});

test("网络异常：如实说请求失败（含原因），不抛给调用方", async () => {
  const service = createSelfHostedEntitlementService({
    fetchImpl: (async () => {
      throw new Error("ENOTFOUND");
    }) as typeof fetch,
    readSettings: async () => ({ baseUrl: "https://nope.invalid" }),
  });
  const snapshot = await service.read();
  assert.equal(snapshot.plan, null);
  assert.match(snapshot.error ?? "", /请求失败/u);
  assert.match(snapshot.error ?? "", /ENOTFOUND/u);
});

test("读设置本身失败：按未配置处理并带上原因（不让设置读失败变成白屏）", async () => {
  const service = createSelfHostedEntitlementService({
    fetchImpl: (async () => jsonResponse(validSnapshot)) as typeof fetch,
    readSettings: async () => {
      throw new Error("settings file unreadable");
    },
  });
  const snapshot = await service.read();
  assert.equal(snapshot.configured, false);
  assert.match(snapshot.error ?? "", /读设置失败/u);
});
