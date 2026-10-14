import assert from "node:assert/strict";
import test from "node:test";
import {
  rankMemoryCandidates,
  scoreMemory,
  tokenize,
  type MemoryCandidate,
} from "../src/memory/recall/rank.js";

/**
 * 记忆检索打分（PRD-Luan-Work.md FR-18.M2 的关键词侧）。
 *
 * 这一层要替代的是"把 MEMORY.md 全文塞进上下文"，所以断言的重点是**该进的进、不该进的不进**：
 *   · 中文查询必须能切出词（否则检索永远为空——这是最致命的失败形态，且不报错）；
 *   · 高相关要压过泛泛其谈（长记忆不能靠"什么都提一句"取胜）；
 *   · 空查询返回空（没有查询就没有"相关"，瞎注入比不注入更糟）。
 */

const memory = (overrides: Partial<MemoryCandidate> & { name: string }): MemoryCandidate => ({
  filePath: `/memories/${overrides.name}.md`,
  mtimeMs: 1_000,
  text: "",
  ...overrides,
});

test("中文查询切双字：不切双字会让中文检索永远为空", () => {
  const terms = tokenize("提交前先跑测试");
  assert.ok(terms.includes("提交"), `缺 提交：${terms.join(",")}`);
  assert.ok(terms.includes("测试"), `缺 测试：${terms.join(",")}`);
  assert.ok(terms.includes("先跑"), `缺 先跑：${terms.join(",")}`);
  // 单字不入索引（噪音太大）
  assert.ok(!terms.includes("前"));
});

test("英文查询按词切：大小写归一、短词丢弃、停用词丢弃", () => {
  const terms = tokenize("The migration FAILED with a bug");
  assert.ok(terms.includes("migration"));
  assert.ok(terms.includes("failed"));
  assert.ok(terms.includes("bug"));
  assert.ok(!terms.includes("the"), "停用词不进查询");
  assert.ok(!terms.includes("a"), "单字母不进查询");
});

test("中英混排：两边都要切出来", () => {
  const terms = tokenize("数据库 migration 失败了");
  assert.ok(terms.includes("migration"));
  assert.ok(terms.includes("数据"));
  assert.ok(terms.includes("失败"));
});

test("字段权重：命中名字 > 描述 > 正文", () => {
  const name = scoreMemory(memory({ name: "migration-rule", text: "" }), ["migration"]);
  const description = scoreMemory(
    memory({ description: "migration rule", name: "other", text: "" }),
    ["migration"],
  );
  const body = scoreMemory(memory({ name: "other", text: "migration rule" }), ["migration"]);

  assert.ok(name.score > description.score, "名字命中应当权重大于描述");
  assert.ok(description.score > body.score, "描述命中应当权重大于正文");
  assert.deepEqual(name.matchedTerms, ["migration"]);
});

test("长记忆不能靠泛泛其谈取胜：精确匹配的短记忆要排在前面", () => {
  const short = memory({
    description: "提交前先跑测试",
    mtimeMs: 1_000,
    name: "run-tests-before-commit",
    text: "提交前先跑测试。",
  });
  const long = memory({
    mtimeMs: 2_000,
    name: "notes",
    text: `${"关于各种杂事的记录。".repeat(60)}提交前先跑测试只是其中一句，还有很多别的内容。`,
  });

  const ranked = rankMemoryCandidates([long, short], "提交前先跑测试");
  assert.equal(ranked[0]?.memory.name, "run-tests-before-commit", "短而准的应当排在长而泛的前面");
});

test("空查询或全是停用词：返回空数组（宁可什么都不注入）", () => {
  const candidates = [memory({ name: "any", text: "任何内容" })];
  assert.deepEqual(rankMemoryCandidates(candidates, ""), []);
  assert.deepEqual(rankMemoryCandidates(candidates, "   "), []);
  assert.deepEqual(rankMemoryCandidates(candidates, "the and for"), []);
});

test("topK 与分数下限生效：不相关的候选不会被塞进上下文", () => {
  const candidates = [
    memory({ name: "deploy-flow", text: "部署流程的记录" }),
    memory({ name: "beta", text: "部署流程的补充" }),
    memory({ name: "gamma", text: "完全不相关的内容" }),
  ];

  // topK=1 取最相关的那条；名字命中权重最高，所以 deploy-flow 胜出。
  const ranked = rankMemoryCandidates(candidates, "部署流程", { topK: 1 });
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0]?.memory.name, "deploy-flow");

  const filtered = rankMemoryCandidates(candidates, "部署流程");
  assert.ok(!filtered.some((entry) => entry.memory.name === "gamma"), "不相关的不该出现");
});

test("平手时新记忆优先，并且返回命中的词以便解释", () => {
  const older = memory({ mtimeMs: 1_000, name: "same-a", text: "部署流程" });
  const newer = memory({ mtimeMs: 9_000, name: "same-b", text: "部署流程" });

  const ranked = rankMemoryCandidates([older, newer], "部署流程");
  assert.equal(ranked[0]?.memory.name, "same-b", "同分时新的在前");
  assert.ok((ranked[0]?.matchedTerms.length ?? 0) > 0, "要能说清为什么选中它");
});
