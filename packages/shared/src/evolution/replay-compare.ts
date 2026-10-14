import type { ReplayCheck, ReplayVerdict } from "./replay.js";

/**
 * 行为回放的**比较层**（PRD-Quin-Work.md FR-18.E3 的模型驱动部分）。
 *
 * 静态回放（`staticReplayRunner`）只能回答"资产还加载得出来吗"；行为回放要回答"改完之后
 * 同一批提示词的输出有没有变差"。模型输出没有客观正解，所以这里刻意**不假装能判优劣**：
 *
 * - 判 `degraded` 的只有**确定性坏掉**的情形：沙箱里跑失败、或原本有回答而沙箱变空；
 * - 判 `inconclusive` 的是"整体明显缩小"这种可疑但不足以下结论的情形；
 * - 其余一律 `unchanged`——**没有裁判模型时不能声称 improved**，而 `unchanged` 已经足够过门槛
 *   （门槛要的是"不劣化"）。
 *
 * 这样定的另一个好处：结论可复述。用户问"为什么判 degraded"，答案是"第 3 条提示词在沙箱里报错/变空"，
 * 而不是一个分数。
 */

export interface BehaviorReplaySample {
  prompt: string;
  /** 基线工作区下该提示词的输出（跑失败时给空串并把 error 填上）。 */
  baseline: string;
  /** 沙箱工作区下同一提示词的输出。 */
  sandbox: string;
  /** 沙箱侧的执行失败信息（进程退出码、超时等）；有它就直接算退化。 */
  sandboxError?: string;
}

export interface BehaviorReplayComparison {
  verdict: ReplayVerdict;
  checks: ReplayCheck[];
}

/** 输出缩小到这个比例以下就当成可疑（不是退化，但也不能算通过）。 */
export const BEHAVIOR_SHRINK_RATIO = 0.5;

export function compareBehaviorReplay(
  samples: readonly BehaviorReplaySample[],
): BehaviorReplayComparison {
  if (samples.length === 0) {
    return {
      checks: [
        {
          detail: "没有可回放的提示词样本；行为回放无从判断",
          name: "behavior:samples",
          status: "fail",
        },
      ],
      verdict: "inconclusive",
    };
  }

  const checks: ReplayCheck[] = [];
  const errored = samples.filter((sample) => (sample.sandboxError ?? "").trim().length > 0);
  for (const sample of errored) {
    checks.push({
      detail: `沙箱执行失败：${sample.sandboxError}（提示词：${truncate(sample.prompt)}）`,
      name: "behavior:error",
      status: "fail",
    });
  }

  const emptied = samples.filter(
    (sample) => hasContent(sample.baseline) && !hasContent(sample.sandbox),
  );
  for (const sample of emptied) {
    checks.push({
      detail: `沙箱里没有回答，基线里有（提示词：${truncate(sample.prompt)}）`,
      name: "behavior:emptied",
      status: "fail",
    });
  }

  if (errored.length > 0 || emptied.length > 0) {
    return { checks, verdict: "degraded" };
  }

  const shrunk = samples.filter(
    (sample) =>
      hasContent(sample.baseline) &&
      hasContent(sample.sandbox) &&
      sample.sandbox.length < sample.baseline.length * BEHAVIOR_SHRINK_RATIO,
  );
  checks.push({
    detail:
      shrunk.length === 0
        ? `${samples.length} 条样本的输出长度均未明显缩小`
        : `${shrunk.length}/${samples.length} 条样本输出缩小到基线的一半以下`,
    name: "behavior:length",
    status: shrunk.length === 0 ? "pass" : "warn",
  });

  if (shrunk.length * 2 > samples.length) {
    return { checks, verdict: "inconclusive" };
  }

  const identical = samples.filter((sample) => sample.baseline === sample.sandbox).length;
  checks.push({
    detail: `${identical}/${samples.length} 条样本输出与基线逐字节相同`,
    name: "behavior:identical",
    status: "pass",
  });

  // 没有裁判模型时不能声称 improved；`unchanged` 已经满足"不劣化"这条门槛。
  return { checks, verdict: "unchanged" };
}

function hasContent(value: string): boolean {
  return value.trim().length > 0;
}

function truncate(value: string, limit = 60): string {
  const collapsed = value.replace(/\s+/gu, " ").trim();
  return collapsed.length <= limit ? collapsed : `${collapsed.slice(0, limit)}…`;
}
