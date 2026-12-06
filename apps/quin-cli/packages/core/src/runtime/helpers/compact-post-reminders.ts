import { ESTIMATED_TOKEN_CHAR_DIVISOR } from "@quin/shared";
import type { ReadFileStateEntry, ReadFileStateMap } from "../deps.js";
import {
  systemReminderAttachmentEntry,
  type RuntimeAttachmentEntry,
  type RuntimeMessageEntry,
} from "../../agent/message-history.js";

export function buildPostCompactReadStateReminderEntries(input: {
  maxFileApproxTokens?: number;
  maxFiles?: number;
  maxTotalApproxTokens?: number;
  preservedEntries?: readonly RuntimeMessageEntry[];
  readFileState?: ReadFileStateMap;
}): RuntimeMessageEntry[] {
  const readFileState = input.readFileState;
  if (!readFileState || readFileState.size === 0) {
    return [];
  }

  const maxFiles = input.maxFiles ?? 5;
  const maxFileApproxTokens = input.maxFileApproxTokens ?? 5_000;
  const maxTotalApproxTokens = input.maxTotalApproxTokens ?? 50_000;
  const selected: RuntimeMessageEntry[] = [];
  let totalApproxTokens = 0;
  const preservedReadFilePaths = collectPreservedReadFilePaths(input.preservedEntries ?? []);

  const candidates = Array.from(readFileState.values())
    .filter(isPostCompactReadReminderCandidate)
    .filter((entry) => !shouldSkipPostCompactReadStatePath(entry.path))
    .filter((entry) => !preservedReadFilePaths.has(normalizePostCompactReadStatePath(entry.path)))
    .sort((left, right) => right.readAt.getTime() - left.readAt.getTime());

  for (const entry of candidates) {
    if (selected.length >= maxFiles) break;

    // 冷恢复或 rewind 从新快照重建的记录只有正文哈希，没有正文可投影：只能放引用提示，
    // 让模型真需要时自己 Read 一次（同比重、同名额，只是不占正文预算）。
    const content = entry.content;
    if (content === undefined) {
      selected.push(...buildFileReferenceEntries(formatUnavailableContentReference(entry)));
      continue;
    }

    const approxTokens = Math.ceil(content.length / ESTIMATED_TOKEN_CHAR_DIVISOR);
    if (approxTokens > maxFileApproxTokens) {
      selected.push(...buildFileReferenceEntries(formatCompactFileReference(entry)));
      continue;
    }
    if (totalApproxTokens + approxTokens > maxTotalApproxTokens) {
      selected.push(...buildFileReferenceEntries(formatCompactFileReference(entry)));
      continue;
    }

    totalApproxTokens += approxTokens;
    selected.push(...buildReadStateProjectionEntries(entry, content));
  }

  return selected;
}

/** 正文是两条（调用说明、结果），来源 resume_referenced_session_context，在 user 侧。 */
function buildReadStateProjectionEntries(
  entry: ReadFileStateEntry,
  content: string,
): RuntimeAttachmentEntry[] {
  const projection = addReadLineNumbers(content, readStateStartLine(entry.offset));
  return [
    buildPostCompactReadStateEntry(
      `Called the Read tool with the following input: ${formatFileStateInput(entry)}`,
    ),
    buildPostCompactReadStateEntry(`Result of calling the Read tool:\n${projection}`),
  ];
}

/**
 * 引用提示是一条单独来源（compact_file_reference）：它只是"文件太大没带正文"的注记，
 * 和补回的读文件结果形态不同。修复原因：原来正文是一条 \n 相连的 system 附件，
 * 模型看到的补回和真实的 Read 结果形态不一致。
 */
function buildFileReferenceEntries(content: string): RuntimeAttachmentEntry[] {
  return [systemReminderAttachmentEntry("compact_file_reference", content)];
}

function buildPostCompactReadStateEntry(content: string): RuntimeAttachmentEntry {
  return systemReminderAttachmentEntry("resume_referenced_session_context", content);
}

function formatCompactFileReference(entry: ReadFileStateEntry): string {
  return `Note: ${entry.path} was read before the last conversation was summarized, but the contents are too large to include. Use Read tool if you need to access it.`;
}

/** 记录里没有正文（冷恢复只有哈希）：不能说"内容太大"，只说明这里拿不到正文并引导重新 Read。 */
function formatUnavailableContentReference(entry: ReadFileStateEntry): string {
  return `Note: ${entry.path} was read before the last conversation was summarized, but its contents are not available here. Use Read tool if you need to access it.`;
}

function isPostCompactReadReminderCandidate(entry: ReadFileStateEntry): boolean {
  return entry.sourceTool === undefined || entry.sourceTool === "Read";
}

function collectPreservedReadFilePaths(entries: readonly RuntimeMessageEntry[]): Set<string> {
  const paths = new Set<string>();
  for (const entry of entries) {
    if (!("message" in entry)) continue;
    if (entry.message.role !== "assistant" || !entry.message.toolCalls) continue;
    for (const toolCall of entry.message.toolCalls) {
      if (toolCall.name !== "Read") continue;
      const filePath = readToolCallFilePath(toolCall.input);
      if (filePath) paths.add(normalizePostCompactReadStatePath(filePath));
    }
  }
  return paths;
}

function readToolCallFilePath(input: unknown): string | undefined {
  if (input === null || typeof input !== "object") return undefined;
  const filePath = (input as { file_path?: unknown }).file_path;
  return typeof filePath === "string" && filePath.length > 0 ? filePath : undefined;
}

function formatFileStateInput(entry: ReadFileStateEntry): string {
  return JSON.stringify({
    file_path: entry.path,
    ...(entry.offset === undefined ? {} : { offset: entry.offset }),
    ...(entry.limit === undefined ? {} : { limit: entry.limit }),
  });
}

function readStateStartLine(offset: number | undefined): number {
  if (offset === 0) return 0;
  if (offset !== undefined && offset > 1) return Math.trunc(offset);
  return 1;
}

function addReadLineNumbers(content: string, startLine: number): string {
  return content
    .split(/\r?\n/)
    .map((line, index) => `${index + startLine}\t${line}`)
    .join("\n");
}

function shouldSkipPostCompactReadStatePath(filePath: string): boolean {
  const normalized = normalizePostCompactReadStatePath(filePath);
  return (
    normalized.includes("/.codex/memories/") ||
    normalized.includes("/docs/superpowers/plans/") ||
    normalized.includes("/.git/")
  );
}

function normalizePostCompactReadStatePath(filePath: string): string {
  return filePath.replace(/\\/g, "/");
}
