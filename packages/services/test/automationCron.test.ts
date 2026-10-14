import assert from "node:assert/strict";
import test from "node:test";

import {
  buildIntervalScheduleRule,
  buildRelativeDelaySchedule,
  computeAutomationNextRunAt,
  computeInitialAutomationNextRunAt,
  computeNextRunAt,
  computeScheduleRuleNextRunAt,
  inferMinuteIntervalScheduleRule,
  isOneShotAutomation,
  isValidCronExpr,
  scheduleRuleDefinition,
} from "../src/session/automationCron.js";

/**
 * 定时任务调度计算（automationCron）。
 *
 * 契约对象是「把用户/模型给的调度意图换算成下一次触发时间」：cronExpr 只作兼容展示，
 * scheduleRule 才是权威调度规则；一次性任务错过窗口后必须进入终态，不能靠 cron 滚到下一年
 * 悄悄续命。这里钉住的是各分支的取值与边界，不钉实现手段（croner、循环上界等）。
 *
 * 基准时刻统一取 2026-03-10（周二）12:00 本地时间；期望值也用本地构造器表达，
 * 断言不依赖运行时区。
 */

type Rule = Parameters<typeof computeScheduleRuleNextRunAt>[0];
type ScheduleInput = Parameters<typeof computeInitialAutomationNextRunAt>[0];

const ANCHOR = new Date(2026, 2, 10, 12, 0, 0).getTime();
const MINUTE = 60 * 1_000;

