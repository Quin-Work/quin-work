import assert from "node:assert/strict";
import test from "node:test";
import type { CodingPlanResetStatusSnapshot, CodingPlanResetType } from "@quin/shared";
import {
  CODING_PLAN_QUOTA_RESET_AUTOMATIC_PROCESSING_MS,
  CODING_PLAN_QUOTA_RESET_DONE_DISPLAY_MS,
  CODING_PLAN_QUOTA_RESET_TYPES,
  advanceCodingPlanQuotaResetCelebration,
  applyCodingPlanQuotaResetStatus,
  completeCodingPlanQuotaResetEntitlementRefresh,
  failCodingPlanQuotaResetManualUse,
  mergeCodingPlanQuotaResetOpportunityBadges,
  pruneCodingPlanQuotaResetConfettiArms,
  resolveCodingPlanQuotaResetAutomaticPhase,
  resolveCodingPlanQuotaResetLimit,
  resolveCodingPlanQuotaResetStatusVisible,
  startCodingPlanQuotaResetManualUse,
} from "../src/lib/codingPlanQuotaResetUi.js";
import type { CodingPlanQuotaResetUiEntry } from "../src/lib/codingPlanQuotaResetUi.js";

/**
 * Coding Plan 额度重置的窗口内 UI 状态机。
 *
 * 这一层的可观察契约是「服务端 status → 用户看到的入口/提示」的确定性映射，因此按下面几条钉住：
 * 机会有效性（只认未到期的有限 expireAt）、共享未读标记只归属 used_at 最新的一类、
 * 完成态的粘滞与不续期、手动核销的幂等键复用与失败无损恢复、徽标合并只算可见档位、
 * 触发器撒花对同一 used_at 只播一次、完成态对额度条的 100% 覆盖何时生效与何时让位。
 */

const HOUR_MS = 60 * 60 * 1_000;
const DAY_MS = 24 * HOUR_MS;
const NOW = 1_700_000_000_000;
const USED_AT = NOW - 5 * HOUR_MS;

function snapshot(
  overrides: Partial<CodingPlanResetStatusSnapshot> = {},
): CodingPlanResetStatusSnapshot {
  return {
    availableFiveHourResets: [],
    availableWeekResets: [],
    latestFiveHourResetHistory: null,
    latestWeekResetHistory: null,
    hasUnreadHistory: false,
    ...overrides,
  };
}

function required(entry: CodingPlanQuotaResetUiEntry | null): CodingPlanQuotaResetUiEntry {
  assert.ok(entry, "基准条目应当存在");
  return entry;
}

/** 基准样本：一个或多个未过期机会产出的 available 条目。 */
function availableEntry(expireAtList: number[], now = NOW): CodingPlanQuotaResetUiEntry {
  const entry = required(
    applyCodingPlanQuotaResetStatus(
      null,
      snapshot({ availableFiveHourResets: expireAtList.map((expireAt) => ({ expireAt })) }),
      now,
    ),
  );
  assert.equal(entry.status, "available");
  return entry;
}

/** 基准样本：服务端带未读标记的完成历史产出的 completed 条目（自动/运营重置）。 */
function completedFromUnread(
  usedAt = USED_AT,
  now = NOW,
  resetType: CodingPlanResetType = "FIVE_HOUR",
): CodingPlanQuotaResetUiEntry {
  const entry = required(
    applyCodingPlanQuotaResetStatus(
      null,
      resetType === "WEEK"
        ? snapshot({ latestWeekResetHistory: { usedAt }, hasUnreadHistory: true })
        : snapshot({ latestFiveHourResetHistory: { usedAt }, hasUnreadHistory: true }),
      now,
      null,
      resetType,
    ),
  );
  assert.equal(entry.status, "completed");
  return entry;
}

