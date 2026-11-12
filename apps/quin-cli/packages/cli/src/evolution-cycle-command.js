import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { advanceEvolutionCycle, applyEvolutionProposal, evaluateAutoApply, evaluateReplayGate, readEvolutionAutoApplyPolicy, createEvolutionCycleRun, formatEvolutionCycleSummary, nextEvolutionCycleStep, parseEvolutionProposalsResponse, readEvolutionApplications, readEvolutionCycleRun, readEvolutionProposals, readReplayResults, recordReplayResult, resetEvolutionCycleSteps, runEvolutionReplay, selectEvolutionCandidates, writeEvolutionCycleRun, writeEvolutionProposal, } from "@quin/shared/evolution";
import { readEvolutionSignals, resolveDays, resolveWindow, } from "./evolution-signals-source.js";
export async function runEvolutionCycleSubcommand(ctx, deps, flags) {
    const days = resolveDays(flags.days);
    if (days === undefined) {
        ctx.stderr.write("--days 必须是 1-365 之间的整数。\n");
        return 1;
    }
    const rootDir = resolve(flags.root ?? process.cwd());
    const now = deps.now ?? (() => new Date());
    const resumed = flags.resume ? await readEvolutionCycleRun(rootDir, flags.resume) : undefined;
    if (flags.resume && !resumed) {
        ctx.stderr.write(`找不到这一轮周期记录：${flags.resume}\n`);
        return 1;
    }
    let run = resumed ??
        createEvolutionCycleRun({
            now,
            window: resolveWindow({ days, now }),
        });
    // 带着模型回应回来时，把之前"跳过"的生成链重新打开：否则续跑会一路跳过，
    // 用户看到的是"跑了但什么都没做"（这不是猜测，是这条用例逼出来的）。
    if (flags.response !== undefined &&
        run.steps.find((record) => record.step === "generation")?.status === "skipped") {
        run = resetEvolutionCycleSteps({
            detail: "续跑补齐：本轮带上了模型回应",
            now,
            run,
            steps: ["generation", "replay", "queue"],
        });
    }
    await writeEvolutionCycleRun({ rootDir, run });
    while (true) {
        const step = nextEvolutionCycleStep(run);
        if (step === undefined)
            break;
        const outcome = await advanceCycleStep({ ctx, days, deps, flags, now, rootDir, run, step });
        run = outcome.run;
        await writeEvolutionCycleRun({ rootDir, run });
        if (outcome.failed) {
            ctx.stderr.write(formatEvolutionCycleSummary(run));
            return 1;
        }
    }
    ctx.stdout.write(flags.json === true ? `${JSON.stringify(run, null, 2)}\n` : formatEvolutionCycleSummary(run));
    return 0;
}
async function advanceCycleStep(input) {
    const { run, step, now, rootDir, ctx } = input;
    try {
        switch (step) {
            case "signals":
                return await runSignalsStep(input);
            case "candidates":
                return await runCandidatesStep(input);
            case "generation":
                return await runGenerationStep(input);
            case "replay":
                return await runReplayStep(input);
            case "queue":
                return await runQueueStep(input);
            default:
                return { failed: false, run };
        }
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        ctx.stderr.write(`周期步骤 ${step} 失败：${message}\n`);
        return {
            failed: true,
            run: advanceEvolutionCycle({ detail: message, now, run, status: "failed", step }),
        };
    }
}
async function runSignalsStep(input) {
    const read = readEvolutionSignals({ days: input.days, deps: input.deps });
    if (!read.ok) {
        return {
            failed: true,
            run: advanceEvolutionCycle({
                detail: read.message.split("\n")[0] ?? "读取失败",
                now: input.now,
                run: input.run,
                status: "failed",
                step: "signals",
            }),
        };
    }
    const { signals } = read;
    return {
        failed: false,
        run: advanceEvolutionCycle({
            detail: `turns=${signals.turns.total} failed=${signals.turns.failed} ` +
                `toolErrors=${signals.tools.errored} denials=${signals.permissionDenials.length}`,
            now: input.now,
            run: input.run,
            status: "completed",
            step: "signals",
        }),
    };
}
async function runCandidatesStep(input) {
    const read = readEvolutionSignals({ days: input.days, deps: input.deps });
    if (!read.ok) {
        return {
            failed: true,
            run: advanceEvolutionCycle({
                detail: read.message.split("\n")[0] ?? "读取失败",
                now: input.now,
                run: input.run,
                status: "failed",
                step: "candidates",
            }),
        };
    }
    const existing = await readEvolutionProposals(input.rootDir);
    const selected = selectEvolutionCandidates(read.signals, {
        existingProposalIds: existing.map((proposal) => proposal.id),
    });
    return {
        failed: false,
        run: advanceEvolutionCycle({
            candidateIds: selected.map((candidate) => candidate.id),
            detail: selected.length === 0
                ? "没有达到门槛的信号（同一类问题出现 3 次以上才算规律）"
                : selected.map((candidate) => candidate.id).join(", "),
            now: input.now,
            run: input.run,
            status: selected.length === 0 ? "skipped" : "completed",
            step: "candidates",
        }),
    };
}
async function runGenerationStep(input) {
    if (!input.flags.response) {
        // 没有模型回应时也要把**磁盘上已有的**提案纳入本轮：
        // 否则"手写/上一轮生成的提案"永远排不进队，queue 永远说"没有待审批提案"（踩过一次）。
        const pending = await pendingProposalIds(input.rootDir);
        return {
            failed: false,
            run: advanceEvolutionCycle({
                detail: pending.length === 0
                    ? "没有模型回应（--response），本轮不生成提案"
                    : `没有模型回应（--response）；沿用磁盘上 ${pending.length} 条待审提案（${pending.join(", ")}）`,
                now: input.now,
                proposalIds: mergeIds(input.run.proposalIds, pending),
                run: input.run,
                status: pending.length === 0 ? "skipped" : "completed",
                step: "generation",
            }),
        };
    }
    const raw = await readFile(resolve(input.flags.response), "utf-8");
    const { proposals, rejected } = parseEvolutionProposalsResponse(raw);
    const known = new Set((await readEvolutionProposals(input.rootDir)).map((item) => item.id));
    const written = [];
    for (const proposal of proposals) {
        if (known.has(proposal.id))
            continue;
        known.add(proposal.id);
        await writeEvolutionProposal({ proposal, rootDir: input.rootDir });
        written.push(proposal.id);
    }
    return {
        failed: false,
        run: advanceEvolutionCycle({
            detail: `写入 ${written.length} 条，被拒 ${rejected.length} 条${written.length > 0 ? `（${written.join(", ")}）` : ""}`,
            now: input.now,
            proposalIds: mergeIds([...input.run.proposalIds, ...written], await pendingProposalIds(input.rootDir)),
            run: input.run,
            status: written.length > 0 ? "completed" : "skipped",
            step: "generation",
        }),
    };
}
async function runReplayStep(input) {
    if (input.run.proposalIds.length === 0) {
        return {
            failed: false,
            run: advanceEvolutionCycle({
                detail: "没有提案要验证",
                now: input.now,
                run: input.run,
                status: "skipped",
                step: "replay",
            }),
        };
    }
    const proposals = await readEvolutionProposals(input.rootDir);
    const verdicts = [];
    for (const proposalId of input.run.proposalIds) {
        const proposal = proposals.find((item) => item.id === proposalId);
        if (!proposal)
            continue;
        const result = await runEvolutionReplay({ now: input.now, proposal, rootDir: input.rootDir });
        await recordReplayResult({ result, rootDir: input.rootDir });
        verdicts.push(`${proposalId}=${result.verdict}`);
    }
    return {
        failed: false,
        run: advanceEvolutionCycle({
            detail: verdicts.join(", "),
            now: input.now,
            run: input.run,
            status: "completed",
            step: "replay",
        }),
    };
}
/**
 * 排队步骤（FR-18.E4）：**默认只排队**，策略开启时才自动应用。
 *
 * 自动应用的判定完全交给 `evaluateAutoApply`（纯函数，三条闸门），
 * 这里只负责"按判定执行并如实报告"：应用了几条、跳过了几条、各自为什么。
 * 应用记录带 `trigger: "auto"`，所以事后能分清哪次是人点的、哪次是策略做的。
 */
