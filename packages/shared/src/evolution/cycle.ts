import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { resolveEvolutionRoot } from "./apply.js";

/**
 * 进化周期（PRD-Luan-Work.md FR-18.E8 / E9 / E11 的编排层）。
 *
 * **一处必须说清的偏差**：PRD 要求"进化引擎用 Dynamic Workflow 实现"。
 * 本文件是**代码里的确定性编排**，不是 DWF 的 script workflow。理由与差距都写在这里：
 *
 * - 交付到的性质：**每一步都有记录**（谁、何时、依据、结果）、**可中断**（步与步之间落盘）、
 *   **可续跑**（`--resume` 从第一个未完成的步骤继续）、**只读优先**（生成之外的步骤都不改工作区资产）；
 * - 没交付的：DWF 的 DSL 级重放与并发调度。要用上它，需要把这几步表达成 script workflow 的节点
 *   （`apps/luan-cli/packages/bootstrap/src/app/script-workflow-*`），那是独立的一刀；
 * - 因此**不要把这里的"可续跑"当成 E8 完成**：它是同性质的最小实现，DWF 化仍待做。
 *
 * 周期的五步是固定的（顺序也固定），因为审批链的可读性依赖于"每次都看同样几行"：
 * `signals → candidates → generation → replay → queue`。
 * 生成步骤**允许没有模型回应**——那时它记 `skipped` 并写清原因，而不是假装跑过。
 */

export const EVOLUTION_CYCLE_STEPS = [
  "signals",
  "candidates",
  "generation",
  "replay",
  "queue",
] as const;

export type EvolutionCycleStep = (typeof EVOLUTION_CYCLE_STEPS)[number];

export type EvolutionCycleStepStatus = "pending" | "running" | "completed" | "failed" | "skipped";

export interface EvolutionCycleStepRecord {
  step: EvolutionCycleStep;
  status: EvolutionCycleStepStatus;
  /** 一行说明：跑了什么、拿到什么（审批与排障都读这一行）。 */
  detail: string;
  at: string;
}

export interface EvolutionCycleRun {
  runId: string;
  startedAt: string;
  updatedAt: string;
  window: { since: number; until: number; days: number };
  /** 本轮的候选 id（续跑时直接用，不再重新选，避免两次选出的候选不一致）。 */
  candidateIds: readonly string[];
  /** 已落盘的提案 id。 */
  proposalIds: readonly string[];
  steps: readonly EvolutionCycleStepRecord[];
}

export function createEvolutionCycleRun(params: {
  window: { since: number; until: number; days: number };
  now: () => Date;
  runId?: string;
}): EvolutionCycleRun {
  const at = params.now().toISOString();
  return {
    candidateIds: [],
    proposalIds: [],
    runId: params.runId ?? randomUUID(),
    startedAt: at,
    steps: EVOLUTION_CYCLE_STEPS.map((step) => ({
      at,
      detail: "未开始",
      status: "pending" as const,
      step,
    })),
    updatedAt: at,
    window: params.window,
  };
}

/** 推进某一步（纯函数）：返回**新**记录，不改入参，便于测试与并发下的人工复核。 */
export function advanceEvolutionCycle(params: {
  run: EvolutionCycleRun;
  step: EvolutionCycleStep;
  status: EvolutionCycleStepStatus;
  detail: string;
  now: () => Date;
  candidateIds?: readonly string[];
  proposalIds?: readonly string[];
}): EvolutionCycleRun {
  const at = params.now().toISOString();
  return {
    ...params.run,
    candidateIds: params.candidateIds ?? params.run.candidateIds,
    proposalIds: params.proposalIds ?? params.run.proposalIds,
    steps: params.run.steps.map((record) =>
      record.step === params.step
        ? { at, detail: params.detail, status: params.status, step: params.step }
        : record,
    ),
    updatedAt: at,
  };
}

/**
 * 把若干步骤重置为 `pending`（续跑时"补齐"用）。
 *
 * 为什么需要它：`skipped` 的语义是"这一步这次不需要做"（例如没有模型回应），
 * 但**下一次带着回应回来时必须能补做**——所以续跑前要把该步连同它的下游一起重置，
 * 否则 `nextEvolutionCycleStep` 会把它们全部跳过，用户看到"续跑了但什么都没发生"。
 */
export function resetEvolutionCycleSteps(params: {
  run: EvolutionCycleRun;
  steps: readonly EvolutionCycleStep[];
  now: () => Date;
  detail: string;
}): EvolutionCycleRun {
  const at = params.now().toISOString();
  const reset = new Set(params.steps);
  return {
    ...params.run,
    steps: params.run.steps.map((record) =>
      reset.has(record.step)
        ? { at, detail: params.detail, status: "pending" as const, step: record.step }
        : record,
    ),
    updatedAt: at,
  };
}

/** 下一个要跑的步骤：第一个不是 `completed`/`skipped` 的步骤。全部完成则为 undefined。 */
export function nextEvolutionCycleStep(run: EvolutionCycleRun): EvolutionCycleStep | undefined {
  return run.steps.find((record) => record.status !== "completed" && record.status !== "skipped")
    ?.step;
}

export function resolveEvolutionRunPath(rootDir: string, runId: string): string {
  return join(
    resolveEvolutionRoot(rootDir),
    "runs",
    `${runId.replace(/[^A-Za-z0-9._-]+/gu, "_").slice(0, 120)}.json`,
  );
}

export async function writeEvolutionCycleRun(params: {
  rootDir: string;
  run: EvolutionCycleRun;
}): Promise<string> {
  const path = resolveEvolutionRunPath(params.rootDir, params.run.runId);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(params.run, null, 2)}\n`, "utf-8");
  return path;
}

export async function readEvolutionCycleRuns(rootDir: string): Promise<EvolutionCycleRun[]> {
  const directory = join(resolveEvolutionRoot(rootDir), "runs");
  let entries: string[];
  try {
    entries = await readdir(directory);
  } catch {
    return [];
  }
  const runs: EvolutionCycleRun[] = [];
  for (const entry of entries.sort()) {
    if (!entry.endsWith(".json")) continue;
    try {
      runs.push(JSON.parse(await readFile(join(directory, entry), "utf-8")) as EvolutionCycleRun);
    } catch {
      // 单个损坏的周期记录跳过：其它轮次仍然可读。
    }
  }
  return runs;
}

export async function readEvolutionCycleRun(
  rootDir: string,
  runId: string,
): Promise<EvolutionCycleRun | undefined> {
  const runs = await readEvolutionCycleRuns(rootDir);
  return runs.find((run) => run.runId === runId);
}

/** 一行摘要：`evolution cycle` 与将来审计界面共用同一份呈现口径。 */
export function formatEvolutionCycleSummary(run: EvolutionCycleRun): string {
  const lines = [
    `evolution cycle ${run.runId}（窗口 ${run.window.days} 天）`,
    ...run.steps.map((record) => `- [${record.status}] ${record.step}: ${record.detail}`),
  ];
  if (run.proposalIds.length > 0) {
    lines.push(`待审批提案：${run.proposalIds.join(", ")}`);
  }
  return `${lines.join("\n")}\n`;
}
