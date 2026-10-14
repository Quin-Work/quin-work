import assert from "node:assert/strict";
import test from "node:test";
import { ConfigScope, DefaultRuntimeConfig, resolveSandboxProfile } from "@luan/contracts";
import { createPrioritizedConfig, mergeConfigs } from "../src/config/config-merger.js";
import { parseConfigFileToRuntimePatchWithDiagnostics } from "../src/config/schema.js";

/**
 * 沙箱档位在配置层的行为（PRD-Luan-Work.md FR-6.5 / FR-6.6）。
 *
 * 三条要钉住的：
 *   ① 配置里的预设名真的进 RuntimeConfig（漏 schema 就是"用户设了只读档但没人读"）；
 *   ② 多层合并是**并集**——多一层只能更严，不能放宽用户的选择；
 *   ③ 解析出的 profile 与配置里写的名字一致（`read-only` 真的解析成只读）。
 */

test("配置里的 sandbox.presets 进入 RuntimeConfig，并解析成对应 profile", () => {
  const parsed = parseConfigFileToRuntimePatchWithDiagnostics({
    sandbox: { presets: ["read-only"] },
  });
  assert.deepEqual(parsed.config.sandbox?.presets, ["read-only"]);
  assert.deepEqual(resolveSandboxProfile(parsed.config.sandbox?.presets).profile.filesystem, "read-only");
});

test("缺省没写时不下发该字段（由 DefaultConfig 提供默认档）", () => {
  const parsed = parseConfigFileToRuntimePatchWithDiagnostics({});
  assert.equal(parsed.config.sandbox, undefined);
});

test("合并是并集：工作区再写一个预设只会更严，不会放宽用户的档位", () => {
  const merged = mergeConfigs(
    createPrioritizedConfig({ sandbox: { presets: ["read-only"] } }, ConfigScope.User),
    createPrioritizedConfig({ sandbox: { presets: ["network-deny"] } }, ConfigScope.Project),
  );
  assert.deepEqual([...new Set(merged.sandbox?.presets ?? [])].sort(), [
    "network-deny",
    "read-only",
  ]);
  // 只读 + 禁网 = 更严，不是"被工作区覆盖成只禁网"。
  const profile = resolveSandboxProfile(merged.sandbox?.presets).profile;
  assert.deepEqual(profile, { filesystem: "read-only", network: "deny", process: "allow" });
});

test("重复的预设名不会在合并里堆积", () => {
  const merged = mergeConfigs(
    createPrioritizedConfig({ sandbox: { presets: ["read-only"] } }, ConfigScope.User),
    createPrioritizedConfig({ sandbox: { presets: ["read-only"] } }, ConfigScope.Session),
  );
  assert.deepEqual(merged.sandbox?.presets, ["read-only"]);
});

test("解析器：不认识的名字被忽略且报出来，不静默变成默认档", () => {
  const resolved = resolveSandboxProfile(["read-only", "totally-not-a-preset"]);
  assert.deepEqual(resolved.ignored, ["totally-not-a-preset"]);
  assert.equal(resolved.profile.filesystem, "read-only");
});

/**
 * OS 沙箱开关在配置层的行为（PRD-Luan-Work.md FR-6.2）。
 *
 * 这一项是"换一个工作区"的开关，所以配置层的三条最容易错的地方都要钉：
 *   ① 配置里写的值真的进 RuntimeConfig（漏 schema 就是"设置页勾了、agent 不知道"）；
 *   ② 合并是 **OR**：任一显式开启即开，且**不会被另一层悄悄关掉**（它只会更严）；
 *   ③ 缺省是 **false**：沙箱不该由默认值替用户决定。
 */

test("配置里的 sandbox.osEnabled 进入 RuntimeConfig", () => {
  const parsed = parseConfigFileToRuntimePatchWithDiagnostics({
    sandbox: { osEnabled: true, presets: ["workspace-write"] },
  });
  assert.equal(parsed.config.sandbox?.osEnabled, true);
});

test("合并是 OR：一层开启即开，另一层没写不会把它关掉", () => {
  const merged = mergeConfigs(
    createPrioritizedConfig({ sandbox: { osEnabled: true, presets: [] } }, ConfigScope.User),
    createPrioritizedConfig({ sandbox: { presets: ["read-only"] } }, ConfigScope.Project),
  );
  assert.equal(merged.sandbox?.osEnabled, true, "项目层没写 osEnabled 不该把它关掉");
});

test("两层都没写时不下发该字段（默认由 DefaultRuntimeConfig 提供 false）", () => {
  const merged = mergeConfigs(
    createPrioritizedConfig({ sandbox: { presets: ["read-only"] } }, ConfigScope.User),
    createPrioritizedConfig({}, ConfigScope.Project),
  );
  assert.equal(merged.sandbox?.osEnabled, undefined);
  assert.equal(DefaultRuntimeConfig.sandbox.osEnabled, false, "默认必须是关闭");
});