/** 基准样本：本地手动轨迹（manualStartedAt）认领的完成态。 */
function completedFromManual(
  startedAt: number,
  usedAt = USED_AT,
  now = NOW,
): CodingPlanQuotaResetUiEntry {
  const entry = required(
    applyCodingPlanQuotaResetStatus(
      null,
      snapshot({ latestFiveHourResetHistory: { usedAt } }),
      now,
      startedAt,
    ),
  );
  assert.equal(entry.status, "completed");
  assert.equal(entry.startedAt, startedAt);
  return entry;
}

test("提示时长是动画契约数字：完成后停留 2600ms，自动重置合成处理中相位 1000ms", () => {
  assert.equal(CODING_PLAN_QUOTA_RESET_DONE_DISPLAY_MS, 2_600);
  assert.equal(CODING_PLAN_QUOTA_RESET_AUTOMATIC_PROCESSING_MS, 1_000);
});

test("重置类型固定为五小时与周两档且顺序稳定（两档共用同一状态机，只按类型读字段）", () => {
  assert.deepEqual([...CODING_PLAN_QUOTA_RESET_TYPES], ["FIVE_HOUR", "WEEK"]);
});

test("主路径：无历史加一个未过期机会产出 available 条目，计数与到期时刻来自服务端机会", () => {
  const expireAt = NOW + 2 * HOUR_MS;
  assert.deepEqual(
    applyCodingPlanQuotaResetStatus(
      null,
      snapshot({ availableFiveHourResets: [{ expireAt }] }),
      NOW,
    ),
    {
      status: "available",
      opportunityCount: 1,
      opportunityExpiresAt: expireAt,
      startedAt: null,
      completedAt: null,
      observedAt: null,
      quotaOverridePending: false,
      nextResetAt: null,
      idempotencyKey: null,
      error: null,
    },
  );
});

test("多个机会：计数只算未过期项，到期时刻取最早一档（乱序与已过期项都不影响）", () => {
  const entry = required(
    applyCodingPlanQuotaResetStatus(
      null,
      snapshot({
        availableFiveHourResets: [
          { expireAt: NOW - 1 },
          { expireAt: NOW + 3 * HOUR_MS },
          { expireAt: NOW + HOUR_MS },
        ],
      }),
      NOW,
    ),
  );
  assert.equal(entry.status, "available");
  assert.equal(entry.opportunityCount, 2);
  assert.equal(entry.opportunityExpiresAt, NOW + HOUR_MS);
});

test("边界：到期时刻恰好等于当前时刻不算有效机会（严格大于），推后 1ms 才算", () => {
  assert.equal(
    applyCodingPlanQuotaResetStatus(
      null,
      snapshot({ availableFiveHourResets: [{ expireAt: NOW }] }),
      NOW,
    ),
    null,
  );
  assert.equal(
    required(
      applyCodingPlanQuotaResetStatus(
        null,
        snapshot({ availableFiveHourResets: [{ expireAt: NOW + 1 }] }),
        NOW,
      ),
    ).opportunityCount,
    1,
  );
});

test("负例：到期时刻为 NaN 或 Infinity 的机会被过滤（非有限值不能把倒计时钉住）", () => {
  assert.equal(
    applyCodingPlanQuotaResetStatus(
      null,
      snapshot({
        availableFiveHourResets: [{ expireAt: Number.NaN }, { expireAt: Number.POSITIVE_INFINITY }],
      }),
      NOW,
    ),
    null,
  );
  assert.equal(
    required(
      applyCodingPlanQuotaResetStatus(
        null,
        snapshot({
          availableFiveHourResets: [{ expireAt: Number.NaN }, { expireAt: NOW + HOUR_MS }],
        }),
        NOW,
      ),
    ).opportunityCount,
    1,
  );
});

test("负例：空快照不产出条目；已有 available 条目在机会全部过期后消失", () => {
  assert.equal(applyCodingPlanQuotaResetStatus(null, snapshot(), NOW), null);
  const entry = availableEntry([NOW + HOUR_MS]);
  assert.equal(applyCodingPlanQuotaResetStatus(entry, snapshot(), NOW + 2 * HOUR_MS), null);
});

