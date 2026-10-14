import assert from "node:assert/strict";
import test from "node:test";
import type { IUsageStatsService } from "@quin/services";
import type { UsageEntitlementSnapshot } from "@quin/shared";
import {
  USAGE_ENTITLEMENT_ACCESS_REFRESH_MS,
  beginSharedEntitlementRequest,
  buildEntitlementFreshnessKey,
  hasSharedEntitlementFailure,
  publishSharedEntitlementSnapshot,
  readSharedEntitlementSnapshot,
  recordSharedEntitlementAccess,
  recordSharedEntitlementFailure,
  shouldDeferSharedEntitlementAccess,
  shouldDeferSharedEntitlementRefresh,
  shouldUseSharedEntitlementSnapshot,
  subscribeSharedEntitlementSnapshot,
  type UsageEntitlementRequestOptions,
} from "../src/lib/usageEntitlementRefreshPolicy.js";

/**
 * 权益快照的共享刷新策略（useUsageEntitlement 去掉 React 之后的那一半）。
 *
 * 这层管三件线上会疼的事：
 * 1. **共享**：Plan Card、Usage 页、Context hover 读的是同一份 entitlement，
 *    freshnessKey 必须区分请求形态，否则两个入口会互相读到对方的额度；
 * 2. **时序**：purchase 之后的响应必须让同身份的在途请求作废，迟到的旧响应不能写回；
 * 3. **失败**：失败是共享事实——退避按阶梯放大，且失败后旧快照对所有人不可用，
 *    否则设置页查询失败后，推荐入口仍会拿旧余额当成功。
 *
 * 状态都挂在 WeakMap 上按 service 实例隔离，所以每个用例都自建一个假的 service，
 * 用例之间不会互相看见对方的快照、退避和代数。
 */

function createService(): IUsageStatsService {
  return {} as IUsageStatsService;
}

function createSnapshot(
  overrides: Partial<UsageEntitlementSnapshot> = {},
): UsageEntitlementSnapshot {
  return {
    authenticated: true,
    generatedAt: 1_700_000_000_000,
    provider: null,
    quota: null,
    remaining: null,
    subscription: null,
    ...overrides,
  };
}

function baseOptions(overrides: Partial<UsageEntitlementRequestOptions> = {}) {
  return {
    includeSubscription: true,
    allowDisabledPreferredProvider: false,
    requirePreferredProvider: false,
    ...overrides,
  } satisfies UsageEntitlementRequestOptions;
}

function freshnessKeyOf(
  cacheKey: string,
  overrides: Partial<UsageEntitlementRequestOptions> = {},
): string {
  return buildEntitlementFreshnessKey({ cacheKey, options: baseOptions(overrides) });
}

/**
 * 退避截止时间没有读取口，只能从 shouldDefer 反推。
 * shouldDefer(now) 对 now 单调（nextAllowedAt > now），所以二分能拿到精确的 nextAllowedAt。
 */
function measureBackoffDeadline(
  usageStatsService: IUsageStatsService,
  freshnessKey: string,
  before: number,
): number {
  const deferred = (now: number) =>
    shouldDeferSharedEntitlementRefresh({ freshnessKey, now, usageStatsService });
  let deferredAt = before;
  let allowedAt = Date.now() + 400_000;
  assert.equal(deferred(deferredAt), true, "写入前的时刻必然还在退避中");
  assert.equal(deferred(allowedAt), false, "封顶 300 秒之后必然解除退避");
  while (allowedAt - deferredAt > 1) {
    const mid = Math.floor((deferredAt + allowedAt) / 2);
    if (deferred(mid)) {
      deferredAt = mid;
    } else {
      allowedAt = mid;
    }
  }
  return allowedAt;
}

test("同一请求形态必得同一 freshness key：字段顺序与等价写法都不改变结果", () => {
  const canonical = freshnessKeyOf("cache-a");

  assert.equal(freshnessKeyOf("cache-a"), canonical, "同输入必须稳定复现");
  assert.equal(
    freshnessKeyOf("cache-a", {
      accountAccess: undefined,
      allowEnvApiKey: undefined,
      invalidateBalanceCache: undefined,
      preferredProviderId: undefined,
    }),
    canonical,
    "显式传 undefined 与不传等价：可选字段不能把 key 抖成两份",
  );
  assert.equal(
    freshnessKeyOf("cache-a", { preferredProviderId: "" }),
    canonical,
    "空字符串 providerId 与未指定等价（都落到占位空串）",
  );
  assert.equal(
    buildEntitlementFreshnessKey({
      cacheKey: "cache-a",
      options: {
        includeSubscription: true,
        preferredProviderId: "",
        accountAccess: null,
        allowDisabledPreferredProvider: false,
        requirePreferredProvider: false,
        allowEnvApiKey: null,
      },
    }),
    canonical,
    "顶层字段的书写顺序不影响 key（key 是请求形态的规范化结果，不是对象的字面量）",
  );
});

