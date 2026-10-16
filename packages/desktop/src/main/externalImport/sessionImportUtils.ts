/**
 * 外部来源会话解析的公共工具。
 *
 * 各来源的 jsonl 布局差异很大，但"读行 / 判类型 / 取时间戳 / 认工作目录"这几件事完全同构；
 * 各来源解析器只负责回答"哪一行是用户说的话、哪一行是助手说的话"。
 */
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import type { ExternalImportedSessionMessage } from "@quin/shared";

export type JsonRecord = Record<string, unknown>;

export function isObjectRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readTrimmedString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readFiniteNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/**
 * 时间戳归一化：来源既有 ms 也有 s，也有 ISO 字符串。
 * 无法判定量级时返回 undefined，让调用方回落到文件 mtime，而不是编一个时间出来。
 */
export function toTimestampMs(value: unknown): number | undefined {
  const numeric = readFiniteNumber(value);
  if (numeric !== undefined) {
    if (numeric > 1_000_000_000_000) {
      return Math.trunc(numeric);
    }
    if (numeric > 1_000_000_000) {
      return Math.trunc(numeric * 1000);
    }
    return undefined;
  }

  const text = readTrimmedString(value);
  if (!text) {
    return undefined;
  }
  const parsed = Date.parse(text);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function firstTimestamp(values: readonly unknown[]): number | undefined {
  for (const value of values) {
    const timestamp = toTimestampMs(value);
    if (timestamp !== undefined) {
      return timestamp;
    }
  }
  return undefined;
}

export async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

export async function statOrNull(target: string) {
  try {
    return await stat(target);
  } catch {
    return null;
  }
}

/** 读取 jsonl：坏行直接跳过，不让一行脏数据毁掉整条会话。 */
export async function readJsonLines(filePath: string): Promise<JsonRecord[]> {
  let raw: string;
  try {
    raw = await readFile(filePath, "utf8");
  } catch {
    return [];
  }
  const records: JsonRecord[] = [];
  for (const line of raw.split(/\r?\n/u)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (isObjectRecord(parsed)) {
        records.push(parsed);
      }
    } catch {
      // 单行损坏按噪音处理：jsonl 是追加写的，尾部半行是常态。
    }
  }
  return records;
}

export async function readJsonFile(filePath: string): Promise<JsonRecord | null> {
  try {
    const parsed: unknown = JSON.parse(await readFile(filePath, "utf8"));
    return isObjectRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * 递归收集文件。
 *
 * 各来源的会话目录层级都不深（最多 4~5 层），但存在 `.index-cache` 这类非会话目录，
 * 因此由调用方用 `shouldDescend` 决定哪些目录不进去。
 */
export async function collectFiles(
  rootDir: string,
  options: {
    maxDepth: number;
    matches: (fileName: string) => boolean;
    shouldDescend?: (dirName: string) => boolean;
  },
): Promise<string[]> {
  const results: string[] = [];

  const walk = async (dir: string, depth: number): Promise<void> => {
    if (depth > options.maxDepth) {
      return;
    }
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const absolute = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (options.shouldDescend && !options.shouldDescend(entry.name)) {
          continue;
        }
        await walk(absolute, depth + 1);
        continue;
      }
      if (entry.isFile() && options.matches(entry.name)) {
        results.push(absolute);
      }
    }
  };

  await walk(rootDir, 0);
  return results;
}

/** DeepSeek Harness 的会话是 zstd 压缩的 `.jsonl.zstd`，和 `.jsonl` 一样算一条记录。 */
export function isSessionRecordFileName(fileName: string): boolean {
  return fileName.endsWith(".jsonl") || fileName.endsWith(".jsonl.zstd");
}

/**
 * 粗略统计目录下的会话文件数（只给"没有解析器的来源"做检测计数用）。
 *
 * 有解析器的来源必须走解析器的 `listSessionFiles()`：两处口径不一致会让 UI 出现
 * "检测到 3 条、能导入 0 条"这种对不上的数字。
 */
export async function countJsonlFiles(dir: string, depth: number): Promise<number> {
  if (depth > 4) return 0;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  let count = 0;
  for (const entry of entries) {
    const absolute = join(dir, entry.name);
    if (entry.isDirectory()) count += await countJsonlFiles(absolute, depth + 1);
    else if (entry.isFile() && isSessionRecordFileName(entry.name)) count += 1;
  }
  return count;
}

