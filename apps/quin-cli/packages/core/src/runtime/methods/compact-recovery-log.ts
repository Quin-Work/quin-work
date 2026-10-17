// apps/quin-cli/packages/core/src/runtime/methods/compact-recovery-log.ts
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { modelMessageContentToText } from "@quin/contracts";
import { buildRecoveryFooter } from "../../compact/kimi-prompt.js";
import type { RecoveryWindow } from "../../compact/kimi-prompt.js";
import { isRuntimeAttachmentEntry } from "../../agent/message-history.js";
import type { RuntimeMessageEntry } from "../../agent/message-history.js";

export interface RecoveryLogWriteResult {
  footer: string;
  lineCount: number;
  path: string;
}

// Kimi 复刻：把被摘要压缩的历史区间导出为模型可读的 JSONL 旁车文件，
// 恢复脚注给出路径与行区间，模型可用 Read/Grep 自行查证被压缩掉的原文。
// Quin 的会话权威存储在 sqlite（模型不可读），旁车 JSONL 是可查证性的落点。
export async function writeCompactionRecoveryLog(input: {
  boundaryId: string;
  entries: readonly RuntimeMessageEntry[];
  sessionId: string;
  storageDir: string;
}): Promise<RecoveryLogWriteResult | undefined> {
  const records = input.entries
    .map((entry, index) => recoveryRecordFor(entry, index + 1))
    .filter((record) => record !== undefined);
  if (records.length === 0) return undefined;

  const sessionDir = join(input.storageDir, input.sessionId);
  const logPath = join(sessionDir, `${input.boundaryId}.jsonl`);
  try {
    await mkdir(sessionDir, { recursive: true });
    const body = records.map((record) => JSON.stringify(record)).join("\n") + "\n";
    await writeFile(logPath, body, "utf8");
  } catch {
    // 旁车导出失败不阻断压缩；恢复脚注跳过，摘要仍自足。
    return undefined;
  }

  const windows: RecoveryWindow[] = [
    { index: 1, startLine: 1, endLine: records.length, summarized: true },
  ];
  return {
    footer: buildRecoveryFooter(logPath, windows),
    lineCount: records.length,
    path: logPath,
  };
}

// Kimi 复刻（孤儿清理）：summary 落盘最终失败时，删除本次已写的旁车 JSONL，
// 避免留下没有任何摘要脚注引用的孤儿文件。路径拼接必须与 write 完全一致；
// force: true 使 ENOENT 静默通过，其余删除失败也不抛出（不掩盖原始压缩错误）。
export async function deleteCompactionRecoveryLog(
  storageDir: string,
  sessionId: string,
  boundaryId: string,
): Promise<void> {
  const logPath = join(storageDir, sessionId, `${boundaryId}.jsonl`);
  try {
    await rm(logPath, { force: true });
  } catch {
    // 清理失败仅残留一份不可引用的文件，不阻断失败路径的原始错误传播。
  }
}

export function renderRecoveryWindowLine(window: RecoveryWindow): string {
  const marker = window.summarized ? "   ← the conversation this note summarizes" : "";
  return `window ${window.index}: lines ${window.startLine}-${window.endLine}${marker}`;
}

function recoveryRecordFor(entry: RuntimeMessageEntry, line: number): Record<string, unknown> | undefined {
  if (isRuntimeAttachmentEntry(entry)) return undefined;
  const record: Record<string, unknown> = {
    line,
    role: entry.message.role,
    text: modelMessageContentToText(entry.message.content),
  };
  if (entry.message.toolCallId) record.toolCallId = entry.message.toolCallId;
  if (entry.message.toolName) record.toolName = entry.message.toolName;
  if (entry.message.toolCalls && entry.message.toolCalls.length > 0) {
    record.toolCalls = entry.message.toolCalls.map((toolCall) => ({
      name: toolCall.name,
      input: toolCall.input,
    }));
  }
  return record;
}
