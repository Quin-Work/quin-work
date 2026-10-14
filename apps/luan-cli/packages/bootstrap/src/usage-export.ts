import { createConfig } from "@luan/adapters/config";
import { openStartupSqliteSessionStore } from "@luan/adapters/storage";
import {
  serializeUsageExport,
  serializeUsageMediaExport,
  type UsageExportKind,
  type UsageExportRow,
  type UsageMediaExportRow,
} from "@luan/shared";
import type { UsageStorePort } from "@luan/contracts";

import { getSessionDbPath } from "./app/session-store.js";

/**
 * 成本明细导出（PRD-Luan-Work.md FR-10.11）。
 *
 * 与重算（FR-10.4）的分工：重算是**写**（按当前价格表改历史金额），导出是**只读**
 * 把账本原样拿走。两者共用"谁拥有 store"的约定（自己开的自己关），但方向相反——
 * 所以它们是两个函数，不是一个函数带 `apply` 开关：一个只读动作不应该有写参数。
 *
 * 三条口径：
 * 1. **导出的是账本原样**，不重算、不补价：用户要做的是"核对我当时花了多少"，
 *    临场算一个数出来等于给出一份对不上的台账；
 * 2. **未知留空**（`null`），序列化在 `@luan/shared/usage-export`（CSV 与 JSON 只有一份实现）；
 * 3. **行数要能被说出来**：`rowCount` 与截断提示（达到 limit）一起返回，
 *    否则用户拿到的可能只是"前 10000 行"而不知道。
 */

export interface ModelUsageExportInput {
  store: Pick<UsageStorePort, "listModelUsageForExport" | "listToolUsageForExport">;
  /**
   * 导出哪一份明细：`text` = 模型账本，`media` = 媒体用量（图像按张/视频按秒/语音按时长）。
   * **不合并成一份**：单位不同的数字放进同一张表迟早会有人相加。
   */
  kind?: UsageExportKind;
  format: "csv" | "json";
  since?: number;
  until?: number;
  limit?: number;
}

export interface ModelUsageExportResult {
  content: string;
  format: "csv" | "json";
  kind: UsageExportKind;
  rowCount: number;
  /** 达到上限时 true：文件可能不是全部明细（调用方要提示用户加时间窗）。 */
  truncated: boolean;
}

export async function exportModelUsage(
  input: ModelUsageExportInput,
): Promise<ModelUsageExportResult> {
  const limit = input.limit ?? 10_000;
  const kind: UsageExportKind = input.kind ?? "text";
  const window = {
    ...(input.since === undefined ? {} : { since: input.since }),
    ...(input.until === undefined ? {} : { until: input.until }),
    limit,
  };

  if (kind === "media") {
    const media: UsageMediaExportRow[] = await input.store.listToolUsageForExport(window);
    return {
      content: serializeUsageMediaExport(media, input.format),
      format: input.format,
      kind,
      rowCount: media.length,
      truncated: media.length >= limit,
    };
  }

  const rows: UsageExportRow[] = await input.store.listModelUsageForExport(window);
  return {
    content: serializeUsageExport(rows, input.format),
    format: input.format,
    kind,
    rowCount: rows.length,
    // 取满就是"可能还有"：不能假装这就是全部。
    truncated: rows.length >= limit,
  };
}

export interface ExportLuanModelUsageOptions {
  env?: NodeJS.ProcessEnv;
  /** `text`（缺省）= 模型账本；`media` = 媒体用量。 */
  kind?: UsageExportKind;
  format: "csv" | "json";
  since?: number;
  until?: number;
  limit?: number;
  sessionStore?: Pick<UsageStorePort, "listModelUsageForExport" | "listToolUsageForExport">;
}

export interface LuanModelUsageExportResult extends ModelUsageExportResult {
  dbPath?: string;
}

export async function exportLuanModelUsage(
  options: ExportLuanModelUsageOptions,
): Promise<LuanModelUsageExportResult> {
  const ownsStore = options.sessionStore === undefined;
  let store = options.sessionStore;
  let dbPath: string | undefined;
  if (!store) {
    const configResult = createConfig(options.env ? { env: options.env } : {});
    dbPath = getSessionDbPath(configResult);
    store = openStartupSqliteSessionStore({ dbPath });
  }

  try {
    const result = await exportModelUsage({
      format: options.format,
      ...(options.kind === undefined ? {} : { kind: options.kind }),
      limit: options.limit,
      since: options.since,
      store,
      until: options.until,
    });
    return dbPath === undefined ? result : { ...result, dbPath };
  } finally {
    if (ownsStore && store !== undefined) {
      const candidate = store as { close?: () => void };
      if (typeof candidate.close === "function") candidate.close();
    }
  }
}