test("请求形态不同即不同 key：换个入口不能复用同一份共享快照", () => {
  const canonical = freshnessKeyOf("cache-a");

  assert.notEqual(freshnessKeyOf("cache-b"), canonical, "cacheKey 不同必不同");
  assert.notEqual(
    freshnessKeyOf("cache-a", { includeSubscription: false }),
    canonical,
    "是否带订阅详情不同必不同",
  );
  assert.notEqual(
    freshnessKeyOf("cache-a", { preferredProviderId: "zai" }),
    canonical,
    "指定 provider 与未指定必不同",
  );
  assert.notEqual(
    freshnessKeyOf("cache-a", { invalidateBalanceCache: true }),
    canonical,
    "强制失效余额缓存的请求要单独成 key",
  );
  assert.notEqual(
    freshnessKeyOf("cache-a", {
      accountAccess: {
        accountType: "zai",
        entitled: true,
        mode: "off-peak",
        type: "zhipu-account",
      },
    }),
    canonical,
    "账号访问类别不同必不同",
  );
  assert.notEqual(
    freshnessKeyOf("cache-a", { allowEnvApiKey: false }),
    canonical,
    "allowEnvApiKey 的显式 false 会被保留（undefined 才折成 null），与未指定不同 key",
  );

  assert.equal(
    freshnessKeyOf("cache-a", { invalidateBalanceCache: false }),
    canonical,
    "对照：同为可选布尔的 invalidateBalanceCache=false 与未指定同 key，两个字段的归一化方向相反",
  );
});

test("purchase 使同身份的在途请求作废：迟到的旧响应不能再写回共享快照", () => {
  const usageStatsService = createService();
  const freshnessKey = "entitlement:a";

  const first = beginSharedEntitlementRequest({
    freshnessKey,
    invalidate: false,
    usageStatsService,
  });
  const second = beginSharedEntitlementRequest({
    freshnessKey,
    invalidate: false,
    usageStatsService,
  });
  assert.equal(
    first.requestKey,
    second.requestKey,
    "同一代数下 requestKey 相同，两个入口才能合并成一次请求",
  );
  assert.equal(first.isCurrent(), true);
  assert.equal(second.isCurrent(), true);

  const purchase = beginSharedEntitlementRequest({
    freshnessKey,
    invalidate: true,
    usageStatsService,
  });
  assert.notEqual(purchase.requestKey, first.requestKey, "失效请求必须落在新代数上");
  assert.equal(first.isCurrent(), false, "旧请求作废");
  assert.equal(second.isCurrent(), false, "同一代的旧请求一起作废");
  assert.equal(purchase.isCurrent(), true);

  const later = beginSharedEntitlementRequest({
    freshnessKey,
    invalidate: false,
    usageStatsService,
  });
  assert.equal(purchase.isCurrent(), true, "普通刷新不会反过来作废正在进行的 purchase 请求");
  assert.equal(later.isCurrent(), true, "普通刷新沿用当前代数");

  const otherKey = beginSharedEntitlementRequest({
    freshnessKey: "entitlement:b",
    invalidate: false,
    usageStatsService,
  });
  assert.equal(otherKey.isCurrent(), true, "不同 freshnessKey 有自己的代数");
  assert.equal(purchase.isCurrent(), true, "别的 freshnessKey 刷新不影响本 key");

  const otherService = createService();
  beginSharedEntitlementRequest({
    freshnessKey,
    invalidate: true,
    usageStatsService: otherService,
  });
  assert.equal(purchase.isCurrent(), true, "另一个 service 实例的失效不影响本实例");
});

