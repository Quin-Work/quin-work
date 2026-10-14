import assert from "node:assert/strict";
import test from "node:test";
import {
  nextHookTrustValue,
  pluginHookTrustNeedsAttention,
  resolvePluginHookTrustView,
} from "../src/settings/pluginHookTrustView.js";

/**
 * 插件 hook 授权态的界面投影（PRD-Quin-Work.md FR-6.12）。
 *
 * 这一层决定"界面给不给按钮、给哪个"，它的错误形态是静默的：多一个按钮会让用户以为
 * 自己能授权，少一个会让 hook 永远跑不起来而无人知道原因。三条口径：
 *   ① 没有 hook 的插件不给任何授权入口（否则每个插件都挂一个没意义的按钮）；
 *   ② 只有`hookTrusted === false` 才提示并要求用户决定；
 *   ③ `hookTrusted === undefined`（老 agent / 未判定）**不给按钮也不提示**——
 *      把"不知道"渲染成"未授权"会引导用户去处理一个可能不存在的问题。
 */

const hook = { command: "node", event: "PreToolUse" };

test("没有 hook：不出现任何授权入口，状态按未知处理", () => {
  const view = resolvePluginHookTrustView({ hookDetails: [], hookTrusted: true });
  assert.deepEqual(view, { action: "none", hasHooks: false, state: "unknown" });
  assert.equal(pluginHookTrustNeedsAttention({ hookDetails: [] }), false);
});

test("有 hook 且未授权：提示 + 给授权按钮", () => {
  const plugin = { hookDetails: [hook], hookTrusted: false };
  assert.equal(resolvePluginHookTrustView(plugin).state, "untrusted");
  assert.equal(resolvePluginHookTrustView(plugin).action, "authorize");
  assert.equal(pluginHookTrustNeedsAttention(plugin), true);
});

test("有 hook 且已授权：给撤销按钮，不提示", () => {
  const plugin = { hookDetails: [hook], hookTrusted: true };
  assert.equal(resolvePluginHookTrustView(plugin).state, "trusted");
  assert.equal(resolvePluginHookTrustView(plugin).action, "revoke");
  assert.equal(pluginHookTrustNeedsAttention(plugin), false);
});

test("有 hook 但状态未知（未判定）：不给按钮也不提示", () => {
  const plugin = { hookDetails: [hook] };
  const view = resolvePluginHookTrustView(plugin);
  assert.equal(view.state, "unknown");
  assert.equal(view.action, "none");
  assert.equal(pluginHookTrustNeedsAttention(plugin), false);
});

test("切换目标值只允许两个方向：授权 true、撤销 false", () => {
  assert.equal(nextHookTrustValue("authorize"), true);
  assert.equal(nextHookTrustValue("revoke"), false);
  assert.equal(nextHookTrustValue("none"), undefined);
});