test("未读完成历史：进入 completed，机会归零、按五小时推进 nextResetAt、待刷新额度覆盖", () => {
  assert.deepEqual(completedFromUnread(), {
    status: "completed",
    opportunityCount: 0,
    opportunityExpiresAt: null,
    startedAt: null,
    completedAt: USED_AT,
    observedAt: NOW,
    quotaOverridePending: true,
    nextResetAt: USED_AT + 5 * HOUR_MS,
    idempotencyKey: null,
    error: null,
  });
});

test("周额度按七天推进 nextResetAt，且两种类型各自只读自己的机会与历史", () => {
  const week = completedFromUnread(USED_AT, NOW, "WEEK");
  assert.equal(week.completedAt, USED_AT);
  assert.equal(week.nextResetAt, USED_AT + 7 * DAY_MS);
  assert.equal(
    applyCodingPlanQuotaResetStatus(
      null,
      snapshot({ latestFiveHourResetHistory: { usedAt: USED_AT }, hasUnreadHistory: true }),
      NOW,
      null,
      "WEEK",
    ),
    null,
  );
});

test("负例：同一份旧完成历史在未读标记为假时不进入 completed", () => {
  const status = snapshot({ latestFiveHourResetHistory: { usedAt: NOW - 12 * HOUR_MS } });
  assert.equal(
    required(applyCodingPlanQuotaResetStatus(null, { ...status, hasUnreadHistory: true }, NOW))
      .status,
    "completed",
  );
  assert.equal(applyCodingPlanQuotaResetStatus(null, status, NOW), null);
});

test("本地手动轨迹能让未读为假的历史进入完成态，startedAt 记录手动发起时刻", () => {
  const startedAt = NOW - 3_000;
  const entry = completedFromManual(startedAt, NOW - HOUR_MS);
  assert.equal(entry.completedAt, NOW - HOUR_MS);
  assert.equal(entry.observedAt, NOW);
  assert.equal(entry.quotaOverridePending, true);
});

test("边界：手动轨迹遇到有效机会时让位给 available（新机会视为进入新一轮周期）", () => {
  const entry = required(
    applyCodingPlanQuotaResetStatus(
      null,
      snapshot({
        latestFiveHourResetHistory: { usedAt: NOW - HOUR_MS },
        availableFiveHourResets: [{ expireAt: NOW + HOUR_MS }],
      }),
      NOW,
      NOW - 3_000,
    ),
  );
  assert.equal(entry.status, "available");
  assert.equal(entry.opportunityCount, 1);
  assert.equal(entry.startedAt, null);
});

test("共享未读只归属 used_at 最新的一类：周历史更新时五小时不跟着进入完成态", () => {
  const weekOwns = snapshot({
    latestFiveHourResetHistory: { usedAt: NOW - 10 * HOUR_MS },
    latestWeekResetHistory: { usedAt: NOW - HOUR_MS },
    hasUnreadHistory: true,
  });
  assert.equal(applyCodingPlanQuotaResetStatus(null, weekOwns, NOW, null, "FIVE_HOUR"), null);
  assert.equal(
    required(applyCodingPlanQuotaResetStatus(null, weekOwns, NOW, null, "WEEK")).completedAt,
    NOW - HOUR_MS,
  );
});

test("两类 used_at 相等时当前类型也算拥有未读，两类各自都能完成", () => {
  const tie = snapshot({
    latestFiveHourResetHistory: { usedAt: USED_AT },
    latestWeekResetHistory: { usedAt: USED_AT },
    hasUnreadHistory: true,
  });
  assert.equal(
    required(applyCodingPlanQuotaResetStatus(null, tie, NOW, null, "FIVE_HOUR")).status,
    "completed",
  );
  assert.equal(
    required(applyCodingPlanQuotaResetStatus(null, tie, NOW, null, "WEEK")).status,
    "completed",
  );
});

