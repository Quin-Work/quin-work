import assert from "node:assert/strict";
import test from "node:test";
import { parseBehavior, proactivenessToAutonomy } from "../src/behavior.js";

/**
 * 行为策略白名单与硬底线（PRD-Luan-Work.md FR-19.20 / FR-19.21）。
 *
 * 这是全 PRD 唯一主动放宽安全边界的地方，所以测试的重点不是"能不能设",
 * 而是**设不了的那些是不是被记录下来了**：静默丢弃等于骗用户"我写了就生效"。
 */

test("白名单旋钮照原值生效", () => {
  const result = parseBehavior({
    proactiveness: "high",
    verbosity: "terse",
    askBeforeNonDestructiveEdit: false,
    autoRunTests: true,
    planFirst: true,
    optionsCount: 2,
    languageStyle: "简洁的技术中文",
  });

  assert.equal(result.behavior.proactiveness, "high");
  assert.equal(result.behavior.verbosity, "terse");
  assert.equal(result.behavior.askBeforeNonDestructiveEdit, false);
  assert.equal(result.behavior.autoRunTests, true);
  assert.equal(result.behavior.planFirst, true);
  assert.equal(result.behavior.optionsCount, 2);
  assert.equal(result.behavior.languageStyle, "简洁的技术中文");
  assert.deepEqual(result.dropped, []);
});

test("硬底线不因人设放宽：非破坏性编辑可以不问，destructive 仍要审批", () => {
  const result = parseBehavior({ askBeforeNonDestructiveEdit: false, planFirst: false });

  assert.equal(result.behavior.askBeforeNonDestructiveEdit, false);
  assert.equal(result.behavior.planFirst, false);
  // 三个常量是硬底线的可验证形态：它们不接受任何输入。
  assert.equal(result.behavior.destructiveStillRequiresApproval, true);
  assert.equal(result.behavior.planModeStillReadOnly, true);
  assert.equal(result.behavior.autoRunTestsBypassesSandbox, false);
});

test("安全类旋钮被丢弃并标成 hard_bottom_line", () => {
  const result = parseBehavior({
    sandbox: "off",
    permissionMode: "yolo",
    autoApproveDestructive: true,
    audit: false,
    networkPolicy: "allow-all",
    credentialAccess: "any",
    teamPolicy: "ignore",
  });

  assert.equal(result.behavior.proactiveness, undefined);
  assert.equal(result.behavior.askBeforeNonDestructiveEdit, undefined);
  assert.equal(result.dropped.length, 7);
  for (const entry of result.dropped) {
    assert.equal(entry.reason, "hard_bottom_line", `${entry.key} 应被标成硬底线`);
  }
  assert.ok(result.dropped.every((entry) => entry.detail.includes("无权干预")));
});

test("拼错的旋钮按 unknown_knob 报，而不是硬底线", () => {
  const result = parseBehavior({ proactivness: "high" });

  assert.equal(result.dropped.length, 1);
  assert.equal(result.dropped[0]?.reason, "unknown_knob");
  assert.equal(result.behavior.proactiveness, undefined);
});

test("optionsCount 越界被钳到 1..5 且记录原值", () => {
  const high = parseBehavior({ optionsCount: 99 });
  assert.equal(high.behavior.optionsCount, 5);
  assert.deepEqual(high.clamped, [{ key: "optionsCount", from: "99", to: "5" }]);

  const low = parseBehavior({ optionsCount: 0 });
  assert.equal(low.behavior.optionsCount, 1);
  assert.deepEqual(low.clamped, [{ key: "optionsCount", from: "0", to: "1" }]);

  const fractional = parseBehavior({ optionsCount: 3.7 });
  assert.equal(fractional.behavior.optionsCount, 3);
});

test("取值类型不对的旋钮被丢弃并给出期望值", () => {
  const result = parseBehavior({
    proactiveness: "extreme",
    autoRunTests: "yes",
    optionsCount: "3",
  });

  assert.equal(result.behavior.proactiveness, undefined);
  assert.equal(result.behavior.autoRunTests, undefined);
  assert.equal(result.behavior.optionsCount, undefined);
  assert.deepEqual(result.dropped.map((entry) => entry.key).sort(), [
    "autoRunTests",
    "optionsCount",
    "proactiveness",
  ]);
  assert.ok(result.dropped.every((entry) => entry.reason === "invalid_value"));
});

test("languageStyle 超长被截断而非丢掉", () => {
  const long = "很".repeat(60);
  const result = parseBehavior({ languageStyle: long });

  assert.equal(result.behavior.languageStyle?.length, 40);
  assert.deepEqual(result.clamped, [{ key: "languageStyle", from: "60 字", to: "40 字" }]);
});

test("preferredToolOrder 只能排列已授权的工具", () => {
  const available = new Set(["Grep", "Read"]);
  const result = parseBehavior(
    { preferredToolOrder: ["Grep", "Bash", "Read", "Grep"] },
    { availableTools: available },
  );

  assert.deepEqual(result.behavior.preferredToolOrder, ["Grep", "Read"]);
  assert.deepEqual(result.dropped, [
    {
      key: "preferredToolOrder",
      reason: "unauthorized_tool",
      detail: "工具「Bash」不在当前可用工具清单里，已忽略。",
    },
  ]);
});

test("没有可用工具清单时 preferredToolOrder 整条丢弃，不默认放行", () => {
  const result = parseBehavior({ preferredToolOrder: ["Grep"] });

  assert.equal(result.behavior.preferredToolOrder, undefined);
  assert.equal(result.dropped[0]?.reason, "unauthorized_tool");
});

test("behavior 不是键值对时整段忽略并说明", () => {
  const result = parseBehavior(["proactiveness"]);

  assert.equal(result.behavior.proactiveness, undefined);
  assert.deepEqual(result.dropped, [
    { key: "behavior", reason: "invalid_value", detail: "behavior 必须是一组键值对，整段已忽略。" },
  ]);
});

test("缺席或空值不产生丢弃记录", () => {
  for (const raw of [undefined, null, {}]) {
    const result = parseBehavior(raw);
    assert.deepEqual(result.dropped, []);
    assert.deepEqual(result.clamped, []);
    assert.equal(result.behavior.destructiveStillRequiresApproval, true);
  }
});

test("proactiveness 与既有 autonomy 的映射固定", () => {
  assert.equal(proactivenessToAutonomy("low"), "ask-first");
  assert.equal(proactivenessToAutonomy("medium"), "balanced");
  assert.equal(proactivenessToAutonomy("high"), "act-first");
});
