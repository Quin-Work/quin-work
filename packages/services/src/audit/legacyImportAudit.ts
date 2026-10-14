import type { ImportReport } from "@quin/shared/legacy-import";
import { AuditEventClass, AuditOutcome, buildAuditEvent, type AuditEvent } from "./events.js";
import { createServiceLogger } from "../logger/serviceLogger.js";

/**
 * 把「旧数据一次性导入」（PRD 3.8）的结果接入审计日志（FR-4.7）。
 *
 * 为什么算 `destructive_tool`：这次操作会**写入/覆盖**应用数据目录（`overwrite` 模式下
 * 还会替换已有数据），是 PRD 八类审计事件里唯一覆盖「对用户数据做破坏性写入」的那一类。
 * 不新增第九类——PRD 1099 行把类别数钉在八类。
 *
 * 审计写入失败不能让导入本身失败（同一个文件刚刚复制完，为一条日志把操作判失败更糟），
 * 但必须留痕，所以按既有做法交到 `onFailure`。
 */

const log = createServiceLogger("services:audit");

export interface LegacyImportAuditInput {
  report: ImportReport;
}

/**
 * `detail` 的键名刻意避开 "credential"：审计 `detail` 的净化器会**整体丢弃**键名命中
 * /credential|secret|token|key|password|.../ 的字段（那是为了防止凭据值被写进长期留存的
 * 文件）。这里要记录的是「本次是否搬动了凭据目录」这个**布尔事实**，不是任何凭据值，
 * 所以用 `includedSecurity` 这个不含敏感词的命名，避免被净化器静默丢掉。
 */
export function buildLegacyImportAuditEvent(input: LegacyImportAuditInput): AuditEvent {
  const { report } = input;
  return buildAuditEvent({
    class: AuditEventClass.DestructiveTool,
    detail: {
      sourceDir: report.sourceDir,
      conflictMode: report.conflictMode,
      copiedCount: report.copiedCount,
      skippedCount: report.skippedCount,
      failedCount: report.failedCount,
      totalBytes: report.totalBytes,
      includedSecurity: report.credentialsIncluded,
    },
    outcome: report.failedCount > 0 ? AuditOutcome.Failed : AuditOutcome.Succeeded,
    target: report.targetDir,
  });
}

/** 未注入 sink 时是 no-op；注入了就写一条，失败只留痕不抛出。 */
export async function recordLegacyImportAudit(
  appendAudit: ((event: AuditEvent) => Promise<unknown>) | undefined,
  input: LegacyImportAuditInput,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append legacy import audit event", error),
): Promise<void> {
  if (!appendAudit) return;
  try {
    await appendAudit(buildLegacyImportAuditEvent(input));
  } catch (error) {
    onFailure(error);
  }
}