test("粘滞完成态：同一 used_at 重复轮询保持 completed，首次观察时刻不续期", () => {
  const first = completedFromUnread();
  const refreshed = required(completeCodingPlanQuotaResetEntitlementRefresh(first, USED_AT));
  const later = required(
    applyCodingPlanQuotaResetStatus(
      refreshed,
      snapshot({ latestFiveHourResetHistory: { usedAt: USED_AT } }),
      NOW + 60_000,
    ),
  );
  assert.equal(later.status, "completed");
  assert.equal(later.observedAt, NOW);
  assert.equal(later.quotaOverridePending, false);
});

test("手动完成的归因不因后续轮询退化：startedAt 保持手动轨迹而非变成自动完成", () => {
  const manual = completedFromManual(NOW - 3_000);
  const later = required(
    applyCodingPlanQuotaResetStatus(
      manual,
      snapshot({ latestFiveHourResetHistory: { usedAt: USED_AT } }),
      NOW + 30_000,
    ),
  );
  assert.equal(later.startedAt, NOW - 3_000);
  assert.equal(later.observedAt, NOW);
});

test("已完成状态下服务端重新发放有效机会：回到 available，上一轮幂等键不残留", () => {
  const completed = { ...completedFromUnread(), idempotencyKey: "stale-key" };
  const next = required(
    applyCodingPlanQuotaResetStatus(
      completed,
      snapshot({
        latestFiveHourResetHistory: { usedAt: USED_AT },
        availableFiveHourResets: [{ expireAt: NOW + HOUR_MS }],
      }),
      NOW,
    ),
  );
  assert.equal(next.status, "available");
  assert.equal(next.opportunityCount, 1);
  assert.equal(next.idempotencyKey, null);
});

test("available 轮询之间复用同一幂等键（同一次核销重试不能换键）", () => {
  const first = { ...availableEntry([NOW + HOUR_MS]), idempotencyKey: "key-1" };
  const second = required(
    applyCodingPlanQuotaResetStatus(
      first,
      snapshot({ availableFiveHourResets: [{ expireAt: NOW + HOUR_MS }] }),
      NOW + 1_000,
    ),
  );
  assert.equal(second.status, "available");
  assert.equal(second.idempotencyKey, "key-1");
});

test("processing 期间读到消费前快照：保持 processing，不被旧机会回退成可再点击", () => {
  const processing = required(
    startCodingPlanQuotaResetManualUse(availableEntry([NOW + 2 * HOUR_MS]), "key-1", NOW + 1_000),
  );
  assert.deepEqual(
    applyCodingPlanQuotaResetStatus(
      processing,
      snapshot({ availableFiveHourResets: [{ expireAt: NOW + 2 * HOUR_MS }] }),
      NOW + 2_000,
    ),
    processing,
  );
  assert.deepEqual(
    applyCodingPlanQuotaResetStatus(processing, snapshot(), NOW + 2_000),
    processing,
  );
});

test("processing 对账到服务端 used_at：进入 completed 并保留本地手动发起时刻，幂等键清空", () => {
  const processing = required(
    startCodingPlanQuotaResetManualUse(availableEntry([NOW + 2 * HOUR_MS]), "key-1", NOW + 1_000),
  );
  const reconciled = required(
    applyCodingPlanQuotaResetStatus(
      processing,
      snapshot({ latestFiveHourResetHistory: { usedAt: NOW + 2_500 } }),
      NOW + 4_000,
      // 生产侧由 hook 提供「本地手动发起时刻」；processing 只认它，避免旧 used_at 被当成成功。
      NOW + 1_000,
    ),
  );
  assert.equal(reconciled.status, "completed");
  assert.equal(reconciled.completedAt, NOW + 2_500);
  assert.equal(reconciled.startedAt, NOW + 1_000);
  assert.equal(reconciled.quotaOverridePending, true);
  assert.equal(reconciled.nextResetAt, NOW + 2_500 + 5 * HOUR_MS);
  assert.equal(reconciled.idempotencyKey, null);
  const withLeftoverOpportunity = required(
    applyCodingPlanQuotaResetStatus(
      processing,
      snapshot({
        latestFiveHourResetHistory: { usedAt: NOW + 2_500 },
        availableFiveHourResets: [{ expireAt: NOW + 3 * HOUR_MS }],
      }),
      NOW + 4_000,
      NOW + 1_000,
    ),
  );
  assert.equal(withLeftoverOpportunity.status, "completed");
});

