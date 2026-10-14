import type { GlobalOptions } from "@luan/shared-types";
import {
  createReplaySandbox,
  type EvolutionProposal,
  type ReplayResult,
} from "@luan/shared/evolution";
import {
  createAgentBehaviorPromptRunner,
  readBehaviorPrompts,
  runBehaviorReplay,
  type BehaviorPromptRunner,
} from "./evolution-behavior-replay.js";
import type { EvolutionAssetsCommandDependencies } from "./evolution-assets-command.js";

/**
 * `luan evolution replay <id> --behavior --prompts <file>` 的编排。
 *
 * 顺序：建沙箱（在沙箱里应用提案）→ 基线/沙箱各跑一遍那批提示词 → 比对 → 产物。
 * 沙箱复用回放层已有的实现，所以**行为回放与静态回放看到的是同一个"改完之后的工作区"**，
 * 两者结论可以直接放在一起看。
 */
export async function runBehaviorReplayForProposal(input: {
  proposal: EvolutionProposal;
  rootDir: string;
  deps: EvolutionAssetsCommandDependencies;
  options: GlobalOptions;
  flags: { prompts?: string };
  now: () => Date;
}): Promise<ReplayResult> {
  if (!input.flags.prompts) {
    throw new Error("行为回放需要 --prompts <file>（提示词清单：JSON 数组或每行一条）");
  }
  const prompts = await readBehaviorPrompts(input.flags.prompts);
  if (prompts.length === 0) {
    throw new Error(`提示词清单为空：${input.flags.prompts}`);
  }

  const runner: BehaviorPromptRunner =
    input.deps.behaviorRunner ??
    createAgentBehaviorPromptRunner({ deps: input.deps, options: input.options });

  const sandbox = await createReplaySandbox({ proposal: input.proposal, rootDir: input.rootDir });
  try {
    const outcome = await runBehaviorReplay({
      baselineDir: input.rootDir,
      prompts,
      runner,
      sandboxDir: sandbox.sandboxDir,
    });
    return {
      checks: outcome.checks,
      proposalId: input.proposal.id,
      recordedAt: input.now().toISOString(),
      runner: "agent-behavior-replay",
      targetPath: input.proposal.targetPath,
      verdict: outcome.verdict,
    };
  } finally {
    await sandbox.cleanup();
  }
}
