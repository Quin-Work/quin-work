import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEvolutionPrompt,
  parseEvolutionProposalsResponse,
  selectEvolutionCandidates,
  stripCodeFence,
  type EvolutionSignalInput,
} from "../src/evolution/index.js";

/**
 * 候选生成的**确定性那一半**（PRD-Luan-Work.md FR-18.E2）。
 *
 * 进化最危险的不是"想不出建议"，而是"想出一堆没人看得懂的建议"，或者"每跑一次多一份重复提案"。
 * 所以这里守三条：频次门槛、按稳定 id 去重、验货不放过越界内容。
 */

function signals(overrides: Partial<EvolutionSignalInput> = {}): EvolutionSignalInput {
  return {
    failurePatterns: [],
    modelRequests: { errored: 0, retried: 0, total: 0 },
    permissionDenials: [],
    toolFailurePatterns: [],
    tools: { errored: 0, total: 0, truncated: 0 },
    turns: { cancelled: 0, contextExceeded: 0, failed: 0, retried: 0, total: 0 },
    ...overrides,
  };
}

test("频次门槛：少于三次的信号不构成规律，不生成候选", () => {
  const candidates = selectEvolutionCandidates(
    signals({
      failurePatterns: [
        { count: 2, errorCode: "flaky", errorType: "network", sampleTurnIds: ["t1", "t2"] },
      ],
      toolFailurePatterns: [
        { count: 2, errorCode: "timeout", errorType: null, sampleMessages: [], toolName: "bash" },
      ],
      permissionDenials: [{ approvalStatus: "denied", count: 2, toolName: "bash" }],
    }),
  );

  assert.deepEqual(candidates, []);
});

test("排序稳定且次数优先：同次数的按 id 排，两次运行结果一致", () => {
  const input = signals({
    failurePatterns: [
      { count: 5, errorCode: "rate_limit", errorType: "provider", sampleTurnIds: ["t1"] },
      { count: 5, errorCode: "context_length", errorType: "limit", sampleTurnIds: ["t2"] },
      { count: 9, errorCode: "timeout", errorType: "network", sampleTurnIds: ["t3"] },
    ],
  });

  const first = selectEvolutionCandidates(input).map((candidate) => candidate.id);
  const second = selectEvolutionCandidates(input).map((candidate) => candidate.id);

  assert.deepEqual(first, second, "两次运行必须得到同一顺序");
  assert.equal(first[0], "turn-failure:network/timeout", "次数最多的排最前");
  assert.deepEqual(first.slice(1), [
    "turn-failure:limit/context_length",
    "turn-failure:provider/rate_limit",
  ]);
});

test("去重：已经提过的候选不再生成，避免每跑一次多一份同样提案", () => {
  const candidates = selectEvolutionCandidates(
    signals({
      toolFailurePatterns: [
        {
          count: 4,
          errorCode: "permission_denied",
          errorType: null,
          sampleMessages: ["用户拒绝执行 rm -rf /"],
          toolName: "bash",
        },
      ],
    }),
    { existingProposalIds: ["tool-failure:bash/permission_denied"] },
  );

  assert.deepEqual(candidates, []);
});

test("候选带出建议资产种类与样本：模型据此决定写到哪种资产上", () => {
  const candidates = selectEvolutionCandidates(
    signals({
      permissionDenials: [{ approvalStatus: "denied", count: 3, toolName: "bash" }],
      toolFailurePatterns: [
        {
          count: 4,
          errorCode: "timeout",
          errorType: null,
          sampleMessages: ["命令超时", ""],
          toolName: "bash",
        },
      ],
    }),
  );

  const toolFailure = candidates.find((candidate) => candidate.kind === "tool-failure");
  assert.equal(toolFailure?.suggestedAssetKind, "skill");
  assert.deepEqual(toolFailure?.evidence, ["命令超时"], "空样本不该混进依据里");

  const denial = candidates.find((candidate) => candidate.kind === "permission-denial");
  assert.equal(denial?.suggestedAssetKind, "agents-rule");
  assert.match(denial?.summary ?? "", /bash/u);
});

test("提示词：带上硬约束、候选与现有资产清单，并给出 JSON 形状", () => {
  const { prompt, schema } = buildEvolutionPrompt({
    candidates: selectEvolutionCandidates(
      signals({
        failurePatterns: [
          { count: 3, errorCode: "rate_limit", errorType: "provider", sampleTurnIds: ["t9"] },
        ],
      }),
    ),
    existingAssetPaths: ["AGENTS.md", "skills/release/SKILL.md"],
    workspaceLabel: "demo",
  });

  assert.match(prompt, /绝不改程序代码与配置/u);
  assert.match(prompt, /turn-failure:provider\/rate_limit/u);
  assert.match(prompt, /样本：t9/u);
  assert.match(prompt, /- AGENTS\.md/u);
  assert.match(prompt, /工作区：demo/u);
  assert.equal(Array.isArray((schema as { proposals: unknown[] }).proposals), true);
});

test("验货：合法提案通过，越界/缺字段的进 rejected 并带原因", () => {
  const response = JSON.stringify({
    proposals: [
      {
        after: "# AGENTS.md\n\n- 提交前先跑测试。\n",
        evidence: ["t9"],
        id: "turn-failure:provider/rate_limit",
        kind: "agents-rule",
        rationale: "provider/rate_limit 反复出现",
        risk: "low",
        summary: "追加一条限流重试说明",
        targetPath: "AGENTS.md",
      },
      {
        after: "x",
        evidence: [],
        id: "evil",
        kind: "agents-rule",
        rationale: "改写源码",
        risk: "low",
        summary: "改源码",
        targetPath: "src/index.ts",
      },
      { id: "missing-fields" },
    ],
  });

  const { proposals, rejected } = parseEvolutionProposalsResponse(response);

  assert.deepEqual(
    proposals.map((proposal) => proposal.id),
    ["turn-failure:provider/rate_limit"],
  );
  assert.equal(rejected.length, 2, "不合法的两条都要留下原因");
  assert.match(rejected[0]?.reason ?? "", /只允许 \.md/u);
  assert.match(rejected[1]?.reason ?? "", /kind 无效|提案字段/u);
});

test("验货：围栏包着的 JSON 能解析；完全不是 JSON 时给出明确原因", () => {
  const fenced = ["```json", JSON.stringify({ proposals: [] }), "```"].join("\n");
  assert.equal(stripCodeFence(fenced), JSON.stringify({ proposals: [] }));
  assert.deepEqual(parseEvolutionProposalsResponse(fenced), { proposals: [], rejected: [] });

  const broken = parseEvolutionProposalsResponse("抱歉，我不能帮你做这个。");
  assert.equal(broken.proposals.length, 0);
  assert.match(broken.rejected[0]?.reason ?? "", /不是合法 JSON|没有 proposals/u);
});

test("验货：只接受数组形状或 proposals 数组，其它形状一律拒绝", () => {
  const wrongShape = parseEvolutionProposalsResponse(JSON.stringify({ items: [] }));
  assert.equal(wrongShape.proposals.length, 0);
  assert.match(wrongShape.rejected[0]?.reason ?? "", /proposals 数组/u);

  const bareArray = parseEvolutionProposalsResponse(
    JSON.stringify([
      {
        after: "# 新技能\n",
        evidence: [],
        id: "prop-skill",
        kind: "skill",
        rationale: "工具超时反复出现",
        risk: "low",
        summary: "加一条超时自检",
        targetPath: "skills/timeout/SKILL.md",
      },
    ]),
  );
  assert.equal(bareArray.proposals.length, 1);
});
