/**
 * 会话来源注册表。
 *
 * `null` 表示该来源**明确不支持**导入会话，而不是"还没写"：
 * 调用方据此把「会话记录」如实置灰，并给出具体原因（见 `ExternalImportSessionBlockReason`）。
 * 少一个来源是遗憾，给用户一个导入了却打不开的会话是事故。
 */
import type { ExternalImportSourceId } from "@quin/shared";
import { claudeCodeSessionAdapter } from "./claudeCodeSessionAdapter.js";
import { codexSessionAdapter } from "./codexSessionAdapter.js";
import { cursorSessionAdapter } from "./cursorSessionAdapter.js";
import { deepseekHarnessSessionAdapter } from "./deepseekHarnessSessionAdapter.js";
import { kimiCodeSessionAdapter } from "./kimiCodeSessionAdapter.js";
import { minimaxCodeSessionAdapter } from "./minimaxCodeSessionAdapter.js";
import { piSessionAdapter } from "./piSessionAdapter.js";
import { qoderSessionAdapter } from "./qoderSessionAdapter.js";
import { reasonixSessionAdapter } from "./reasonixSessionAdapter.js";
import { workbuddySessionAdapter } from "./workbuddySessionAdapter.js";
import { zcodeSessionAdapter } from "./zcodeSessionAdapter.js";
import type { ExternalSessionSourceAdapter } from "./sessionSourceAdapter.js";

export const EXTERNAL_SESSION_SOURCE_ADAPTERS: Record<
  ExternalImportSourceId,
  ExternalSessionSourceAdapter | null
> = {
  "claude-code": claudeCodeSessionAdapter,
  codex: codexSessionAdapter,
  "kimi-code": kimiCodeSessionAdapter,
  zcode: zcodeSessionAdapter,
  workbuddy: workbuddySessionAdapter,
  qoder: qoderSessionAdapter,
  "minimax-code": minimaxCodeSessionAdapter,
  // Trae 的 `~/.trae-cn/memory/projects/**/session_memory_*.jsonl` 是**每会话一条的记忆摘要**
  // （intent / actions / outcome / learned），不是对话流水；完整会话锁在 IDE 的 SQLite 里。
  // 摘要拼不出"用户问了什么、助手答了什么"，所以这里如实留空而不是硬凑。
  trae: null,
  "deepseek-harness": deepseekHarnessSessionAdapter,
  pi: piSessionAdapter,
  reasonix: reasonixSessionAdapter,
  cursor: cursorSessionAdapter,
};

export function resolveExternalSessionSourceAdapter(
  sourceId: ExternalImportSourceId,
): ExternalSessionSourceAdapter | null {
  return EXTERNAL_SESSION_SOURCE_ADAPTERS[sourceId];
}