const SYSTEM_REMINDER_BLOCK_RE = /<system-reminder\b[^>]*>[\s\S]*?<\/system-reminder>/giu;
const USER_INFO_BLOCK_RE = /<user_info\b[^>]*>[\s\S]*?<\/user_info>/giu;
const ENVIRONMENT_CONTEXT_BLOCK_RE =
  /<environment_context\b[^>]*>[\s\S]*?<\/environment_context>/giu;
const TASK_NOTIFICATION_BLOCK_RE =
  /<task-notification\b[^>]*>[\s\S]*?<\/task-notification>/giu;
const PLUGIN_REFERENCE_BLOCK_RE =
  /<plugin_reference\b[^>]*>[\s\S]*?<\/plugin_reference>/giu;

/**
 * 只剥"整段都是注入上下文"的用户消息。
 *
 * 各来源都会把 system-reminder / user_info / environment_context / task-notification /
 * plugin_reference 这类框架注入写成**用户角色**（因为模型侧就是这么看的）。原样导入会让
 * 聊天记录里全是提示词噪音，所以这里判断"剥掉这些块之后还剩不剩人话"——
 * 剩了就是用户真说的，没剩就整条丢掉。
 */
export function stripInjectedUserContext(text: string): string {
  const stripped = text
    .replace(SYSTEM_REMINDER_BLOCK_RE, " ")
    .replace(USER_INFO_BLOCK_RE, " ")
    .replace(ENVIRONMENT_CONTEXT_BLOCK_RE, " ")
    .replace(TASK_NOTIFICATION_BLOCK_RE, " ")
    .replace(PLUGIN_REFERENCE_BLOCK_RE, " ")
    .replace(/\r\n/gu, "\n")
    .trim();
  return stripped;
}

/**
 * "整条即注入"的开头前缀：只要消息以它们开头，就整条丢弃。
 *
 * 这几个前缀全部是框架生成的注入句式（工具提醒、生成式参考清单、续写通知、目标状态播报、
 * fork 通知），实测命中的消息**整条都只是这段注入**，真实用户输入不会以它们开头。
 * 因此按 `^` 前缀判定整条丢弃是安全的——不需要去猜注入正文到哪里结束。
 */
const WHOLE_MESSAGE_INJECTION_PREFIXES = [
  "The TodoWrite tool hasn't been used recently",
  "Available agent types for the Agent tool:",
  "This session is being continued from a previous conversation",
  "The active session goal is",
  "The session goal is active again",
  "This session was forked from a previous session message.",
] as const;

/**
 * "整条即注入"的框架句式：`Called the <tool> tool with the following input: …`。
 *
 * 该句式**锚定行首**匹配，命中即整条丢弃。实测命中的 12k / 14k 字符消息，句式之后整段都是
 * **工具回执**（`110\t` / `448\t[448] 2614.51 -> 2615.49 (  0.98s) | item 3` 这类行号制表符
 * 工具输出），没有任何用户文本，所以只剥首行是不够的、会漏出整段工具输出。
 * 真实用户不可能以这句式开头，锚定行首整条丢弃是安全的——不要写成会误命中用户正文的宽松模式。
 */
const WHOLE_MESSAGE_INJECTION_RE = /^Called the [^\n]+? tool with the following input:/u;

/**
 * 判定一条 user 消息剥掉注入后是否还该留下。
 *
 * 与 `stripInjectedUserContext` 的分工：
 * - 后者是**块剥离器**：只剥有标记的注入块，保留剩下的人话；
 * - 本函数是**整条判定器**：先复用块剥离，再处理某些来源**没有块标记的裸文本注入**——
 *   命中"整条即注入"的前缀或句式就整条丢弃，否则保留剥完块之后的正文。
 *
 * 返回 `null` 表示"这条消息整条都是注入，调用方应丢弃"；返回字符串则是可见正文。
 *
 * 边界原则：只做**整条匹配**，不做前缀剥离。少留一段噪音是可接受的，
 * 把用户真说的话当成注入丢掉是不可接受的；同理，把整段工具回执当用户文本留下也不行。
 */
