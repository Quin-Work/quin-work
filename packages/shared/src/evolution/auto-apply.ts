import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { resolveEvolutionRoot } from "./apply.js";
import {
  EVOLUTION_ASSET_KINDS,
  type EvolutionAssetKind,
  type EvolutionProposal,
} from "./proposal.js";
import type { ReplayResult, ReplayVerdict } from "./replay.js";

/**
 * 自动应用策略（PRD-Luan-Work.md FR-18.E4 的"可选开启"，N3：**默认人工审批**）。
 *
 * 判定只有一条原则：**自动应用是用户显式打开的、且只在证据充分时放行**。
 * 因此这里的默认值必须是"关"，并且即使打开，也只放行"低风险 + 回放判定为没变差/变好"的提案。
 *
 * 为什么把判定做成纯函数并单独存策略：审批链要能回答"这条为什么被自动应用了"——
 * 答案必须是可复述的规则（种类/风险/回放判定三条），而不是"程序觉得可以"。
 */

export const EVOLUTION_RISKS = ["low", "medium", "high"] as const;
export type EvolutionRisk = (typeof EVOLUTION_RISKS)[number];

export interface EvolutionAutoApplyPolicy {
  enabled: boolean;
  /** 允许自动应用的资产种类；空数组表示都不允许（比"全允许"更安全的默认）。 */
  allowedKinds: readonly EvolutionAssetKind[];
  /** 允许自动应用的风险等级。 */
  allowedRisks: readonly EvolutionRisk[];
  /** 允许自动应用的回放判定。 */
  allowedReplayVerdicts: readonly ReplayVerdict[];
}

/** N3：默认关闭；一旦打开，只放行低风险且回放没劣化的提案。 */
export const DEFAULT_EVOLUTION_AUTO_APPLY_POLICY: EvolutionAutoApplyPolicy = {
  allowedKinds: [...EVOLUTION_ASSET_KINDS],
  allowedReplayVerdicts: ["improved", "unchanged"],
  allowedRisks: ["low"],
  enabled: false,
};

export function resolveEvolutionPolicyPath(rootDir: string): string {
  return join(resolveEvolutionRoot(rootDir), "policy.json");
}

export async function readEvolutionAutoApplyPolicy(
  rootDir: string,
): Promise<EvolutionAutoApplyPolicy> {
  try {
    const raw = JSON.parse(await readFile(resolveEvolutionPolicyPath(rootDir), "utf-8")) as unknown;
    return normalizePolicy(raw);
  } catch {
    // 文件不存在或坏掉时回到默认（关闭）：策略解析失败绝不能让自动应用意外打开。
    return { ...DEFAULT_EVOLUTION_AUTO_APPLY_POLICY };
  }
}

export async function writeEvolutionAutoApplyPolicy(params: {
  rootDir: string;
  policy: EvolutionAutoApplyPolicy;
}): Promise<string> {
  const path = resolveEvolutionPolicyPath(params.rootDir);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(params.policy, null, 2)}\n`, "utf-8");
  return path;
}

export interface EvolutionAutoApplyDecision {
  apply: boolean;
  reason: string;
}

/**
 * 三条闸门：策略开关 → 种类/风险 → 回放判定。
 *
 * 任一条不满足都返回**可展示的原因**（写进日志与界面），
 * 这样"这条为什么没被自动应用"不需要看代码才能回答。
 */
export function evaluateAutoApply(params: {
  proposal: Pick<EvolutionProposal, "kind" | "risk" | "id">;
  replay: ReplayResult | undefined;
  policy: EvolutionAutoApplyPolicy;
}): EvolutionAutoApplyDecision {
  const { policy, proposal, replay } = params;
  if (!policy.enabled) {
    return { apply: false, reason: "自动应用未开启（默认人工审批）" };
  }
  if (!policy.allowedKinds.includes(proposal.kind)) {
    return { apply: false, reason: `策略不允许自动应用 ${proposal.kind} 类资产` };
  }
  if (!policy.allowedRisks.includes(proposal.risk)) {
    return { apply: false, reason: `策略不允许自动应用 ${proposal.risk} 风险` };
  }
  if (!replay) {
    return { apply: false, reason: "没有回放证据" };
  }
  if (!policy.allowedReplayVerdicts.includes(replay.verdict)) {
    return {
      apply: false,
      reason: `回放判定为 ${replay.verdict}，策略只放行 ${policy.allowedReplayVerdicts.join("/")}`,
    };
  }
  return {
    apply: true,
    reason: `命中策略：${proposal.kind} / ${proposal.risk} / 回放 ${replay.verdict}`,
  };
}

function normalizePolicy(raw: unknown): EvolutionAutoApplyPolicy {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_EVOLUTION_AUTO_APPLY_POLICY };
  }
  const record = raw as Record<string, unknown>;
  const enabled = record.enabled === true;
  const allowedKinds = readEnumList(record.allowedKinds, EVOLUTION_ASSET_KINDS);
  const allowedRisks = readEnumList(record.allowedRisks, EVOLUTION_RISKS);
  const allowedReplayVerdicts = readEnumList(record.allowedReplayVerdicts, [
    "improved",
    "unchanged",
    "degraded",
    "inconclusive",
  ] as const);
  return {
    allowedKinds: allowedKinds ?? [...DEFAULT_EVOLUTION_AUTO_APPLY_POLICY.allowedKinds],
    allowedReplayVerdicts: allowedReplayVerdicts ?? [
      ...DEFAULT_EVOLUTION_AUTO_APPLY_POLICY.allowedReplayVerdicts,
    ],
    allowedRisks: allowedRisks ?? [...DEFAULT_EVOLUTION_AUTO_APPLY_POLICY.allowedRisks],
    enabled,
  };
}

function readEnumList<T extends string>(
  value: unknown,
  allowed: readonly T[],
): readonly T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const filtered = value.filter((item): item is T => allowed.includes(item as T));
  return filtered.length > 0 ? filtered : undefined;
}
