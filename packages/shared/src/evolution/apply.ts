import { mkdir, readFile, readdir, rename, rm, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join, relative, resolve, sep } from "node:path";
import { evaluateReplayGate, type ReplayVerdict } from "./replay.js";
import {
  AGENTS_FILE_NAME,
  classifyEvolutionTarget,
  EVOLUTION_ROOT_SUBDIR,
  parseEvolutionProposal,
  validateEvolutionProposal,
  type EvolutionAssetKind,
  type EvolutionProposal,
} from "./proposal.js";

/**
 * 提案的落盘、应用与回滚（PRD-Luan-Work.md FR-18.E4 / E5 / E8 的最小可用形态）。
 *
 * 三件事必须成立，否则"自动进化"会变成不可控的写文件程序：
 *
 * 1. **先记账后动手**：应用前先写一条 `pending` 日志，写成功再补 `applied`。
 *    半途崩溃留下的 pending 是有信息的（能看出"这次可能写了但没记全"），
 *    而"先写文件再记账"崩在中间就什么都不剩。
 * 2. **回滚要能证明自己没被改过**：回滚前比对当前内容与 `after`，不一致就拒绝——
 *    否则会把用户在审批之后的手工修改一起抹掉。
 * 3. **应用是原子的**：同目录临时文件 + `rename`，避免半截文件被 Agent 读到。
 *
 * 日志是 `<root>/.evolution/journal.jsonl`，一行一条事件；同一 `applicationId` 的多行按时间折叠成一次应用。
 */

const JOURNAL_FILE_NAME = "journal.jsonl";
const PROPOSALS_DIR_NAME = "proposals";

export type EvolutionJournalEventType = "pending" | "applied" | "reverted";

export interface EvolutionJournalEvent {
  type: EvolutionJournalEventType;
  /** 谁触发了这次应用：人工审批（默认）还是策略自动（E4 的可选开启）。 */
  trigger?: "manual" | "auto";
  /** 回放证据（或显式跳过及其理由）；审批时它就是"凭什么应用"的答案。 */
  replay?: EvolutionReplayRecord;
  applicationId: string;
  proposalId: string;
  kind: EvolutionAssetKind;
  targetPath: string;
  at: string;
  before: string | null;
  after: string;
  rationale: string;
  evidence: readonly string[];
}

export type EvolutionReplayRecord =
  | { skipped: true; reason: string; forced?: boolean }
  | {
      skipped?: false;
      verdict: ReplayVerdict;
      runner: string;
      recordedAt: string;
      forced?: boolean;
    };

export interface EvolutionApplication {
  applicationId: string;
  replay?: EvolutionReplayRecord;
  trigger?: "manual" | "auto";
  proposalId: string;
  kind: EvolutionAssetKind;
  targetPath: string;
  status: EvolutionJournalEventType;
  appliedAt: string;
  before: string | null;
  after: string;
  rationale: string;
  evidence: readonly string[];
}

export function resolveEvolutionRoot(rootDir: string): string {
  return join(resolve(rootDir), EVOLUTION_ROOT_SUBDIR);
}

export function resolveEvolutionJournalPath(rootDir: string): string {
  return join(resolveEvolutionRoot(rootDir), JOURNAL_FILE_NAME);
}

/** 提案文件写入 `<root>/.evolution/proposals/<id>.json`，供人工审阅与后续 apply。 */
export async function writeEvolutionProposal(params: {
  rootDir: string;
  proposal: EvolutionProposal;
}): Promise<string> {
  const problems = validateEvolutionProposal(params.proposal);
  if (problems.length > 0) {
    throw new Error(`拒绝写入不合法的提案：${problems.join("；")}`);
  }
  const proposalsDir = join(resolveEvolutionRoot(params.rootDir), PROPOSALS_DIR_NAME);
  await mkdir(proposalsDir, { recursive: true });
  const filePath = join(proposalsDir, `${sanitizeId(params.proposal.id)}.json`);
  await writeFileAtomically(filePath, `${JSON.stringify(params.proposal, null, 2)}\n`);
  return filePath;
}

/**
 * 提案文件路径：id → 文件名要做净化（id 里常见 `/` 与 `:`）。
 *
 * 读与写必须用**同一个**解析函数——否则生成器写的文件，命令按 id 读不到
 * （踩过一次：`turn-failure:provider/rate_limit` 被当成路径去打开）。
 */
export function resolveEvolutionProposalPath(rootDir: string, proposalId: string): string {
  return join(resolveEvolutionRoot(rootDir), PROPOSALS_DIR_NAME, `${sanitizeId(proposalId)}.json`);
}

