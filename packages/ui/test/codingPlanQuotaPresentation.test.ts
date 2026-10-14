import assert from "node:assert/strict";
import test from "node:test";
import type {
  UsageEntitlementSnapshot,
  UsageMcpQuotaSnapshot,
  UsageQuotaLimit,
} from "@quin/shared";
import {
  findCodingPlanQuotaLimit,
  formatQuotaRemainingPercentage,
  formatQuotaResetTime,
  formatStartPlanBucketResetTime,
  getQuotaRemainingPercentage,
  isCodingPlanQuotaLimitFull,
  isSameLimitCategory,
  resolveMcpQuotaLimit,
} from "../src/lib/codingPlanQuotaPresentation.js";

/**
 * Coding Plan 额度展示的纯函数层。
 *
 * 可观察契约有四组：额度接口的百分比口径（服务端给已用占比，展示层统一反转成剩余并夹在 0..100）、
 * type 类别等价（zai 的 CREDIT_LIMIT 与 bigmodel 的 TOKENS_LIMIT 是同一档，不能与工具额度互相命中）、
 * 展示文案（剩余低于 10 才保留一位小数、当日重置时间只给时刻），以及缺值一律回落而不是退化成 0。
 * 断言只钉住这些输入输出关系，不涉及调用方组件。
 */

/** 基准样本：结构完整的额度条目（usageDetails 是接口必填字段，缺它就不是合法输入）。 */
function quotaLimit(overrides: Partial<UsageQuotaLimit> = {}): UsageQuotaLimit {
  return {
    type: "TOKENS_LIMIT",
    unit: 3,
    number: 5,
    percentage: 30,
    usageDetails: [],
    ...overrides,
  };
}

function mcpQuotaSnapshot(aggregate: UsageQuotaLimit): UsageMcpQuotaSnapshot {
  return {
    serverTime: 1_700_000_000_000,
    level: "pro",
    scope: { providerFamily: "zai", targetType: "PERSONAL" },
    aggregate,
  };
}

function entitlementSnapshot(
  overrides: Partial<UsageEntitlementSnapshot> = {},
): UsageEntitlementSnapshot {
  return {
    generatedAt: 1_700_000_000_000,
    authenticated: true,
    provider: { id: "zai", name: "Z.AI" },
    remaining: null,
    subscription: null,
    quota: null,
    ...overrides,
  };
}

/** 今天的本地 HH:mm；按本地时区构造再按本地时区格式化，不依赖运行环境的具体时区。 */
function todayAt(hour: number, minute: number): number {
  const value = new Date();
  value.setHours(hour, minute, 0, 0);
  return value.getTime();
}

/** 固定的非当日时刻（2001-01-05 09:05 本地时间），任何运行当天都不会撞上。 */
const OTHER_DAY = new Date(2001, 0, 5, 9, 5).getTime();

test("type 类别等价主路径：同名命中，且 TOKENS_LIMIT 与 CREDIT_LIMIT 双向互为同类", () => {
  assert.equal(isSameLimitCategory("TOKENS_LIMIT", "TOKENS_LIMIT"), true);
  assert.equal(isSameLimitCategory("CREDIT_LIMIT", "CREDIT_LIMIT"), true);
  assert.equal(isSameLimitCategory("TIME_LIMIT", "TIME_LIMIT"), true);
  assert.equal(isSameLimitCategory("CREDIT_LIMIT", "TOKENS_LIMIT"), true);
  assert.equal(isSameLimitCategory("TOKENS_LIMIT", "CREDIT_LIMIT"), true);
});

test("type 类别负例：token 额度与工具额度互不命中，MCP 合成 type 也不落进任何等价集合", () => {
  // 基准：两类各自同名时都能命中，说明下面的 false 来自跨类别而不是查询值本身非法。
  assert.equal(isSameLimitCategory("TOKENS_LIMIT", "TOKENS_LIMIT"), true);
  assert.equal(isSameLimitCategory("TIME_LIMIT", "TIME_LIMIT"), true);
  assert.equal(isSameLimitCategory("TIME_LIMIT", "TOKENS_LIMIT"), false);
  assert.equal(isSameLimitCategory("CREDIT_LIMIT", "TIME_LIMIT"), false);
  // MCP 汇总额度用独立合成 type，避免被按工具额度查询的调用方误命中。
  assert.equal(isSameLimitCategory("MCP_USAGE_LIMIT", "TIME_LIMIT"), false);
  assert.equal(isSameLimitCategory("TOKENS_LIMIT", "MCP_USAGE_LIMIT"), false);
  assert.equal(isSameLimitCategory("MCP_USAGE_LIMIT", "MCP_USAGE_LIMIT"), true);
});

