import assert from "node:assert/strict";
import test from "node:test";
import {
  luanInstalledPluginSummarySchema,
  luanPluginInfoSchema,
  luanPluginUiContributionsSchema,
} from "../src/luan-protocol/index.js";

/**
 * FR-11 的**协议契约**测试。
 *
 * 两个目的：
 * 1. 锁住 wire 形状（`ui` 只在两个插件载荷上出现，且必须是纯数据结构）；
 * 2. 让这个测试**导入协议模块本身**——`luan-protocol/index.ts` 里 schema 之间存在
 *    定义顺序约束（`const` 有暂时性死区），曾经因为把 `ui` schema 定义在消费它的
 *    schema 之后，让整个模块一加载就抛 `Cannot access ... before initialization`。
 *    纯解析器测试不会碰协议模块，所以这个文件是那类回归的唯一哨兵。
 */

const contributions = {
  settingsSections: [
    {
      id: "quota",
      title: "Quota",
      description: "Monthly allowance",
      items: [{ label: "Plan", value: "Team" }],
    },
  ],
};

test("luanPluginInfoSchema 接受并保留 ui 贡献", () => {
  const parsed = luanPluginInfoSchema.parse({
    id: "demo@inline",
    name: "demo",
    enabled: true,
    source: "inline",
    marketplace: "inline",
    skillRootCount: 0,
    commandRootCount: 0,
    mcpServerNames: [],
    rootPath: "/tmp/demo",
    ui: contributions,
  });
  assert.deepEqual(parsed.ui, contributions);
});

test("luanPluginInfoSchema 拒绝形状错误的 ui", () => {
  for (const ui of [
    { settingsSections: [{ id: "x", title: "x", items: [{ label: "only-label" }] }] },
    { settingsSections: "not-an-array" },
    { settingsSections: [{ id: "x", title: "", items: [] }] },
    { settingsSections: [{ id: "x", title: "x", items: [], unknown: 1 }] },
  ]) {
    const result = luanPluginInfoSchema.safeParse({
      id: "demo@inline",
      name: "demo",
      enabled: true,
      source: "inline",
      marketplace: "inline",
      skillRootCount: 0,
      commandRootCount: 0,
      mcpServerNames: [],
      rootPath: "/tmp/demo",
      ui,
    });
    assert.equal(result.success, false, `应拒绝：${JSON.stringify(ui)}`);
  }
});

test("已安装插件摘要同样携带 ui（旧客户端可忽略）", () => {
  const withoutUi = luanInstalledPluginSummarySchema.parse({
    id: "demo@inline",
    name: "demo",
    marketplace: "inline",
    enabled: true,
    scope: "user",
  });
  assert.equal(withoutUi.ui, undefined);

  const withUi = luanInstalledPluginSummarySchema.parse({
    id: "demo@inline",
    name: "demo",
    marketplace: "inline",
    enabled: true,
    scope: "user",
    ui: contributions,
  });
  assert.deepEqual(withUi.ui, contributions);
});

test("贡献 schema 自身是 strict 的：未知字段被拒", () => {
  assert.equal(
    luanPluginUiContributionsSchema.safeParse({ settingsSections: [], extra: true }).success,
    false,
  );
});
