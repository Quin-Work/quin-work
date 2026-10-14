import assert from "node:assert/strict";
import test from "node:test";
import {
  BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT,
  BOT_NOTIFICATION_PROGRESS_AFTER_MS_MAX,
  BOT_NOTIFICATION_PROGRESS_AFTER_MS_MIN,
  checkBotNotificationSettings,
  normalizeBotNotificationSettings,
  resolveBotNotificationSettings,
} from "../src/bot-notifications.js";
import { appSettingsPatchSchema, appSettingsSchema } from "../src/validationAppSettings.js";

/**
 * 出站通知的开关与阈值（PRD-Quin-Work.md FR-16.5）。
 *
 * 这条偏好有两条互不相同的纪律，用例把它们分开钉：
 * - **读取回落**：setting.json 可能被手改、被旧版本写过别的形状，坏值只丢自己那一个字段
 *   （甚至整块丢掉），绝不能让整份设置校验失败——那会表现为"设置页看起来全丢了"；
 * - **写入拒绝**：设置页/服务提交的值必须过校验，否则落盘的是一份运行时不认的值，
 *   而用户以为已经生效。
 *
 * 另外钉住"与缺省等价的值不落盘"：留着它只会让 setting.json 看起来"配置过"，
 * 并且把当前缺省钉死在用户身上。
 */

const DEFAULTS = {
  enabled: true,
  progressAfterMs: BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT,
};

test("读取回落：坏字段只丢自己，好字段照留（不拖垮整份设置）", () => {
  assert.deepEqual(
    appSettingsSchema.parse({ botNotifications: { enabled: false, progressAfterMs: "慢" } })
      .botNotifications,
    { enabled: false, progressAfterMs: BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT },
  );
  assert.deepEqual(
    appSettingsSchema.parse({ botNotifications: { enabled: "是", progressAfterMs: 600_000 } })
      .botNotifications,
    { enabled: true, progressAfterMs: 600_000 },
  );
  // 整个对象被改成字符串（手改 setting.json 的典型样子）→ 当"没配过"（空对象 = 两个字段都用缺省），
  // 其余设置照常读到。
  const parsed = appSettingsSchema.parse({
    botNotifications: "on",
    locale: "en-US",
    recentProjects: [],
  });
  assert.deepEqual(parsed.botNotifications, {});
  assert.equal(parsed.locale, "en-US");
});

test("读取回落：越界阈值回到缺省，不夹到边界（边界属于写入校验的口径）", () => {
  for (const invalid of [
    BOT_NOTIFICATION_PROGRESS_AFTER_MS_MIN - 1,
    BOT_NOTIFICATION_PROGRESS_AFTER_MS_MAX + 1,
    60_000.5,
  ]) {
    assert.deepEqual(
      appSettingsSchema.parse({ botNotifications: { progressAfterMs: invalid } }).botNotifications,
      { progressAfterMs: BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT },
      `${invalid} 该回落缺省`,
    );
  }
});

test("patch schema 认这两个字段（漏一处就是「改了不生效」或「存不住」）", () => {
  assert.deepEqual(
    appSettingsPatchSchema.parse({ botNotifications: { enabled: false } }).botNotifications,
    { enabled: false },
  );
  assert.deepEqual(
    appSettingsPatchSchema.parse({ botNotifications: { progressAfterMs: 120_000 } })
      .botNotifications,
    { progressAfterMs: 120_000 },
  );
});

test("运行时口径：缺省、原样透传与非数字回落（上下界由 schema 与写入校验管，不在这里夹）", () => {
  assert.deepEqual(resolveBotNotificationSettings(undefined), DEFAULTS);
  assert.deepEqual(resolveBotNotificationSettings({}), DEFAULTS);
  // 宿主注入什么就按什么（既有用例用 `progressAfterMs: 0` 让进度计时器立刻到点）。
  assert.deepEqual(resolveBotNotificationSettings({ progressAfterMs: 0 }), {
    enabled: true,
    progressAfterMs: 0,
  });
  assert.equal(
    resolveBotNotificationSettings({ progressAfterMs: 9_999_999 }).progressAfterMs,
    9_999_999,
  );
  // 非数字 / 负数 / 非布尔一律回落缺省：通知链路上不该出现 NaN 阈值或 "false" 这种真值。
  assert.equal(
    resolveBotNotificationSettings({ progressAfterMs: Number.NaN }).progressAfterMs,
    BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT,
  );
  assert.equal(
    resolveBotNotificationSettings({ progressAfterMs: -1 }).progressAfterMs,
    BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT,
  );
  assert.equal(
    resolveBotNotificationSettings({ enabled: "false" as unknown as boolean }).enabled,
    true,
  );
});

test("写入校验：边界内的值通过，边界外 / 错类型给出可读原因", () => {
  assert.deepEqual(checkBotNotificationSettings({}), { kind: "ok", value: {} });
  assert.deepEqual(checkBotNotificationSettings({ enabled: false }), {
    kind: "ok",
    value: { enabled: false },
  });
  // 两端都算合法（含端点）。
  assert.deepEqual(checkBotNotificationSettings({ progressAfterMs: 5_000 }), {
    kind: "ok",
    value: { progressAfterMs: 5_000 },
  });
  assert.deepEqual(checkBotNotificationSettings({ progressAfterMs: 600_000 }), {
    kind: "ok",
    value: { progressAfterMs: 600_000 },
  });

  const low = checkBotNotificationSettings({ progressAfterMs: 4_999 });
  const high = checkBotNotificationSettings({ progressAfterMs: 600_001 });
  const fractional = checkBotNotificationSettings({ progressAfterMs: 12_000.5 });
  const wrongSwitch = checkBotNotificationSettings({ enabled: "false" });
  assert.equal(
    low.kind === "invalid" && low.reason,
    "进度通知阈值要在 5–600 秒之间（收到：4.999 秒）。",
  );
  assert.equal(
    high.kind === "invalid" && high.reason,
    "进度通知阈值要在 5–600 秒之间（收到：600.001 秒）。",
  );
  assert.equal(
    fractional.kind === "invalid" && fractional.reason,
    "进度通知阈值要填整数毫秒（收到：12000.5）。",
  );
  assert.equal(
    wrongSwitch.kind === "invalid" && wrongSwitch.reason,
    "通知开关只能是 true / false（收到：「false」）。",
  );
});

test("落盘归一：与缺省等价的值不写（两个都等价就是没配过）", () => {
  assert.equal(normalizeBotNotificationSettings({ ...DEFAULTS }), undefined);
  assert.deepEqual(normalizeBotNotificationSettings({ enabled: false }), { enabled: false });
  assert.deepEqual(normalizeBotNotificationSettings({ progressAfterMs: 120_000 }), {
    progressAfterMs: 120_000,
  });
  assert.deepEqual(normalizeBotNotificationSettings({ enabled: false, progressAfterMs: 120_000 }), {
    enabled: false,
    progressAfterMs: 120_000,
  });
});