/** 本地日历时刻（month 用 1-12）。 */
function localTime(year: number, month: number, day: number, hour: number, minute: number): number {
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

/** 规则构造器：默认每日 09:00、锚点为基准时刻，便于只写被测字段。 */
function rule(partial: Partial<Rule> & Pick<Rule, "unit">): Rule {
  return { interval: 1, hour: 9, minute: 0, anchorAt: ANCHOR, ...partial };
}

test("scheduleRuleDefinition 只比较调度定义：忽略 anchorAt 与数组顺序", () => {
  const weekly = rule({ unit: "weekly", interval: 2, hour: 9, minute: 30, weekdays: [1, 5] });

  // 主路径：anchorAt 不同不构成定义变更
  assert.equal(
    scheduleRuleDefinition(weekly),
    scheduleRuleDefinition({ ...weekly, anchorAt: ANCHOR + 86_400_000 }),
  );
  // 星期/日期/月份按数值排序后比较
  assert.equal(
    scheduleRuleDefinition(weekly),
    scheduleRuleDefinition({ ...weekly, weekdays: [5, 1] }),
  );
  assert.equal(
    scheduleRuleDefinition(rule({ unit: "monthly", monthDays: [28, 1], months: [12, 2] })),
    scheduleRuleDefinition(rule({ unit: "monthly", monthDays: [1, 28], months: [2, 12] })),
  );

  // 反例方向：真正改变调度的字段必须让定义不同
  assert.notEqual(
    scheduleRuleDefinition(weekly),
    scheduleRuleDefinition({ ...weekly, interval: 3 }),
  );
  assert.notEqual(scheduleRuleDefinition(weekly), scheduleRuleDefinition({ ...weekly, hour: 10 }));
  assert.notEqual(
    scheduleRuleDefinition(weekly),
    scheduleRuleDefinition({ ...weekly, unit: "daily" }),
  );
  // 空数组是「已设置」而不是「缺省」，两者不相等
  assert.notEqual(
    scheduleRuleDefinition({ ...weekly, weekdays: [] }),
    scheduleRuleDefinition({ ...weekly, weekdays: [1] }),
  );
  assert.notEqual(
    scheduleRuleDefinition({ ...weekly, weekdays: [] }),
    scheduleRuleDefinition({ ...weekly, weekdays: undefined }),
  );
  // 缺省 monthlyMode 与显式 date 也不相等
  assert.notEqual(
    scheduleRuleDefinition(rule({ unit: "monthly" })),
    scheduleRuleDefinition(rule({ unit: "monthly", monthlyMode: "date" })),
  );
  assert.notEqual(
    scheduleRuleDefinition(rule({ unit: "monthly", monthlyMode: "date" })),
    scheduleRuleDefinition(rule({ unit: "monthly", monthlyMode: "weekday" })),
  );
});

test("isOneShotAutomation 同时取决于 recurring 与 maxRuns", () => {
  // 主路径：非循环 + 缺省 maxRuns 视为只跑一次
  assert.equal(isOneShotAutomation({ recurring: false }), true);
  assert.equal(isOneShotAutomation({ recurring: false, maxRuns: 1 }), true);
  // 边界：maxRuns 0 与 1 同属一次性
  assert.equal(isOneShotAutomation({ recurring: false, maxRuns: 0 }), true);
  // 负例：还会再跑第二次，或本来就是循环任务
  assert.equal(isOneShotAutomation({ recurring: false, maxRuns: 2 }), false);
  assert.equal(isOneShotAutomation({ recurring: true, maxRuns: 1 }), false);
  assert.equal(isOneShotAutomation({ recurring: true }), false);
});

test("computeNextRunAt 返回严格晚于基准时刻的下一次触发（本地日历）", () => {
  assert.equal(computeNextRunAt("0 9 * * *", ANCHOR), localTime(2026, 3, 11, 9, 0));
  // 边界：基准正好落在触发刻度上时不返回同一时刻
  assert.equal(
    computeNextRunAt("0 9 * * *", localTime(2026, 3, 10, 9, 0)),
    localTime(2026, 3, 11, 9, 0),
  );
  // 边界：差一秒到达刻度时命中当天
  assert.equal(
    computeNextRunAt("0 9 * * *", localTime(2026, 3, 10, 8, 59) + 59_000),
    localTime(2026, 3, 10, 9, 0),
  );
  // 缺省 from 用当前时刻，结果必然在未来
  const before = Date.now();
  const next = computeNextRunAt("*/5 * * * *");
  assert.ok(next !== null);
  assert.ok(next > before);
});

test("computeNextRunAt 不吞解析异常：非法表达式直接抛出", () => {
  // 基准样本：同一次调用方式下合法表达式正常返回，说明下面的抛错来自表达式本身
  assert.equal(typeof computeNextRunAt("0 9 * * *", ANCHOR), "number");

  assert.throws(() => computeNextRunAt("not a cron", ANCHOR), {
    name: "TypeError",
    message: /CronPattern/,
  });
  assert.throws(() => computeNextRunAt("", ANCHOR));
  assert.throws(() => computeNextRunAt("0 9 * * * * * *", ANCHOR));
});

test("isValidCronExpr 从本模块再导出，只回布尔值且不抛异常", () => {
  assert.equal(isValidCronExpr("0 9 * * *"), true);
  assert.equal(isValidCronExpr("*/5 * * * *"), true);
  assert.equal(isValidCronExpr("not a cron"), false);
  assert.equal(isValidCronExpr(""), false);
  assert.equal(isValidCronExpr("*/0 * * * *"), false);
});

test("buildRelativeDelaySchedule 把相对延迟锚定到真实时刻，cronExpr 仅作兼容展示", () => {
  const from = new Date(2026, 2, 10, 12, 7, 33).getTime();
  const relative = buildRelativeDelaySchedule(15, from);
  assert.ok(relative.scheduleRule);
  assert.equal(relative.scheduleRule.unit, "minute");
  assert.equal(relative.scheduleRule.interval, 15);
  assert.equal(relative.scheduleRule.anchorAt, from);
  assert.equal(relative.scheduleRule.hour, 12);
  assert.equal(relative.scheduleRule.minute, 22);
  assert.equal(relative.cronExpr, "22 12 10 3 *");

  // 五段 cron 只能落到整分钟：真实触发由带秒级锚点的 scheduleRule 计算
  assert.equal(computeScheduleRuleNextRunAt(relative.scheduleRule, from), from + 15 * MINUTE);
  assert.notEqual(computeNextRunAt(relative.cronExpr, from), from + 15 * MINUTE);

  // 边界：0 分钟延迟 = 立即，区间 0（调度侧至少推进一分钟）
  const zero = buildRelativeDelaySchedule(0, from);
  assert.ok(zero.scheduleRule);
  assert.equal(zero.scheduleRule.interval, 0);
  assert.equal(zero.scheduleRule.minute, 7);
  assert.equal(zero.cronExpr, "7 12 10 3 *");
  assert.equal(computeScheduleRuleNextRunAt(zero.scheduleRule, from), from + MINUTE);

  // 边界：跨天时 cronExpr 与规则字段跟随目标日期而不是创建日期
  const midnight = buildRelativeDelaySchedule(15, new Date(2026, 2, 10, 23, 55).getTime());
  assert.ok(midnight.scheduleRule);
  assert.equal(midnight.cronExpr, "10 0 11 3 *");
  assert.equal(midnight.scheduleRule.hour, 0);
  assert.equal(midnight.scheduleRule.minute, 10);
});

test("computeScheduleRuleNextRunAt 分钟规则按整数档从锚点推进，不随基准漂移", () => {
  const minuteRule = rule({ unit: "minute", interval: 5, hour: 12, minute: 0 });
  const step = 5 * MINUTE;

  assert.equal(computeScheduleRuleNextRunAt(minuteRule, ANCHOR), ANCHOR + step);
  assert.equal(computeScheduleRuleNextRunAt(minuteRule, ANCHOR + 3 * step), ANCHOR + 4 * step);
  // 边界：基准早于锚点时锚点本身不是执行点，首档仍是 anchor + interval
  assert.equal(computeScheduleRuleNextRunAt(minuteRule, ANCHOR - MINUTE), ANCHOR + step);

  // 不变量：结果晚于基准，与锚点相差整数档，且基准在锚点之后时不跳档
  for (const offset of [0, 1, MINUTE, step - 1, 2 * 86_400_000 + 3 * MINUTE]) {
    const from = ANCHOR + offset;
    const next = computeScheduleRuleNextRunAt(minuteRule, from);
    assert.ok(next !== null);
    assert.ok(next > from);
    assert.equal((next - ANCHOR) % step, 0);
    assert.ok(next - from <= step);
  }

  // 边界：非正/非整数 interval 归一为至少 1 分钟
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "minute", interval: 0 }), ANCHOR),
    ANCHOR + MINUTE,
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "minute", interval: 2.9 }), ANCHOR),
    ANCHOR + 2 * MINUTE,
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "minute", interval: -3 }), ANCHOR),
    ANCHOR + MINUTE,
  );
});

