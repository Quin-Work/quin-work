import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { createBuildTimeConfigDefines, resolveBuildTimeConfig } from "../build-time-config.mjs";

const dir = await mkdtemp(join(tmpdir(), "quin-build-time-config-"));
after(() => rm(dir, { recursive: true, force: true }));

async function writeDefaults(name, content) {
  const path = join(dir, name);
  await writeFile(path, typeof content === "string" ? content : JSON.stringify(content));
  return path;
}

test("没有私有默认配置也没有环境变量时能力关闭", async () => {
  const config = await resolveBuildTimeConfig({}, { defaultsPath: join(dir, "missing.json") });
  assert.deepEqual(config, { autoUpdateEnabled: false });
});

test("私有默认配置启用自动更新", async () => {
  const defaultsPath = await writeDefaults("defaults.json", {
    QUIN_AUTO_UPDATE: "1",
  });
  assert.deepEqual(await resolveBuildTimeConfig({}, { defaultsPath }), {
    autoUpdateEnabled: true,
  });
});

test("环境变量优先于私有默认配置，显式空值关闭能力", async () => {
  const defaultsPath = await writeDefaults("override.json", {
    QUIN_AUTO_UPDATE: "true",
  });
  assert.deepEqual(await resolveBuildTimeConfig({ QUIN_AUTO_UPDATE: "0" }, { defaultsPath }), {
    autoUpdateEnabled: false,
  });
});

test("私有默认配置格式错误时直接报错，不静默关闭", async () => {
  const defaultsPath = await writeDefaults("broken.json", "[1]");
  await assert.rejects(resolveBuildTimeConfig({}, { defaultsPath }), /必须是 JSON 对象/);
});

// 回归保护：遥测彻底移除后，构建期不再解析、也不再注入任何上报端点。
test("不再解析也不再注入遥测上报端点", async () => {
  const defaultsPath = await writeDefaults("telemetry.json", {
    QUIN_ARMS_RUM_ENDPOINT: "https://rum.example.com/x",
    QUIN_TELEMETRY_REPORT_ENDPOINT: "https://report.example.com/event",
    QUIN_AUTO_UPDATE: "1",
  });
  const config = await resolveBuildTimeConfig(
    {
      QUIN_ARMS_RUM_ENDPOINT: "https://rum.example.com/x",
      QUIN_TELEMETRY_REPORT_ENDPOINT: "https://report.example.com/event",
    },
    { defaultsPath },
  );
  assert.deepEqual(config, { autoUpdateEnabled: true });
  assert.deepEqual(createBuildTimeConfigDefines(config), {
    __QUIN_AUTO_UPDATE_ENABLED__: "true",
  });
});

test("define 以 JSON 字面量注入", () => {
  assert.deepEqual(createBuildTimeConfigDefines({ autoUpdateEnabled: true }), {
    __QUIN_AUTO_UPDATE_ENABLED__: "true",
  });
  assert.deepEqual(createBuildTimeConfigDefines({ autoUpdateEnabled: false }), {
    __QUIN_AUTO_UPDATE_ENABLED__: "false",
  });
});
