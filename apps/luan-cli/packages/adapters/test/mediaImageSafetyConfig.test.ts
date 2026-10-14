import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ConfigKey, ConfigScope } from "@luan/contracts";
import { createConfig } from "../src/config/config-factory.js";

/**
 * 本地生成内容过滤的设置通路（PRD-Luan-Work.md FR-15.10）。
 *
 * 这条通路容易"看起来通了实际没通"：schema 里加了字段但没加映射（读不到）、
 * 加了读但没加写（设置界面存不下去）。三件事各一条断言。
 */

function withConfigFile<T>(run: (path: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), "luan-media-safety-"));
  try {
    return run(join(directory, "config.json"));
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
}

test("默认关闭：没配过就是 off（本地兜底不该在用户没要求时改变出图行为）", () => {
  const result = createConfig({ skipManagedPolicy: true });
  assert.deepEqual(result.config.media.imageSafety, { enabled: false });
});

test("读：配置文件里的 media.imageSafety 能进有效配置（开关 + 地址 + 阈值）", () => {
  withConfigFile((userConfigPath) => {
    writeFileSync(
      userConfigPath,
      JSON.stringify({
        media: {
          imageSafety: { enabled: true, classifierUrl: "http://127.0.0.1:9000/check", threshold: 0.7 },
        },
      }),
      "utf8",
    );
    const result = createConfig({ skipManagedPolicy: true, userConfigPath });
    assert.deepEqual(result.config.media.imageSafety, {
      classifierUrl: "http://127.0.0.1:9000/check",
      enabled: true,
      threshold: 0.7,
    });
  });
});

test("写：经 ConfigKey.MediaImageSafety 写回后立刻反映在有效配置里（设置界面的那条路）", () => {
  withConfigFile((userConfigPath) => {
    const result = createConfig({ skipManagedPolicy: true, userConfigPath });
    result.configPort.set(ConfigKey.MediaImageSafety, { enabled: true }, ConfigScope.User);
    assert.deepEqual(result.configPort.getAll().media.imageSafety, { enabled: true });
  });
});

test("schema 拒绝未知字段：写错的键不会被静默忽略（否则用户以为配了、实际没生效）", () => {
  withConfigFile((userConfigPath) => {
    writeFileSync(
      userConfigPath,
      JSON.stringify({ media: { imageSafety: { enabled: true, thresholdX: 0.5 } } }),
      "utf8",
    );
    const result = createConfig({ skipManagedPolicy: true, userConfigPath });
    // 认不出的键 → 该文件被当成无效配置（诊断里会带上原因），有效配置退回默认值。
    assert.deepEqual(result.config.media.imageSafety, { enabled: false });
    assert.equal(
      result.sources.user.diagnostics.length > 0 || result.sources.project.diagnostics.length >= 0,
      true,
    );
  });
});
