import { cp, mkdir, readFile, readdir, rm, writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { parse as parseYaml } from "yaml";
import { applyEvolutionProposal, resolveEvolutionRoot } from "./apply.js";
import { AGENTS_FILE_NAME, classifyEvolutionTarget, type EvolutionProposal } from "./proposal.js";

/**
 * 回放验证（PRD-Luan-Work.md FR-18.E3）：**只有不劣化的候选才进入审批**。
 *
 * 这一层是"自动进化"和"自动改文件"的分界线。它做三件事：
 *
 * 1. **沙箱**：把工作区的声明式资产拷进临时目录，在**沙箱里**应用提案——
 *    绝不在真工作区里试跑，"先试再决定"的价值全在这里。
 * 2. **跑验证**：默认 runner 是**确定性静态检查**（不需要模型、离线可跑）：
 *    skill / subagent 的 frontmatter 是否仍能被加载器读出来、AGENTS.md 是否还非空。
 *    模型驱动的行为回放（`prompt-trajectory` 的轨迹重跑）由 E8 的 Dynamic Workflow 注入，
 *    走同一个 `ReplayVerdict` 接口。
 * 3. **留证据**：结果写进 `<root>/.evolution/replays/<id>.json`，审批时能看到"依据是什么"。
 *
 * 判定只用三档 + 一档不确定：`improved` / `unchanged` / `degraded` / `inconclusive`。
 * **不确定不算通过**——没有证据就是没有证据，不能当成"没劣化"。
 */

export const REPLAY_VERDICTS = ["improved", "unchanged", "degraded", "inconclusive"] as const;

export type ReplayVerdict = (typeof REPLAY_VERDICTS)[number];

export interface ReplayCheck {
  name: string;
  status: "pass" | "warn" | "fail";
  detail: string;
}

export interface ReplayResult {
  proposalId: string;
  targetPath: string;
  verdict: ReplayVerdict;
  runner: string;
  checks: readonly ReplayCheck[];
  recordedAt: string;
}

/** 注入点：模型驱动的行为回放（E8）与默认的静态检查共用这一个签名。 */
export interface ReplayRunner {
  name: string;
  run(input: { baselineDir: string; sandboxDir: string; targetPath: string }): Promise<{
    verdict: ReplayVerdict;
    checks: readonly ReplayCheck[];
  }>;
}

/** 参与沙箱拷贝的资产目录：与 `proposal.ts` 的白名单同源，别的目录一概不碰。 */
const SANDBOX_ASSET_DIRECTORIES = [
  "skills",
  ".agents/skills",
  "agents",
  ".luan/agents",
  "workflows",
  ".luan/workflows",
  "prompts",
  ".luan/prompts",
] as const;

export async function createReplaySandbox(params: {
  rootDir: string;
  proposal: EvolutionProposal;
}): Promise<{ sandboxDir: string; cleanup: () => Promise<void> }> {
  const sandboxDir = await mkdtemp(join(tmpdir(), "luan-evolution-replay-"));
  const root = resolve(params.rootDir);

  const cleanupQuietly = async (): Promise<void> => {
    await rm(sandboxDir, { force: true, recursive: true }).catch(() => undefined);
  };

  try {
    const agentsFile = join(root, AGENTS_FILE_NAME);
    await copyIfExists(agentsFile, join(sandboxDir, AGENTS_FILE_NAME));
    for (const directory of SANDBOX_ASSET_DIRECTORIES) {
      const from = join(root, directory);
      if (!(await pathExists(from))) continue;
      await cp(from, join(sandboxDir, directory), { force: true, recursive: true });
    }

    // 在沙箱里走**同一条应用路径**（含记账与原子写），而不是自己写文件：
    // 试跑要是绕过真实流程，"验证通过"就没有意义。
    // `force` 在这里是必须的：门槛问的是"这份提案有没有证据"，而沙箱试跑本身就是产生证据的那一步。
    await applyEvolutionProposal({
      applicationId: `replay-${randomUUID()}`,
      force: true,
      now: () => new Date(),
      proposal: params.proposal,
      replay: { reason: "沙箱试跑本身不要求回放证据", skipped: true },
      rootDir: sandboxDir,
    });
  } catch (error) {
    // 建沙箱失败时必须自己收拾：调用方拿到的是异常，没有 cleanup 可调，
    // 否则每次失败都在临时目录里留一份完整资产副本（踩过一次）。
    await cleanupQuietly();
    throw error;
  }

  return { cleanup: cleanupQuietly, sandboxDir };
}

/**
 * 默认 runner：确定性静态检查（不调模型、离线可跑）。
 *
 * 它守的是一条真实的失效路径：**提案把某个 skill 的 frontmatter 改坏了，
 * 加载器会静默跳过它**——从表面看"文件还在"，实际上这个 skill 已经从可用集合里消失了。
 * 这种"没报错的退化"最容易骗过人工审批，正好该由机器拦住。
 */
export const staticReplayRunner: ReplayRunner = {
  name: "static-asset-loadability",
  async run({ baselineDir, sandboxDir, targetPath }) {
    const checks: ReplayCheck[] = [];
    for (const directory of [baselineDir, sandboxDir]) {
      const label = directory === baselineDir ? "baseline" : "sandbox";
      const result = await inspectAsset(join(directory, targetPath), targetPath);
      checks.push({
        detail: result.detail,
        name: `${label}:${result.name}`,
        status: result.status,
      });
    }

    const baselineVerdict = checks.find((check) => check.name.startsWith("baseline:"));
    const sandboxVerdict = checks.find((check) => check.name.startsWith("sandbox:"));
    if (baselineVerdict?.status === "pass" && sandboxVerdict?.status === "fail") {
      return { checks, verdict: "degraded" as const };
    }
    if (sandboxVerdict?.status === "fail") {
      return { checks, verdict: "degraded" as const };
    }
    if (sandboxVerdict?.status === "warn") {
      return { checks, verdict: "inconclusive" as const };
    }
    return { checks, verdict: "unchanged" as const };
  },
};

async function inspectAsset(
  path: string,
  targetPath: string,
): Promise<{ name: string; status: ReplayCheck["status"]; detail: string }> {
  let content: string;
  try {
    content = await readFile(path, "utf-8");
  } catch {
    return { detail: `读不到：${path}`, name: "loadable", status: "fail" };
  }
  if (content.trim().length === 0) {
    return { detail: "内容为空", name: "loadable", status: "fail" };
  }

  const classification = classifyEvolutionTarget(targetPath);
  if (!classification.allowed) {
    return { detail: classification.reason, name: "loadable", status: "fail" };
  }
  if (classification.kind === "agents-rule") {
    return { detail: "AGENTS.md 非空", name: "loadable", status: "pass" };
  }

  // skill / subagent / workflow / prompt 都是"带 frontmatter 的 Markdown"形态。
  const frontmatter = readFrontmatter(content);
  if (!frontmatter) {
    // 之前也没有 frontmatter 的话，这是"本来就不完整"，不是这次改坏的。
    return {
      detail: "缺少 frontmatter（加载器会跳过它）",
      name: "loadable",
      status: "warn",
    };
  }
  const name = typeof frontmatter.name === "string" ? frontmatter.name.trim() : "";
  const description =
    typeof frontmatter.description === "string" ? frontmatter.description.trim() : "";
  if (!name || !description) {
    return {
      detail: `frontmatter 缺少 ${!name ? "name" : "description"}`,
      name: "loadable",
      status: "fail",
    };
  }
  return { detail: `frontmatter 完整（${name}）`, name: "loadable", status: "pass" };
}

function readFrontmatter(content: string): Record<string, unknown> | undefined {
  const normalized = content.replace(/^\uFEFF/u, "").replace(/\r\n/gu, "\n");
  const lines = normalized.split("\n");
  if (lines[0] !== "---") return undefined;
  const end = lines.indexOf("---", 1);
  if (end < 0) return undefined;
  try {
    const parsed = parseYaml(lines.slice(1, end).join("\n")) as unknown;
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

/** 端到端跑一次回放：建沙箱 → 跑 runner → 清理，并返回结果（不落盘）。 */
export async function runEvolutionReplay(params: {
  rootDir: string;
  proposal: EvolutionProposal;
  runner?: ReplayRunner;
  now: () => Date;
}): Promise<ReplayResult> {
  const runner = params.runner ?? staticReplayRunner;
  const sandbox = await createReplaySandbox({
    proposal: params.proposal,
    rootDir: params.rootDir,
  });
  try {
    const outcome = await runner.run({
      baselineDir: resolve(params.rootDir),
      sandboxDir: sandbox.sandboxDir,
      targetPath: params.proposal.targetPath,
    });
    return {
      checks: outcome.checks,
      proposalId: params.proposal.id,
      recordedAt: params.now().toISOString(),
      runner: runner.name,
      targetPath: params.proposal.targetPath,
      verdict: outcome.verdict,
    };
  } finally {
    await sandbox.cleanup();
  }
}

export function resolveReplayResultPath(rootDir: string, proposalId: string): string {
  return join(
    resolveEvolutionRoot(rootDir),
    "replays",
    `${proposalId.replace(/[^A-Za-z0-9._-]+/gu, "_").slice(0, 120)}.json`,
  );
}

export async function recordReplayResult(params: {
  rootDir: string;
  result: ReplayResult;
}): Promise<string> {
  const path = resolveReplayResultPath(params.rootDir, params.result.proposalId);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(params.result, null, 2)}\n`, "utf-8");
  return path;
}

export async function readReplayResults(rootDir: string): Promise<ReplayResult[]> {
  const directory = join(resolveEvolutionRoot(rootDir), "replays");
  let entries: string[];
  try {
    entries = await readdir(directory);
  } catch {
    return [];
  }
  const results: ReplayResult[] = [];
  for (const entry of entries.sort()) {
    if (!entry.endsWith(".json")) continue;
    try {
      const parsed = JSON.parse(await readFile(join(directory, entry), "utf-8")) as ReplayResult;
      results.push(parsed);
    } catch {
      // 单个损坏的回放记录不影响其它记录；审批时看不到它就是了。
    }
  }
  return results;
}

/**
 * 审批门槛：`degraded` 与 `inconclusive` 都不放行。
 *
 * 返回原因串是为了让它能**原样展示**给用户——"为什么不能应用"必须比"操作失败"更有信息量。
 */
export function evaluateReplayGate(params: { replay?: ReplayResult }): {
  allowed: boolean;
  reason: string;
} {
  const replay = params.replay;
  if (!replay) {
    return {
      allowed: false,
      reason: "这份提案还没有回放验证记录；先跑 `luan evolution replay`，或显式 --force 承担风险",
    };
  }
  if (replay.verdict === "degraded") {
    return {
      allowed: false,
      reason: `回放判定为 degraded（${summarizeFailingChecks(replay)}），不能进入审批`,
    };
  }
  if (replay.verdict === "inconclusive") {
    return {
      allowed: false,
      reason: "回放结论是不确定（缺证据），按 PRD 不能当成没劣化",
    };
  }
  return { allowed: true, reason: `回放判定：${replay.verdict}` };
}

function summarizeFailingChecks(replay: ReplayResult): string {
  const failing = replay.checks.filter((check) => check.status === "fail");
  if (failing.length === 0) return "无可用的检查明细";
  return failing.map((check) => `${check.name}: ${check.detail}`).join("；");
}

async function copyIfExists(from: string, to: string): Promise<void> {
  try {
    await cp(from, to, { force: true });
  } catch {
    // 源文件不存在就跳过：沙箱只要覆盖"将要被改的那部分资产"。
  }
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await readFile(path, "utf-8");
    return true;
  } catch {
    try {
      await readdir(path);
      return true;
    } catch {
      return false;
    }
  }
}