test("computeScheduleRuleNextRunAt 小时规则对齐锚点小时，hour 字段不参与计算", () => {
  const hourly = rule({ unit: "hourly", interval: 5, hour: 0, minute: 30 });

  // 主路径：锚点 12:00 → 首档是 12:30，而不是 13:30
  assert.equal(computeScheduleRuleNextRunAt(hourly, ANCHOR), localTime(2026, 3, 10, 12, 30));
  // 基准早于锚点小时时同样落在锚点那一档
  assert.equal(
    computeScheduleRuleNextRunAt(hourly, localTime(2026, 3, 10, 10, 0)),
    localTime(2026, 3, 10, 12, 30),
  );
  // 边界：基准正好落在档位上 → 严格取下一个 interval 档
  assert.equal(
    computeScheduleRuleNextRunAt(hourly, localTime(2026, 3, 10, 12, 30)),
    localTime(2026, 3, 10, 17, 30),
  );
  // hour 仅作展示：同 minute 不同 hour 结果一致
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "hourly", interval: 2, hour: 5, minute: 15 }),
      ANCHOR,
    ),
    computeScheduleRuleNextRunAt(
      rule({ unit: "hourly", interval: 2, hour: 0, minute: 15 }),
      ANCHOR,
    ),
  );
});

test("computeScheduleRuleNextRunAt 日规则按锚点日逐 N 天推进，取首个未来时刻", () => {
  const daily = rule({ unit: "daily", hour: 9, minute: 0 });

  assert.equal(computeScheduleRuleNextRunAt(daily, ANCHOR), localTime(2026, 3, 11, 9, 0));
  // 边界：当天时刻还没到 → 命中当天
  assert.equal(
    computeScheduleRuleNextRunAt(daily, new Date(2026, 2, 10, 8, 59, 59).getTime()),
    localTime(2026, 3, 10, 9, 0),
  );
  // 边界：基准正好等于当天时刻 → 严格取次日
  assert.equal(
    computeScheduleRuleNextRunAt(daily, localTime(2026, 3, 10, 9, 0)),
    localTime(2026, 3, 11, 9, 0),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "daily", interval: 3 }), ANCHOR),
    localTime(2026, 3, 13, 9, 0),
  );
  // 边界：非正 interval 归一为 1 天
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "daily", interval: -5 }), ANCHOR),
    localTime(2026, 3, 11, 9, 0),
  );

  // 不变量：结果落在配置的时分上
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "daily", hour: 0, minute: 30 }), ANCHOR),
    localTime(2026, 3, 11, 0, 30),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "daily", hour: 23, minute: 30 }), ANCHOR),
    localTime(2026, 3, 10, 23, 30),
  );
});

