import {
  classifyEvolutionTarget,
  EVOLUTION_ASSET_KINDS,
  parseEvolutionProposal,
  type EvolutionAssetKind,
  type EvolutionProposal,
} from "./proposal.js";

/**
 * 候选产物生成（PRD-Quin-Work.md FR-18.E2）里**能确定的那一半**。
 *
 * 进化最容易失控的地方不是"想不出建议"，而是"想出一堆没人看得懂的建议"。
 * 所以生成分成两段，本文件负责第一段（确定性）：
 *
 * 1. **挑选**：从 E1 的信号里挑出"值得动手"的类别，带上稳定理由（阈值写死、可测）；
 * 2. **提问**：把挑选结果 + 现有资产清单拼成一段**结构化的生成请求**，
 *    让模型（辅助模型档位，成本可控）只做它擅长的事——写正文；
 * 3. **验货**：模型返回的内容必须能通过 `parseEvolutionProposal` 的全部校验，
 *    不合法的一条都不落盘，且**说明为什么被拒**（否则用户只会看到"没生成出来"）。
 *
 * 第二段（真正调模型）不在这里：它由 E8 的 Dynamic Workflow 承担，
 * 这样一次生成有 journal、可中断、可重跑，而不是藏在某个命令里的黑盒调用。
 */

/** 少于这个次数的模式不算"反复出现"——单次失败是噪音，不是规律。 */
export const EVOLUTION_SIGNAL_MIN_COUNT = 3;

export interface EvolutionSignalInput {
  turns: {
    total: number;
    failed: number;
    cancelled: number;
    retried: number;
    contextExceeded: number;
  };
  modelRequests: { total: number; errored: number; retried: number };
  tools: { total: number; errored: number; truncated: number };
  failurePatterns: readonly {
    errorType: string | null;
    errorCode: string | null;
    count: number;
    sampleTurnIds: readonly string[];
  }[];
  toolFailurePatterns: readonly {
    toolName: string;
    errorType: string | null;
    errorCode: string | null;
    count: number;
    sampleMessages: readonly string[];
  }[];
  permissionDenials: readonly { toolName: string; approvalStatus: string; count: number }[];
}

export type EvolutionSignalKind = "turn-failure" | "tool-failure" | "permission-denial";

export interface EvolutionCandidate {
  /** 稳定的候选标识：由信号种类 + 主体构成，便于与已有提案去重。 */
  id: string;
  kind: EvolutionSignalKind;
  /** 指向的资产种类（回答"这条信号该落到哪种资产上"）。 */
  suggestedAssetKind: EvolutionAssetKind;
  /** 一句话描述这条信号（给模型与用户看）。 */
  summary: string;
  count: number;
  evidence: readonly string[];
}

export interface SelectEvolutionCandidatesOptions {
  /** 少于这个次数不选（默认 3）。 */
  minCount?: number;
  /** 已经存在的提案 id（避免重复生成同一条）。 */
  existingProposalIds?: readonly string[];
  /** 最多挑几条。 */
  limit?: number;
}

const DEFAULT_LIMIT = 5;

/**
 * 挑选值得生成提案的信号。
 *
 * 三条规则（都可测）：
 * - **频次要够**：`count >= minCount`，单次失败不构成规律；
 * - **已经提过的不再提**：按稳定 id 去重，否则每跑一次就多一份同样的提案；
 * - **排序稳定**：按次数降序，同次数按 id，保证两次运行结果一致（可复现才好审）。
 */
export function selectEvolutionCandidates(
  signals: EvolutionSignalInput,
  options: SelectEvolutionCandidatesOptions = {},
): EvolutionCandidate[] {
  const minCount = options.minCount ?? EVOLUTION_SIGNAL_MIN_COUNT;
  const existing = new Set(options.existingProposalIds ?? []);
  const candidates: EvolutionCandidate[] = [];

  for (const pattern of signals.failurePatterns) {
    if (pattern.count < minCount) continue;
    const key = `${pattern.errorType ?? "unknown"}/${pattern.errorCode ?? "unknown"}`;
    const id = `turn-failure:${key}`;
    if (existing.has(id)) continue;
    candidates.push({
      count: pattern.count,
      evidence: pattern.sampleTurnIds,
      id,
      kind: "turn-failure",
      suggestedAssetKind: "agents-rule",
      summary: `回合失败反复出现：${key}（${pattern.count} 次）`,
    });
  }

  for (const pattern of signals.toolFailurePatterns) {
    if (pattern.count < minCount) continue;
    const key = `${pattern.toolName}/${pattern.errorCode ?? pattern.errorType ?? "unknown"}`;
    const id = `tool-failure:${key}`;
    if (existing.has(id)) continue;
    candidates.push({
      count: pattern.count,
      evidence: pattern.sampleMessages.filter((message) => message.trim().length > 0),
      id,
      kind: "tool-failure",
      suggestedAssetKind: "skill",
      summary: `工具反复失败：${key}（${pattern.count} 次）`,
    });
  }

  for (const denial of signals.permissionDenials) {
    if (denial.count < minCount) continue;
    const id = `permission-denial:${denial.toolName}/${denial.approvalStatus}`;
    if (existing.has(id)) continue;
    candidates.push({
      count: denial.count,
      evidence: [],
      id,
      kind: "permission-denial",
      suggestedAssetKind: "agents-rule",
      summary: `权限反复被拒：${denial.toolName} / ${denial.approvalStatus}（${denial.count} 次）`,
    });
  }

  return candidates
    .sort((left, right) => right.count - left.count || left.id.localeCompare(right.id, "en"))
    .slice(0, options.limit ?? DEFAULT_LIMIT);
}