test("可用条目发起手动核销：进入 processing，保留点击前机会快照，清空完成与错误字段", () => {
  const available = { ...availableEntry([NOW + 2 * HOUR_MS]), error: "上一条错误" };
  assert.deepEqual(startCodingPlanQuotaResetManualUse(available, "key-1", NOW + 1_000), {
    status: "processing",
    opportunityCount: 1,
    opportunityExpiresAt: NOW + 2 * HOUR_MS,
    startedAt: NOW + 1_000,
    completedAt: null,
    observedAt: null,
    quotaOverridePending: false,
    nextResetAt: null,
    idempotencyKey: "key-1",
    error: null,
  });
});

test("条目已有幂等键时再次发起核销复用原键（失败重试属于同一次核销）", () => {
  const processing = required(
    startCodingPlanQuotaResetManualUse(
      { ...availableEntry([NOW + HOUR_MS]), idempotencyKey: "existing" },
      "new-key",
      NOW,
    ),
  );
  assert.equal(processing.idempotencyKey, "existing");
});

test("负例：null 与已完成条目的手动核销请求都不进入 processing", () => {
  assert.equal(startCodingPlanQuotaResetManualUse(null, "key", NOW), null);
  const completed = completedFromUnread();
  assert.deepEqual(startCodingPlanQuotaResetManualUse(completed, "key", NOW), completed);
});

test("手动核销失败：无损恢复机会数量与到期时刻，保留错误与幂等键以便重试", () => {
  const available = availableEntry([NOW + HOUR_MS, NOW + 2 * HOUR_MS]);
  const processing = required(startCodingPlanQuotaResetManualUse(available, "key-1", NOW + 1_000));
  const failed = required(failCodingPlanQuotaResetManualUse(processing, "网络错误"));
  assert.deepEqual(failed, {
    status: "available",
    opportunityCount: available.opportunityCount,
    opportunityExpiresAt: available.opportunityExpiresAt,
    startedAt: null,
    completedAt: null,
    observedAt: null,
    quotaOverridePending: false,
    nextResetAt: null,
    idempotencyKey: "key-1",
    error: "网络错误",
  });
  const retried = required(startCodingPlanQuotaResetManualUse(failed, "another-key", NOW + 2_000));
  assert.equal(retried.status, "processing");
  assert.equal(retried.idempotencyKey, "key-1");
});

test("负例：null、available 与 completed 条目的失败回调不改变状态", () => {
  assert.equal(failCodingPlanQuotaResetManualUse(null, "boom"), null);
  const available = availableEntry([NOW + HOUR_MS]);
  assert.deepEqual(failCodingPlanQuotaResetManualUse(available, "boom"), available);
  const completed = completedFromUnread();
  assert.deepEqual(failCodingPlanQuotaResetManualUse(completed, "boom"), completed);
});

test("徽标合并：只累计可见且次数大于零的档位，倒计时取可见档位中最早到期的一档", () => {
  assert.deepEqual(
    mergeCodingPlanQuotaResetOpportunityBadges([
      { count: 1, expiresAt: NOW + 2 * HOUR_MS, visible: true },
      { count: 2, expiresAt: NOW + HOUR_MS, visible: true },
      { count: 9, expiresAt: NOW, visible: false },
    ]),
    { count: 3, expiresAt: NOW + HOUR_MS, visible: true },
  );
});

test("徽标合并负例：隐藏或零次档位既不贡献次数也不贡献倒计时", () => {
  assert.deepEqual(
    mergeCodingPlanQuotaResetOpportunityBadges([
      { count: 0, expiresAt: NOW, visible: true },
      { count: 3, expiresAt: NOW, visible: false },
    ]),
    { count: 0, expiresAt: null, visible: false },
  );
  assert.deepEqual(mergeCodingPlanQuotaResetOpportunityBadges([]), {
    count: 0,
    expiresAt: null,
    visible: false,
  });
});

