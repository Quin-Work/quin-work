import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { GlobalOptions, RunContext } from "@luan/shared-types";
import type { EvolutionCommandDependencies } from "./evolution-command.js";
import { runBehaviorReplayForProposal } from "./evolution-behavior-replay-command.js";
import {
  DEFAULT_EVOLUTION_AUTO_APPLY_POLICY,
  applyEvolutionProposal,
  evaluateAutoApply,
  readEvolutionAutoApplyPolicy,
  writeEvolutionAutoApplyPolicy,
  evaluateReplayGate,
  parseEvolutionProposal,
  readReplayResults,
  recordReplayResult,
  runEvolutionReplay,
  readEvolutionApplications,
  readEvolutionProposals,
  resolveEvolutionProposalPath,
  resolveEvolutionRoot,
  revertEvolutionApplication,
  type EvolutionApplication,
  type EvolutionProposal,
} from "@luan/shared/evolution";

/**
 * `luan evolution proposals | journal | apply | revert`（PRD-Luan-Work.md FR-18.E4 / E5）。
 *
 * 这一组命令是进化的**人工审批环节**：提案由生成器（或人）写成文件，用户看清 diff 之后再应用，
 * 应用过的每一步都能在 journal 里查到并回滚。
 *
 * 三条判定：
 * 1. **默认 `--root` 是当前目录**：进化改的是"这个工作区的声明式资产"，不是某个全局位置；
 * 2. **apply 接受"提案 id 或文件路径"**：id 走 `<root>/.evolution/proposals/<id>.json`（生成器的产物），
 *    路径允许人工准备一份提案先在沙箱里试；
 * 3. **越界提案在写盘前被拒绝**：拒绝信息原样打印，因为它同时是给用户看的原因。
 */

export const EVOLUTION_ASSETS_USAGE =
  "Usage: luan evolution <subcommand> [--root <dir>] [--json]\n" +
  "  signals           采集进化信号（--days <n>）\n" +
  "  proposals         列出待审阅的提案（<root>/.evolution/proposals）\n" +
  "  policy            查看/开关自动应用策略（默认关；N3 默认人工审批）\n" +
  "  replay <id|file> [--behavior --prompts <file>]  回放验证（默认静态；--behavior 跑模型驱动的行为回放）\n" +
  "  apply <id|file>   应用一份提案（越界提案会被拒绝；回放不通过的需 --force）\n" +
  "  journal           列出已应用/已回滚的记录\n" +
  "  revert <id>       回滚一次应用（应用后被改过的文件不会被覆盖）\n";

export interface EvolutionAssetsCommandDependencies {
  now?: () => Date;
  cwd?: () => string;
  /** 行为回放用：注入的提示词 runner（测试注入）与 Agent 桥依赖。 */
  behaviorRunner?: import("./evolution-behavior-replay.js").BehaviorPromptRunner;
  promptRunnerCtx?: EvolutionCommandDependencies["promptRunnerCtx"];
  promptRunnerDeps?: Record<string, unknown>;
}

interface EvolutionAssetsFlags {
  root?: string;
  json?: boolean;
  force?: boolean;
  /** `policy` 子命令：打开/关闭自动应用。 */
  enable?: boolean;
  disable?: boolean;
  /** `replay`：跑行为回放（模型驱动）而不是静态回放。 */
  behavior?: boolean;
  /** `replay --behavior`：提示词清单路径。 */
  prompts?: string;
}

