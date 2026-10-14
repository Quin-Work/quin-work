import assert from "node:assert/strict";
import test from "node:test";
import { resolveMessageText } from "../src/i18n/messages.js";

/**
 * 消息解析与缺键告警（PRD-Quin-Work.md FR-9.2）。
 *
 * 这里只断言**解析**（纯函数）：命中、缺键、占位符。
 * 告警那半边（去重、只报一次）在 `i18nMessagesWarning.test.ts`——它需要在 import 之前
 * 替换 console，与纯解析用例放一起会互相干扰。
 */

const CATALOG = {
  "chat.title": "开始对话",
  "chat.greeting": "你好，{name}！",
  "chat.count": "{count} 条记忆",
  plain: "纯文本",
} as const;

test("命中键：返回值与占位符替换结果都不变（改造前的老行为）", () => {
  assert.deepEqual(resolveMessageText(CATALOG, "plain"), { missing: false, text: "纯文本" });
  assert.deepEqual(resolveMessageText(CATALOG, "chat.greeting", { name: "小小囊" }), {
    missing: false,
    text: "你好，小小囊！",
  });
  assert.deepEqual(resolveMessageText(CATALOG, "chat.count", { count: 3 }), {
    missing: false,
    text: "3 条记忆",
  });
});

test("缺键：回退成 id 并标记 missing，而不是抛错或返回空串", () => {
  assert.deepEqual(resolveMessageText(CATALOG, "chat.unknown"), {
    missing: true,
    text: "chat.unknown",
  });
  // 回退值也要参与占位符替换，否则「{name}」会原样留在界面上。
  assert.deepEqual(resolveMessageText(CATALOG, "missing.with.placeholder", { x: 1 }), {
    missing: true,
    text: "missing.with.placeholder",
  });
});

test("占位符没有对应取值时保持原样（当前行为，写下来便于以后有意变更）", () => {
  assert.deepEqual(resolveMessageText(CATALOG, "chat.greeting", { other: "值" }), {
    missing: false,
    text: "你好，{name}！",
  });
  // 同一个占位符出现多次要全部替换。
  assert.deepEqual(resolveMessageText({ twice: "{name}{name}" }, "twice", { name: "A" }), {
    missing: false,
    text: "AA",
  });
});