test("访问刷新一分钟窗口：第 60 秒整点解除，且不会被误当成失败退避", () => {
  assert.equal(USAGE_ENTITLEMENT_ACCESS_REFRESH_MS, 60_000, "导出常量就是窗口长度本身");

  const usageStatsService = createService();
  const freshnessKey = "entitlement:a";
  const deferredAt = (now: number, key = freshnessKey) =>
    shouldDeferSharedEntitlementAccess({ freshnessKey: key, now, usageStatsService });

  assert.equal(deferredAt(0), false, "从没记录过访问就不该被延后");

  recordSharedEntitlementAccess({ freshnessKey, now: 1_000, usageStatsService });
  assert.equal(deferredAt(1_000 + USAGE_ENTITLEMENT_ACCESS_REFRESH_MS - 1), true, "窗口内延后");
  assert.equal(
    deferredAt(1_000 + USAGE_ENTITLEMENT_ACCESS_REFRESH_MS),
    false,
    "判定是「不到一分钟」，所以整点这一毫秒已经放行",
  );

  recordSharedEntitlementAccess({ freshnessKey, now: 50_000, usageStatsService });
  assert.equal(
    deferredAt(50_000 + USAGE_ENTITLEMENT_ACCESS_REFRESH_MS - 1),
    true,
    "窗口从最后一次访问起算：若仍按第一次的 1_000 起算，此刻（109_999）早该放行",
  );
  assert.equal(
    deferredAt(50_000 + USAGE_ENTITLEMENT_ACCESS_REFRESH_MS),
    false,
    "新窗口同样是整点解除",
  );

  assert.equal(deferredAt(50_000, "entitlement:b"), false, "按 freshnessKey 隔离");
  assert.equal(
    shouldDeferSharedEntitlementAccess({
      freshnessKey,
      now: 50_000,
      usageStatsService: createService(),
    }),
    false,
    "按 service 实例隔离",
  );

  assert.equal(
    hasSharedEntitlementFailure({ freshnessKey, usageStatsService }),
    false,
    "访问节流不是失败：不能被写进错误退避",
  );
  assert.equal(
    shouldDeferSharedEntitlementRefresh({ freshnessKey, now: 50_000, usageStatsService }),
    false,
    "访问节流也不该顺带把刷新退避打开",
  );
});

test("失败退避按 30s → 60s → 120s → 300s 阶梯放大并封顶", () => {
  const usageStatsService = createService();
  const freshnessKey = "entitlement:a";
  assert.equal(
    hasSharedEntitlementFailure({ freshnessKey, usageStatsService }),
    false,
    "没失败过就没有退避",
  );

  const ladder = [30_000, 60_000, 120_000, 300_000, 300_000, 300_000];
  for (const [index, expected] of ladder.entries()) {
    const before = Date.now();
    recordSharedEntitlementFailure({ freshnessKey, usageStatsService });
    const after = Date.now();
    const deadline = measureBackoffDeadline(usageStatsService, freshnessKey, before);
    assert.ok(
      deadline >= before + expected && deadline <= after + expected,
      `第 ${index + 1} 次失败应退避 ${expected}ms，实际截止时间落在 ${deadline - before}~${deadline - after}ms`,
    );
  }
  assert.equal(
    hasSharedEntitlementFailure({ freshnessKey, usageStatsService }),
    true,
    "失败过就该能被读到",
  );
});

test("失败是共享事实：旧快照对所有人不可用，但不会被删掉", () => {
  const usageStatsService = createService();
  const freshnessKey = "entitlement:a";
  const snapshot = createSnapshot();
  const useSnapshot = (now: number) =>
    shouldUseSharedEntitlementSnapshot({
      freshnessKey,
      intervalMs: Number.POSITIVE_INFINITY,
      now,
      usageStatsService,
    });

  publishSharedEntitlementSnapshot({ freshnessKey, snapshot, usageStatsService });
  assert.equal(useSnapshot(Date.now()), snapshot, "刚发布的快照在无限 TTL 下必须可复用");

  recordSharedEntitlementFailure({ freshnessKey, usageStatsService });
  assert.equal(useSnapshot(Date.now()), null, "失败后旧快照不再被复用（无限 TTL 也不放行）");
  assert.equal(
    readSharedEntitlementSnapshot({ freshnessKey, usageStatsService }),
    snapshot,
    "不可用 ≠ 删除：缓存里那一份原样保留",
  );
  assert.equal(hasSharedEntitlementFailure({ freshnessKey, usageStatsService }), true);

  const fresh = createSnapshot({ generatedAt: 1_700_000_000_001 });
  publishSharedEntitlementSnapshot({ freshnessKey, snapshot: fresh, usageStatsService });
  assert.equal(useSnapshot(Date.now()), fresh, "重新发布后恢复可用，且拿到的是新那份");
});

