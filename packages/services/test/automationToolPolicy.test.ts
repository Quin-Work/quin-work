import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTOMATION_MUTATION_TOOL_NAMES,
  OFF_PEAK_MUTATION_TOOL_NAMES,
  mergeAutomationMutationToolDenylist,
  mergeOffPeakMutationToolDenylist,
} from "../src/agent-runtime/automationToolPolicy.js";

/**
 * 自动化轮的「禁止改自动化」工具黑名单（FR-16 / 自动化）。
 *
 * 两条不变量：
 * 1. 合并是**幂等**的，且保留调用方原有的条目（用户自己 deny 的不许被冲掉）；
 * 2. 两个常量**绝不能合并**——cron automation 轮明确放行 `OffPeakCreate`（定时派生闲时任务），
 *    一旦混入就会把 automation 轮的派发能力误 deny 掉，而这是"静默失效"型的故障。
 */

test("cron 轮：三个自动化变更工具都在黑名单里", () => {
  assert.deepEqual([...AUTOMATION_MUTATION_TOOL_NAMES], ["CronCreate", "CronUpdate", "CronDelete"]);
});

test("闲时轮：只 deny OffPeakCreate，OffPeakList 这类只读能力保留", () => {
  assert.deepEqual([...OFF_PEAK_MUTATION_TOOL_NAMES], ["OffPeakCreate"]);
});

test("两个常量互不重叠：混入会让 automation 轮误 deny", () => {
  const overlap = AUTOMATION_MUTATION_TOOL_NAMES.filter((name) =>
    (OFF_PEAK_MUTATION_TOOL_NAMES as readonly string[]).includes(name),
  );
  assert.deepEqual(overlap, []);
});

test("合并保留调用方原有条目，不冲掉用户自己的 deny", () => {
  const merged = mergeAutomationMutationToolDenylist(["Bash", "Write"]);
  assert.equal(merged.includes("Bash"), true);
  assert.equal(merged.includes("Write"), true);
  for (const name of AUTOMATION_MUTATION_TOOL_NAMES) {
    assert.equal(merged.includes(name), true);
  }
});

test("合并幂等：连续合并两次结果不变，且不产生重复条目", () => {
  const once = mergeAutomationMutationToolDenylist(["Bash"]);
  const twice = mergeAutomationMutationToolDenylist(once);
  assert.deepEqual([...twice].sort(), [...once].sort());
  assert.equal(new Set(twice).size, twice.length);
});

test("输入为 undefined 或空数组时，结果就是常量本身（四种入口一致）", () => {
  const fromUndefined = mergeAutomationMutationToolDenylist(undefined);
  const fromEmpty = mergeAutomationMutationToolDenylist([]);
  assert.deepEqual([...fromUndefined].sort(), [...AUTOMATION_MUTATION_TOOL_NAMES].sort());
  assert.deepEqual([...fromEmpty].sort(), [...AUTOMATION_MUTATION_TOOL_NAMES].sort());

  const offPeak = mergeOffPeakMutationToolDenylist(undefined);
  assert.deepEqual([...offPeak], [...OFF_PEAK_MUTATION_TOOL_NAMES]);
});

test("闲时轮的合并同样保留原有条目，且不会顺手 deny cron 工具", () => {
  const merged = mergeOffPeakMutationToolDenylist(["Bash"]);
  assert.equal(merged.includes("Bash"), true);
  assert.equal(merged.includes("OffPeakCreate"), true);
  // 关键：闲时轮不该 deny cron 工具——那是 automation 轮自己的策略。
  for (const name of AUTOMATION_MUTATION_TOOL_NAMES) {
    assert.equal(merged.includes(name), false, `闲时轮不该 deny ${name}`);
  }
});
