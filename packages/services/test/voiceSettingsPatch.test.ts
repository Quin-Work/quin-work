import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSettingsPatch } from "../src/setting/normalizeSettingsPatch.js";

/**
 * 语音设置（PRD-Quin-Work.md FR-14）在设置补丁上的归一化。
 *
 * 为什么这一层必须管：`setting.json` 里存成空串时，命令载荷会带着空串过协议，
 * 而 `transcribeVoice` 的 `language` / `providerId` 都是**非空串** schema——
 * 症状是"设置页看着是自动，录音却始终失败"，而且从界面上完全看不出来。
 * 所以清空必须变成删除（undefined），而不是留一个空串。
 */

test("清空语音设置：空串归一成 undefined，不把空串留在 setting.json", () => {
  const patch = normalizeSettingsPatch({ voice: { sttLanguage: "", sttProviderId: "  " } });
  assert.equal(patch.voice, undefined);
});

test("部分清空：只去掉空的那一项，另一项原样保留（两端去空白）", () => {
  const patch = normalizeSettingsPatch({
    voice: { sttLanguage: " zh ", sttProviderId: "" },
  });
  assert.deepEqual(patch.voice, { sttLanguage: "zh" });
});

test("补丁里没带 voice 时不做任何事（改无关开关不该顺手动语音设置）", () => {
  const patch = normalizeSettingsPatch({ offlineMode: true });
  assert.equal("voice" in patch, false);
});

test("清除旧 launcherShortcut：空串归一成 undefined，非空保留原样", () => {
  assert.equal(normalizeSettingsPatch({ launcherShortcut: "" }).launcherShortcut, undefined);
  assert.equal(normalizeSettingsPatch({ launcherShortcut: "   " }).launcherShortcut, undefined);
  assert.equal(
    normalizeSettingsPatch({ launcherShortcut: "AltRight" }).launcherShortcut,
    "AltRight",
  );
  assert.equal("launcherShortcut" in normalizeSettingsPatch({ offlineMode: true }), false);
});