export async function readEvolutionProposals(rootDir: string): Promise<EvolutionProposal[]> {
  const proposalsDir = join(resolveEvolutionRoot(rootDir), PROPOSALS_DIR_NAME);
  let entries: string[];
  try {
    entries = await readdir(proposalsDir);
  } catch {
    return [];
  }
  const proposals: EvolutionProposal[] = [];
  for (const entry of entries.sort()) {
    if (!entry.endsWith(".json")) continue;
    try {
      const content = await readFile(join(proposalsDir, entry), "utf-8");
      proposals.push(parseEvolutionProposal(JSON.parse(content)));
    } catch {
      // 单个损坏的提案文件不应让整个列表消失；跳过它，其余照常返回。
    }
  }
  return proposals;
}

export async function applyEvolutionProposal(params: {
  rootDir: string;
  proposal: EvolutionProposal;
  now: () => Date;
  applicationId?: string;
  /**
   * 回放证据：**必填**。
   *
   * 类型上不给默认值，是为了让"绕过回放"必须被显式写出来（`skip: true` 还要求写理由），
   * 而不是某天被一个漏传的参数悄悄跳过——一个会自己改文件的系统不该有这种默认值。
   */
  replay: EvolutionReplayRecord;
  /** 为 true 时忽略 `degraded`/`inconclusive` 判定（需要调用方给出理由，见 replay.reason）。 */
  force?: boolean;
  /** 触发来源，默认 `manual`；自动应用必须显式写 `auto`（日志据此回答"谁改的"）。 */
  trigger?: "manual" | "auto";
}): Promise<EvolutionApplication> {
  const problems = validateEvolutionProposal(params.proposal);
  if (problems.length > 0) {
    throw new Error(`拒绝应用不合法的提案：${problems.join("；")}`);
  }
  const gate = gateFromReplayRecord(params.replay);
  if (!gate.allowed && params.force !== true) {
    throw new Error(`拒绝应用：${gate.reason}`);
  }

  const targetPath = resolveEvolutionTargetPath(params.rootDir, params.proposal.targetPath);
  const before = await readFileIfExists(targetPath);
  const applicationId = params.applicationId ?? randomUUID();
  const at = params.now().toISOString();

  const base = {
    applicationId,
    proposalId: params.proposal.id,
    kind: params.proposal.kind,
    targetPath: params.proposal.targetPath,
    at,
    before,
    after: params.proposal.after,
    rationale: params.proposal.rationale,
    evidence: params.proposal.evidence,
    replay: params.force === true ? { ...params.replay, forced: true } : params.replay,
    trigger: params.trigger ?? "manual",
  } satisfies Omit<EvolutionJournalEvent, "type">;

  await appendJournalEvent(params.rootDir, { ...base, type: "pending" });
  await mkdir(dirname(targetPath), { recursive: true });
  await writeFileAtomically(targetPath, params.proposal.after);
  await appendJournalEvent(params.rootDir, { ...base, type: "applied" });

  return { ...base, appliedAt: at, status: "applied" };
}

export async function revertEvolutionApplication(params: {
  rootDir: string;
  applicationId: string;
  now: () => Date;
}): Promise<EvolutionApplication> {
  const applications = await readEvolutionApplications(params.rootDir);
  const application = applications.find((item) => item.applicationId === params.applicationId);
  if (!application) throw new Error(`找不到应用记录：${params.applicationId}`);
  if (application.status !== "applied") {
    throw new Error(`这条应用当前状态是 ${application.status}，只有 applied 状态可以回滚`);
  }

  const targetPath = resolveEvolutionTargetPath(params.rootDir, application.targetPath);
  const current = await readFileIfExists(targetPath);
  if (current !== application.after) {
    throw new Error(`目标文件在应用之后被改过，拒绝回滚以免覆盖新内容：${application.targetPath}`);
  }

  if (application.before === null) {
    await unlink(targetPath);
  } else {
    await mkdir(dirname(targetPath), { recursive: true });
    await writeFileAtomically(targetPath, application.before);
  }

  const at = params.now().toISOString();
  await appendJournalEvent(params.rootDir, {
    applicationId: application.applicationId,
    at,
    after: application.after,
    before: application.before,
    evidence: application.evidence,
    kind: application.kind,
    proposalId: application.proposalId,
    rationale: application.rationale,
    targetPath: application.targetPath,
    type: "reverted",
  });

  return { ...application, status: "reverted" };
}

/** 读日志并折叠成"一次应用一行"；`pending` 说明上次崩在应用中途。 */
export async function readEvolutionApplications(rootDir: string): Promise<EvolutionApplication[]> {
  const content = await readFileIfExists(resolveEvolutionJournalPath(rootDir));
  if (content === null) return [];

  const byId = new Map<string, EvolutionApplication>();
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;
    let event: EvolutionJournalEvent;
    try {
      event = JSON.parse(trimmed) as EvolutionJournalEvent;
    } catch {
      // 半截行（崩溃在写入中途）跳过；日志是追加写的，不能因为一行坏了就丢掉全部历史。
      continue;
    }
    byId.set(event.applicationId, {
      applicationId: event.applicationId,
      appliedAt: event.at,
      ...(event.replay ? { replay: event.replay } : {}),
      ...(event.trigger ? { trigger: event.trigger } : {}),
      after: event.after,
      before: event.before,
      evidence: event.evidence ?? [],
      kind: event.kind,
      proposalId: event.proposalId,
      rationale: event.rationale,
      status: event.type,
      targetPath: event.targetPath,
    });
  }
  return [...byId.values()].sort((left, right) => left.appliedAt.localeCompare(right.appliedAt));
}

