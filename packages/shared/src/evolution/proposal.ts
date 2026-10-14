/**
 * 进化提案的模型与**硬边界**（PRD-Luan-Work.md FR-18.E2 / E7）。
 *
 * 这是整个进化能力里最需要被限制住的一块。PRD 写得很明确：
 *
 * ```
 * 进化 = 对「声明式资产」的改进，不是对「程序代码」的改进
 * ```
 *
 * 所以边界不是"尽量别改代码"，而是**按路径白名单拒绝**：只有列在这里的目录与扩展名能被提案命中。
 * 拒绝时给出**具体原因**（哪一段不允许），而不是一个笼统的 false——审批界面要把原因原样展示给用户。
 *
 * 这份模型是纯函数：解析、分类、校验都不碰磁盘，便于在任何入口（CLI / 应用内 / 未来的生成器）复用。
 */

export const EVOLUTION_ASSET_KINDS = [
  "agents-rule",
  "skill",
  "subagent-profile",
  "workflow-template",
  "prompt-snippet",
] as const;

export type EvolutionAssetKind = (typeof EVOLUTION_ASSET_KINDS)[number];

/** 提案与日志落在工作区根的哪个子目录（不在这个目录里的东西永远不被进化触碰）。 */
export const EVOLUTION_ROOT_SUBDIR = ".evolution";

/** 只有 Markdown 声明式资产允许被提案修改；程序代码与配置一律不在白名单内。 */
const ALLOWED_EXTENSION = ".md";

/**
 * 目录 → 资产种类。顺序有意义：先匹配更具体的前缀。
 * `AGENTS.md` 是根级文件，单独判定。
 */
const DIRECTORY_KINDS: ReadonlyArray<{ prefix: string; kind: EvolutionAssetKind }> = [
  { kind: "skill", prefix: ".agents/skills/" },
  { kind: "skill", prefix: "skills/" },
  { kind: "subagent-profile", prefix: ".luan/agents/" },
  { kind: "subagent-profile", prefix: "agents/" },
  { kind: "workflow-template", prefix: ".luan/workflows/" },
  { kind: "workflow-template", prefix: "workflows/" },
  { kind: "prompt-snippet", prefix: ".luan/prompts/" },
  { kind: "prompt-snippet", prefix: "prompts/" },
];

export const AGENTS_FILE_NAME = "AGENTS.md";

export interface EvolutionProposal {
  /** 提案标识（由生成器给，也用于回落日志关联）。 */
  id: string;
  kind: EvolutionAssetKind;
  /** 相对工作区根的声明式资产路径。 */
  targetPath: string;
  /** 一句话说清改什么（审批界面的第一行）。 */
  summary: string;
  /** 依据：为什么这条提案值得做（引用信号）。 */
  rationale: string;
  /** 支撑依据的样本（turn id、工具失败信息等）。 */
  evidence: readonly string[];
  /** 目标文件的**完整新内容**；新增文件时就是全文。 */
  after: string;
  risk: "low" | "medium" | "high";
}

export type EvolutionTargetClassification =
  | { allowed: true; kind: EvolutionAssetKind }
  | { allowed: false; reason: string };

/**
 * 判定一个相对路径能不能被进化修改。**这是安全边界，不是建议。**
 *
 * 拒绝的形态（每条都有用例）：绝对路径、盘符、反斜杠、`..` 上跳、NUL、
 * 非 `.md` 扩展名、不在白名单目录内的路径、以及把 `AGENTS.md` 写成别的目录。
 */
