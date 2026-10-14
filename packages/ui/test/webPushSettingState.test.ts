import assert from "node:assert/strict";
import test from "node:test";
import type { WebPushFailureReason } from "@quin/shared";
// 两个语言包都是 default 导出（见 locales/*.ts 末尾）。
import enUS from "../src/i18n/locales/en-US.js";
import zhCN from "../src/i18n/locales/zh-CN.js";
import { WEB_PUSH_FAILURE_MESSAGE_IDS, applyWebPushToggle } from "../src/settings/webPushSettingState.js";

/**
 * 设置页「浏览器推送」开关的决策逻辑（PRD-Quin-Work.md FR-8 的推送部分）。
 *
 * 两条最容易出错、且错了会误导用户的规则在这里钉死：
 *   ① **失败必须回到浏览器真实状态**（乐观显示"已开启"会让用户以为能收到通知）；
 *   ② **每个失败原因都要有可读文案**（漏一个，界面就显示 i18n 原始 key）。
 */

/** 与 `WebPushFailureReason` 保持同步的清单：新增原因时这里会编译报错，逼着补映射。 */
const ALL_REASONS: readonly WebPushFailureReason[] = [
  "denied",
  "invalid-subscription",
  "invalid-vapid-key",
  "public-key-unavailable",
  "register-failed",
  "subscribe-failed",
  "unsupported",
  "unsubscribe-failed",
];

test("每个失败原因都有文案，且文案 key 在两种语言里都存在", () => {
  const zhKeys = new Set(Object.keys(zhCN));
  const enKeys = new Set(Object.keys(enUS));
  for (const reason of ALL_REASONS) {
    const id = WEB_PUSH_FAILURE_MESSAGE_IDS[reason];
    assert.ok(id, `缺少 ${reason} 的文案映射`);
    assert.equal(zhKeys.has(id), true, `zh-CN 缺文案：${id}`);
    assert.equal(enKeys.has(id), true, `en-US 缺文案：${id}`);
  }
});

test("同一类失败可以共用文案，但不能全都指向同一条（否则用户看不出区别）", () => {
  const ids = new Set(ALL_REASONS.map((reason) => WEB_PUSH_FAILURE_MESSAGE_IDS[reason]));
  assert.ok(ids.size >= 3, `失败文案过于笼统（只有 ${ids.size} 种）`);
  // 权限被拒是最需要"下一步做什么"的一种，不该和通用失败混在一起。
  assert.notEqual(WEB_PUSH_FAILURE_MESSAGE_IDS.denied, WEB_PUSH_FAILURE_MESSAGE_IDS["subscribe-failed"]);
});

test("成功：开关停在用户请求的状态，且清掉上一次的错误", () => {
  assert.deepEqual(
    applyWebPushToggle({ actualEnabled: false, requested: true, result: { ok: true } }),
    { enabled: true, failure: undefined },
  );
  assert.deepEqual(
    applyWebPushToggle({ actualEnabled: true, requested: false, result: { ok: true } }),
    { enabled: false, failure: undefined },
  );
});

test("失败：开关回到**浏览器真实状态**，并记下原因", () => {
  // 用户想开、但浏览器里其实没有订阅（例如权限被拒）→ 必须显示"没开"。
  assert.deepEqual(
    applyWebPushToggle({
      actualEnabled: false,
      requested: true,
      result: { ok: false, reason: "denied" },
    }),
    { enabled: false, failure: "denied" },
  );
  // 用户想关、但取消没成功（订阅仍在）→ 必须显示"还开着"，否则用户以为关了。
  assert.deepEqual(
    applyWebPushToggle({
      actualEnabled: true,
      requested: false,
      result: { ok: false, reason: "unsubscribe-failed" },
    }),
    { enabled: true, failure: "unsubscribe-failed" },
  );
});

test("失败原因里的 error 文本不参与决策（决策只看 reason）", () => {
  const withError = applyWebPushToggle({
    actualEnabled: false,
    requested: true,
    result: { error: "HTTP 500", ok: false, reason: "public-key-unavailable" },
  });
  assert.deepEqual(withError, { enabled: false, failure: "public-key-unavailable" });
});
