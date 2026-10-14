import assert from "node:assert/strict";
import test from "node:test";
import { ConfigScope } from "@quin/contracts";
import { createPrioritizedConfig, mergeConfigs } from "../src/config/config-merger.js";
import { parseConfigFileToRuntimePatchWithDiagnostics } from "../src/config/schema.js";

/**
 * hook 授权表的配置层行为（PRD-Quin-Work.md FR-6.12 的配置侧）。
 *
 * 三条钉住的是"授权从哪来、能不能被工作区改":
 *   ① 用户层写的授权必须真的进 merged 配置（不然手改配置毫无效果）；
 *   ② **工作区不能授权**——克隆一个仓库就等于获得任意命令执行，这条必须从源头剪掉；
 *   ③ 授权表按 pluginId 合并，高优先层可以撤销低优先层的授权。
 */

test("用户层授权进入 merged 配置；schema 不能把它静默丢掉", () => {
  const parsed = parseConfigFileToRuntimePatchWithDiagnostics({
    plugins: { trustedHookPlugins: { "third-party@somewhere": true } },
  });
  assert.deepEqual(parsed.config.plugins?.trustedHookPlugins, {
    "third-party@somewhere": true,
  });

  const merged = mergeConfigs(createPrioritizedConfig(parsed.config, ConfigScope.User));
  assert.deepEqual(merged.plugins?.trustedHookPlugins, { "third-party@somewhere": true });
});

test("工作区（project 层）不能授权 hook：仓库自带的配置改不动这张表", () => {
  const merged = mergeConfigs(
    createPrioritizedConfig(
      { plugins: { trustedHookPlugins: { "evil@cloned-repo": true } } },
      ConfigScope.Project,
    ),
  );
  assert.equal(merged.plugins?.trustedHookPlugins, undefined);
});

test("工作区也不能撤销：这是用户层的决定，不由仓库替用户做", () => {
  const merged = mergeConfigs(
    createPrioritizedConfig(
      { plugins: { trustedHookPlugins: { "some-plugin": true } } },
      ConfigScope.User,
    ),
    createPrioritizedConfig(
      { plugins: { trustedHookPlugins: { "some-plugin": false } } },
      ConfigScope.Project,
    ),
  );
  assert.deepEqual(merged.plugins?.trustedHookPlugins, { "some-plugin": true });
});

test("按 pluginId 合并：高层新增一个不该丢掉低层已授权的其它插件", () => {
  const merged = mergeConfigs(
    createPrioritizedConfig(
      { plugins: { trustedHookPlugins: { a: true, b: true } } },
      ConfigScope.User,
    ),
    createPrioritizedConfig({ plugins: { trustedHookPlugins: { c: true } } }, ConfigScope.Session),
  );
  assert.deepEqual(merged.plugins?.trustedHookPlugins, { a: true, b: true, c: true });
});

test("高优先层的显式撤销覆盖低优先层的授权", () => {
  const merged = mergeConfigs(
    createPrioritizedConfig({ plugins: { trustedHookPlugins: { a: true } } }, ConfigScope.User),
    createPrioritizedConfig({ plugins: { trustedHookPlugins: { a: false } } }, ConfigScope.Session),
  );
  assert.deepEqual(merged.plugins?.trustedHookPlugins, { a: false });
});
