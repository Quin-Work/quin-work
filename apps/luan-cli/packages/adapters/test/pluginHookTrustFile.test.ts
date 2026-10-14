import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { updatePluginHookTrustInFileConfig } from "../src/config/file-config.adapter.js";
import { CANONICAL_CUA_PLUGIN_ID, LEGACY_CUA_PLUGIN_ID } from "../src/config/schema.js";
import { createConfig } from "../src/config/index.js";

/**
 * hook 授权表的**落盘**（PRD-Luan-Work.md FR-6.12 的持久化半边）。
 *
 * 判定层与合并层都有用例，这里补的是"写下去、再读回来"这一段——它是授权能不能生效的
 * 最后一环，坏了的表现正是最难查的那种：命令报成功、用户以为授权了、hook 依然不跑。
 *
 * 三条：
 *   ① 写进去的就是 canonical id + 布尔值，其它键原样保留；
 *   ② 别名 id（历史 CUA 插件）被归一，不会在表里留下两个条目；
 *   ③ 写完的文件能被 config 读回同一份授权（走完整 schema，不是只看文件内容）。
 */

async function withConfigFile<T>(content: string, run: (path: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "luan-plugin-trust-"));
  const path = join(dir, "config.json");
  await writeFile(path, content, "utf8");
  try {
    return await run(path);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
}

test("授权写入：保留其它键，只加一条 trustedHookPlugins", async () => {
  await withConfigFile(
    JSON.stringify({ logging: { level: "debug" }, plugins: { enabledPlugins: { a: true } } }),
    async (path) => {
      const result = await updatePluginHookTrustInFileConfig(path, "acme@third-party", true);
      assert.equal(result.trusted, true);
      assert.equal(result.pluginId, "acme@third-party");

      const written = JSON.parse(await readFile(path, "utf8")) as {
        logging: { level: string };
        plugins: { enabledPlugins: Record<string, boolean>; trustedHookPlugins: Record<string, boolean> };
      };
      assert.equal(written.logging.level, "debug");
      assert.deepEqual(written.plugins.enabledPlugins, { a: true }, "授权不该动启用状态");
      assert.deepEqual(written.plugins.trustedHookPlugins, { "acme@third-party": true });
    },
  );
});

test("撤销写入 false；再次授权覆盖为 true（同一条目只有一个值）", async () => {
  await withConfigFile(JSON.stringify({}), async (path) => {
    await updatePluginHookTrustInFileConfig(path, "acme@third-party", true);
    await updatePluginHookTrustInFileConfig(path, "acme@third-party", false);
    const written = JSON.parse(await readFile(path, "utf8")) as {
      plugins: { trustedHookPlugins: Record<string, boolean> };
    };
    assert.deepEqual(written.plugins.trustedHookPlugins, { "acme@third-party": false });
  });
});

test("别名 id 归一：历史 CUA 插件不会在表里留两个条目", async () => {
  await withConfigFile(
    JSON.stringify({ plugins: { trustedHookPlugins: { [LEGACY_CUA_PLUGIN_ID]: true } } }),
    async (path) => {
      await updatePluginHookTrustInFileConfig(path, LEGACY_CUA_PLUGIN_ID, true);
      const written = JSON.parse(await readFile(path, "utf8")) as {
        plugins: { trustedHookPlugins: Record<string, boolean> };
      };
      assert.deepEqual(written.plugins.trustedHookPlugins, { [CANONICAL_CUA_PLUGIN_ID]: true });
    },
  );
});

test("写完能被 config 读回同一份授权（schema 认得这个键）", async () => {
  await withConfigFile(JSON.stringify({}), async (path) => {
    await updatePluginHookTrustInFileConfig(path, "acme@third-party", true);
    const result = createConfig({ skipManagedPolicy: true, userConfigPath: path });
    assert.deepEqual(result.config.plugins.trustedHookPlugins, { "acme@third-party": true });
  });
});