test("徽标合并：可见档位都没有到期时刻时仍可见并累计，倒计时回落为 null", () => {
  assert.deepEqual(
    mergeCodingPlanQuotaResetOpportunityBadges([
      { count: 1, expiresAt: null, visible: true },
      { count: 2, expiresAt: null, visible: true },
    ]),
    { count: 3, expiresAt: null, visible: true },
  );
});

test("首见自动完成应当撒花并记录该 used_at，同一 used_at 重复渲染不再撒花", () => {
  const first = advanceCodingPlanQuotaResetCelebration(null, {
    sourceKey: "src-a",
    completedAt: USED_AT,
    automaticCompletion: true,
  });
  assert.deepEqual(first, {
    state: { sourceKey: "src-a", celebratedCompletedAt: USED_AT },
    shouldCelebrate: true,
  });
  assert.deepEqual(
    advanceCodingPlanQuotaResetCelebration(first.state, {
      sourceKey: "src-a",
      completedAt: USED_AT,
      automaticCompletion: true,
    }),
    { state: { sourceKey: "src-a", celebratedCompletedAt: USED_AT }, shouldCelebrate: false },
  );
});

test("新的 used_at 到来时再次撒花并更新轨迹", () => {
  const first = advanceCodingPlanQuotaResetCelebration(null, {
    sourceKey: "src-a",
    completedAt: USED_AT,
    automaticCompletion: true,
  });
  assert.deepEqual(
    advanceCodingPlanQuotaResetCelebration(first.state, {
      sourceKey: "src-a",
      completedAt: USED_AT + 1,
      automaticCompletion: true,
    }),
    { state: { sourceKey: "src-a", celebratedCompletedAt: USED_AT + 1 }, shouldCelebrate: true },
  );
});

test("手动完成不消耗撒花轨迹：手动期间同 used_at 的自动完成仍可撒花", () => {
  const first = advanceCodingPlanQuotaResetCelebration(null, {
    sourceKey: "src-a",
    completedAt: USED_AT,
    automaticCompletion: true,
  });
  const manual = advanceCodingPlanQuotaResetCelebration(first.state, {
    sourceKey: "src-a",
    completedAt: USED_AT + 1,
    automaticCompletion: false,
  });
  assert.equal(manual.shouldCelebrate, false);
  assert.equal(manual.state.celebratedCompletedAt, USED_AT);
  assert.equal(
    advanceCodingPlanQuotaResetCelebration(manual.state, {
      sourceKey: "src-a",
      completedAt: USED_AT + 1,
      automaticCompletion: true,
    }).shouldCelebrate,
    true,
  );
});

test("source 切换清空撒花轨迹：Team 与个人套餐之间同一 used_at 各自撒花一次", () => {
  const first = advanceCodingPlanQuotaResetCelebration(null, {
    sourceKey: "src-a",
    completedAt: USED_AT,
    automaticCompletion: true,
  });
  assert.deepEqual(
    advanceCodingPlanQuotaResetCelebration(first.state, {
      sourceKey: "src-b",
      completedAt: USED_AT,
      automaticCompletion: true,
    }),
    { state: { sourceKey: "src-b", celebratedCompletedAt: USED_AT }, shouldCelebrate: true },
  );
});

test("负例：没有 source、没有 used_at 或非自动完成都不撒花", () => {
  assert.equal(
    advanceCodingPlanQuotaResetCelebration(null, {
      sourceKey: null,
      completedAt: USED_AT,
      automaticCompletion: true,
    }).shouldCelebrate,
    false,
  );
  assert.equal(
    advanceCodingPlanQuotaResetCelebration(null, {
      sourceKey: "src-a",
      completedAt: null,
      automaticCompletion: true,
    }).shouldCelebrate,
    false,
  );
  assert.equal(
    advanceCodingPlanQuotaResetCelebration(null, {
      sourceKey: "src-a",
      completedAt: USED_AT,
      automaticCompletion: false,
    }).shouldCelebrate,
    false,
  );
});

