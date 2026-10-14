/**
 * 成本明细导出（PRD-Luan-Work.md FR-10.11：CSV / JSON）。
 *
 * 为什么列与序列化放 shared：这份数据是**用户拿去记账**的，列的顺序、列名、
 * "空单元格代表未知"这类约定必须在导出侧只有一份实现。CLI 导出与（将来的）界面导出
 * 各写一份，用户会拿到两种"看起来一样但列不同"的文件。
 *
 * 四条口径，全部来自 FR-10 系列：
 *
 * 1. **未知写成空单元格，不写 0**：`costTotal` 为 `null` 是"当时没算出价"，
 *    写 0 会让 Excel 把它加进合计——那正是 FR-10.10 要防的错；
 * 2. **金额按原始精确值写**（`0.000123`），不做本地化、不四舍五入：这是数据文件，
 *    不是给人看的界面；要显示成什么样由读它的工具决定；
 * 3. **CSV 用 RFC 4180**：含逗号/引号/换行的字段加引号并把内部引号翻倍，行尾 CRLF
 *    （Excel 与大多数记账工具的共同子集）；
 * 4. **文本与媒体分两份列清单**：单位不同的数字放进同一张表，迟早会有人把它们相加。
 */

export const USAGE_EXPORT_COLUMNS = [
  "startedAt",
  "providerId",
  "modelId",
  "status",
  "querySource",
  "inputTokens",
  "outputTokens",
  "reasoningTokens",
  "cacheReadInputTokens",
  "cacheCreationInputTokens",
  "costInput",
  "costOutput",
  "costCacheRead",
  "costCacheWrite",
  "costTotal",
  "currency",
  "durationMs",
  "timeToFirstTokenMs",
  "sessionId",
  "turnId",
  "id",
] as const;

export type UsageExportColumn = (typeof USAGE_EXPORT_COLUMNS)[number];

/** 一行用量事实 + 当时算出的金额。`null` 一律表示"未知"，**不是 0**。 */
export interface UsageExportRow {
  id: string;
  sessionId: string;
  turnId: string | null;
  querySource: string;
  providerId: string;
  modelId: string;
  status: string;
  startedAt: number;
  durationMs: number | null;
  timeToFirstTokenMs: number | null;
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  costInput: number | null;
  costOutput: number | null;
  costCacheRead: number | null;
  costCacheWrite: number | null;
  costTotal: number | null;
  currency: string | null;
}

/**
 * 媒体用量明细（FR-10.12）：图像按张、视频按秒、语音按分钟或千字符。
 *
 * **单独一份列清单**而不是并进文本表：单位不同的数字放在同一张表里，
 * 迟早会有人把它们相加。媒体行没有币种列——工具账本里本来就没记
 * （与模型账本的差异如实保留，不编一个）。
 */
export const USAGE_MEDIA_EXPORT_COLUMNS = [
  "startedAt",
  "toolName",
  "capability",
  "unit",
  "quantity",
  "costAmount",
  "durationMs",
  "status",
  "sessionId",
  "turnId",
  "toolCallId",
  "id",
] as const;

export type UsageMediaExportColumn = (typeof USAGE_MEDIA_EXPORT_COLUMNS)[number];

export interface UsageMediaExportRow {
  id: string;
  sessionId: string;
  turnId: string | null;
  toolCallId: string;
  toolName: string;
  /** `image` / `video` / `stt` / `tts` 等；只导出**有媒体用量**的行。 */
  capability: string;
  /** 与 capability 配对的单位（张 / 秒 / 分钟 / 千字符）；没有它数字无法解释。 */
  unit: string;
  quantity: number;
  /** `null` = 这次没算出成本（未计价），不是 0。 */
  costAmount: number | null;
  durationMs: number | null;
  status: string;
  startedAt: number;
}

/** 导出种类：文本与媒体**分文件**（见列清单注释）。 */
export type UsageExportKind = "text" | "media";

/** 空单元格 = 未知；0 必须原样写 0（免费与未知是两件事）。 */
function cellOf(value: string | number | null): string {
  if (value === null) return "";
  return typeof value === "number" ? String(value) : value;
}

/** RFC 4180：只在必要时加引号，内部引号翻倍。 */
export function escapeUsageCsvCell(value: string): string {
  return /[",\r\n]/u.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/** 行尾统一 CRLF，末尾也带一个：没有它，很多工具会把最后一行当成"不完整"。 */
function joinCsvRows(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const lines = [header.join(",")];
  for (const row of rows) {
    lines.push(row.map((cell) => escapeUsageCsvCell(cell)).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

function jsonOf(columns: readonly string[], rows: readonly unknown[]): string {
  return `${JSON.stringify({ columns, rows }, null, 2)}\n`;
}

export function toUsageCsv(rows: readonly UsageExportRow[]): string {
  return joinCsvRows(
    USAGE_EXPORT_COLUMNS,
    rows.map((row) => USAGE_EXPORT_COLUMNS.map((column) => cellOf(row[column]))),
  );
}

/** JSON 形态自带列清单：读的人不必猜哪一列是什么（也便于以后加列而不破坏解析）。 */
export function toUsageJson(rows: readonly UsageExportRow[]): string {
  return jsonOf(USAGE_EXPORT_COLUMNS, rows);
}

export function toUsageMediaCsv(rows: readonly UsageMediaExportRow[]): string {
  return joinCsvRows(
    USAGE_MEDIA_EXPORT_COLUMNS,
    rows.map((row) => USAGE_MEDIA_EXPORT_COLUMNS.map((column) => cellOf(row[column]))),
  );
}

export function toUsageMediaJson(rows: readonly UsageMediaExportRow[]): string {
  return jsonOf(USAGE_MEDIA_EXPORT_COLUMNS, rows);
}

export function serializeUsageExport(
  rows: readonly UsageExportRow[],
  format: "csv" | "json",
): string {
  return format === "csv" ? toUsageCsv(rows) : toUsageJson(rows);
}

export function serializeUsageMediaExport(
  rows: readonly UsageMediaExportRow[],
  format: "csv" | "json",
): string {
  return format === "csv" ? toUsageMediaCsv(rows) : toUsageMediaJson(rows);
}