test("重新发布清掉退避：阶梯从 30 秒重来，而不是接着上次继续放大", () => {
  const usageStatsService = createService();
  const freshnessKey = "entitlement:a";
  const deferred = (now: number) =>
    shouldDeferSharedEntitlementRefresh({ freshnessKey, now, usageStatsService });

  recordSharedEntitlementFailure({ freshnessKey, usageStatsService });
  recordSharedEntitlementFailure({ freshnessKey, usageStatsService });
  assert.equal(hasSharedEntitlementFailure({ freshnessKey, usageStatsService }), true);
  assert.equal(deferred(Date.now()), true, "第二次失败后处在 60 秒退避里");

  publishSharedEntitlementSnapshot({
    freshnessKey,
    snapshot: createSnapshot(),
    usageStatsService,
  });
  assert.equal(
    hasSharedEntitlementFailure({ freshnessKey, usageStatsService }),
    false,
    "成功即清退避",
  );
  assert.equal(deferred(Date.now()), false, "清退避后立刻放行");

  const before = Date.now();
  recordSharedEntitlementFailure({ freshnessKey, usageStatsService });
  const after = Date.now();
  const deadline = measureBackoffDeadline(usageStatsService, freshnessKey, before);
  assert.ok(
    deadline >= before + 30_000 && deadline <= after + 30_000,
    "重新失败要退回第一级 30 秒",
  );
});

test("共享快照只在窗口内可用：边界含等号，超出一毫秒即失效", () => {
  const usageStatsService = createService();
  const freshnessKey = "entitlement:a";
  const snapshot = createSnapshot();
  const beforePublish = Date.now();
  publishSharedEntitlementSnapshot({ freshnessKey, snapshot, usageStatsService });
  const afterPublish = Date.now();
  const useWith = (options: {
    now: number;
    intervalMs?: number;
    freshnessKey?: string;
    usageStatsService?: IUsageStatsService;
  }) =>
    shouldUseSharedEntitlementSnapshot({
      freshnessKey: options.freshnessKey ?? freshnessKey,
      intervalMs: options.intervalMs ?? 1_000,
      now: options.now,
      usageStatsService: options.usageStatsService ?? usageStatsService,
    });

  assert.equal(useWith({ now: beforePublish + 1_000 }), snapshot, "恰好等于窗口长度仍在窗口内");
  assert.equal(
    useWith({ now: beforePublish + 1_000, intervalMs: Number.POSITIVE_INFINITY }),
    snapshot,
    "无限 TTL 不看时间",
  );
  assert.equal(useWith({ now: beforePublish + 1_000, intervalMs: 0 }), null, "零窗口下超时即失效");
  assert.equal(useWith({ now: afterPublish + 1_001 }), null, "超过窗口一毫秒即失效");
  assert.equal(
    useWith({ now: beforePublish + 1_000, freshnessKey: "entitlement:b" }),
    null,
    "同一个 now 下，只差 freshnessKey 就读不到",
  );
  assert.equal(
    useWith({ now: beforePublish + 1_000, usageStatsService: createService() }),
    null,
    "同一个 now 下，只差 service 实例就读不到",
  );
});

test("共享状态按 service 实例隔离：另一个实例看不到快照、退避和访问记录", () => {
  const owner = createService();
  const stranger = createService();
  const freshnessKey = "entitlement:a";
  const snapshot = createSnapshot();

  publishSharedEntitlementSnapshot({ freshnessKey, snapshot, usageStatsService: owner });
  recordSharedEntitlementAccess({ freshnessKey, now: 1_000, usageStatsService: owner });
  recordSharedEntitlementFailure({ freshnessKey, usageStatsService: owner });

  assert.equal(readSharedEntitlementSnapshot({ freshnessKey, usageStatsService: owner }), snapshot);
  assert.equal(hasSharedEntitlementFailure({ freshnessKey, usageStatsService: owner }), true);
  assert.equal(
    shouldDeferSharedEntitlementAccess({
      freshnessKey,
      now: 1_000,
      usageStatsService: owner,
    }),
    true,
  );

  assert.equal(
    readSharedEntitlementSnapshot({ freshnessKey, usageStatsService: stranger }),
    null,
    "快照不跨实例",
  );
  assert.equal(
    hasSharedEntitlementFailure({ freshnessKey, usageStatsService: stranger }),
    false,
    "退避不跨实例",
  );
  assert.equal(
    shouldDeferSharedEntitlementAccess({
      freshnessKey,
      now: 1_000,
      usageStatsService: stranger,
    }),
    false,
    "访问窗口不跨实例",
  );
  assert.equal(
    shouldDeferSharedEntitlementRefresh({
      freshnessKey,
      now: Date.now(),
      usageStatsService: stranger,
    }),
    false,
    "失败退避不跨实例",
  );
});