test("清理失效撒花 arm：与当前自动完成不一致时清空，一致或本就为空时保持", () => {
  assert.deepEqual(
    pruneCodingPlanQuotaResetConfettiArms(
      { FIVE_HOUR: USED_AT, WEEK: null },
      { FIVE_HOUR: null, WEEK: USED_AT },
    ),
    { FIVE_HOUR: null, WEEK: null },
  );
  const current = { FIVE_HOUR: USED_AT, WEEK: USED_AT + 1 };
  assert.deepEqual(pruneCodingPlanQuotaResetConfettiArms({ ...current }, current), current);
  assert.deepEqual(
    pruneCodingPlanQuotaResetConfettiArms(
      { FIVE_HOUR: null, WEEK: null },
      { FIVE_HOUR: USED_AT, WEEK: USED_AT },
    ),
    { FIVE_HOUR: null, WEEK: null },
  );
});

test("额度刷新完成回调：只消费同一 used_at 的待刷新标记，且可重复调用", () => {
  const completed = completedFromUnread();
  assert.equal(completed.quotaOverridePending, true);
  const refreshed = required(completeCodingPlanQuotaResetEntitlementRefresh(completed, USED_AT));
  assert.equal(refreshed.quotaOverridePending, false);
  assert.deepEqual(completeCodingPlanQuotaResetEntitlementRefresh(refreshed, USED_AT), refreshed);
});

test("额度刷新完成回调负例：used_at 不匹配、非完成态或 null 时不改变条目", () => {
  const completed = completedFromUnread();
  assert.deepEqual(
    completeCodingPlanQuotaResetEntitlementRefresh(completed, USED_AT + 1),
    completed,
  );
  const available = availableEntry([NOW + HOUR_MS]);
  assert.deepEqual(completeCodingPlanQuotaResetEntitlementRefresh(available, USED_AT), available);
  assert.equal(completeCodingPlanQuotaResetEntitlementRefresh(null, USED_AT), null);
});

test("额度条覆盖：完成且待刷新期间按已用 0% 显示满额，重置时间用乐观推进的下一次重置", () => {
  const limit = { type: "TOKENS_LIMIT", percentage: 42, nextResetTime: NOW - 1, usageDetails: [] };
  const entry = completedFromUnread();
  assert.deepEqual(resolveCodingPlanQuotaResetLimit(limit, entry), {
    ...limit,
    percentage: 0,
    nextResetTime: entry.nextResetAt,
  });
});

test("额度条覆盖边界：缺口条目缺少乐观重置时间时退回服务端下发的重置时间", () => {
  const limit = {
    type: "TOKENS_LIMIT",
    percentage: 42,
    nextResetTime: NOW + HOUR_MS,
    usageDetails: [],
  };
  const entry = { ...completedFromUnread(), nextResetAt: null };
  assert.deepEqual(resolveCodingPlanQuotaResetLimit(limit, entry), {
    ...limit,
    percentage: 0,
    nextResetTime: NOW + HOUR_MS,
  });
});

test("额度条覆盖负例：无条目、available 或 processing 时原样透出服务端额度，不覆盖成 100%", () => {
  const limit = {
    type: "TOKENS_LIMIT",
    percentage: 42,
    nextResetTime: NOW + HOUR_MS,
    usageDetails: [],
  };
  assert.deepEqual(resolveCodingPlanQuotaResetLimit(limit, null), limit);
  const available = availableEntry([NOW + HOUR_MS]);
  assert.deepEqual(resolveCodingPlanQuotaResetLimit(limit, available), limit);
  const processing = required(startCodingPlanQuotaResetManualUse(available, "key-1", NOW));
  assert.deepEqual(resolveCodingPlanQuotaResetLimit(limit, processing), limit);
  assert.equal(resolveCodingPlanQuotaResetLimit(null, available), null);
  assert.equal(resolveCodingPlanQuotaResetLimit(undefined, null), null);
});

