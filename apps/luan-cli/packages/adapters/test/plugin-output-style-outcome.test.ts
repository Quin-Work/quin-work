import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { PluginConfig } from "@luan/contracts";
import { discoverNodePluginsSync } from "../src/plugins/index.js";

/**
 * 插件人设随加载结果一起出来（PRD-Luan-Work.md FR-19.18）。
 *
 * 关键性质只有一个：**只有启用中的插件能贡献人设**。
 * 停用的插件还能影响 system prompt 是说不通的——用户明明关掉了它。
 */

function makeWorkspace(): { root: string; pluginRoot: string; storageRoot: string } {
  const root = mkdtempSync(join(tmpdir(), "luan-plugin-outcome-"));
  // `config.dirs` 里的每一项本身就是插件根（不是"装插件的目录"）——实测确认。
  const pluginRoot = join(root, "demo");
  mkdirSync(join(pluginRoot, ".luan-plugin"), { recursive: true });
  writeFileSync(
    join(pluginRoot, ".luan-plugin", "plugin.json"),
    JSON.stringify({
      name: "demo",
      outputStyles: [{ name: "深夜专注", prompt: "少寒暄。", keepCodingInstructions: true }],
    }),
    "utf8",
  );
  return { root, pluginRoot, storageRoot: join(root, "storage") };
}

function pluginConfig(enabled: boolean, dirs: string[] = []): PluginConfig {
  return {
    dirs,
    enabled: true,
    // enabledPlugins 的键是**完整插件 id**（`<name>@inline`），不是裸名字——
    // 用裸名字会静默失效（插件照样启用），实测确认。
    enabledPlugins: { "demo@inline": enabled },
    extraKnownMarketplaces: {},
    options: {},
    suppressedBuiltins: [],
    trustedHookPlugins: {},
  };
}

test("启用中的插件：人设随加载结果出来（含 prompt 与 keepCodingInstructions）", () => {
  const { root, pluginRoot, storageRoot } = makeWorkspace();
  try {
    const outcome = discoverNodePluginsSync({
      config: pluginConfig(true, [pluginRoot]),
      storageRoot,
      workingDirectory: root,
    } as never);

    const styles = Object.values(outcome.outputStylesById ?? {}).flat();
    const demo = styles.find((style) => style.name === "深夜专注");
    assert.ok(demo, `应加载到 demo 插件的风格，实际：${JSON.stringify(outcome.outputStylesById)}`);
    assert.equal(demo.prompt, "少寒暄。");
    assert.equal(demo.keepCodingInstructions, true);
    assert.equal(demo.id.endsWith(":深夜专注"), true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("停用的插件不贡献人设", () => {
  const { root, pluginRoot, storageRoot } = makeWorkspace();
  try {
    const outcome = discoverNodePluginsSync({
      config: pluginConfig(false, [pluginRoot]),
      storageRoot,
      workingDirectory: root,
    } as never);

    assert.deepEqual(outcome.outputStylesById ?? {}, {});
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
