import assert from "node:assert/strict";
import test from "node:test";
import { appSettingsSchema } from "@quin/shared";

/**
 * 记忆开关的默认值（PRD-Quin-Work.md FR-18.M7：桌面与 CLI 一致）。
 *
 * 之前桌面默认 OFF、CLI 默认 ON：同一台机器上「换入口就换行为」，
 * 用户没法用一句「我开着记忆」描述自己的配置。统一为默认开启后，
 * 仍然必须满足两条老规矩：
 *   ① 显式存过 `false` 的用户不许被默认值翻回去；
 *   ② 默认值只对缺省字段生效（zod 的 default 语义），不改写已存的值。
 */

test("缺省时记忆默认开启（与 CLI 的 `features.memory ?? true` 一致）", () => {
  const settings = appSettingsSchema.parse({});

  assert.equal(settings.memoryEnabled, true);
});

test("显式关掉的用户保持关闭：默认值不能覆盖用户的明确选择", () => {
  assert.equal(appSettingsSchema.parse({ memoryEnabled: false }).memoryEnabled, false);
  assert.equal(appSettingsSchema.parse({ memoryEnabled: true }).memoryEnabled, true);
});