test("computeScheduleRuleNextRunAt 周规则以周一对齐的周内候选，取最早未来时刻", () => {
  // 基准 2026-03-10 是周二
  assert.equal(new Date(ANCHOR).getDay(), 2);

  // 缺省星期为周一
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "weekly" }), ANCHOR),
    localTime(2026, 3, 16, 9, 0),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "weekly", weekdays: [3] }), ANCHOR),
    localTime(2026, 3, 11, 9, 0),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "weekly", weekdays: [5] }), ANCHOR),
    localTime(2026, 3, 13, 9, 0),
  );
  // 多候选取最早：本周周一已过、周五未来；输入顺序不影响结果
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "weekly", weekdays: [1, 5] }), ANCHOR),
    localTime(2026, 3, 13, 9, 0),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "weekly", weekdays: [5, 1] }), ANCHOR),
    localTime(2026, 3, 13, 9, 0),
  );
  // 边界：空数组回退默认周一（与定义比较里的「空数组」语义不同）
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "weekly", weekdays: [] }), ANCHOR),
    localTime(2026, 3, 16, 9, 0),
  );
  // 0 与 7 都表示周日
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "weekly", weekdays: [0] }), ANCHOR),
    localTime(2026, 3, 15, 9, 0),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "weekly", weekdays: [7] }), ANCHOR),
    localTime(2026, 3, 15, 9, 0),
  );

  // 不变量：单星期规则的结果必然落在该星期
  for (const weekday of [0, 1, 2, 3, 4, 5, 6]) {
    const next = computeScheduleRuleNextRunAt(
      rule({ unit: "weekly", weekdays: [weekday] }),
      ANCHOR,
    );
    assert.ok(next !== null);
    assert.ok(next > ANCHOR);
    assert.equal(new Date(next).getDay(), weekday);
  }
});

test("computeScheduleRuleNextRunAt 月规则按 monthDays 取候选，取最早未来日期", () => {
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "monthly", monthDays: [1] }), ANCHOR),
    localTime(2026, 4, 1, 9, 0),
  );
  // 候选按数值排序后逐个判断：本月 5 日已过，15 日是最近未来
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "monthly", monthDays: [15, 5] }), ANCHOR),
    localTime(2026, 3, 15, 9, 0),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "monthly", monthDays: [31, 1] }), ANCHOR),
    localTime(2026, 3, 31, 9, 0),
  );
  // 不变量：date 模式下结果的日号属于配置集合
  for (const monthDays of [[1], [1, 15], [28, 29]]) {
    const next = computeScheduleRuleNextRunAt(rule({ unit: "monthly", monthDays }), ANCHOR);
    assert.ok(next !== null);
    assert.ok(monthDays.includes(new Date(next).getDate()));
  }

  // 边界：2 月没有 30 日 → 跳过整个月，而不是滚到 3 月 2 日
  const endOfJanuary = new Date(2026, 0, 31, 9, 30).getTime();
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "monthly", monthDays: [30], anchorAt: new Date(2026, 0, 31).getTime() }),
      endOfJanuary,
    ),
    localTime(2026, 3, 30, 9, 0),
  );

  // monthlyMode=weekday：取该月第一个指定星期，缺省星期为周一
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "monthly", monthlyMode: "weekday", weekdays: [1] }),
      ANCHOR,
    ),
    localTime(2026, 4, 6, 9, 0),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "monthly", monthlyMode: "weekday" }), ANCHOR),
    localTime(2026, 4, 6, 9, 0),
  );
});