test("刷新完成后以服务端为准：不再覆盖百分比，仅在新窗口缺少重置时间时用完成时刻加周期兜底", () => {
  const settled = required(
    completeCodingPlanQuotaResetEntitlementRefresh(completedFromUnread(), USED_AT),
  );
  const withWindow = {
    type: "TOKENS_LIMIT",
    percentage: 42,
    nextResetTime: NOW + HOUR_MS,
    usageDetails: [],
  };
  assert.deepEqual(resolveCodingPlanQuotaResetLimit(withWindow, settled), withWindow);
  const withoutWindow = { type: "TOKENS_LIMIT", percentage: 3, usageDetails: [] };
  assert.deepEqual(resolveCodingPlanQuotaResetLimit(withoutWindow, settled), {
    ...withoutWindow,
    nextResetTime: USED_AT + 5 * HOUR_MS,
  });
});

test("自动完成短提示窗口：从首次观察起算 2600ms 内可见，恰好满 2600ms 收起", () => {
  const entry = completedFromUnread();
  assert.equal(resolveCodingPlanQuotaResetStatusVisible(entry, NOW), true);
  assert.equal(resolveCodingPlanQuotaResetStatusVisible(entry, NOW + 2_599), true);
  assert.equal(
    resolveCodingPlanQuotaResetStatusVisible(entry, NOW + CODING_PLAN_QUOTA_RESET_DONE_DISPLAY_MS),
    false,
  );
});

test("短提示负例：手动完成、available、processing 与未观察的完成态都不显示", () => {
  assert.equal(
    resolveCodingPlanQuotaResetStatusVisible(completedFromManual(NOW - 1_000), NOW),
    false,
  );
  assert.equal(
    resolveCodingPlanQuotaResetStatusVisible(availableEntry([NOW + HOUR_MS]), NOW),
    false,
  );
  const processing = required(
    startCodingPlanQuotaResetManualUse(availableEntry([NOW + HOUR_MS]), "key-1", NOW),
  );
  assert.equal(resolveCodingPlanQuotaResetStatusVisible(processing, NOW), false);
  assert.equal(
    resolveCodingPlanQuotaResetStatusVisible({ ...completedFromUnread(), observedAt: null }, NOW),
    false,
  );
  assert.equal(resolveCodingPlanQuotaResetStatusVisible(null, NOW), false);
});

test("触发器合成相位：首次观察后 1000ms 内为正在重置，之后固定为已重置", () => {
  const entry = completedFromUnread();
  assert.equal(resolveCodingPlanQuotaResetAutomaticPhase(entry, NOW, false), "processing");
  assert.equal(resolveCodingPlanQuotaResetAutomaticPhase(entry, NOW + 999, false), "processing");
  assert.equal(resolveCodingPlanQuotaResetAutomaticPhase(entry, NOW + 1_000, false), "completed");
  assert.equal(resolveCodingPlanQuotaResetAutomaticPhase(entry, NOW + HOUR_MS, false), "completed");
});

test("合成相位负例：已 hover 收起、手动完成、available 与未观察的完成态都没有相位", () => {
  const entry = completedFromUnread();
  assert.equal(resolveCodingPlanQuotaResetAutomaticPhase(entry, NOW, true), null);
  assert.equal(
    resolveCodingPlanQuotaResetAutomaticPhase(completedFromManual(NOW - 1_000), NOW, false),
    null,
  );
  assert.equal(
    resolveCodingPlanQuotaResetAutomaticPhase(availableEntry([NOW + HOUR_MS]), NOW, false),
    null,
  );
  assert.equal(
    resolveCodingPlanQuotaResetAutomaticPhase({ ...entry, observedAt: null }, NOW, false),
    null,
  );
  assert.equal(resolveCodingPlanQuotaResetAutomaticPhase(null, NOW, false), null);
});
