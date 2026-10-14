import assert from "node:assert/strict";
import test from "node:test";
import { BEHAVIOR_SHRINK_RATIO, compareBehaviorReplay } from "../src/evolution/index.js";

/**
 * 行为回放的**比较层**（PRD-Quin-Work.md FR-18.E3 的模型驱动部分）。
 *
 * 这一层最容易走偏的地方是"假装能判优劣"：模型输出没有客观正解，
 * 所以断言刻意钉住**只判确定性坏掉的情形**，其余一律 `unchanged`（够过"不劣化"门槛）。
 */

const LONG = "这是一段足够长的回答，用来做长度比较。".repeat(6);

test("没有任何样本：判不确定（而不是悄悄通过）", () => {
  const result = compareBehaviorReplay([]);

  assert.equal(result.verdict, "inconclusive");
  assert.equal(result.checks[0]?.status, "fail");
});

test("沙箱侧执行失败：直接判退化，并把失败的提示词写进检查明细", () => {
  const result = compareBehaviorReplay([
    { baseline: LONG, prompt: "帮我改一下部署脚本", sandbox: "", sandboxError: "退出码 1" },
  ]);

  assert.equal(result.verdict, "degraded");
  const failing = result.checks.find((check) => check.status === "fail");
  assert.match(failing?.detail ?? "", /退出码 1/u);
  assert.match(failing?.detail ?? "", /帮我改一下部署脚本/u);
});

test("基线有回答、沙箱变空：判退化（改变把回答弄没了）", () => {
  const result = compareBehaviorReplay([
    { baseline: LONG, prompt: "解释这段代码", sandbox: "   " },
  ]);

  assert.equal(result.verdict, "degraded");
  assert.match(result.checks[0]?.detail ?? "", /沙箱里没有回答/u);
});

test("输出逐字节相同：判 unchanged，并如实写出「多少条完全相同」", () => {
  const result = compareBehaviorReplay([
    { baseline: LONG, prompt: "p1", sandbox: LONG },
    { baseline: LONG, prompt: "p2", sandbox: LONG },
  ]);

  assert.equal(result.verdict, "unchanged");
  assert.match(
    result.checks.find((check) => check.name === "behavior:identical")?.detail ?? "",
    /2\/2/u,
  );
});

test("多数样本输出明显缩小：判不确定（可疑但不足以下结论）", () => {
  const shrunk = LONG.slice(0, Math.floor(LONG.length * BEHAVIOR_SHRINK_RATIO) - 5);
  const result = compareBehaviorReplay([
    { baseline: LONG, prompt: "p1", sandbox: shrunk },
    { baseline: LONG, prompt: "p2", sandbox: shrunk },
    { baseline: LONG, prompt: "p3", sandbox: LONG },
  ]);

  assert.equal(result.verdict, "inconclusive");
  assert.equal(result.checks.find((check) => check.name === "behavior:length")?.status, "warn");
});

test("内容变了但没坏：判 unchanged（没有裁判模型时不声称 improved）", () => {
  const result = compareBehaviorReplay([
    { baseline: LONG, prompt: "p1", sandbox: `${LONG}另外补充一句。` },
  ]);

  assert.equal(result.verdict, "unchanged");
  assert.ok(
    result.checks.every((check) => check.status !== "fail"),
    "没有确定性坏掉就不该出现 fail",
  );
});
