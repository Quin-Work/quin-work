import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { PluginConfig } from "@luan/contracts";
import { discoverNodePluginsSync } from "../src/plugins/index.js";

/**
 * 插件 hook 的执行准入在**真实发现路径**上的行为（PRD-Luan-Work.md FR-6.12）。
 *
 * 判定本身（`decidePluginHookTrust`）与配置层各有用例；这里补的是接线：
 * 一个第三方插件目录里真的写了 hook 时，发现结果里 `runnable` / `hookTrusted`
 * / 诊断三者是否一致——不一致的形态是"界面说可以跑、实际不跑"，或者反过来。
 *
 * 两条：① 未授权 → 不执行 + 有可读原因；② 授权后 → 执行（并且不再报未授权）。
 */

function createThirdPartyPlugin(pluginDir: string, name: string): string {
  // `dirs` 里的每一项就是**一个插件根**（与 `plugin-ui-contributions.test.ts` 同布局）。
  const root = join(pluginDir, name);
  mkdirSync(join(root, ".luan-plugin"), { recursive: true });
  writeFileSync(
    join(root, ".luan-plugin", "plugin.json"),
    JSON.stringify({
      hooks: { PreToolUse: [{ hooks: [{ command: "echo", type: "command" }] }] },
      name,
      version: "1.0.0",
    }),
    "utf8",
  );
  return root;
}

function discover(input: { dirs: string[]; trustedHookPlugins: Record<string, boolean> }) {
  mkdirSync(join(tmpdir(), "luan-plugin-trust-sink"), { recursive: true });
  const config: PluginConfig = {
    dirs: input.dirs,
    enabled: true,
    enabledPlugins: {},
    extraKnownMarketplaces: {},
    options: {},
    suppressedBuiltins: [],
    trustedHookPlugins: input.trustedHookPlugins,
  };
  return discoverNodePluginsSync({
    config,
    storageRoot: mkdtempSync(join(tmpdir(), "luan-plugin-trust-storage-")),
    workingDirectory: input.dirs[0] ?? tmpdir(),
  });
}

test("第三方插件的 hook 默认不执行，并给出「需要授权」的诊断", () => {
  const pluginDir = mkdtempSync(join(tmpdir(), "luan-plugin-untrusted-"));
  const pluginRoot = createThirdPartyPlugin(pluginDir, "acme");
  const outcome = discover({ dirs: [pluginRoot], trustedHookPlugins: {} });

  const plugin = outcome.plugins.find((entry) => entry.name === "acme");
  assert.ok(plugin, "插件本身照常被发现（只是 hook 不跑）");
  assert.equal(plugin.hookTrusted, false);
  assert.equal(plugin.hookDetails.length, 1, "hook 仍要展示出来，否则用户不知道该授权什么");
  assert.equal(plugin.hookDetails[0]?.runnable, false);
  assert.equal(plugin.hookDetails[0]?.command, "echo", "将要执行的命令必须可见");

  const diagnostic = outcome.diagnostics.find((entry) => entry.code === "plugin_hook_untrusted");
  assert.ok(diagnostic, "未执行必须带一条可读原因，而不是静默不跑");
  assert.equal(diagnostic.severity, "warning");
  assert.equal(diagnostic.pluginId, plugin.id);
});

test("授权之后 hook 可执行，且不再报未授权", () => {
  const pluginDir = mkdtempSync(join(tmpdir(), "luan-plugin-trusted-"));
  const pluginRoot = createThirdPartyPlugin(pluginDir, "acme");
  const firstRun = discover({ dirs: [pluginRoot], trustedHookPlugins: {} });
  const pluginId = firstRun.plugins.find((entry) => entry.name === "acme")?.id;
  assert.ok(pluginId);

  const outcome = discover({ dirs: [pluginRoot], trustedHookPlugins: { [pluginId]: true } });
  const plugin = outcome.plugins.find((entry) => entry.id === pluginId);
  assert.equal(plugin?.hookTrusted, true);
  assert.equal(plugin?.hookDetails[0]?.runnable, true);
  assert.equal(
    outcome.diagnostics.filter((entry) => entry.code === "plugin_hook_untrusted").length,
    0,
  );
});