test("computeScheduleRuleNextRunAt 月/年搜索有上界：越界间隔返回 null", () => {
  // 基准：interval 1200（100 年）仍能算出结果
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "monthly", interval: 1_200, monthDays: [1] }),
      ANCHOR,
    ),
    localTime(2126, 3, 1, 9, 0),
  );
  // 负例：超出搜索边界即无解，而不是回落到最近一次
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "monthly", interval: 1_201, monthDays: [1] }),
      ANCHOR,
    ),
    null,
  );
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "monthly", interval: 1_300, monthDays: [1] }),
      ANCHOR,
    ),
    null,
  );
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "yearly", interval: 399, months: [3], monthDays: [10] }),
      ANCHOR,
    ),
    localTime(2425, 3, 10, 9, 0),
  );
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "yearly", interval: 400, months: [3], monthDays: [10] }),
      ANCHOR,
    ),
    null,
  );
});

test("computeScheduleRuleNextRunAt 年规则优先取 months，日期不存在则跳过该年", () => {
  // 主路径：今年 2 月 1 日已过 → 明年
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "yearly", months: [2], monthDays: [1] }), ANCHOR),
    localTime(2027, 2, 1, 9, 0),
  );
  // 今年内的 12 月 1 日仍是未来
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "yearly", months: [12], monthDays: [1] }), ANCHOR),
    localTime(2026, 12, 1, 9, 0),
  );
  // interval 按年步进
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "yearly", interval: 3, months: [3], monthDays: [10] }),
      ANCHOR,
    ),
    localTime(2029, 3, 10, 9, 0),
  );
  // 缺省回退锚点月份与日期
  assert.equal(
    computeScheduleRuleNextRunAt(rule({ unit: "yearly" }), ANCHOR),
    localTime(2027, 3, 10, 9, 0),
  );

  // 边界：2/29 只在闰年成立 → 跳过 2026、2027
  const afterNewYear = new Date(2026, 0, 1).getTime();
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "yearly", months: [2], monthDays: [29], anchorAt: afterNewYear }),
      afterNewYear,
    ),
    localTime(2028, 2, 29, 9, 0),
  );
  // 负例：2/30 永远不存在（基准样本 2/29 合法，证明 null 来自日期而非调用方式）
  assert.equal(
    computeScheduleRuleNextRunAt(
      rule({ unit: "yearly", months: [2], monthDays: [30], anchorAt: afterNewYear }),
      afterNewYear,
    ),
    null,
  );
});

test("computeInitialAutomationNextRunAt 一次性固定日历任务：未来目标返回目标时刻", () => {
  const oneShot: ScheduleInput = { cronExpr: "0 12 10 3 *", recurring: false };
  const target = localTime(2026, 3, 10, 12, 0);

  assert.equal(computeInitialAutomationNextRunAt(oneShot, localTime(2026, 3, 10, 11, 0)), target);
  // 边界：基准正好在目标前一秒 → 目标仍属未来
  assert.equal(computeInitialAutomationNextRunAt(oneShot, target - 1_000), target);

  // 边界：刚过目标不足一分钟 → 立即补执行，返回传入的基准时刻本身
  assert.equal(computeInitialAutomationNextRunAt(oneShot, target + 30_000), target + 30_000);
  assert.equal(computeInitialAutomationNextRunAt(oneShot, target + 59_999), target + 59_999);

  // 边界：基准正好等于目标分钟时，croner 认定的上一次触发严格早于基准，于是滚到下一年
  assert.equal(computeInitialAutomationNextRunAt(oneShot, target), localTime(2027, 3, 10, 12, 0));
});

