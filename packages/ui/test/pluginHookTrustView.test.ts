import assert from "node:assert/strict";
import test from "node:test";
import {
  isPluginHookTrustErrorMessageId,
  nextHookTrustValue,
  pluginHookTrustNeedsAttention,
  resolvePluginHookTrustFailureMessageId,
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
  assert.deepEqual(view, { action: "none", canDecide: false, hasHooks: false, state: "unknown" });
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

/**
 * 手机远控页：RPC 已按 workspace_hook_trust_remote_read_only 拒绝写入，界面不能留按钮
 * （点了必然失败），但状态仍要可见——否则用户分不清「已授权」和「写不了」。
 */
test("手机远控页：未授权不给按钮，文案指向桌面端", () => {
  const plugin = { hookDetails: [hook], hookTrusted: false };
  const view = resolvePluginHookTrustView(plugin, { isWebRemoteControl: true });
  assert.equal(view.state, "untrusted");
  assert.equal(view.action, "none");
  assert.equal(view.canDecide, false);
  assert.equal(view.copyId, "settings.hooks.plugin.trustRequiredRemote");
});

test("手机远控页：已授权不给撤销按钮，但必须显示已授权状态", () => {
  const plugin = { hookDetails: [hook], hookTrusted: true };
  const view = resolvePluginHookTrustView(plugin, { isWebRemoteControl: true });
  assert.equal(view.state, "trusted");
  assert.equal(view.action, "none");
  assert.equal(view.copyId, "settings.hooks.plugin.trustedRemote");
});

test("桌面本地窗口仍保留决定权与按钮", () => {
  const view = resolvePluginHookTrustView(
    { hookDetails: [hook], hookTrusted: false },
    { isWebRemoteControl: false },
  );
  assert.equal(view.canDecide, true);
  assert.equal(view.action, "authorize");
  assert.equal(view.copyId, "settings.hooks.plugin.trustRequired");
});

test("拒绝原因码映射成文案键，未知码回退通用失败文案", () => {
  assert.equal(
    resolvePluginHookTrustFailureMessageId("workspace_hook_trust_remote_read_only"),
    "settings.hooks.plugin.trustFailedRemote",
  );
  assert.equal(resolvePluginHookTrustFailureMessageId("something_else"), "settings.hooks.plugin.trustFailed");
  assert.equal(resolvePluginHookTrustFailureMessageId(undefined), "settings.hooks.plugin.trustFailed");
  // 共享 error 里可能混入底层异常的自然语言，前缀判据必须能把两者分开。
  assert.equal(isPluginHookTrustErrorMessageId("settings.hooks.plugin.trustFailedRemote"), true);
  assert.equal(isPluginHookTrustErrorMessageId("connect ECONNREFUSED 127.0.0.1:7777"), false);
});
