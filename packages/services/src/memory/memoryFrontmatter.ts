import { isMap, parse as parseYaml, parseDocument } from "yaml";
import {
  PROJECT_MEMORY_TYPES,
  type ProjectMemoryMetadata,
  type ProjectMemoryType,
} from "./memory.js";

/**
 * 记忆文件的 frontmatter 读写（PRD-Luan-Work.md FR-18.M4）。
 *
 * 形态与 core 侧写入的记忆文件一致：`name` / `description` 在顶层，
 * `metadata` 映射里放 `type`、`node_type`、`originSessionId`，以及这里的 `pinned` / `ignored`。
 *
 * 两条刻意的处理：
 *
 * 1. **只改 frontmatter，正文原样保留**：用 `parseDocument` 就地修改而不是"读成对象再整篇重写"，
 *    未知键（`node_type`、未来新增字段）与正文的换行风格都不会被这次编辑抹掉。
 * 2. **取消标记就删键**：`pinned: false` 写成"删掉 `pinned`"，让默认状态没有多余键，
 *    文件 diff 只在真正勾选过时才出现。
 */

/** 与 core 的 `MEMORY_FRONTMATTER_PATTERN` 同形：开头 `---`、一段内容、闭合 `---`。 */
const MEMORY_FRONTMATTER_PATTERN =
  /^(\uFEFF?---(?:\r\n|\n))([\s\S]*?)((?:\r\n|\n)---)(?=(?:\r\n|\n)|$)/u;

/**
 * 取出正文（去掉开头的 frontmatter 块）。没有 frontmatter 时原样返回。
 *
 * 合并要用它：把来源**整篇**（含 frontmatter）追加到目标正文之后，会在文件中间
 * 插入第二个 `---` 块，整份文件从此不再有合法 frontmatter。
 */
export function readProjectMemoryBody(content: string): string {
  const match = MEMORY_FRONTMATTER_PATTERN.exec(content);
  if (!match) {
    return content;
  }
  return content.slice(match[0].length).replace(/^(?:\r?\n)+/u, "");
}

export function readProjectMemoryMetadata(content: string): ProjectMemoryMetadata {
  const frontmatter = readFrontmatterBlock(content);
  if (frontmatter === undefined) {
    return { pinned: false, ignored: false };
  }

  let parsed: unknown;
  try {
    parsed = parseYaml(frontmatter);
  } catch {
    // frontmatter 不是合法 YAML 时按"没有元数据"处理：条目仍然可见，只是没有标记。
    return { pinned: false, ignored: false };
  }
  if (!isRecord(parsed)) {
    return { pinned: false, ignored: false };
  }

  const metadata = isRecord(parsed.metadata) ? parsed.metadata : undefined;
  const description = scalarString(parsed.description);
  const typeCandidate = metadata?.type ?? parsed.type;
  const originSessionId = scalarString(metadata?.originSessionId ?? parsed.originSessionId);
  // 生命周期字段（FR-18.M3）：置信度必须是 0–1 的有限数，过期时间必须是可解析的时间戳；
  // 解析不出来就当"没评过"，而不是退化成一个会被误判的默认值（例如 0 或过期）。
  const confidence = readConfidence(metadata?.confidence ?? parsed.confidence);
  const expiresAtMs = readTimestamp(metadata?.expiresAt ?? parsed.expiresAt);

  return {
    ...(description ? { description } : {}),
    ...(isProjectMemoryType(typeCandidate) ? { type: typeCandidate } : {}),
    pinned: readBoolean(metadata?.pinned ?? parsed.pinned),
    ignored: readBoolean(metadata?.ignored ?? parsed.ignored),
    ...(confidence !== undefined ? { confidence } : {}),
    ...(expiresAtMs !== undefined ? { expiresAtMs } : {}),
    ...(readBoolean(metadata?.invalidated ?? parsed.invalidated) ? { invalidated: true } : {}),
    ...(originSessionId ? { originSessionId } : {}),
  };
}

/**
 * 写入生命周期字段（FR-18.M3）：置信度、过期时间、失效标记。
 *
 * 与 {@link applyProjectMemoryFlags} 同一套手法（就地改 frontmatter、正文一字不动），
 * 差别只在值的类型：这里是**数字与时间字符串**，而且 `null` 有明确含义——"清掉这个字段"
 * （例如把已经失效的条目标回可用）。因此不能沿用"只写 true"的简化写法。
 */
