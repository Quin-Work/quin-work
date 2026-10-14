import assert from "node:assert/strict";
import test from "node:test";
import { builtInTools } from "../src/tool/handlers/index.js";

/**
 * 内置工具声明表的契约测试（PRD-Luan-Work.md FR-13.2 的第 ② 项）。
 *
 * 为什么这层最值得先测：工具声明是权限判定、并发调度、计划模式与沙箱档位推导的**共同输入**。
 * 一条声明写错，会同时影响「该不该弹审批」「能不能并行跑」「沙箱给什么档位」，而且是静默的。
 *
 * 这里只固化经过实测确认成立的**真实不变量**。曾考虑但被实测否定的候选规则（例如
 * 「scope=none 必须 readOnly」「非只读工具不得 concurrentSafe」）不在此列——它们是合法设计，
 * 写进测试只会制造噪音。
 */

const REQUIRED_BOOLEAN_FIELDS = ["readOnly", "destructive", "concurrentSafe", "needsApproval"] as const;
const VALID_SIDE_EFFECT_SCOPES = new Set([
  "none",
  "workspace",
  "git",
  "network",
  "system",
  "session",
  "userInteraction",
]);
const VALID_RISK_LEVELS = new Set(["low", "medium", "high", "critical"]);

const tools = builtInTools;
const byName = new Map(tools.map((tool) => [tool.metadata.name, tool]));

test("内置工具表非空，且每条声明字段齐备", () => {
  assert.ok(tools.length > 0, "内置工具表不应为空");
  for (const tool of tools) {
    const { metadata } = tool;
    assert.equal(typeof metadata.name, "string");
    assert.ok(metadata.name.trim().length > 0, "工具名不能为空");
    assert.ok(!metadata.name.includes(" "), `工具名不应含空格: ${metadata.name}`);
    for (const field of REQUIRED_BOOLEAN_FIELDS) {
      assert.equal(typeof metadata[field], "boolean", `${metadata.name}.${field} 必须是布尔`);
    }
    assert.ok(
      VALID_SIDE_EFFECT_SCOPES.has(metadata.sideEffectScope),
      `${metadata.name} 的 sideEffectScope 非法: ${metadata.sideEffectScope}`,
    );
    assert.ok(
      VALID_RISK_LEVELS.has(metadata.riskLevel),
      `${metadata.name} 的 riskLevel 非法: ${metadata.riskLevel}`,
    );
    assert.ok(metadata.description, `${metadata.name} 缺 description（模型据此判断何时使用）`);
    assert.ok(tool.inputSchema, `${metadata.name} 缺 inputSchema`);
    assert.equal(typeof tool.handler, "function", `${metadata.name} 缺 handler（声明了但没实现）`);
  }
});

test("工具名唯一，别名不与真实工具冲突", () => {
  const names = tools.map((tool) => tool.metadata.name);
  assert.equal(new Set(names).size, names.length, "工具名必须唯一");

  for (const tool of tools) {
    for (const alias of tool.aliases ?? []) {
      assert.notEqual(alias, tool.metadata.name, `${alias} 不能是自身别名`);
      assert.ok(
        !byName.has(alias),
        `${tool.metadata.name} 的别名 ${alias} 与真实工具同名，会导致 canonical 遮蔽`,
      );
    }
  }
});

test("只读与破坏性互斥", () => {
  const offenders = tools
    .filter((tool) => tool.metadata.readOnly && tool.metadata.destructive)
    .map((tool) => tool.metadata.name);
  assert.deepEqual(offenders, [], "只读工具不得同时声明 destructive");
});

test("破坏性工具必须要求审批，且不得声明零副作用", () => {
  const missingApproval = tools
    .filter((tool) => tool.metadata.destructive && !tool.metadata.needsApproval)
    .map((tool) => tool.metadata.name);
  assert.deepEqual(missingApproval, [], "destructive 工具必须 needsApproval: true");

  const zeroScopeDestroyers = tools
    .filter((tool) => tool.metadata.destructive && tool.metadata.sideEffectScope === "none")
    .map((tool) => tool.metadata.name);
  assert.deepEqual(zeroScopeDestroyers, [], "destructive 工具不得声明 sideEffectScope: none");
});

test("高风险工具必须声明真实的副作用范围", () => {
  const offenders = tools
    .filter((tool) => tool.metadata.riskLevel === "high" && tool.metadata.sideEffectScope === "none")
    .map((tool) => tool.metadata.name);
  assert.deepEqual(offenders, [], "riskLevel: high 的工具不该声称零副作用");
});

test("声明的数值预算（若有）必须是正数", () => {
  for (const tool of tools) {
    const { name, timeoutMs, maxOutputBytes } = tool.metadata;
    if (timeoutMs !== undefined) {
      assert.ok(timeoutMs > 0, `${name} 的 timeoutMs 必须为正数`);
    }
    if (maxOutputBytes !== undefined) {
      assert.ok(maxOutputBytes > 0, `${name} 的 maxOutputBytes 必须为正数`);
    }
  }
});

test("注册表按声明过滤模型可见性", () => {
  // providerVisible: false 是「对模型隐藏但仍可由系统调用」的合法声明（如 Task）。
  const hidden = tools.filter((tool) => tool.metadata.providerVisible === false);
  for (const tool of hidden) {
    assert.ok(
      tool.handler,
      `${tool.metadata.name} 对模型隐藏，必须是系统内部调用，仍需 handler`,
    );
  }
});
