import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  DEFAULT_EVOLUTION_AUTO_APPLY_POLICY,
  evaluateAutoApply,
  readEvolutionAutoApplyPolicy,
  writeEvolutionAutoApplyPolicy,
  type EvolutionAutoApplyPolicy,
  type EvolutionProposal,
  type ReplayResult,
} from "../src/evolution/index.js";

/**
 * 自动应用策略（PRD-Luan-Work.md FR-18.E4 的"可选开启"，N3 默认人工审批）。
 *
 * 这一层是"人能管住自动进化"的地方，所以断言全部围绕**拒绝**：
 * 默认关、种类/风险/回放判定三条闸门任一不满足就不放行，且每一条都要给出可展示的原因。
 * 唯一被允许自动放行的组合是"用户显式开启 + 低风险 + 回放没劣化"。
 */

const FIXED_NOW = () => new Date("2026-06-07T08:09:10.000Z");

function policy(overrides: Partial<EvolutionAutoApplyPolicy> = {}): EvolutionAutoApplyPolicy {
  return { ...DEFAULT_EVOLUTION_AUTO_APPLY_POLICY, enabled: true, ...overrides };
}

function proposal(overrides: Partial<EvolutionProposal> = {}): EvolutionProposal {
  return {
    after: "# AGENTS.md\n",
    evidence: [],
    id: "prop-1",
    kind: "agents-rule",
    rationale: "测试",
    risk: "low",
    summary: "追加一条规则",
    targetPath: "AGENTS.md",
    ...overrides,
  } as EvolutionProposal;
}

function replay(verdict: ReplayResult["verdict"]): ReplayResult {
  return {
    checks: [],
    proposalId: "prop-1",
    recordedAt: FIXED_NOW().toISOString(),
    runner: "static-asset-loadability",
    targetPath: "AGENTS.md",
    verdict,
  };
}

test("默认策略是关闭的（N3 默认人工审批）", () => {
  assert.equal(DEFAULT_EVOLUTION_AUTO_APPLY_POLICY.enabled, false);

  const decision = evaluateAutoApply({
    policy: DEFAULT_EVOLUTION_AUTO_APPLY_POLICY,
    proposal: proposal(),
    replay: replay("unchanged"),
  });
  assert.equal(decision.apply, false);
  assert.match(decision.reason, /未开启/u);
});

test("开启后：低风险 + 回放 unchanged/improved 才放行", () => {
  assert.equal(
    evaluateAutoApply({ policy: policy(), proposal: proposal(), replay: replay("unchanged") })
      .apply,
    true,
  );
  assert.equal(
    evaluateAutoApply({ policy: policy(), proposal: proposal(), replay: replay("improved") }).apply,
    true,
  );
});

test("三条闸门各自都能拒绝，并给出可展示的原因", () => {
  const medium = evaluateAutoApply({
    policy: policy(),
    proposal: proposal({ risk: "medium" }),
    replay: replay("unchanged"),
  });
  assert.equal(medium.apply, false);
  assert.match(medium.reason, /medium/u);

  const kindDenied = evaluateAutoApply({
    policy: policy({ allowedKinds: ["skill"] }),
    proposal: proposal({ kind: "agents-rule" }),
    replay: replay("unchanged"),
  });
  assert.equal(kindDenied.apply, false);
  assert.match(kindDenied.reason, /agents-rule/u);

  const degraded = evaluateAutoApply({
    policy: policy(),
    proposal: proposal(),
    replay: replay("degraded"),
  });
  assert.equal(degraded.apply, false);
  assert.match(degraded.reason, /degraded/u);

  const inconclusive = evaluateAutoApply({
    policy: policy(),
    proposal: proposal(),
    replay: replay("inconclusive"),
  });
  assert.equal(inconclusive.apply, false, "不确定不算通过");

  const noEvidence = evaluateAutoApply({
    policy: policy(),
    proposal: proposal(),
    replay: undefined,
  });
  assert.equal(noEvidence.apply, false);
  assert.match(noEvidence.reason, /没有回放证据/u);
});

test("命中时原因里写清命中了哪三条（审批链要能复述）", () => {
  const decision = evaluateAutoApply({
    policy: policy(),
    proposal: proposal(),
    replay: replay("unchanged"),
  });

  assert.match(decision.reason, /agents-rule/u);
  assert.match(decision.reason, /low/u);
  assert.match(decision.reason, /unchanged/u);
});

test("策略落盘与读回：坏文件回到默认关闭，绝不意外打开自动应用", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "luan-evolution-policy-"));
  try {
    assert.equal((await readEvolutionAutoApplyPolicy(rootDir)).enabled, false, "没有文件时是关的");

    await writeEvolutionAutoApplyPolicy({
      policy: policy({ allowedRisks: ["low", "medium"] }),
      rootDir,
    });
    const readBack = await readEvolutionAutoApplyPolicy(rootDir);
    assert.equal(readBack.enabled, true);
    assert.deepEqual(readBack.allowedRisks, ["low", "medium"]);

    const { writeFile } = await import("node:fs/promises");
    const { resolveEvolutionPolicyPath } = await import("../src/evolution/index.js");
    await writeFile(resolveEvolutionPolicyPath(rootDir), "{ not json", "utf-8");
    assert.equal(
      (await readEvolutionAutoApplyPolicy(rootDir)).enabled,
      false,
      "解析失败必须回到关闭",
    );
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
});
