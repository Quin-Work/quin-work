import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import type { RunContext, GlobalOptions } from "@quin/shared-types";
import { queryEvolutionSignals, type EvolutionSignals } from "@quin/adapters/storage";
import { resolveQuinDataDir } from "@quin/shared/legacy-import";
import {
  buildEvolutionPrompt,
  listEvolutionAssetPaths,
  parseEvolutionProposalsResponse,
  readEvolutionProposals,
  selectEvolutionCandidates,
  writeEvolutionProposal,
  type EvolutionProposal,
} from "@quin/shared/evolution";
import { readFile } from "node:fs/promises";
import { capturePromptText } from "./evolution-agent-bridge.js";
import { runEvolutionCycleSubcommand } from "./evolution-cycle-command.js";
import { runEvolutionImpactSubcommand } from "./evolution-impact-command.js";
import {
  MAX_DAYS,
  readEvolutionSignals,
  resolveDays,
  resolveWindow,
  type EvolutionSignalsDatabase,
} from "./evolution-signals-source.js";
import {
  EVOLUTION_ASSETS_USAGE,
  runEvolutionAssetsCommand,
  type EvolutionAssetsCommandDependencies,
} from "./evolution-assets-command.js";
import type { CliEnv } from "./env.js";

/**
 * `quin evolution signals` —— 把进化信号（PRD-Quin-Work.md FR-18.E1）暴露成可执行的命令。
 *
 * 为什么先做命令而不是面板：进化是**周期性**能力，用户/运维要能在 CI、计划任务、
 * 排障脚本里拿到同一份结论；面板随后接同一份数据即可。命令的判定因此只有三条：
 *
 * 1. **只读**：以 `readOnly: true` 打开会话库，绝不建库、绝不迁移、绝不写回；
 * 2. **找不到库就说清楚**（哪个路径、先跑一次会话），而不是抛一个 SQL 错误；
 * 3. **`--json` 与人类输出同源**：两者都是同一份 `EvolutionSignals`，
 *    不存在"JSON 里有的字段在人类输出里被悄悄丢掉"。
 */

export const EVOLUTION_COMMAND_USAGE =
  "Usage: quin evolution <subcommand> [options]\n" +
  "  signals           采集进化信号（--days <n>）\n" +
  "  cycle             跑一轮进化周期（signals→candidates→generation→replay→queue）\n" +
  "  impact <id>       效果度量：按应用时刻前后各取一段信号做对比（--days <n>）\n" +
  "  propose           从信号挑选候选并生成提示词（--response <file> 验货并落盘）\n" +
  "  proposals         列出待审阅的提案\n" +
  "  replay <id|file>  跑回放验证并留证据\n" +
  "  apply <id|file>   应用一份提案（回放不通过的需 --force）\n" +
  "  journal           列出已应用/已回滚的记录\n" +
  "  revert <id>       回滚一次应用\n" +
  "\n" +
  "--days <n>    统计窗口，默认 7 天（1-365）\n" +
  "--root <dir>  声明式资产所在的工作区根，默认当前目录\n" +
  "--resume <id> 续跑一轮未完成的周期\n" +
  "--response <file> 模型回应文件（propose / cycle）\n" +
  "--force       忽略回放判定（会在日志里留痕）\n" +
  "--json        输出机器可读的 JSON\n";

export interface EvolutionCommandDependencies extends EvolutionAssetsCommandDependencies {
  env?: CliEnv;
  homedir?: () => string;
  now?: () => Date;
  /** 测试注入：打开只读数据库句柄。 */
  openDatabase?: (path: string) => EvolutionSignalsDatabase;
  /**
   * `--via-agent` 的注入点：把提示词交给本机 Agent 跑一轮并取回文本。
   * 默认实现是 CLI 的 headless 单轮 prompt（`capturePromptText`）。
   */
  promptRunner?: (input: {
    ctx: RunContext;
    deps: EvolutionCommandDependencies;
    options: GlobalOptions;
    prompt: string;
  }) => Promise<string>;
  /** 测试注入：给 promptRunner 用的 ctx（默认沿用命令自己的 ctx）。 */
  promptRunnerCtx?: RunContext;
  /** 测试注入：行为回放的提示词 runner（默认走 Agent 桥）。 */
  behaviorRunner?: import("./evolution-behavior-replay.js").BehaviorPromptRunner;
  /** 行为回放跑 Agent 时用的额外 deps 覆盖（例如固定 cwd）。 */
  promptRunnerDeps?: Record<string, unknown>;
  version?: string;
}

