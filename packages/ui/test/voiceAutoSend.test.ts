import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveVoiceAutoSendAction,
  VOICE_AUTO_SEND_TICK_MS,
  voiceAutoSendSecondsRemaining,
} from "../src/v4/composer/voiceAutoSend.js";

/**
 * 语音自动发送的**决策**（PRD-Quin-Work.md FR-14.17「自动发送策略」/ FR-14.28「自动发送」）。
 *
 * 这一层只回答"转写完了该插入还是该发送"，真机上的发送由 composer 的 submit() 收口。
 * 钉住三件事：
 * 1. 默认档（缺省 / 认不出的值）**只插入**——N9① 裁决，识别错误不该默认发给模型；
 * 2. 空转写永远不自动发送（发一条空消息对用户是纯损失）；
 * 3. 倒计时秒数向上取整，且刷新间隔不慢于 1 秒（否则倒计时会跳秒）。
 */

test("默认档：档位缺省时只插入，绝不自动发送（N9① 的默认值）", () => {
  assert.equal(resolveVoiceAutoSendAction({ text: "改成两列" }), "insert");
  assert.equal(resolveVoiceAutoSendAction({ mode: undefined, text: "改成两列" }), "insert");
  assert.equal(resolveVoiceAutoSendAction({ mode: "confirm", text: "改成两列" }), "insert");
});

test("三档行为：confirm 插入 / auto 发送 / auto-with-undo 发送且可撤销", () => {
  assert.equal(resolveVoiceAutoSendAction({ mode: "confirm", text: "改成两列" }), "insert");
  assert.equal(resolveVoiceAutoSendAction({ mode: "auto", text: "改成两列" }), "send");
  assert.equal(
    resolveVoiceAutoSendAction({ mode: "auto-with-undo", text: "改成两列" }),
    "send-with-undo",
  );
});

test("档位容错：settings.json 里的脏值按「没配」处理（回落确认，不会变成自动发送）", () => {
  for (const mode of ["AUTO", "send", "", " ", null, 42, true, {}, ["auto"]]) {
    assert.equal(
      resolveVoiceAutoSendAction({ mode, text: "改成两列" }),
      "insert",
      `脏档位 ${JSON.stringify(mode)} 不能触发自动发送`,
    );
  }
  // 同一份脏数据在正常档位下仍然照常工作（容错只针对认不出的值）
  assert.equal(resolveVoiceAutoSendAction({ mode: "auto", text: "改成两列" }), "send");
});

test("空转写：任何档位都不自动发送（也顺带挡住纯空白）", () => {
  for (const mode of ["confirm", "auto", "auto-with-undo"] as const) {
    assert.equal(resolveVoiceAutoSendAction({ mode, text: "" }), "insert");
    assert.equal(resolveVoiceAutoSendAction({ mode, text: "   \n  " }), "insert");
  }
  // 有内容的文本不受影响（前后空白不该改变判断）
  assert.equal(resolveVoiceAutoSendAction({ mode: "auto", text: " 改成两列 " }), "send");
});

test("倒计时秒数：向上取整，到点归零且不出现负数", () => {
  const deadline = 10_000;
  assert.equal(voiceAutoSendSecondsRemaining(deadline, 2_000), 8);
  assert.equal(voiceAutoSendSecondsRemaining(deadline, 9_000), 1);
  // 还剩 1 毫秒仍显示 1 秒：显示 0 会被读成"已经发出去了"
  assert.equal(voiceAutoSendSecondsRemaining(deadline, 9_999), 1);
  assert.equal(voiceAutoSendSecondsRemaining(deadline, 10_000), 0);
  assert.equal(voiceAutoSendSecondsRemaining(deadline, 12_345), 0);
});

test("倒计时刷新间隔不慢于 1 秒（否则界面上会跳秒）", () => {
  assert.ok(VOICE_AUTO_SEND_TICK_MS > 0);
  assert.ok(VOICE_AUTO_SEND_TICK_MS <= 1_000, `当前 ${VOICE_AUTO_SEND_TICK_MS}ms 会跳秒`);
});