test("type 类别边界：未知 type 只按字面相等命中，空字符串也只与自身相等", () => {
  assert.equal(isSameLimitCategory("SOMETHING_NEW", "SOMETHING_NEW"), true);
  assert.equal(isSameLimitCategory("SOMETHING_NEW", "TOKENS_LIMIT"), false);
  assert.equal(isSameLimitCategory("", ""), true);
  assert.equal(isSameLimitCategory("", "TIME_LIMIT"), false);
});

test("额度查询主路径：按类别加 unit 加 number 定位，number 缺省时不限定窗口档位", () => {
  const fiveHour = quotaLimit({ unit: 3, number: 5, percentage: 30 });
  const weekly = quotaLimit({ type: "CREDIT_LIMIT", unit: 6, percentage: 42 });
  const limits = [fiveHour, weekly];

  assert.equal(findCodingPlanQuotaLimit(limits, "TOKENS_LIMIT", 3, 5)?.percentage, 30);
  assert.equal(findCodingPlanQuotaLimit(limits, "TOKENS_LIMIT", 3)?.number, 5);
  // unit=6 的条目 type 是 CREDIT_LIMIT，按 TOKENS_LIMIT 查询同样命中，反之亦然。
  assert.equal(findCodingPlanQuotaLimit(limits, "TOKENS_LIMIT", 6)?.type, "CREDIT_LIMIT");
  assert.equal(findCodingPlanQuotaLimit(limits, "CREDIT_LIMIT", 3, 5)?.percentage, 30);
});

test("额度查询边界：number 为 0 时按 0 严格过滤，unit 不匹配、无候选或 limits 缺省都返回 null", () => {
  const zeroNumber = quotaLimit({ unit: 3, number: 0, percentage: 7 });
  const withoutNumber = quotaLimit({ unit: 4, number: undefined, percentage: 9 });

  assert.equal(findCodingPlanQuotaLimit([zeroNumber], "TOKENS_LIMIT", 3, 0)?.percentage, 7);
  assert.equal(findCodingPlanQuotaLimit([withoutNumber], "TOKENS_LIMIT", 4, 0), null);
  assert.equal(findCodingPlanQuotaLimit([zeroNumber], "TOKENS_LIMIT", 4), null);
  assert.equal(findCodingPlanQuotaLimit([], "TOKENS_LIMIT", 3), null);
  assert.equal(findCodingPlanQuotaLimit(undefined, "TOKENS_LIMIT", 3), null);

  // 同 unit 有多个同类候选且未限定 number 时，按数组顺序取首个命中。
  const first = quotaLimit({ unit: 6, percentage: 11 });
  const second = quotaLimit({ type: "CREDIT_LIMIT", unit: 6, percentage: 22 });
  assert.equal(findCodingPlanQuotaLimit([first, second], "TOKENS_LIMIT", 6)?.percentage, 11);
});

test("额度查询负例：number 为 NaN 不会退化成匹配任意档位，同批数据省略 number 仍能命中", () => {
  const limits = [quotaLimit({ unit: 3, number: 5, percentage: 30 })];
  // 基准：同一批数据用合法 number 或缺省 number 都能命中，说明下面的 null 来自 NaN。
  assert.equal(findCodingPlanQuotaLimit(limits, "TOKENS_LIMIT", 3, 5)?.percentage, 30);
  assert.equal(findCodingPlanQuotaLimit(limits, "TOKENS_LIMIT", 3)?.percentage, 30);
  assert.equal(findCodingPlanQuotaLimit(limits, "TOKENS_LIMIT", 3, Number.NaN), null);
});

test("MCP 额度取数主路径：取快照的 mcpQuota.aggregate，且不误取 quota.limits 里的条目", () => {
  const aggregate = quotaLimit({ type: "MCP_USAGE_LIMIT", percentage: 12 });
  const snapshot = entitlementSnapshot({
    quota: { level: "pro", limits: [quotaLimit({ percentage: 88 })] },
    mcpQuota: mcpQuotaSnapshot(aggregate),
  });

  assert.equal(resolveMcpQuotaLimit(snapshot), aggregate);
  assert.equal(resolveMcpQuotaLimit(snapshot)?.percentage, 12);
});

