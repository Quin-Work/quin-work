import assert from "node:assert/strict";
import test from "node:test";
import {
  MIN_IMPACT_SAMPLE,
  compareEvolutionImpact,
  evaluateRollbackSuggestion,
  type EvolutionImpactSignals,
} from "../src/evolution/index.js";

/**
 * 效果度量（PRD-Luan-Work.md FR-18.E10）。
 *
 * 这一层最容易犯的错是"凭两三个回合就下结论"，所以断言围绕两条：
 * **样本不足一律 insufficient**、**只有多数指标变差才建议回滚**（建议，不是自动回滚）。
 */

function signals(overrides: {
  turns?: Partial<EvolutionImpactSignals["turns"]>;
  modelErrored?: number;
  toolErrored?: number;
  denials?: number;
}): EvolutionImpactSignals {
  return {
    modelRequests: { errored: overrides.modelErrored ?? 0 },
    permissionDenials: overrides.denials === undefined ? [] : [{ count: overrides.denials }],
    tools: { errored: overrides.toolErrored ?? 0 },
    turns: { failed: 0, retried: 0, total: 10, ...overrides.turns },
  };
}

test("样本不足：一律判 insufficient，并说清前后合计有多少回合", () => {
  const comparison = compareEvolutionImpact({
    after: signals({ turns: { total: 1 } }),
    before: signals({ turns: { total: 1 } }),
  });

  assert.equal(comparison.verdict, "insufficient");
  assert.match(comparison.reason, new RegExp(String(MIN_IMPACT_SAMPLE), "u"));
});

test("多数指标变差：判 worsened，逐条列出 before→after", () => {
  const comparison = compareEvolutionImpact({
    after: signals({
      denials: 3,
      modelErrored: 4,
      toolErrored: 5,
      turns: { failed: 6, retried: 4 },
    }),
    before: signals({
      denials: 1,
      modelErrored: 1,
      toolErrored: 1,
      turns: { failed: 2, retried: 1 },
    }),
  });

  assert.equal(comparison.verdict, "worsened");
  assert.match(comparison.reason, /turns\.failed 2→6/u);
  assert.match(comparison.reason, /多数可比指标变差/u);
});

test("指标变好且无变差：判 improved", () => {
  const comparison = compareEvolutionImpact({
    after: signals({
      denials: 0,
      modelErrored: 0,
      toolErrored: 0,
      turns: { failed: 0, retried: 0 },
    }),
    before: signals({
      denials: 2,
      modelErrored: 3,
      toolErrored: 4,
      turns: { failed: 5, retried: 3 },
    }),
  });

  assert.equal(comparison.verdict, "improved");
});

test("只有失败数有活动且变差：跳过全零指标后仍判 worsened", () => {
  const comparison = compareEvolutionImpact({
    after: signals({ turns: { failed: 3, retried: 0 } }),
    before: signals({ turns: { failed: 1, retried: 0 } }),
  });

  assert.equal(comparison.verdict, "worsened", "全零指标不该稀释唯一有数据的变差");
  assert.match(comparison.reason, /多数可比指标变差/u);
});

test("指标全为零：判 insufficient（没有可比的量）", () => {
  const comparison = compareEvolutionImpact({
    after: signals({ turns: { failed: 0, retried: 0 } }),
    before: signals({ turns: { failed: 0, retried: 0 } }),
  });

  assert.equal(comparison.verdict, "insufficient");
  assert.match(comparison.reason, /没有可比的量/u);
});

test("有变好也有变差：判 unchanged（单点变化不足以定论）", () => {
  const comparison = compareEvolutionImpact({
    after: signals({
      denials: 0,
      modelErrored: 5,
      toolErrored: 1,
      turns: { failed: 2, retried: 1 },
    }),
    before: signals({
      denials: 2,
      modelErrored: 1,
      toolErrored: 1,
      turns: { failed: 2, retried: 1 },
    }),
  });

  assert.equal(comparison.verdict, "unchanged");
});

test("回滚建议：只有 worsened 才建议，并且措辞是「建议」", () => {
  const worsened = compareEvolutionImpact({
    after: signals({ modelErrored: 9, toolErrored: 9, turns: { failed: 9, retried: 9 } }),
    before: signals({ modelErrored: 1, toolErrored: 1, turns: { failed: 1, retried: 1 } }),
  });
  const suggestion = evaluateRollbackSuggestion(worsened);
  assert.equal(suggestion.suggestRollback, true);
  assert.match(suggestion.reason, /建议回滚/u);

  const improved = compareEvolutionImpact({
    after: signals({ modelErrored: 0, toolErrored: 0, turns: { failed: 0, retried: 0 } }),
    before: signals({ modelErrored: 3, toolErrored: 3, turns: { failed: 3, retried: 3 } }),
  });
  assert.equal(evaluateRollbackSuggestion(improved).suggestRollback, false);

  const insufficient = compareEvolutionImpact({
    after: signals({ turns: { total: 1 } }),
    before: signals({ turns: { total: 1 } }),
  });
  assert.match(evaluateRollbackSuggestion(insufficient).reason, /证据不足/u);
});
