import {
  compareEvolutionImpact,
  evaluateRollbackSuggestion,
  readEvolutionApplications,
  type EvolutionApplication,
} from "@luan/shared/evolution";
import type { RunContext } from "@luan/shared-types";
import {
  readEvolutionSignalsInWindow,
  resolveDays,
  type EvolutionSignalsSourceDependencies,
} from "./evolution-signals-source.js";

/**
 * `luan evolution impact <applicationId>` —— 效果度量（PRD-Luan-Work.md FR-18.E10）。
 *
 * 做法是把时间轴按**应用时刻**切成两段，各自取一次信号：
 *
 * ```
 * [ appliedAt - N 天 , appliedAt )   ← 前
 * ( appliedAt , appliedAt + N 天 ]   ← 后
 * ```
 *
 * 为什么不去跟踪"这一次具体影响了什么"：一次资产改动的影响会扩散到很多回合，
 * 而"同一批指标前后对比"是唯一**不需要额外埋点**就能得到的观察；
 * 代价是它把别的变化（换了任务类型、外部服务抖动）也算进来——所以结论里明写"建议"，
 * 让人来决定是否回滚（与 N3 一致：默认人工）。
 */

export interface EvolutionImpactCommandFlags {
  days?: string;
  json?: boolean;
  root?: string;
}

export async function runEvolutionImpactSubcommand(
  ctx: RunContext,
  deps: EvolutionSignalsSourceDependencies,
  applicationId: string,
  flags: EvolutionImpactCommandFlags,
): Promise<number> {
  const days = resolveDays(flags.days);
  if (days === undefined) {
    ctx.stderr.write("--days 必须是 1-365 之间的整数。\n");
    return 1;
  }
  const rootDir = flags.root ?? process.cwd();
  const applications = await readEvolutionApplications(rootDir);
  const application = applications.find((item) => item.applicationId === applicationId);
  if (!application) {
    ctx.stderr.write(`找不到应用记录：${applicationId}（先在 <root>/.evolution 下查 journal）\n`);
    return 1;
  }
  if (application.status !== "applied") {
    ctx.stderr.write(`这条记录当前状态是 ${application.status}，没有可度量的"应用后"窗口。\n`);
    return 1;
  }

  const appliedAt = Date.parse(application.appliedAt);
  if (Number.isNaN(appliedAt)) {
    ctx.stderr.write(`应用时间无法解析：${application.appliedAt}\n`);
    return 1;
  }
  const spanMs = days * 86_400_000;

  const before = readEvolutionSignalsInWindow({
    deps,
    window: { since: appliedAt - spanMs, until: appliedAt },
  });
  const after = readEvolutionSignalsInWindow({
    deps,
    window: { since: appliedAt, until: appliedAt + spanMs },
  });
  if (!before.ok) {
    ctx.stderr.write(`${before.message}\n`);
    return 1;
  }
  if (!after.ok) {
    ctx.stderr.write(`${after.message}\n`);
    return 1;
  }

  const comparison = compareEvolutionImpact({ after: after.signals, before: before.signals });
  const suggestion = evaluateRollbackSuggestion(comparison);
  const payload = {
    applicationId: application.applicationId,
    appliedAt: application.appliedAt,
    comparison,
    suggestion,
    targetPath: application.targetPath,
    windowDays: days,
  };

  ctx.stdout.write(
    flags.json === true
      ? `${JSON.stringify(payload, null, 2)}\n`
      : [
          `impact for ${application.applicationId}（${application.targetPath}，窗口前后各 ${days} 天）`,
          `verdict: ${comparison.verdict}`,
          ...comparison.metrics.map(
            (item) => `- ${item.metric}: ${item.before} → ${item.after} (${item.direction})`,
          ),
          suggestion.suggestRollback
            ? `建议回滚：luan evolution revert ${application.applicationId}`
            : `无需回滚：${suggestion.reason}`,
          "",
        ].join("\n"),
  );
  return 0;
}

export type { EvolutionApplication };
