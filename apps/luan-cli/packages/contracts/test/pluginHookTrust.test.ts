import assert from "node:assert/strict";
import test from "node:test";
import {
  decidePluginHookTrust,
  LUAN_OFFICIAL_PLUGIN_MARKETPLACE,
} from "../src/plugins/index.js";

/**
 * 插件 hook 信任判定（PRD-Luan-Work.md FR-6.12）。
 *
 * 这条规则守的是"谁能在这台机器上执行任意本地命令"，所以四个方向都要钉住：
 *   ① 官方默认允许（默认体验不变）；
 *   ② 第三方默认**拒绝**（此前的实现无条件放行，等于放弃了这条边界）；
 *   ③ 显式授权可放开第三方；
 *   ④ 显式撤销能停掉官方——用户看到某个官方 hook 行为不合适时必须能一键停。
 */

const thirdParty = {
  marketplace: "someone-elses-plugins",
  pluginId: "evil@someone-elses-plugins",
  source: "cache" as const,
  trustedHookPlugins: undefined,
};

test("第三方插件默认拒绝：没授权就不执行它的 hook", () => {
  const decision = decidePluginHookTrust(thirdParty);
  assert.equal(decision.allowed, false);
  assert.equal(decision.allowed === false ? decision.reason : undefined, "third-party-not-trusted");
});

test("官方 marketplace / official 来源默认允许", () => {
  assert.equal(
    decidePluginHookTrust({ ...thirdParty, marketplace: LUAN_OFFICIAL_PLUGIN_MARKETPLACE }).allowed,
    true,
  );
  assert.equal(decidePluginHookTrust({ ...thirdParty, source: "official" }).allowed, true);
});

test("inline 来源（用户手工加入的 plugins.dirs）也是第三方：默认拒绝", () => {
  // 这条用例纠正过一个真实错误：第一版判定把 `inline` 当成"官方临时注入"而放行，
  // 而加载器里 `inline` 恰恰是 `plugins.dirs` 手工目录的 marketplace 名——
  // 放行它等于把最大的那条口子留着。
  const decision = decidePluginHookTrust({
    marketplace: "inline",
    pluginId: "hand-added@inline",
    source: "inline",
    trustedHookPlugins: undefined,
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.allowed === false ? decision.reason : undefined, "third-party-not-trusted");
});

test("缺来源信息按最保守处理：不猜官方，按第三方拦", () => {
  const decision = decidePluginHookTrust({
    marketplace: undefined,
    pluginId: "unknown",
    source: undefined,
    trustedHookPlugins: undefined,
  });
  assert.equal(decision.allowed, false);
});

test("显式授权可放开第三方", () => {
  const decision = decidePluginHookTrust({
    ...thirdParty,
    trustedHookPlugins: { [thirdParty.pluginId]: true },
  });
  assert.equal(decision.allowed, true);
  assert.equal(decision.allowed === true ? decision.reason : undefined, "explicit-allow");
});

test("显式撤销优先于来源：连官方插件也停", () => {
  const decision = decidePluginHookTrust({
    ...thirdParty,
    marketplace: LUAN_OFFICIAL_PLUGIN_MARKETPLACE,
    source: "official",
    trustedHookPlugins: { [thirdParty.pluginId]: false },
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.allowed === false ? decision.reason : undefined, "explicit-deny");
});

test("授权按 pluginId 精确匹配，不会被同市场的另一个插件蹭到", () => {
  const decision = decidePluginHookTrust({
    ...thirdParty,
    trustedHookPlugins: { "another@someone-elses-plugins": true },
  });
  assert.equal(decision.allowed, false);
});
