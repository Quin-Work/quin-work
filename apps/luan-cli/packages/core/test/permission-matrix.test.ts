import assert from "node:assert/strict";
import test from "node:test";
import { PermissionService, defaultPermissionConfig } from "../src/permission/service.js";
import { resolvePlanModeTransitionPermission } from "../src/permission/plan-mode-policy.js";

/**
 * 权限判定矩阵的契约测试（PRD-Luan-Work.md FR-13.2 的第 ④ 项）。
 *
 * 为什么这层最值得测：它决定**弹不弹审批**，而这个决定是纯逻辑、没有类型系统保护、
 * 错了也只在「该拦的没拦」时才显形。判定树的先后顺序本身就是安全语义——同一个工具
 * 在不同顺序下会是 allow 或 deny。
 *
 * 这里只固化经过实测确认成立的**真实顺序**。探针阶段发现的几处反直觉行为（见各条注释）
 * 不是 bug，是刻意的位次安排；把它们写进测试是为了**改顺序时会立刻失败**。
 */

const service = (config?: Partial<typeof defaultPermissionConfig>) =>
  new PermissionService({ ...defaultPermissionConfig, ...config });

const context = (overrides: Record<string, unknown> = {}) =>
  ({ input: {}, mode: "build", riskLevel: "low", toolName: "Read", ...overrides }) as never;

const decide = (
  overrides: Record<string, unknown> = {},
  capability?: Record<string, unknown>,
  config?: Partial<typeof defaultPermissionConfig>,
  projectRules?: unknown,
) =>
  service(config).checkPermission(
    context(overrides),
    capability as never,
    projectRules as never,
  );

const ruleset = (behavior: "allow" | "ask" | "deny") => ({
  [behavior]: [{ toolName: "Read" }],
  version: 1 as const,
});

// -----------------------------------------------
// 模式基础
// -----------------------------------------------

test("auto 模式是**保留未实现**：一律 deny，而不是「自动放行」", () => {
  const result = decide({ mode: "auto" });
  assert.equal(result.decision, "deny");
  assert.equal(result.ruleId, "mode.auto.unimplemented");
  assert.equal(result.allowed, false);
});

test("yolo 模式放行普通工具，且 reason 可追溯到模式", () => {
  const result = decide({ mode: "yolo" });
  assert.equal(result.decision, "allow");
  assert.equal(result.ruleId, "mode.yolo");
});

test("无 capability 的工具按只读处理，各模式都不弹窗", () => {
  for (const mode of ["build", "edit", "plan"]) {
    const result = decide({ mode });
    assert.equal(result.decision, "allow", `${mode} 下无 capability 应视为只读`);
    assert.match(result.ruleId, /readOnly/);
  }
});

test("build / edit 模式：只读放行，破坏性工具弹窗并标记 escalated", () => {
  assert.equal(decide({}, { readOnly: true }).ruleId, "mode.build.readOnly");

  const destructive = decide({}, { destructive: true, readOnly: false });
  assert.equal(destructive.decision, "ask");
  assert.equal(destructive.ruleId, "mode.build.sideEffect");
  assert.equal(destructive.escalated, true, "ask 必须带回 escalated 供 UI 区分");

  // allow / deny 不带 escalated。
  assert.equal(decide({}, { readOnly: true }).escalated, false);
});

// -----------------------------------------------
// 不可被模式绕过的那几条
// -----------------------------------------------

test("yolo 不能绕过「需要用户交互」的工具——它会如实变成 ask", () => {
  const result = decide({ mode: "yolo" }, { requiresUserInteraction: true });
  assert.equal(result.decision, "ask");
  assert.equal(result.ruleId, "tool.userInteraction");
});

test("yolo 不能绕过 alwaysAsk 声明，且结果带结构化标记", () => {
  const result = decide({ mode: "yolo" }, { alwaysAsk: true });
  assert.equal(result.decision, "ask");
  assert.equal(result.ruleId, "tool.alwaysAsk");
  // 下游（PreToolUse hook 的 allow 覆盖）靠这个字段识别「不可抹掉的确认」，
  // 而不是去匹配 ruleId 字符串。
  assert.equal(result.alwaysAsk, true);
});

test("requiresUserInteraction 的位次在 auto 之前——auto 下它会 ask 而不是 deny", () => {
  assert.equal(decide({ mode: "auto" }, { requiresUserInteraction: true }).decision, "ask");
  // 对照：alwaysAsk 的位次在 auto 判定之后，所以 auto 下是 deny。
  assert.equal(decide({ mode: "auto" }, { alwaysAsk: true }).decision, "deny");
});

test("disallowedTools：普通工具会被 yolo 绕过，alwaysAsk 工具不会（位次差异）", () => {
  const config = { disallowedTools: new Set(["Read"]) };

  // 普通工具：mode.yolo 的位次在 disallowedTools 之前，所以被放行。
  const ordinary = decide({ mode: "yolo" }, undefined, config);
  assert.equal(ordinary.decision, "allow");
  assert.equal(ordinary.ruleId, "mode.yolo");

  // alwaysAsk 工具：走 checkAlwaysAsk，那里 disallowedTools 在 yolo 之前，所以被拒。
  const alwaysAsk = decide({ mode: "yolo" }, { alwaysAsk: true }, config);
  assert.equal(alwaysAsk.decision, "deny");
  assert.equal(alwaysAsk.ruleId, "rule.disallowedTools");

  // 非 yolo 模式下普通工具同样被拒。
  assert.equal(decide({}, undefined, config).ruleId, "rule.disallowedTools");
});