test("computeInitialAutomationNextRunAt 超过一分钟的过期目标在写库前拒绝", () => {
  const oneShot: ScheduleInput = { cronExpr: "0 12 10 3 *", recurring: false };
  const target = localTime(2026, 3, 10, 12, 0);

  // 基准样本合法：同一结构、刚过期 30 秒仍允许立即补执行
  assert.equal(computeInitialAutomationNextRunAt(oneShot, target + 30_000), target + 30_000);

  // 负例：宽限严格小于一分钟，恰好 60 秒起拒绝
  assert.throws(() => computeInitialAutomationNextRunAt(oneShot, target + MINUTE), {
    name: "StaleOneShotAutomationScheduleError",
  });
  assert.throws(() => computeInitialAutomationNextRunAt(oneShot, target + 29 * MINUTE + 59_000), {
    name: "StaleOneShotAutomationScheduleError",
  });
  // 报错文案指向替代手段
  assert.throws(
    () => computeInitialAutomationNextRunAt(oneShot, target + 5 * MINUTE),
    (error: unknown) =>
      error instanceof Error &&
      error.message.includes("已过去") &&
      error.message.includes("delayMinutes"),
  );

  // 边界：恰好 30 分钟仍在识别窗口内 → 拒绝；超过 1 秒即退出窗口 → 保留「下一年」语义
  assert.throws(() => computeInitialAutomationNextRunAt(oneShot, target + 30 * MINUTE), {
    name: "StaleOneShotAutomationScheduleError",
  });
  assert.equal(
    computeInitialAutomationNextRunAt(oneShot, target + 30 * MINUTE + 1_000),
    localTime(2027, 3, 10, 12, 0),
  );
  // 目标月份已经过去（2 月）→ 不进入识别窗口，同样保留下一年语义
  assert.equal(
    computeInitialAutomationNextRunAt(
      { cronExpr: "0 12 10 2 *", recurring: false },
      target + 15 * MINUTE,
    ),
    localTime(2027, 2, 10, 12, 0),
  );
});

test("computeInitialAutomationNextRunAt 只对 5 段固定日历的一次性任务做过期判定", () => {
  const from = localTime(2026, 3, 10, 12, 20);

  // 循环任务：即使目标是几分钟前也不拒绝
  assert.equal(
    computeInitialAutomationNextRunAt({ cronExpr: "0 12 10 3 *", recurring: true }, from),
    localTime(2027, 3, 10, 12, 0),
  );
  // 带 scheduleRule 的任务走规则计算
  assert.equal(
    computeInitialAutomationNextRunAt(
      {
        cronExpr: "0 12 10 3 *",
        recurring: false,
        scheduleRule: rule({ unit: "minute", interval: 5, hour: 12, minute: 20, anchorAt: from }),
      },
      from,
    ),
    from + 5 * MINUTE,
  );

  // 非固定日历表达式一律不做过期判定
  assert.equal(
    computeInitialAutomationNextRunAt({ cronExpr: "0 * * * *", recurring: false }, from),
    localTime(2026, 3, 10, 13, 0),
  );
  assert.equal(
    computeInitialAutomationNextRunAt({ cronExpr: "*/5 * * * *", recurring: false }, from),
    localTime(2026, 3, 10, 12, 25),
  );
  assert.equal(
    computeInitialAutomationNextRunAt({ cronExpr: "*/10 12 10 3 *", recurring: false }, from),
    localTime(2026, 3, 10, 12, 30),
  );
  assert.equal(
    computeInitialAutomationNextRunAt({ cronExpr: "@daily", recurring: false }, from),
    localTime(2026, 3, 11, 0, 0),
  );
  // 6 段（秒在前）不匹配固定日历形态
  assert.equal(
    computeInitialAutomationNextRunAt({ cronExpr: "0 0 12 10 3 *", recurring: false }, from),
    localTime(2027, 3, 10, 12, 0),
  );
  // 固定月日但星期字段不是通配 → 走普通 cron 语义（下一个周二）
  assert.equal(
    computeInitialAutomationNextRunAt({ cronExpr: "0 12 10 3 2", recurring: false }, from),
    localTime(2026, 3, 17, 12, 0),
  );
});

test("inferMinuteIntervalScheduleRule 只认同纯 */N 形式", () => {
  assert.deepEqual(inferMinuteIntervalScheduleRule("*/5 * * * *", ANCHOR), {
    unit: "minute",
    interval: 5,
    hour: 12,
    minute: 0,
    anchorAt: ANCHOR,
  });
  // 首尾空白被裁剪，anchorAt 原样透传
  assert.deepEqual(inferMinuteIntervalScheduleRule("  */7 * * * *  ", ANCHOR), {
    unit: "minute",
    interval: 7,
    hour: 12,
    minute: 0,
    anchorAt: ANCHOR,
  });

  // 负例：0、前导零、固定时刻、整点、非通配星期都不算分钟间隔规则
  assert.equal(inferMinuteIntervalScheduleRule("*/0 * * * *", ANCHOR), undefined);
  assert.equal(inferMinuteIntervalScheduleRule("*/05 * * * *", ANCHOR), undefined);
  assert.equal(inferMinuteIntervalScheduleRule("0 9 * * *", ANCHOR), undefined);
  assert.equal(inferMinuteIntervalScheduleRule("0 * * * *", ANCHOR), undefined);
  assert.equal(inferMinuteIntervalScheduleRule("*/5 * * * 1", ANCHOR), undefined);
});