test("MCP 额度负例：快照缺失、mcpQuota 缺席或为 null 时都返回 null", () => {
  // 基准：带 aggregate 的同结构快照能取到条目，说明下面的 null 针对的是缺值而不是结构不被接受。
  assert.equal(
    resolveMcpQuotaLimit(entitlementSnapshot({ mcpQuota: mcpQuotaSnapshot(quotaLimit()) }))
      ?.percentage,
    30,
  );
  assert.equal(resolveMcpQuotaLimit(null), null);
  assert.equal(resolveMcpQuotaLimit(undefined), null);
  assert.equal(resolveMcpQuotaLimit(entitlementSnapshot()), null);
  assert.equal(resolveMcpQuotaLimit(entitlementSnapshot({ mcpQuota: null })), null);
});

test("剩余百分比主路径：接口的 percentage 是已用占比，这里反转成剩余数值", () => {
  assert.equal(getQuotaRemainingPercentage(quotaLimit({ percentage: 30 })), 70);
  assert.equal(getQuotaRemainingPercentage(quotaLimit({ percentage: 0 })), 100);
  assert.equal(getQuotaRemainingPercentage(quotaLimit({ percentage: 100 })), 0);
});

test("剩余百分比边界：越界的已用占比被夹在 0..100，负值按未消耗、超过 100 按耗尽", () => {
  const unconsumed = getQuotaRemainingPercentage(quotaLimit({ percentage: 0 }));
  const exhausted = getQuotaRemainingPercentage(quotaLimit({ percentage: 100 }));

  assert.equal(getQuotaRemainingPercentage(quotaLimit({ percentage: -20 })), unconsumed);
  assert.equal(getQuotaRemainingPercentage(quotaLimit({ percentage: 150 })), exhausted);
});

test("剩余百分比负例：NaN、Infinity、缺 percentage 与 null 条目都返回 null 而不是退回 0", () => {
  // 基准：同结构条目给出数值，说明下面的 null 是缺值语义而不是「一律返回 null」。
  assert.equal(getQuotaRemainingPercentage(quotaLimit({ percentage: 30 })), 70);
  assert.equal(getQuotaRemainingPercentage(quotaLimit({ percentage: Number.NaN })), null);
  assert.equal(
    getQuotaRemainingPercentage(quotaLimit({ percentage: Number.POSITIVE_INFINITY })),
    null,
  );
  assert.equal(getQuotaRemainingPercentage(quotaLimit({ percentage: undefined })), null);
  assert.equal(getQuotaRemainingPercentage(null), null);
});

test("满额门控主路径与边界：已用恰好 0 才算满额，任何正消耗（含极小值）都不算", () => {
  assert.equal(isCodingPlanQuotaLimitFull(quotaLimit({ percentage: 0 })), true);
  assert.equal(isCodingPlanQuotaLimitFull(quotaLimit({ percentage: 1e-9 })), false);
  assert.equal(isCodingPlanQuotaLimitFull(quotaLimit({ percentage: 100 })), false);
  // 服务端下发负的已用占比时按夹取后的满额处理，重置入口同样不显示。
  assert.equal(isCodingPlanQuotaLimitFull(quotaLimit({ percentage: -20 })), true);
});

test("满额门控负例：null、undefined、缺 percentage 与非有限值都不算满额", () => {
  assert.equal(isCodingPlanQuotaLimitFull(quotaLimit({ percentage: 0 })), true);
  assert.equal(isCodingPlanQuotaLimitFull(null), false);
  assert.equal(isCodingPlanQuotaLimitFull(undefined), false);
  assert.equal(isCodingPlanQuotaLimitFull(quotaLimit({ percentage: undefined })), false);
  assert.equal(isCodingPlanQuotaLimitFull(quotaLimit({ percentage: Number.NaN })), false);
});

test("剩余百分比文案主路径：剩余不低于 10 时只给整数百分数", () => {
  assert.equal(formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: 30 })), "70%");
  assert.equal(formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: 0 })), "100%");
  assert.equal(formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: 100 })), "0%");
});

test("剩余百分比文案边界：剩余恰好 10 不带小数，低于 10 保留一位小数", () => {
  assert.equal(formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: 90 })), "10%");
  assert.equal(formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: 90.1 })), "9.9%");
  assert.equal(formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: 99.5 })), "0.5%");
});