export function applyProjectMemoryLifecycle(
  content: string,
  lifecycle: {
    /** 0–1；`null` 表示清掉评分。 */
    confidence?: number | null;
    /** ISO 时间；`null` 表示清掉过期时间。 */
    expiresAt?: string | null;
    invalidated?: boolean;
  },
): string {
  const match = MEMORY_FRONTMATTER_PATTERN.exec(content);
  const lineEnding = match?.[1]?.endsWith("\r\n") ? "\r\n" : "\n";

  if (!match) {
    const lines = ["metadata:", ...lifecycleLines(lifecycle)];
    if (lines.length === 1) return content;
    return `---${lineEnding}${lines.join(lineEnding)}${lineEnding}---${lineEnding}${lineEnding}${content}`;
  }

  const opening = match[1]!;
  const frontmatter = match[2]!;
  const closing = match[3]!;
  const document = parseDocument(frontmatter);
  if (document.errors.length > 0) {
    throw new Error("Project Memory frontmatter is not valid YAML, refusing to rewrite it");
  }
  if (document.get("metadata", true) === undefined) document.set("metadata", {});
  const metadata = document.get("metadata", true);
  if (!isMap(metadata)) {
    throw new Error("Project Memory frontmatter metadata is not a mapping, refusing to rewrite it");
  }

  if (lifecycle.confidence !== undefined) {
    if (lifecycle.confidence === null) metadata.delete("confidence");
    else metadata.set("confidence", lifecycle.confidence);
  }
  if (lifecycle.expiresAt !== undefined) {
    if (lifecycle.expiresAt === null) metadata.delete("expiresAt");
    else metadata.set("expiresAt", lifecycle.expiresAt);
  }
  if (lifecycle.invalidated !== undefined) {
    if (lifecycle.invalidated) metadata.set("invalidated", true);
    else metadata.delete("invalidated");
  }

  const serialized = document.toString().replace(/\n$/u, "").replace(/\n/gu, lineEnding);
  return `${opening}${serialized}${closing}${content.slice(match[0].length)}`;
}

function lifecycleLines(lifecycle: {
  confidence?: number | null;
  expiresAt?: string | null;
  invalidated?: boolean;
}): string[] {
  const lines: string[] = [];
  if (typeof lifecycle.confidence === "number") lines.push(`  confidence: ${lifecycle.confidence}`);
  if (typeof lifecycle.expiresAt === "string") lines.push(`  expiresAt: ${lifecycle.expiresAt}`);
  if (lifecycle.invalidated === true) lines.push("  invalidated: true");
  return lines;
}

/**
 * 写入固定 / 忽略标记，返回完整的新文件内容。
 *
 * 文件没有 frontmatter 时补一个最小块（否则标记无处可放）；正文一字不动。
 */
export function applyProjectMemoryFlags(
  content: string,
  flags: { pinned?: boolean; ignored?: boolean },
): string {
  const match = MEMORY_FRONTMATTER_PATTERN.exec(content);
  const lineEnding = match?.[1]?.endsWith("\r\n") ? "\r\n" : "\n";

  if (!match) {
    const frontmatterLines = ["metadata:", ...flagLines(flags)].join(lineEnding);
    return `---${lineEnding}${frontmatterLines}${lineEnding}---${lineEnding}${lineEnding}${content}`;
  }

  const opening = match[1]!;
  const frontmatter = match[2]!;
  const closing = match[3]!;
  const document = parseDocument(frontmatter);
  if (document.errors.length > 0) {
    throw new Error("Project Memory frontmatter is not valid YAML, refusing to rewrite it");
  }

  if (document.get("metadata", true) === undefined) {
    document.set("metadata", {});
  }
  const metadata = document.get("metadata", true);
  if (!isMap(metadata)) {
    throw new Error("Project Memory frontmatter metadata is not a mapping, refusing to rewrite it");
  }

  for (const [key, value] of Object.entries(flags)) {
    if (value === undefined) continue;
    if (value) {
      metadata.set(key, true);
    } else {
      metadata.delete(key);
    }
  }

  const serialized = document.toString().replace(/\n$/u, "").replace(/\n/gu, lineEnding);
  return `${opening}${serialized}${closing}${content.slice(match[0].length)}`;
}

function flagLines(flags: { pinned?: boolean; ignored?: boolean }): string[] {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(flags)) {
    if (value === true) lines.push(`  ${key}: true`);
  }
  return lines;
}

function readFrontmatterBlock(content: string): string | undefined {
  return MEMORY_FRONTMATTER_PATTERN.exec(content)?.[2];
}

function isProjectMemoryType(value: unknown): value is ProjectMemoryType {
  return typeof value === "string" && (PROJECT_MEMORY_TYPES as readonly string[]).includes(value);
}

function readBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  // loose frontmatter 里 `pinned: "true"` 与 `pinned: true` 都出现过，两种都认。
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return false;
}

function scalarString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readConfidence(value: unknown): number | undefined {
  const numeric =
    typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(numeric)) return undefined;
  if (numeric < 0 || numeric > 1) return undefined;
  return numeric;
}

function readTimestamp(value: unknown): number | undefined {
  if (typeof value !== "string" || value.trim().length === 0) return undefined;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
