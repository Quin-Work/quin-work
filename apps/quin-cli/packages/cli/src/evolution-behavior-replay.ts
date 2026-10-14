import { readFile } from "node:fs/promises";
import type { GlobalOptions } from "@quin/shared-types";
import {
  compareBehaviorReplay,
  type BehaviorReplaySample,
  type ReplayCheck,
  type ReplayVerdict,
} from "@quin/shared/evolution";
import { capturePromptText } from "./evolution-agent-bridge.js";
import type { EvolutionCommandDependencies } from "./evolution-command.js";

/**
 * 行为回放的 runner（PRD-Quin-Work.md FR-18.E3 的模型驱动部分）。
 *
 * 做三件事，顺序固定：
 * 1. **读提示词清单**（`--prompts <file>`：JSON 数组，或每行一条的文本）；
 * 2. 对每条提示词，在**基线目录**与**沙箱目录**各跑一次 Agent（工作目录不同 = 资产不同），
 *    拿到两份输出；
 * 3. 交给纯函数 `compareBehaviorReplay` 判定——比较逻辑不在本文件里，
 *    这样"什么算退化"有单测、可复述，而不是散在 IO 代码里。
 *
 * 为什么用 `--prompts` 而不是直接读 `prompt-trajectory` 的产物：那个 JSONL 是**排查用的调试产物**
 * （provider 请求/响应体），解析它等于把回放绑在调试格式上；先要一份稳定的提示词清单，
 * 从轨迹里抽取提示词是可以后加的独立小步。
 */

export async function readBehaviorPrompts(filePath: string): Promise<string[]> {
  const raw = await readFile(filePath, "utf-8");
  const trimmed = raw.trim();
  if (trimmed.length === 0) return [];
  if (trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed) as unknown;
    if (!Array.isArray(parsed)) throw new Error("提示词清单必须是 JSON 数组或每行一条的文本");
    return parsed
      .map((item) => (typeof item === "string" ? item : ""))
      .filter((item) => item.trim().length > 0);
  }
  return trimmed
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

export interface BehaviorReplayRunInput {
  baselineDir: string;
  sandboxDir: string;
}

/** 注入点：在指定工作目录里跑一条提示词，返回它的输出（失败时抛错或返回空串）。 */
export type BehaviorPromptRunner = (input: {
  prompt: string;
  workspaceDir: string;
}) => Promise<string>;

export async function runBehaviorReplay(input: {
  prompts: readonly string[];
  baselineDir: string;
  sandboxDir: string;
  runner: BehaviorPromptRunner;
}): Promise<{ verdict: ReplayVerdict; checks: readonly ReplayCheck[] }> {
  const samples: BehaviorReplaySample[] = [];
  for (const prompt of input.prompts) {
    const baseline = await safeRun(input.runner, prompt, input.baselineDir);
    const sandbox = await safeRun(input.runner, prompt, input.sandboxDir);
    samples.push({
      baseline: baseline.output,
      prompt,
      sandbox: sandbox.output,
      ...(sandbox.error ? { sandboxError: sandbox.error } : {}),
    });
  }
  return compareBehaviorReplay(samples);
}

async function safeRun(
  runner: BehaviorPromptRunner,
  prompt: string,
  workspaceDir: string,
): Promise<{ output: string; error?: string }> {
  try {
    return { output: await runner({ prompt, workspaceDir }) };
  } catch (error) {
    // 基线侧失败只记空输出（基线本来就不可用）；沙箱侧失败要带上，那是退化信号。
    return {
      error: error instanceof Error ? error.message : String(error),
      output: "",
    };
  }
}

/**
 * 默认 runner：用 CLI 自己的 headless prompt 在指定目录里跑一轮。
 *
 * 与 `--via-agent` 同源（走 `capturePromptText`），因此凭据/provider/重试/审计都在同一条链上。
 */
export function createAgentBehaviorPromptRunner(input: {
  deps: EvolutionCommandDependencies;
  options: GlobalOptions;
}): BehaviorPromptRunner {
  return async ({ prompt, workspaceDir }) => {
    const baseDeps = (input.deps.promptRunnerDeps ?? {}) as Record<string, unknown>;
    return await capturePromptText({
      ctx: input.deps.promptRunnerCtx as never,
      deps: { ...baseDeps, cwd: () => workspaceDir },
      options: input.options,
      prompt,
    });
  };
}