/**
 * 解析目标绝对路径，并做**第二道包含性检查**。
 *
 * `classifyEvolutionTarget` 已经从语言层面拒绝了越界路径；这里再确认拼出来的绝对路径
 * 仍然落在 rootDir 内——两层都通过才动手，避免以后有人改了白名单却忘了这里。
 */
export function resolveEvolutionTargetPath(rootDir: string, targetPath: string): string {
  const classification = classifyEvolutionTarget(targetPath);
  if (!classification.allowed) throw new Error(`目标路径被拒绝：${classification.reason}`);
  const root = resolve(rootDir);
  const absolute = resolve(root, targetPath);
  const inside = relative(root, absolute);
  if (inside.length === 0 || inside.startsWith(`..${sep}`) || inside === "..") {
    throw new Error(`目标路径落在工作区之外：${targetPath}`);
  }
  return absolute;
}

/**
 * 扫出工作区里现有的声明式资产路径（相对根，正斜杠）。
 *
 * 生成器需要它做两件事：告诉模型"要改就沿用原路径"，以及避免提案指向不存在的目录。
 * 只扫白名单目录、只收 `.md`，与边界规则同源。
 */
export async function listEvolutionAssetPaths(
  rootDir: string,
  options: { limit?: number } = {},
): Promise<string[]> {
  const root = resolve(rootDir);
  const found: string[] = [];
  const limit = options.limit ?? 200;

  const agentsFile = join(root, AGENTS_FILE_NAME);
  if (await pathExists(agentsFile)) found.push(AGENTS_FILE_NAME);

  for (const entry of DIRECTORY_SCAN_ROOTS) {
    found.push(...(await scanMarkdown(join(root, entry), entry)));
    if (found.length >= limit) break;
  }

  return found
    .map((path) => path.split(sep).join("/"))
    .sort((left, right) => left.localeCompare(right, "en"))
    .slice(0, limit);
}

/** 参与扫描的目录（与 `proposal.ts` 的白名单前缀一一对应）。 */
const DIRECTORY_SCAN_ROOTS = [
  "skills",
  ".agents/skills",
  "agents",
  ".luan/agents",
  "workflows",
  ".luan/workflows",
  "prompts",
  ".luan/prompts",
] as const;

async function scanMarkdown(absolute: string, relativePrefix: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(absolute, { withFileTypes: true });
  } catch {
    return [];
  }
  const paths: string[] = [];
  for (const entry of entries) {
    const childRelative = join(relativePrefix, entry.name);
    if (entry.isDirectory()) {
      paths.push(...(await scanMarkdown(join(absolute, entry.name), childRelative)));
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".md")) paths.push(childRelative);
  }
  return paths;
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await readFile(path, "utf-8");
    return true;
  } catch {
    return false;
  }
}

async function appendJournalEvent(rootDir: string, event: EvolutionJournalEvent): Promise<void> {
  const journalPath = resolveEvolutionJournalPath(rootDir);
  await mkdir(dirname(journalPath), { recursive: true });
  await writeFile(journalPath, `${JSON.stringify(event)}\n`, { encoding: "utf-8", flag: "a" });
}

async function readFileIfExists(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf-8");
  } catch {
    return null;
  }
}

async function writeFileAtomically(path: string, content: string): Promise<void> {
  const tempPath = join(dirname(path), `.${randomUUID().replace(/-/gu, "")}.tmp`);
  try {
    await writeFile(tempPath, content, "utf-8");
    await rename(tempPath, path);
  } catch (error) {
    await rm(tempPath, { force: true });
    throw error;
  }
}

/** 提案 id 会被拼进文件名：只允许安全字符，其余替换掉。 */
function sanitizeId(id: string): string {
  return id.replace(/[^A-Za-z0-9._-]+/gu, "_").slice(0, 120);
}

/** 把日志里的回放记录折成门槛判断；`skip` 与 `forced` 都算"没有可用证据"。 */
function gateFromReplayRecord(record: EvolutionReplayRecord): { allowed: boolean; reason: string } {
  if (record.skipped === true) {
    return { allowed: false, reason: `本次未做回放验证：${record.reason}` };
  }
  return evaluateReplayGate({
    replay: {
      checks: [],
      proposalId: "",
      recordedAt: record.recordedAt,
      runner: record.runner,
      targetPath: "",
      verdict: record.verdict,
    },
  });
}
