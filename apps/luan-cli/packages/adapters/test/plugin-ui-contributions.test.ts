import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { PluginConfig } from "@luan/contracts";
import { discoverNodePluginsSync } from "../src/plugins/index.js";

/**
 * FR-11 插件 UI 扩展点的**接线**测试（解析器本身的边界在
 * `packages/shared/test/plugin-ui-contributions.test.ts` 已覆盖）。
 *
 * 这里证明的是「插件清单里的 `ui` 真的走到了发现结果上」：
 * 合法声明进 metadata，非法声明不静默消失而是变成 `plugin_manifest_invalid` 警告。
 */

function createPluginRoot(manifest: Record<string, unknown>): string {
  const root = mkdtempSync(join(tmpdir(), "luan-plugin-ui-"));
  mkdirSync(join(root, ".luan-plugin"), { recursive: true });
  writeFileSync(join(root, ".luan-plugin", "plugin.json"), JSON.stringify(manifest), "utf8");
  return root;
}

function discover(pluginRoot: string): ReturnType<typeof discoverNodePluginsSync> {
  const storageRoot = mkdtempSync(join(tmpdir(), "luan-plugin-ui-storage-"));
  const config: PluginConfig = {
    dirs: [pluginRoot],
    enabled: true,
    enabledPlugins: {},
    extraKnownMarketplaces: {},
    options: {},
    suppressedBuiltins: [],
    trustedHookPlugins: {},
  };
  try {
    return discoverNodePluginsSync({
      config,
      storageRoot,
      workingDirectory: pluginRoot,
    });
  } finally {
    // storageRoot 由发现过程按需创建，保持原样由系统临时目录回收。
  }
}

test("manifest 的 ui 声明进入插件元数据", () => {
  const root = createPluginRoot({
    name: "ui-demo",
    version: "1.0.0",
    ui: {
      settingsSections: [
        {
          id: "quota",
          title: "Quota",
          description: "Your monthly allowance",
          items: [
            { label: "Plan", value: "Team" },
            { label: "Remaining", value: "42" },
          ],
        },
      ],
    },
  });

  const outcome = discover(root);
  const plugin = outcome.plugins[0];
  assert.ok(plugin, "插件应被发现");
  assert.equal(plugin.ui?.settingsSections.length, 1);
  const section = plugin.ui?.settingsSections[0];
  assert.equal(section?.id, "quota");
  assert.equal(section?.title, "Quota");
  assert.deepEqual(section?.items, [
    { label: "Plan", value: "Team" },
    { label: "Remaining", value: "42" },
  ]);
  assert.equal(
    outcome.diagnostics.some((diagnostic) => diagnostic.pluginId === plugin.id),
    false,
    "合法 ui 声明不应产生该插件的诊断",
  );
});

test("无 ui 声明的插件不带 ui 字段", () => {
  const outcome = discover(createPluginRoot({ name: "ui-absent", version: "1.0.0" }));
  const plugin = outcome.plugins[0];
  assert.ok(plugin, "插件应被发现");
  assert.equal(plugin.ui, undefined);
});

test("非法 ui 声明降级为 warning 诊断而不是静默丢弃", () => {
  const outcome = discover(
    createPluginRoot({
      name: "ui-invalid",
      version: "1.0.0",
      ui: { settingsSections: [{ id: "Bad Id", title: "x", items: [] }, { title: "no id" }] },
    }),
  );
  const plugin = outcome.plugins[0];
  assert.ok(plugin, "插件应被发现");
  assert.equal(plugin.ui, undefined, "没有任何合法分区时不带 ui 字段");
  // 两个分区各有一个 id 问题（大小写不合规 / 缺 id），因此是两条诊断。
  const uiDiagnostics = outcome.diagnostics.filter(
    (diagnostic) => diagnostic.code === "plugin_manifest_invalid",
  );
  assert.equal(uiDiagnostics.length, 2);
  for (const diagnostic of uiDiagnostics) {
    assert.match(diagnostic.message, /ui contribution invalid/u);
    assert.equal(diagnostic.severity, "warning");
    assert.equal(diagnostic.pluginId, plugin.id);
  }
});

test("部分合法时保留合法分区", () => {
  const outcome = discover(
    createPluginRoot({
      name: "ui-partial",
      version: "1.0.0",
      ui: {
        settingsSections: [
          { id: "ok", title: "Kept", items: [{ label: "A", value: "B" }] },
          { id: "bad id", title: "Dropped", items: [] },
        ],
      },
    }),
  );
  const plugin = outcome.plugins[0];
  assert.ok(plugin, "插件应被发现");
  assert.deepEqual(
    plugin.ui?.settingsSections.map((section) => section.id),
    ["ok"],
  );
});
