/**
 * 外部编码工具会话导入的来源标签。
 *
 * 单独放在叶子模块里（不 import 任何其它 shared 模块）：`validation.ts` 与
 * `quin-protocol/index.ts` 都要用它，而这两者已经处在同一条 schema 依赖链上，
 * 把枚举挂在任何一侧都会引入循环导入。这里只依赖 type-only 的
 * `ExternalImportSourceId`，运行时没有依赖边。
 */
import { z } from "zod";
import type { ExternalImportSourceId } from "./platform.js";

export const externalSessionImportSourceSchema = z.enum([
  "claudeCode",
  "codex",
  "kimiCode",
  "zcode",
  "workbuddy",
  "qoder",
  "minimaxCode",
  "trae",
  "deepseekHarness",
  "pi",
  "reasonix",
  "cursor",
]);

export type ExternalSessionImportSource = z.infer<typeof externalSessionImportSourceSchema>;

/**
 * `ExternalImportSourceId` → 导入来源标签。
 *
 * 取值同时用于 `importedHistory.source` 与 task index 的 `migrationSource`：
 * 除 `sharedContext` 外的导入历史共用同一份 `{title, createdAt, updatedAt, messages}` 形状，
 * 任务列表靠它把外部历史与本地新会话区分开。
 * `claudeCode` 沿用历史命名，不改既有落库值。
 */
export const EXTERNAL_IMPORT_SESSION_SOURCE: Record<
  ExternalImportSourceId,
  ExternalSessionImportSource
> = {
  "claude-code": "claudeCode",
  codex: "codex",
  "kimi-code": "kimiCode",
  zcode: "zcode",
  workbuddy: "workbuddy",
  qoder: "qoder",
  "minimax-code": "minimaxCode",
  trae: "trae",
  "deepseek-harness": "deepseekHarness",
  pi: "pi",
  reasonix: "reasonix",
  cursor: "cursor",
};