interface EvolutionCommandFlags {
  days?: string;
  json?: boolean;
  root?: string;
  /** 模型回应文件（`propose` / `cycle` 专用）。 */
  response?: string;
  /** 续跑一轮未完成的进化周期（`cycle` 专用）。 */
  resume?: string;
  /** 忽略回放判定，强制应用（会在日志里留痕）。 */
  force?: boolean;
  /** `policy`：打开自动应用。 */
  enable?: boolean;
  /** `policy`：关闭自动应用。 */
  disable?: boolean;
  /** `propose`：把提示词交给本机 Agent 跑一轮（用它的模型与凭据），而不是只打印提示词。 */
  viaAgent?: boolean;
  /** `replay`：跑行为回放（模型驱动）。 */
  behavior?: boolean;
  /** `replay --behavior`：提示词清单路径。 */
  prompts?: string;
}

interface EvolutionSignalsView {
  window: { since: number; until: number; days: number };
  turns: Record<string, number>;
  modelRequests: Record<string, number>;
  tools: Record<string, number>;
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

export const runEvolutionCommand = async (
  ctx: RunContext,
  options: GlobalOptions,
  deps: EvolutionCommandDependencies,
  positionals: readonly string[],
  flags: EvolutionCommandFlags,
): Promise<number> => {
  const subcommand = positionals[0];
  if (subcommand === "cycle") {
    // 周期编排：需要用量信号 + 工作区资产 + 回放，因此留在自己的模块里。
    return await runEvolutionCycleSubcommand(ctx, deps, {
      days: flags.days,
      json: flags.json === true,
      ...(flags.resume === undefined ? {} : { resume: flags.resume }),
      ...(flags.response === undefined ? {} : { response: flags.response }),
      ...(flags.root === undefined ? {} : { root: flags.root }),
    });
  }
  if (
    subcommand === "proposals" ||
    subcommand === "replay" ||
    subcommand === "policy" ||
    subcommand === "apply" ||
    subcommand === "journal" ||
    subcommand === "revert"
  ) {
    // 资产类子命令走另一条实现：它们碰的是工作区里的声明式文件，不需要用量数据库。
    return await runEvolutionAssetsCommand(
      ctx,
      {
        ...(deps.now ? { now: deps.now } : {}),
        ...(deps.cwd ? { cwd: deps.cwd } : {}),
        ...(deps.promptRunnerCtx ? { promptRunnerCtx: deps.promptRunnerCtx } : {}),
        ...(deps.promptRunnerDeps ? { promptRunnerDeps: deps.promptRunnerDeps } : {}),
        ...(deps.behaviorRunner ? { behaviorRunner: deps.behaviorRunner } : {}),
      },
      subcommand,
      positionals.slice(1),
      options,
      {
        ...(flags.root === undefined ? {} : { root: flags.root }),
        json: flags.json === true,
        ...(flags.force === true ? { force: true } : {}),
        ...(flags.enable === true ? { enable: true } : {}),
        ...(flags.disable === true ? { disable: true } : {}),
        ...(flags.behavior === true ? { behavior: true } : {}),
        ...(flags.prompts === undefined ? {} : { prompts: flags.prompts }),
      },
    );
  }
  if (subcommand === "impact") {
    const applicationId = positionals[1];
    if (!applicationId) {
      ctx.stderr.write("impact 需要 applicationId（见 `quin evolution journal`）。\n");
      return 1;
    }
    return await runEvolutionImpactSubcommand(ctx, deps, applicationId, {
      days: flags.days,
      json: flags.json === true,
      ...(flags.root === undefined ? {} : { root: flags.root }),
    });
  }
  if (subcommand === "propose") {
    // propose 同时需要用量信号与工作区资产：留在本文件里，不交给资产命令。
    return await runProposeSubcommand(ctx, options, deps, flags);
  }
  if (subcommand !== "signals") {
    ctx.stderr.write(EVOLUTION_COMMAND_USAGE);
    if (subcommand !== undefined) ctx.stderr.write(EVOLUTION_ASSETS_USAGE);
    return 1;
  }

  const days = resolveDays(flags.days);
  if (days === undefined) {
    ctx.stderr.write(`--days 必须是 1-${MAX_DAYS} 之间的整数。\n`);
    return 1;
  }

  const read = readEvolutionSignals({ days, deps });
  if (!read.ok) {
    ctx.stderr.write(`${read.message}\n`);
    return 1;
  }
  const window = resolveWindow({ days, now: deps.now ?? (() => new Date()) });
  const view: EvolutionSignalsView = { ...read.signals, window };

  ctx.stdout.write(
    flags.json === true ? `${JSON.stringify(view, null, 2)}\n` : formatHumanSignals(view),
  );
  return 0;
};

function formatHumanSignals(view: EvolutionSignalsView): string {
  const lines = [
    `Evolution signals (last ${view.window.days} day(s))`,
    "",
    `turns:   ${view.turns.total} total, ${view.turns.failed} failed, ${view.turns.cancelled} cancelled, ${view.turns.retried} retried, ${view.turns.contextExceeded} context-exceeded`,
    `models:  ${view.modelRequests.total} requests, ${view.modelRequests.errored} failed, ${view.modelRequests.retried} retried`,
    `tools:   ${view.tools.total} calls, ${view.tools.errored} failed, ${view.tools.truncated} truncated`,
  ];

  if (view.failurePatterns.length > 0) {
    lines.push("", "failure patterns:");
    for (const pattern of view.failurePatterns) {
      lines.push(
        `- ${formatPatternKey(pattern.errorType, pattern.errorCode)} ×${pattern.count}` +
          (pattern.sampleTurnIds.length > 0
            ? `  samples: ${pattern.sampleTurnIds.join(", ")}`
            : ""),
      );
    }
  }

  if (view.toolFailurePatterns.length > 0) {
    lines.push("", "tool failures:");
    for (const pattern of view.toolFailurePatterns) {
      const sample = pattern.sampleMessages[0]?.trim();
      lines.push(
        `- ${pattern.toolName} / ${formatPatternKey(pattern.errorType, pattern.errorCode)} ×${pattern.count}` +
          (sample ? `  sample: ${sample}` : ""),
      );
    }
  }

  if (view.permissionDenials.length > 0) {
    lines.push("", "permission denials:");
    for (const denial of view.permissionDenials) {
      lines.push(`- ${denial.toolName} / ${denial.approvalStatus} ×${denial.count}`);
    }
  }

  return `${lines.join("\n")}\n`;
}

/** 没有错误码的失败是真实存在的一类，显示成 `unknown` 而不是空白。 */
function formatPatternKey(errorType: string | null, errorCode: string | null): string {
  if (!errorType && !errorCode) return "unknown";
  return [errorType, errorCode].filter(Boolean).join("/");
}

/**
 * `quin evolution propose`（FR-18.E2 的第一段+第三段）。
 *
 * 三条入口共用同一套验货：
 * - 默认只**产出提示词**（给人拿去喂任何模型）；
 * - `--response <file>`：把模型写好的回应送回来，本命令验货并落盘；
 * - `--via-agent`：直接交给本机 Agent 用它自己的模型与凭据跑一轮（`evolution-agent-bridge`），
 *   再走**完全相同**的验货路径——"是 Agent 生成的"不构成放松校验的理由。
 * 不合法的条目一条都不写，并逐条说明原因。
 */
async function runProposeSubcommand(
  ctx: RunContext,
  options: GlobalOptions,
  deps: EvolutionCommandDependencies,
  flags: EvolutionCommandFlags,
): Promise<number> {
  const days = resolveDays(flags.days);
  if (days === undefined) {
    ctx.stderr.write(`--days 必须是 1-${MAX_DAYS} 之间的整数。\n`);
    return 1;
  }
  const rootDir = resolve(flags.root ?? (deps.cwd ?? process.cwd)());

  let signals: EvolutionSignals;
  const read = readEvolutionSignals({ days, deps });
  if (!read.ok) {
    ctx.stderr.write(`${read.message}\n`);
    return 1;
  }
  signals = read.signals;

  const existingProposals = await readEvolutionProposals(rootDir);
  const candidates = selectEvolutionCandidates(signals, {
    existingProposalIds: existingProposals.map((proposal) => proposal.id),
  });
  const { prompt, schema } = buildEvolutionPrompt({
    candidates,
    existingAssetPaths: await listEvolutionAssetPaths(rootDir),
    workspaceLabel: basename(rootDir),
  });

  if (flags.response === undefined) {
    if (!flags.viaAgent) {
      ctx.stdout.write(
        flags.json === true
          ? `${JSON.stringify({ candidates, prompt, schema }, null, 2)}\n`
          : formatProposePrompt(candidates, prompt),
      );
      return 0;
    }
    // `--via-agent`：把提示词交给本机 Agent（用它自己的模型与凭据）跑一轮，再验货。
    // 这条路径只负责"发起 + 收文本"；越界/缺字段的判定仍然完全走同一套校验。
    const runner = deps.promptRunner ?? capturePromptText;
    try {
      const raw = await runner({ ctx: deps.promptRunnerCtx ?? ctx, deps, options, prompt });
      return await writeProposalsFromResponse({ ctx, existingProposals, flags, raw, rootDir });
    } catch (error) {
      ctx.stderr.write(
        `Agent 生成失败：${error instanceof Error ? error.message : String(error)}\n`,
      );
      return 1;
    }
  }

  let raw: string;
  try {
    raw = await readFile(resolve(flags.response), "utf-8");
  } catch (error) {
    ctx.stderr.write(
      `读不到模型回应文件：${error instanceof Error ? error.message : String(error)}\n`,
    );
    return 1;
  }

  return await writeProposalsFromResponse({ ctx, existingProposals, flags, raw, rootDir });
}

/**
 * 验货 + 落盘（`--response` 与 `--via-agent` 共用）。
 *
 * 两条入口共用同一段逻辑是刻意的：**不许因为"是 Agent 生成的"就放松校验**——
 * 越界路径、kind 不匹配、缺字段一律照旧拒绝并逐条给原因。
 */
async function writeProposalsFromResponse(input: {
  ctx: RunContext;
  rootDir: string;
  flags: EvolutionCommandFlags;
  existingProposals: readonly EvolutionProposal[];
  raw: string;
}): Promise<number> {
  const { ctx, flags, raw, rootDir } = input;
  const { proposals, rejected } = parseEvolutionProposalsResponse(raw);
  const knownIds = new Set(input.existingProposals.map((proposal) => proposal.id));
  const written: EvolutionProposal[] = [];
  const duplicates: string[] = [];
  for (const proposal of proposals) {
    if (knownIds.has(proposal.id)) {
      duplicates.push(proposal.id);
      continue;
    }
    knownIds.add(proposal.id);
    await writeEvolutionProposal({ proposal, rootDir });
    written.push(proposal);
  }

  const summary = { duplicates, rejected, written: written.map((proposal) => proposal.id) };
  ctx.stdout.write(
    flags.json === true
      ? `${JSON.stringify(summary, null, 2)}\n`
      : [
          `written: ${summary.written.length}${summary.written.length > 0 ? ` (${summary.written.join(", ")})` : ""}`,
          `duplicates skipped: ${summary.duplicates.length}${summary.duplicates.length > 0 ? ` (${summary.duplicates.join(", ")})` : ""}`,
          `rejected: ${summary.rejected.length}`,
          ...summary.rejected.map((item) => `- ${item.reason}`),
          "",
        ].join("\n"),
  );
  return rejected.length > 0 ? 1 : 0;
}

function formatProposePrompt(
  candidates: readonly { count: number; id: string; summary: string }[],
  prompt: string,
): string {
  const header =
    candidates.length === 0
      ? "没有达到门槛的信号（同一类问题出现 3 次以上才算规律）。\n"
      : `Evolution candidates (${candidates.length})\n${candidates
          .map((candidate) => `- [${candidate.id}] ${candidate.summary}`)
          .join("\n")}\n`;
  return `${header}\n--- 把下面这段交给模型，然后用 --response <file> 送回结果 ---\n\n${prompt}\n`;
}
