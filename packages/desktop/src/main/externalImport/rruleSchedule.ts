/**
 * iCalendar RRULE 子集解析：只映射 Quin 定时任务能表达的四种触发。
 * 不认识的 FREQ 一律返回 null，由调用方跳过并计数——不做近似转换。
 */
import type {
  ExternalImportAutomationItem,
  ExternalImportAutomationTrigger,
} from "@quin/shared";
import { readTrimmedString } from "./sessionImportUtils.js";

/** RRULE BYDAY 缩写到 JS 星期（0=周日）的映射。 */
const WEEKDAY_MAP: Record<string, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

function parseInteger(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const trimmed = value.trim();
  // 严格要求整段是十进制整数：parseInt("1.5") 会得到 1，会把非法间隔静默近似成合法值。
  if (!/^[+-]?\d+$/u.test(trimmed)) return Number.NaN;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/** 解析单条 RRULE 文本；无法映射到 Quin 触发结构时返回 null。 */
export function parseRruleTrigger(
  rrule: string | null | undefined,
): ExternalImportAutomationTrigger | null {
  const raw = rrule?.trim();
  if (!raw) return null;
  const fields = new Map<string, string>();
  for (const segment of raw.toUpperCase().split(/[;\r\n]+/u)) {
    // 首段可能带 `RRULE:` 前缀，剥掉后再按 key=value 解析
    const normalized = segment.includes(":") && segment.startsWith("RRULE:")
      ? segment.slice(segment.indexOf(":") + 1)
      : segment;
    const [key, value] = normalized.split("=", 2);
    if (key && value !== undefined) fields.set(key.trim(), value.trim());
  }
  const freq = fields.get("FREQ");
  if (freq === "MINUTELY" || freq === "HOURLY") {
    const interval = parseInteger(fields.get("INTERVAL"), 1);
    if (!Number.isInteger(interval) || interval < 1) return null;
    return {
      kind: "interval",
      intervalMinutes: freq === "HOURLY" ? interval * 60 : interval,
    };
  }
  // Quin 的 daily/weekly 触发只能表达间隔 1：INTERVAL 非 1 时不做静默近似，交给调用方跳过并计数。
  const dayOrWeekInterval = parseInteger(fields.get("INTERVAL"), 1);
  if (!Number.isInteger(dayOrWeekInterval) || dayOrWeekInterval !== 1) return null;
  const hour = parseInteger(fields.get("BYHOUR"), 0);
  const minute = parseInteger(fields.get("BYMINUTE"), 0);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  if (freq === "DAILY") {
    return { kind: "daily", hour, minute };
  }
  if (freq === "WEEKLY") {
    const byDay = fields.get("BYDAY");
    if (!byDay) return null;
    const weekdays = byDay
      .split(",")
      .map((token) => WEEKDAY_MAP[token.trim()])
      .filter((value): value is number => value !== undefined);
    if (weekdays.length === 0) return null;
    return { kind: "weekly", weekdays: [...new Set(weekdays)].sort(), hour, minute };
  }
  return null;
}

/**
 * 解析工作目录列表：兼容 JSON 数组、逗号分隔、换行分隔三种存储形态。
 * 非字符串元素与空串会被过滤掉。
 */
export function parseCwds(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => readTrimmedString(item)).filter((item): item is string => Boolean(item));
  }
  const text = readTrimmedString(value);
  if (!text) return [];
  try {
    const parsed: unknown = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => readTrimmedString(item)).filter((item): item is string => Boolean(item));
    }
    if (typeof parsed === "string") return parsed.trim() ? [parsed.trim()] : [];
  } catch {
    // 不是 JSON，按分隔符拆
  }
  return text
    .split(/[\n,]+/u)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Codex `automations` 表的行原始字段（均为未知类型，交给映射函数校验）。 */
export interface CodexAutomationRow {
  id?: unknown;
  name?: unknown;
  prompt?: unknown;
  cwds?: unknown;
  rrule?: unknown;
}

export type CodexAutomationMapResult = {
  item?: ExternalImportAutomationItem;
  skipReason?: string;
};

/** 把一行 Codex automation 映射为导入条目；无法映射时返回跳过原因。 */
export function mapCodexAutomationRow(row: CodexAutomationRow): CodexAutomationMapResult {
  const id = readTrimmedString(row.id);
  if (!id) return { skipReason: "missing_id" };
  const prompt = readTrimmedString(row.prompt);
  if (!prompt) return { skipReason: "missing_prompt" };
  const trigger = parseRruleTrigger(typeof row.rrule === "string" ? row.rrule : null);
  if (!trigger) return { skipReason: "unsupported_rrule" };
  const workspacePath = parseCwds(row.cwds)[0];
  // 无名称时退回到 prompt 首行，再不行才用通用标题
  const title = readTrimmedString(row.name) ?? prompt.split(/\r?\n/u)[0]?.trim() ?? "Codex automation";
  return {
    item: {
      kind: "automation",
      key: `codex-automations:${id}`,
      title,
      prompt,
      ...(workspacePath ? { workspacePath } : {}),
      trigger,
    },
  };
}
