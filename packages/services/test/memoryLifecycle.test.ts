import assert from "node:assert/strict";
import test from "node:test";
import type { ProjectMemoryMetadata } from "../src/memory/memory.js";
import { planMemorySweep, textSimilarity } from "../src/memory/memoryLifecycle.js";
import {
  applyProjectMemoryLifecycle,
  readProjectMemoryMetadata,
} from "../src/memory/memoryFrontmatter.js";

/**
 * 记忆生命周期判定（PRD-Quin-Work.md FR-18.M3）。
 *
 * 这一层最重要的性质不是"能淘汰"，而是**不乱淘汰**：固定项永远豁免、
 * 没评过置信度的条目不算低置信、同分时交给人。记忆删错无法恢复，所以断言偏向保守一侧。
 */

const NOW = Date.parse("2026-09-22T00:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

function entry(
  id: string,
  metadata: Partial<ProjectMemoryMetadata> = {},
  extra: { text?: string; updatedAtMs?: number } = {},
) {
  return {
    id,
    metadata: { ignored: false, pinned: false, ...metadata } as ProjectMemoryMetadata,
    text: extra.text ?? id,
    ...(extra.updatedAtMs !== undefined ? { updatedAtMs: extra.updatedAtMs } : {}),
  };
}

test("TTL：到点即过期；未到点保留", () => {
  const plan = planMemorySweep(
    [entry("expired", { expiresAtMs: NOW - 1 }), entry("fresh", { expiresAtMs: NOW + DAY })],
    { nowMs: NOW },
  );
  assert.deepEqual(
    plan.decisions.map((decision) => [decision.id, decision.reason]),
    [["expired", "expired"]],
  );
  assert.ok(plan.keep.includes("fresh"));
});

test("失效标记与低置信度：各按判据淘汰，且原因可读", () => {
  const plan = planMemorySweep(
    [
      entry("dead", { invalidated: true }),
      entry("weak", { confidence: 0.1 }),
      entry("strong", { confidence: 0.9 }),
      entry("unrated"),
    ],
    { nowMs: NOW, minConfidence: 0.3 },
  );
  assert.deepEqual(plan.decisions.map((decision) => [decision.id, decision.reason]).sort(), [
    ["dead", "invalidated"],
    ["weak", "low-confidence"],
  ]);
  assert.ok(plan.keep.includes("unrated"), "没评过的条目不算低置信度");
  assert.ok(plan.keep.includes("strong"));
  assert.match(plan.decisions.find((decision) => decision.id === "weak")!.detail, /0\.1/u);
});

test("固定项豁免一切淘汰（含过期、失效、低置信、重复）", () => {
  const plan = planMemorySweep(
    [
      entry("pinned-expired", { expiresAtMs: NOW - DAY, pinned: true }, { text: "同样的内容" }),
      entry("pinned-dead", { invalidated: true, pinned: true }),
      entry("copy", {}, { text: "同样的内容" }),
    ],
    { nowMs: NOW },
  );
  assert.deepEqual(
    plan.decisions.map((decision) => decision.id),
    ["copy"],
    "固定项不得被淘汰；重复组里淘汰的是未固定的那条",
  );
  assert.ok(plan.keep.includes("pinned-expired"));
});

test("去重：语义高度重合时淘汰较差的一方，并说明保留谁", () => {
  const plan = planMemorySweep(
    [
      entry(
        "old",
        { confidence: 0.5 },
        { text: "用户偏好中文回答，且要求简洁", updatedAtMs: NOW - 30 * DAY },
      ),
      entry(
        "new",
        { confidence: 0.9 },
        { text: "用户偏好中文回答，且要求简洁", updatedAtMs: NOW - DAY },
      ),
    ],
    { nowMs: NOW },
  );
  assert.equal(plan.decisions.length, 1);
  assert.equal(plan.decisions[0]?.id, "old");
  assert.equal(plan.decisions[0]?.reason, "duplicate");
  assert.equal(plan.decisions[0]?.supersededBy, "new");
  assert.ok(plan.keep.includes("new"));
});

test("去重同分保守：没法判断谁更好时都不淘汰", () => {
  const plan = planMemorySweep(
    [entry("a", {}, { text: "同一句话" }), entry("b", {}, { text: "同一句话" })],
    { nowMs: NOW },
  );
  assert.deepEqual(plan.decisions, [], "同分时应交给人，不自动淘汰");
  assert.deepEqual(plan.keep.sort(), ["a", "b"]);
});

test("陈旧：长期未更新且从未评分的条目进候选；评过分的旧条目保留", () => {
  const plan = planMemorySweep(
    [
      entry("forgotten", {}, { updatedAtMs: NOW - 400 * DAY }),
      entry("rated-old", { confidence: 0.8 }, { updatedAtMs: NOW - 400 * DAY }),
      entry("recent", {}, { updatedAtMs: NOW - 2 * DAY }),
    ],
    { nowMs: NOW },
  );
  assert.deepEqual(
    plan.decisions.map((decision) => [decision.id, decision.reason]),
    [["forgotten", "stale"]],
  );
  assert.ok(plan.keep.includes("rated-old"));
  assert.ok(plan.keep.includes("recent"));
});

test("相似度：中文双字切词能识别改写型重复，也能区分不同主题", () => {
  const close = textSimilarity("用户偏好中文回答，且要求简洁", "用户偏好中文回答并要求简洁一些");
  const far = textSimilarity("用户偏好中文回答", "项目用 pnpm 管理依赖");
  assert.ok(close > 0.5, `改写型重复应有较高相似度（实际 ${close.toFixed(2)}）`);
  assert.ok(far < 0.2, `不同主题相似度应很低（实际 ${far.toFixed(2)}）`);
});

test("frontmatter：生命周期字段被正确解析；非法值当作没评分", () => {
  const parsed = readProjectMemoryMetadata(
    [
      "---",
      "metadata:",
      "  confidence: 0.7",
      "  expiresAt: 2026-10-01T00:00:00.000Z",
      "---",
      "正文",
    ].join("\n"),
  );
  assert.equal(parsed.confidence, 0.7);
  assert.equal(parsed.expiresAtMs, Date.parse("2026-10-01T00:00:00.000Z"));

  const invalid = readProjectMemoryMetadata(
    [
      "---",
      "metadata:",
      "  confidence: 3",
      "  expiresAt: 不是时间",
      "  invalidated: true",
      "---",
      "正文",
    ].join("\n"),
  );
  assert.equal(invalid.confidence, undefined, "越界置信度按没评过处理，不能当成高分或低分");
  assert.equal(invalid.expiresAtMs, undefined);
  assert.equal(invalid.invalidated, true);
});

test("frontmatter 写入：置信度/过期时间可写可清，正文一字不动", () => {
  const original = ["---", "metadata:", "  type: project", "---", "", "正文保持不变", ""].join(
    "\n",
  );
  const written = applyProjectMemoryLifecycle(original, {
    confidence: 0.8,
    expiresAt: "2026-12-31T00:00:00.000Z",
    invalidated: true,
  });

  const parsed = readProjectMemoryMetadata(written);
  assert.equal(parsed.confidence, 0.8);
  assert.equal(parsed.expiresAtMs, Date.parse("2026-12-31T00:00:00.000Z"));
  assert.equal(parsed.invalidated, true);
  assert.equal(parsed.type, "project", "既有字段不得被这次写入抹掉");
  assert.match(written, /正文保持不变/u, "正文必须原样保留");

  // null = 清掉字段（例如把已失效的条目标回可用）
  const cleared = applyProjectMemoryLifecycle(written, {
    confidence: null,
    expiresAt: null,
    invalidated: false,
  });
  const clearedMetadata = readProjectMemoryMetadata(cleared);
  assert.equal(clearedMetadata.confidence, undefined);
  assert.equal(clearedMetadata.expiresAtMs, undefined);
  assert.equal(clearedMetadata.invalidated, undefined);
  assert.equal(clearedMetadata.type, "project");
  assert.match(cleared, /正文保持不变/u);
});

test("frontmatter 写入：没有 frontmatter 时补最小块；空操作不改内容", () => {
  const bare = "只有正文";
  assert.equal(applyProjectMemoryLifecycle(bare, {}), bare, "没有任何要写的字段时不应改动");

  const created = applyProjectMemoryLifecycle(bare, { confidence: 0.5 });
  assert.match(created, /^---\nmetadata:\n {2}confidence: 0\.5\n---\n\n只有正文$/u);
  assert.equal(readProjectMemoryMetadata(created).confidence, 0.5);
});