test("buildIntervalScheduleRule 归一化兼容 cron 字段，缺失字段回退锚点", () => {
  const cron = "0 9 15 6 3";

  // 主路径：各 unit 只取自己需要的字段
  assert.deepEqual(buildIntervalScheduleRule("minute", 3, cron, ANCHOR), {
    unit: "minute",
    interval: 3,
    hour: 12,
    minute: 0,
    anchorAt: ANCHOR,
  });
  assert.deepEqual(buildIntervalScheduleRule("hourly", 3, cron, ANCHOR), {
    unit: "hourly",
    interval: 3,
    hour: 0,
    minute: 0,
    anchorAt: ANCHOR,
  });
  assert.deepEqual(buildIntervalScheduleRule("daily", 3, cron, ANCHOR), {
    unit: "daily",
    interval: 3,
    hour: 9,
    minute: 0,
    anchorAt: ANCHOR,
  });
  assert.deepEqual(buildIntervalScheduleRule("weekly", 3, cron, ANCHOR), {
    unit: "weekly",
    interval: 3,
    hour: 9,
    minute: 0,
    weekdays: [3],
    anchorAt: ANCHOR,
  });
  assert.deepEqual(buildIntervalScheduleRule("monthly", 3, cron, ANCHOR), {
    unit: "monthly",
    interval: 3,
    hour: 9,
    minute: 0,
    monthDays: [15],
    monthlyMode: "date",
    anchorAt: ANCHOR,
  });
  assert.deepEqual(buildIntervalScheduleRule("yearly", 3, cron, ANCHOR), {
    unit: "yearly",
    interval: 3,
    hour: 9,
    minute: 0,
    months: [6],
    monthDays: [15],
    anchorAt: ANCHOR,
  });

  // 边界：占位或段数不足的 cron 全部回退到锚点字段，不产出无法调度的空规则
  const fallback = {
    unit: "weekly",
    interval: 2,
    hour: 12,
    minute: 0,
    weekdays: [1],
    anchorAt: ANCHOR,
  };
  assert.deepEqual(buildIntervalScheduleRule("weekly", 2, "* * * * *", ANCHOR), fallback);
  assert.deepEqual(buildIntervalScheduleRule("weekly", 2, "0 9", ANCHOR), fallback);
  // 步长表达式超出 carrier 场景 → 该字段降级到锚点值
  assert.deepEqual(buildIntervalScheduleRule("monthly", 1, "*/30 * * * *", ANCHOR), {
    unit: "monthly",
    interval: 1,
    hour: 12,
    minute: 0,
    monthDays: [10],
    monthlyMode: "date",
    anchorAt: ANCHOR,
  });

  // 负例：非法 unit 在归一化层拒绝，而不是静默产出错误规则
  const unknownUnit = "fortnightly" as unknown as Rule["unit"];
  assert.throws(() => buildIntervalScheduleRule(unknownUnit, 1, cron, ANCHOR), {
    message: /Unsupported intervalUnit: fortnightly/,
  });
});

test("computeAutomationNextRunAt 优先使用 scheduleRule，无规则时才解析 cronExpr", () => {
  assert.equal(
    computeAutomationNextRunAt({ cronExpr: "0 9 * * *" }, ANCHOR),
    localTime(2026, 3, 11, 9, 0),
  );

  // scheduleRule 存在时它才是权威：cronExpr 非法也不抛错，合法也被忽略
  const scheduleRule = rule({ unit: "minute", interval: 5 });
  assert.equal(
    computeAutomationNextRunAt({ cronExpr: "totally invalid", scheduleRule }, ANCHOR),
    ANCHOR + 5 * MINUTE,
  );
  assert.equal(
    computeAutomationNextRunAt({ cronExpr: "0 9 * * *", scheduleRule }, ANCHOR),
    ANCHOR + 5 * MINUTE,
  );

  // 负例：没有 scheduleRule 时非法 cronExpr 直接抛出
  assert.throws(() => computeAutomationNextRunAt({ cronExpr: "totally invalid" }, ANCHOR));
});