export const runEvolutionAssetsCommand = async (
  ctx: RunContext,
  deps: EvolutionAssetsCommandDependencies,
  subcommand: string,
  args: readonly string[],
  options: GlobalOptions,
  flags: EvolutionAssetsFlags,
): Promise<number> => {
  const rootDir = resolve(flags.root ?? (deps.cwd ?? process.cwd)());
  const now = deps.now ?? (() => new Date());
  const asJson = flags.json === true;

  try {
    switch (subcommand) {
      case "proposals": {
        const proposals = await readEvolutionProposals(rootDir);
        ctx.stdout.write(
          asJson
            ? `${JSON.stringify(proposals, null, 2)}\n`
            : formatProposalList(proposals, rootDir),
        );
        return 0;
      }
      case "policy": {
        const current = await readEvolutionAutoApplyPolicy(rootDir);
        const next =
          flags.enable === true
            ? { ...current, enabled: true }
            : flags.disable === true
              ? { ...current, enabled: false }
              : current;
        if (next !== current) await writeEvolutionAutoApplyPolicy({ policy: next, rootDir });
        ctx.stdout.write(
          asJson
            ? `${JSON.stringify(next, null, 2)}
`
            : [
                `auto-apply: ${next.enabled ? "on" : "off"}`,
                `allowed kinds: ${next.allowedKinds.join(", ")}`,
                `allowed risks: ${next.allowedRisks.join(", ")}`,
                `allowed replay verdicts: ${next.allowedReplayVerdicts.join(", ")}`,
                next.enabled ? "" : "（默认人工审批：提案只会排队，等你用 apply 应用）",
                "",
              ].join("\n"),
        );
        return 0;
      }
      case "replay": {
        const target = args[0];
        if (!target) {
          ctx.stderr.write("replay 需要提案 id 或文件路径。\n" + EVOLUTION_ASSETS_USAGE);
          return 1;
        }
        const proposal = await loadProposal(rootDir, target);
        const result =
          flags.behavior === true
            ? await runBehaviorReplayForProposal({
                deps,
                flags,
                now,
                options,
                proposal,
                rootDir,
              })
            : await runEvolutionReplay({ now, proposal, rootDir });
        await recordReplayResult({ result, rootDir });
        ctx.stdout.write(
          asJson
            ? `${JSON.stringify(result, null, 2)}\n`
            : [
                `replay ${result.verdict} (${result.runner}) → ${result.targetPath}`,
                ...result.checks.map(
                  (check) => `- [${check.status}] ${check.name}: ${check.detail}`,
                ),
                "",
              ].join("\n"),
        );
        return result.verdict === "degraded" ? 1 : 0;
      }
      case "journal": {
        const applications = await readEvolutionApplications(rootDir);
        ctx.stdout.write(
          asJson
            ? `${JSON.stringify(applications, null, 2)}\n`
            : formatApplicationList(applications),
        );
        return 0;
      }
      case "apply": {
        const target = args[0];
        if (!target) {
          ctx.stderr.write("apply 需要提案 id 或文件路径。\n" + EVOLUTION_ASSETS_USAGE);
          return 1;
        }
        const proposal = await loadProposal(rootDir, target);
        // 应用前先要证据：没有回放记录就现跑一次，判定不通过则拒绝（除非 --force）。
        const replay =
          (await readReplayResults(rootDir)).find((result) => result.proposalId === proposal.id) ??
          (await runEvolutionReplay({ now, proposal, rootDir }));
        const gate = evaluateReplayGate({ replay });
        if (!gate.allowed && flags.force !== true) {
          // 在命令层就把明细（逐条检查）打出来：apply 内部拿不到 checks，只能给一句概括。
          ctx.stderr.write(
            `拒绝应用：${gate.reason}\n` +
              replay.checks
                .map((check) => `- [${check.status}] ${check.name}: ${check.detail}`)
                .join("\n") +
              (replay.checks.length > 0 ? "\n" : "") +
              "确认要承担风险时用 --force（会在日志里留痕）。\n",
          );
          return 1;
        }
        const application = await applyEvolutionProposal({
          force: flags.force === true,
          now,
          proposal,
          replay: {
            recordedAt: replay.recordedAt,
            runner: replay.runner,
            verdict: replay.verdict,
          },
          rootDir,
        });
        ctx.stdout.write(
          asJson
            ? `${JSON.stringify(application, null, 2)}\n`
            : `applied ${application.applicationId} → ${application.targetPath} (${application.kind})\n` +
                `replay: ${replay.verdict} (${replay.runner})${gate.allowed ? "" : " [forced]"}\n`,
        );
        return 0;
      }
      case "revert": {
        const applicationId = args[0];
        if (!applicationId) {
          ctx.stderr.write("revert 需要 applicationId（见 `evolution journal`）。\n");
          return 1;
        }
        const application = await revertEvolutionApplication({ applicationId, now, rootDir });
        ctx.stdout.write(
          asJson
            ? `${JSON.stringify(application, null, 2)}\n`
            : `reverted ${application.applicationId} → ${application.targetPath}\n`,
        );
        return 0;
      }
      default:
        ctx.stderr.write(EVOLUTION_ASSETS_USAGE);
        return 1;
    }
  } catch (error) {
    ctx.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
};

/**
 * 支持两种入参：提案 id（生成器产物）或一份 JSON 文件路径（人工试跑）。
 *
 * **先按 id 解析**，找不到再当路径——不能靠"看起来像不像路径"来判断：
 * 提案 id 本身常带 `/`（`turn-failure:provider/rate_limit`），那种启发式会把 id 当路径打开。
 */
async function loadProposal(rootDir: string, target: string): Promise<EvolutionProposal> {
  const idPath = resolveEvolutionProposalPath(rootDir, target);
  const filePath = (await pathExists(idPath)) ? idPath : resolve(target);
  const content = await readFile(filePath, "utf-8");
  return parseEvolutionProposal(JSON.parse(content));
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await readFile(path, "utf-8");
    return true;
  } catch {
    return false;
  }
}

function formatProposalList(proposals: readonly EvolutionProposal[], rootDir: string): string {
  if (proposals.length === 0) {
    return `No evolution proposals under ${resolveEvolutionRoot(rootDir)}\n`;
  }
  const lines = [`Evolution proposals (${proposals.length})`, ""];
  for (const proposal of proposals) {
    lines.push(`- ${proposal.id} [${proposal.kind}/${proposal.risk}] → ${proposal.targetPath}`);
    lines.push(`  ${proposal.summary}`);
    lines.push(`  rationale: ${proposal.rationale}`);
    if (proposal.evidence.length > 0) lines.push(`  evidence: ${proposal.evidence.join("; ")}`);
  }
  return `${lines.join("\n")}\n`;
}

function formatApplicationList(applications: readonly EvolutionApplication[]): string {
  if (applications.length === 0) return "No evolution applications recorded.\n";
  const lines = [`Evolution journal (${applications.length})`, ""];
  for (const application of applications) {
    lines.push(
      `- ${application.applicationId} [${application.status}] ${application.targetPath}` +
        ` (${application.kind}) at ${application.appliedAt}`,
    );
    lines.push(`  ${application.rationale}`);
  }
  return `${lines.join("\n")}\n`;
}