test("订阅通知：发布带新快照、失败带旧快照与固定错误码，退订后静默", () => {
  const usageStatsService = createService();
  const freshnessKey = "entitlement:a";
  const snapshot = createSnapshot();
  const calls: Array<{ error: string | undefined; snapshot: UsageEntitlementSnapshot | null }> = [];
  const otherKeyCalls: UsageEntitlementSnapshot[] = [];

  const unsubscribe = subscribeSharedEntitlementSnapshot({
    freshnessKey,
    listener: (next, error) => {
      calls.push({ error, snapshot: next });
    },
    usageStatsService,
  });
  subscribeSharedEntitlementSnapshot({
    freshnessKey: "entitlement:b",
    listener: (next) => {
      if (next) otherKeyCalls.push(next);
    },
    usageStatsService,
  });

  publishSharedEntitlementSnapshot({ freshnessKey, snapshot, usageStatsService });
  assert.deepEqual(calls, [{ error: undefined, snapshot }], "发布时通知新快照且不带错误");
  assert.deepEqual(otherKeyCalls, [], "别的 freshnessKey 的监听者不该被叫醒");

  recordSharedEntitlementFailure({ freshnessKey, usageStatsService });
  assert.deepEqual(
    calls.at(-1),
    { error: "usage_entitlement_refresh_failed", snapshot },
    "失败时带着上一次的快照和固定错误码一起通知",
  );

  unsubscribe();
  publishSharedEntitlementSnapshot({
    freshnessKey,
    snapshot: createSnapshot({ generatedAt: 2 }),
    usageStatsService,
  });
  assert.equal(calls.length, 2, "退订之后不再收到通知");

  const resubscribed: UsageEntitlementSnapshot[] = [];
  const unsubscribeAgain = subscribeSharedEntitlementSnapshot({
    freshnessKey,
    listener: (next) => {
      if (next) resubscribed.push(next);
    },
    usageStatsService,
  });
  publishSharedEntitlementSnapshot({ freshnessKey, snapshot, usageStatsService });
  assert.equal(resubscribed.length, 1, "退订清空注册表后，重新订阅仍能收到");
  unsubscribeAgain();
});

test("没有快照时失败也通知监听者：快照参数为 null，错误码不变", () => {
  const freshnessKey = "entitlement:a";
  const snapshot = createSnapshot();
  const publishCalls: UsageEntitlementSnapshot[] = [];
  const emptyCalls: Array<{
    error: string | undefined;
    snapshot: UsageEntitlementSnapshot | null;
  }> = [];

  const withSnapshot = createService();
  subscribeSharedEntitlementSnapshot({
    freshnessKey,
    listener: (next) => {
      if (next) publishCalls.push(next);
    },
    usageStatsService: withSnapshot,
  });
  publishSharedEntitlementSnapshot({ freshnessKey, snapshot, usageStatsService: withSnapshot });
  assert.deepEqual(publishCalls, [snapshot], "基准：同一条订阅通道在有快照时能正常回调");

  const withoutSnapshot = createService();
  subscribeSharedEntitlementSnapshot({
    freshnessKey,
    listener: (next, error) => {
      emptyCalls.push({ error, snapshot: next });
    },
    usageStatsService: withoutSnapshot,
  });
  recordSharedEntitlementFailure({ freshnessKey, usageStatsService: withoutSnapshot });
  assert.deepEqual(
    emptyCalls,
    [{ error: "usage_entitlement_refresh_failed", snapshot: null }],
    "从未成功过也要把失败播出去，快照位是 null",
  );
  assert.equal(
    readSharedEntitlementSnapshot({ freshnessKey, usageStatsService: withoutSnapshot }),
    null,
    "失败不会凭空造出快照",
  );
});