test("剩余百分比文案负例：null 条目与非有限 percentage 都回落成占位符而不是 0%", () => {
  // 基准：同结构条目给出百分数，说明下面的占位符来自缺值而不是「一律不显示」。
  assert.equal(formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: 30 })), "70%");
  assert.equal(formatQuotaRemainingPercentage("en-US", null), "--");
  assert.equal(
    formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: Number.NaN })),
    "--",
  );
  assert.equal(
    formatQuotaRemainingPercentage("en-US", quotaLimit({ percentage: undefined })),
    "--",
  );
});

test("文案取整与满额门控口径不同：已用 0.4% 显示成 100%，但重置入口仍按未满额显示", () => {
  const nearlyFull = quotaLimit({ percentage: 0.4 });
  assert.equal(formatQuotaRemainingPercentage("en-US", nearlyFull), "100%");
  assert.equal(isCodingPlanQuotaLimitFull(nearlyFull), false);
});

test("重置时间自适应主路径：当日只给时刻，非当日只给月日", () => {
  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: todayAt(13, 5), format: "adaptive" }),
    "13:05",
  );
  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: OTHER_DAY, format: "adaptive" }),
    "Jan 5",
  );
});

test("重置时间边界：当日零点用 00:00 表达（h23 不出现 24:00），date 格式始终只给月日", () => {
  const midnight = todayAt(0, 0);
  // 极少数时区在当天跳过了 00:00（夏令时前跳），此时构造结果不是零点，该断言不适用。
  if (new Date(midnight).getHours() === 0) {
    assert.equal(
      formatQuotaResetTime({ locale: "en-US", value: midnight, format: "adaptive" }),
      "00:00",
    );
  }

  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: OTHER_DAY, format: "date" }),
    "Jan 5",
  );
  const todayAsDate = formatQuotaResetTime({
    locale: "en-US",
    value: todayAt(13, 5),
    format: "date",
  });
  assert.ok(todayAsDate, "当日按 date 格式也应当有文案");
  assert.ok(!todayAsDate.includes(":"), `date 格式不应带时刻，实际 ${todayAsDate}`);
});

test("重置时间 dateTime：compactToday 时当日压缩成时刻，非当日仍补齐月日", () => {
  assert.equal(
    formatQuotaResetTime({
      locale: "en-US",
      value: todayAt(9, 7),
      format: "dateTime",
      compactToday: true,
    }),
    "09:07",
  );
  assert.equal(
    formatQuotaResetTime({
      locale: "en-US",
      value: OTHER_DAY,
      format: "dateTime",
      compactToday: true,
    }),
    "Jan 5, 09:05",
  );

  const todayWithoutCompact = formatQuotaResetTime({
    locale: "en-US",
    value: todayAt(9, 7),
    format: "dateTime",
  });
  assert.ok(todayWithoutCompact?.endsWith("09:07"));
  assert.notEqual(todayWithoutCompact, "09:07");
});

test("重置时间负例：0、null、undefined、NaN 与超出 Date 范围的时间戳都返回 undefined", () => {
  // 基准：同一入参结构下合法时间戳能拿到文案，说明下面的 undefined 是缺值语义。
  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: todayAt(13, 5), format: "adaptive" }),
    "13:05",
  );
  // 0 是合法 Unix 毫秒值，但被当作「没有值」短路，时间戳 0 无法展示。
  assert.equal(formatQuotaResetTime({ locale: "en-US", value: 0, format: "adaptive" }), undefined);
  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: null, format: "adaptive" }),
    undefined,
  );
  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: undefined, format: "adaptive" }),
    undefined,
  );
  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: Number.NaN, format: "dateTime" }),
    undefined,
  );
  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: Number.POSITIVE_INFINITY, format: "dateTime" }),
    undefined,
  );
  assert.equal(
    formatQuotaResetTime({ locale: "en-US", value: 1e30, format: "dateTime" }),
    undefined,
  );
});

test("Start Plan 桶刷新时间与自适应格式同源：当日给时刻，非当日给月日，缺值同样返回 undefined", () => {
  assert.equal(formatStartPlanBucketResetTime("en-US", todayAt(13, 5)), "13:05");
  assert.equal(formatStartPlanBucketResetTime("en-US", OTHER_DAY), "Jan 5");
  assert.equal(
    formatStartPlanBucketResetTime("en-US", OTHER_DAY),
    formatQuotaResetTime({ locale: "en-US", value: OTHER_DAY, format: "adaptive" }),
  );
  assert.equal(formatStartPlanBucketResetTime("en-US", null), undefined);
  assert.equal(formatStartPlanBucketResetTime("en-US", undefined), undefined);
  assert.equal(formatStartPlanBucketResetTime("en-US", 0), undefined);
});