export function dropInjectedUserMessage(text: string): string | null {
  const stripped = stripInjectedUserContext(text);
  if (!stripped) {
    return null;
  }

  if (
    WHOLE_MESSAGE_INJECTION_PREFIXES.some((prefix) => stripped.startsWith(prefix)) ||
    WHOLE_MESSAGE_INJECTION_RE.test(stripped)
  ) {
    return null;
  }

  return stripped;
}

function normalizeVisibleText(text: string): string {
  return text.replace(/\r\n/gu, "\n").trim();
}

/**
 * 从 `{type: "text", text}` 这类内容块数组里拼出可见正文。
 *
 * `acceptedTypes` 由各来源决定：助手回复只认 text（thinking 不是用户可见回复），
 * 用户输入则可能是 `input_text` / `text` / 纯字符串。
 */
export function extractTextFromContentBlocks(
  content: unknown,
  acceptedTypes: readonly string[],
): string {
  if (typeof content === "string") {
    return normalizeVisibleText(content);
  }
  if (!Array.isArray(content)) {
    return "";
  }

  const parts: string[] = [];
  for (const item of content) {
    if (typeof item === "string") {
      const normalized = normalizeVisibleText(item);
      if (normalized) {
        parts.push(normalized);
      }
      continue;
    }
    if (!isObjectRecord(item)) {
      continue;
    }
    const type = readTrimmedString(item.type)?.toLowerCase();
    if (type && !acceptedTypes.includes(type)) {
      continue;
    }
    const text = readTrimmedString(item.text);
    if (text) {
      parts.push(text);
    }
  }
  return normalizeVisibleText(parts.join("\n\n"));
}

/** 内容块类型比对：各来源大小写不一致（codex 用 `Text`，其余用 `text`）。 */
export function matchesAnyType(value: unknown, accepted: readonly string[]): boolean {
  const type = readTrimmedString(value)?.toLowerCase();
  return type !== undefined && accepted.includes(type);
}

export function basenameWithoutExtension(filePath: string, extension: string): string {
  const name = filePath.replace(/\\/gu, "/").split("/").pop() ?? filePath;
  return name.toLowerCase().endsWith(extension.toLowerCase())
    ? name.slice(0, name.length - extension.length)
    : name;
}

/** 解析失败统一抛这个：调用方按"这条会话导不动"如实上报，不吞成 0 条。 */
export function emptySessionError(sourceId: string, sessionId: string): Error {
  return new Error(`[external-import] ${sourceId} session ${sessionId} 没有可导入的可见消息`);
}

/** 解析器产出的原始可见消息；时间戳允许缺失，由 `finalizeVisibleMessages` 统一补齐。 */
export interface RawVisibleMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: number;
}

/**
 * 把逐条可见消息收敛成可落盘的形态。
 *
 * 两件事：
 * 1. **合并连续助手消息**——多数来源会把助手一次回答拆成多条事件（先 reasoning 后 text、
 *    或多次 text 分片）。不合并的话，导入后的聊天记录会被切成很多碎片气泡，看起来像坏了。
 *    合并时用空行（`\n\n`）分隔，与一条消息内多个 text part 的拼接口径一致：
 *    零分隔会把两次回复的边界粘掉，整段读起来像一句连续的话。
 * 2. **补单调不减的时间戳**——来源日志偶尔漏写 time（注入、聚合后的分片最常缺）。
 *    留空会让落库层把整段历史压到同一个时间点上，导入后的会话排序就乱了。
 */
export function finalizeVisibleMessages(
  items: readonly RawVisibleMessage[],
  fallbackStart: number,
): ExternalImportedSessionMessage[] {
  const merged: RawVisibleMessage[] = [];
  for (const item of items) {
    const previous = merged.at(-1);
    if (item.role === "assistant" && previous?.role === "assistant") {
      merged[merged.length - 1] = {
        role: "assistant",
        content: `${previous.content}\n\n${item.content}`,
        timestamp: item.timestamp ?? previous.timestamp,
      };
      continue;
    }
    merged.push({ ...item });
  }

  let cursor = fallbackStart;
  return merged.map((item) => {
    const timestamp = item.timestamp !== undefined && item.timestamp > 0 ? item.timestamp : cursor;
    cursor = Math.max(cursor, timestamp);
    return { role: item.role, content: item.content, timestamp };
  });
}