// -----------------------------------------------
// 项目规则的位次
// -----------------------------------------------

test("项目规则压得过模式与 allowedTools", () => {
  // 项目 deny 压过 allowedTools（disallowedTools 之后、allowedTools 之前）。
  assert.equal(decide({}, undefined, { allowedTools: new Set(["Read"]) }, ruleset("deny")).ruleId, "rule.project.deny");
  assert.equal(decide({}, undefined, { allowedTools: new Set(["Read"]) }, ruleset("ask")).ruleId, "rule.project.ask");
  // 但 disallowedTools 压过项目 allow。
  assert.equal(
    decide({}, undefined, { disallowedTools: new Set(["Read"]) }, ruleset("allow")).ruleId,
    "rule.disallowedTools",
  );
});

test("yolo 会绕过项目 deny——这是刻意的位次，不是遗漏", () => {
  const result = decide({ mode: "yolo" }, undefined, undefined, ruleset("deny"));
  assert.equal(result.decision, "allow");
  assert.equal(result.ruleId, "mode.yolo", "yolo 的位次在项目规则之前");
});

test("plan 模式压过项目 allow：计划模式下写入一律不放行", () => {
  assert.equal(
    decide({ mode: "plan" }, { readOnly: false }, undefined, ruleset("allow")).ruleId,
    "mode.plan.nonReadOnly",
  );
  // 项目 deny 仍压得过 plan。
  assert.equal(
    decide({ mode: "plan" }, { readOnly: true }, undefined, ruleset("deny")).ruleId,
    "rule.project.deny",
  );
});

// -----------------------------------------------
// plan 模式
// -----------------------------------------------

test("plan：只读放行、写入拒绝，且 denied 不带 escalated", () => {
  assert.equal(decide({ mode: "plan" }, { readOnly: true }).ruleId, "mode.plan.readOnly");

  const write = decide({ mode: "plan" }, { readOnly: false });
  assert.equal(write.decision, "deny");
  assert.equal(write.ruleId, "mode.plan.nonReadOnly");
  assert.equal(write.escalated, false, "deny 不是等待确认，不应标 escalated");
});

test("plan：allowedInPlanMode 声明不足以放行写入", () => {
  // 实测行为：plan 分支只看只读性，`allowedInPlanMode` 不改变结论。
  // 写进测试是为了让「将来要支持它」时必须同时改测试与实现。
  const result = decide({ mode: "plan" }, { allowedInPlanMode: true, readOnly: false });
  assert.equal(result.decision, "deny");
  assert.equal(result.ruleId, "mode.plan.nonReadOnly");
});

test("planEnabled 覆盖 yolo：计划语义生效，但 mode 字段仍如实回报 yolo", () => {
  const result = decide({ mode: "yolo", planEnabled: true }, { readOnly: false });
  assert.equal(result.decision, "deny");
  assert.equal(result.ruleId, "mode.plan.nonReadOnly");
  assert.equal(result.mode, "yolo", "mode 是调用方传入的事实，不应被判定过程改写");
});

// -----------------------------------------------
// allowedTools 与结果形状
// -----------------------------------------------

test("allowedTools 在 build 与 edit 下都放行，且 ruleId 可追溯", () => {
  const config = { allowedTools: new Set(["Read"]) };
  assert.equal(decide({}, undefined, config).ruleId, "rule.allowedTools");
  assert.equal(decide({ mode: "edit" }, { destructive: true, readOnly: false }, config).ruleId, "rule.allowedTools");
});

test("每条结果都带回 mode、riskLevel 与 satisfied 的 allowed 一致性", () => {
  for (const overrides of [{}, { mode: "yolo" }, { mode: "plan" }, { mode: "auto" }]) {
    const result = decide(overrides);
    assert.equal(result.mode, overrides.mode ?? "build");
    assert.equal(result.riskLevel, "low");
    // allowed 必须与 decision 一致：ask 不等于 allowed。
    assert.equal(result.allowed, result.decision === "allow", `allowed 与 decision 不一致：${result.decision}`);
  }
});

test("默认配置没有预先禁用或放行任何工具", () => {
  assert.equal(defaultPermissionConfig.disallowedTools.size, 0);
  assert.equal(defaultPermissionConfig.allowedTools.size, 0);
});

// -----------------------------------------------
// 计划模式切换
// -----------------------------------------------

test("计划模式切换：只在离开 plan 时给出判定，其余输入不干预", () => {
  // 该辅助函数的职责很窄——它只在「从 plan 切出去」这一种情况下提意见，
  // 其他输入一律返回 undefined，由主判定树继续走。
  assert.equal(resolvePlanModeTransitionPermission({ mode: "build", riskLevel: "low", toolName: "Read", input: {} } as never), undefined);
  assert.equal(
    resolvePlanModeTransitionPermission({ mode: "plan", riskLevel: "low", toolName: "Read", input: {} } as never),
    undefined,
  );
});
