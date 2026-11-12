import { compareEvolutionImpact, evaluateRollbackSuggestion, readEvolutionApplications, } from "@quin/shared/evolution";
import { readEvolutionSignalsInWindow, resolveDays, } from "./evolution-signals-source.js";
export async function runEvolutionImpactSubcommand(ctx, deps, applicationId, flags) {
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
    ctx.stdout.write(flags.json === true
        ? `${JSON.stringify(payload, null, 2)}\n`
        : [
            `impact for ${application.applicationId}（${application.targetPath}，窗口前后各 ${days} 天）`,
            `verdict: ${comparison.verdict}`,
            ...comparison.metrics.map((item) => `- ${item.metric}: ${item.before} → ${item.after} (${item.direction})`),
            suggestion.suggestRollback
                ? `建议回滚：quin evolution revert ${application.applicationId}`
                : `无需回滚：${suggestion.reason}`,
            "",
        ].join("\n"));
    return 0;
}