export interface BuildEvolutionPromptInput {
  candidates: readonly EvolutionCandidate[];
  /** 现有资产的相对路径清单（模型改已有文件时必须沿用原路径）。 */
  existingAssetPaths: readonly string[];
  /** 目标工作区的名字（提示文案里用，便于模型判断领域）。 */
  workspaceLabel?: string;
}

export interface EvolutionPrompt {
  /** 直接可喂给模型的完整提示词。 */
  prompt: string;
  /** 期望的 JSON 形状（提示词与解析器共用同一份描述）。 */
  schema: Record<string, unknown>;
}

export function buildEvolutionPrompt(input: BuildEvolutionPromptInput): EvolutionPrompt {
  const schema = {
    proposals: [
      {
        after: "string（目标文件的完整新内容）",
        evidence: ["string（引用上面给出的样本）"],
        id: "string（稳定 id，建议 <signalKind>:<主体>）",
        kind: EVOLUTION_ASSET_KINDS.join(" | "),
        rationale: "string（说明这条信号为什么值得改资产）",
        risk: "low | medium | high",
        summary: "string（一句话说清改什么）",
        targetPath: "string（相对工作区根的路径，见允许清单）",
      },
    ],
  };

  const lines = [
    "你是 Quin Work 的进化候选生成器。根据下面这些**真实信号**，产出对声明式资产的改进提案。",
    "",
    "硬约束（违反的提案会被程序直接拒绝，不会进入审批）：",
    `- 只允许改这些路径：AGENTS.md、skills/**、.agents/skills/**、agents/**、workflows/**、prompts/** 下的 ${".md"} 文件；`,
    "- 绝不改程序代码与配置（.ts/.js/.json 等一律拒绝）；",
    "- 每条提案必须给 `after`（目标文件的完整内容，不是 diff）与 `rationale`；",
    "- 只针对下面列出的信号，不要发明新的问题。",
    "",
    input.workspaceLabel ? `工作区：${input.workspaceLabel}` : undefined,
    "",
    "信号：",
    ...input.candidates.map(
      (candidate) =>
        `- [${candidate.id}] ${candidate.summary}；建议落到 ${candidate.suggestedAssetKind}` +
        (candidate.evidence.length > 0 ? `；样本：${candidate.evidence.join(" | ")}` : ""),
    ),
    "",
    input.existingAssetPaths.length > 0
      ? `现有资产（要修改时沿用原路径）：\n${input.existingAssetPaths.map((path) => `- ${path}`).join("\n")}`
      : "现有资产：（无，可以新建）",
    "",
    "只输出 JSON，形状如下：",
    JSON.stringify(schema, null, 2),
  ];

  return {
    prompt: lines.filter((line) => line !== undefined).join("\n"),
    schema,
  };
}

export interface ParseProposalResponseResult {
  proposals: EvolutionProposal[];
  /** 被拒的条目与原因（一条都不静默丢弃）。 */
  rejected: Array<{ reason: string; raw: unknown }>;
}

/**
 * 验货：模型返回的内容必须先通过全部校验才允许落盘。
 *
 * 容错只做一层：剥掉 ```json 围栏。其余（缺字段、越界路径、kind 不匹配）
 * 一律进 `rejected` 并带上原因——静默丢弃会让用户以为"模型什么都没生成"。
 */
export function parseEvolutionProposalsResponse(raw: string): ParseProposalResponseResult {
  const rejected: Array<{ reason: string; raw: unknown }> = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFence(raw));
  } catch (error) {
    return {
      proposals: [],
      rejected: [
        {
          raw,
          reason: `响应不是合法 JSON：${error instanceof Error ? error.message : String(error)}`,
        },
      ],
    };
  }

  const list = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && Array.isArray(parsed.proposals)
      ? parsed.proposals
      : null;
  if (!list) {
    return { proposals: [], rejected: [{ raw: parsed, reason: "响应里没有 proposals 数组" }] };
  }

  const proposals: EvolutionProposal[] = [];
  for (const item of list) {
    try {
      proposals.push(parseEvolutionProposal(item));
    } catch (error) {
      rejected.push({
        raw: item,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { proposals, rejected };
}

/** 只剥一层围栏：模型常见的 ```json … ``` 包裹。 */
export function stripCodeFence(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("```")) return trimmed;
  const withoutOpening = trimmed.replace(/^```[a-zA-Z]*\s*/u, "");
  const closingIndex = withoutOpening.lastIndexOf("```");
  return (closingIndex >= 0 ? withoutOpening.slice(0, closingIndex) : withoutOpening).trim();
}

/** 候选 id 与提案 id 的对应关系：生成器应当沿用候选 id，便于下一轮去重。 */
export function candidateIdForProposal(proposal: EvolutionProposal): string | undefined {
  const classification = classifyEvolutionTarget(proposal.targetPath);
  return classification.allowed ? proposal.id : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