async function runQueueStep(input) {
    const { run, step, now, rootDir } = input;
    if (run.proposalIds.length === 0) {
        return {
            failed: false,
            run: advanceEvolutionCycle({
                detail: "没有待审批提案",
                now,
                run,
                status: "skipped",
                step,
            }),
        };
    }
    const policy = await readEvolutionAutoApplyPolicy(rootDir);
    const proposals = await readEvolutionProposals(rootDir);
    const replays = await readReplayResults(rootDir);
    const applied = [];
    const skipped = [];
    for (const proposalId of run.proposalIds) {
        const proposal = proposals.find((item) => item.id === proposalId);
        if (!proposal)
            continue;
        const replay = replays.find((item) => item.proposalId === proposalId);
        const decision = evaluateAutoApply({ policy, proposal, replay });
        if (!decision.apply) {
            skipped.push(`${proposalId}（${decision.reason}）`);
            continue;
        }
        const gate = evaluateReplayGate({ replay });
        await applyEvolutionProposal({
            now,
            proposal,
            replay: {
                recordedAt: replay.recordedAt,
                runner: replay.runner,
                verdict: replay.verdict,
            },
            // 回放判定已经由策略放行；gate 若仍拒绝，说明策略与门槛不一致——此时不强制，交给人工。
            ...(gate.allowed ? {} : { force: false }),
            rootDir,
            trigger: "auto",
        });
        applied.push(proposalId);
    }
    const manual = run.proposalIds
        .filter((id) => !applied.includes(id))
        .map((id) => `quin evolution apply ${id}`);
    const detailParts = [
        applied.length > 0 ? `自动应用 ${applied.length} 条（${applied.join(", ")}）` : undefined,
        skipped.length > 0 ? `未自动应用 ${skipped.length} 条：${skipped.join("；")}` : undefined,
        manual.length > 0 ? `待人工审批：${manual.join(" | ")}` : undefined,
    ].filter((part) => part !== undefined);
    return {
        failed: false,
        run: advanceEvolutionCycle({
            detail: detailParts.join(" / "),
            now,
            run,
            status: "completed",
            step,
        }),
    };
}
/**
 * 磁盘上还没被应用过的提案 id。
 *
 * "已经被应用过"以 journal 为准：否则同一份提案会在每一轮周期里被反复自动应用
 * （策略开着时尤其危险——第二次应用会把同一个改动再写一遍，甚至覆盖用户后续的手改）。
 */
async function pendingProposalIds(rootDir) {
    const [proposals, applications] = await Promise.all([
        readEvolutionProposals(rootDir),
        readEvolutionApplications(rootDir),
    ]);
    const applied = new Set(applications.filter((item) => item.status === "applied").map((item) => item.proposalId));
    return proposals.map((proposal) => proposal.id).filter((id) => !applied.has(id));
}
function mergeIds(first, second) {
    return [...new Set([...first, ...second])];
}