export function classifyEvolutionTarget(targetPath: string): EvolutionTargetClassification {
  const raw = targetPath.trim();
  if (raw.length === 0) return denied("路径为空");
  if (raw.includes("\0")) return denied("路径包含 NUL 字符");
  if (raw.includes("\\")) return denied("路径使用反斜杠；进化只接受正斜杠相对路径");
  if (raw.startsWith("/") || /^[a-zA-Z]:/u.test(raw)) return denied("只接受相对工作区根的路径");

  const normalized = raw.replace(/^\.\//u, "");
  const segments = normalized.split("/");
  if (segments.some((segment) => segment.length === 0 || segment === "." || segment === "..")) {
    return denied("路径包含空段、`.` 或 `..`");
  }

  if (normalized === AGENTS_FILE_NAME) return { allowed: true, kind: "agents-rule" };
  if (!normalized.endsWith(ALLOWED_EXTENSION)) {
    return denied(`只允许 ${ALLOWED_EXTENSION} 声明式资产；程序代码与配置不在白名单内`);
  }

  for (const entry of DIRECTORY_KINDS) {
    if (normalized.startsWith(entry.prefix) && normalized.length > entry.prefix.length) {
      return { allowed: true, kind: entry.kind };
    }
  }
  return denied(
    "路径不在任何声明式资产目录内（skills / agents / workflows / prompts / AGENTS.md）",
  );
}

/** 提案自洽性校验。返回问题清单（空数组表示通过），供 CLI 与审批界面共用。 */
export function validateEvolutionProposal(proposal: EvolutionProposal): string[] {
  const problems: string[] = [];
  if (proposal.id.trim().length === 0) problems.push("提案缺少 id");
  if (proposal.summary.trim().length === 0)
    problems.push("提案缺少 summary（审批界面的第一行不能是空的）");
  if (proposal.rationale.trim().length === 0)
    problems.push("提案缺少 rationale（没有依据的改动不该被审批）");
  if (proposal.after.trim().length === 0)
    problems.push("提案的 after 为空；删除资产请显式走删除流程，而不是写入空文件");

  const classification = classifyEvolutionTarget(proposal.targetPath);
  if (!classification.allowed) {
    problems.push(`目标路径被拒绝：${classification.reason}`);
  } else if (classification.kind !== proposal.kind) {
    problems.push(
      `kind 与目标路径不一致：路径判定为 ${classification.kind}，提案声明为 ${proposal.kind}`,
    );
  }
  return problems;
}

/**
 * 从磁盘上的 JSON 还原一份提案。
 *
 * 逐字段检查而不是"信任文件内容"：提案文件可能是人写的、也可能是生成器写的，
 * 越界路径必须在**进入应用流程之前**就被拦住。
 */
export function parseEvolutionProposal(value: unknown): EvolutionProposal {
  if (!isRecord(value)) throw new Error("提案必须是一个 JSON 对象");
  const kind = value.kind;
  if (typeof kind !== "string" || !(EVOLUTION_ASSET_KINDS as readonly string[]).includes(kind)) {
    throw new Error(`提案的 kind 无效：${String(kind)}`);
  }
  const risk = value.risk;
  if (risk !== "low" && risk !== "medium" && risk !== "high") {
    throw new Error(`提案的 risk 无效：${String(risk)}`);
  }
  const proposal: EvolutionProposal = {
    id: requireString(value, "id"),
    kind: kind as EvolutionAssetKind,
    targetPath: requireString(value, "targetPath"),
    summary: requireString(value, "summary"),
    rationale: requireString(value, "rationale"),
    evidence: readStringArray(value.evidence),
    after: requireString(value, "after"),
    risk,
  };
  const problems = validateEvolutionProposal(proposal);
  if (problems.length > 0) {
    throw new Error(`提案不合法：${problems.join("；")}`);
  }
  return proposal;
}

function requireString(value: Record<string, unknown>, key: string): string {
  const field = value[key];
  if (typeof field !== "string") throw new Error(`提案字段 ${key} 必须是字符串`);
  return field;
}

function readStringArray(value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error("提案字段 evidence 必须是字符串数组");
  return value.filter((item): item is string => typeof item === "string");
}

function denied(reason: string): EvolutionTargetClassification {
  return { allowed: false, reason };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
