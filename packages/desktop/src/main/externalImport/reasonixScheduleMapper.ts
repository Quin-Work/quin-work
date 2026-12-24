/**
 * Reasonix `schedules.json` → Quin 定时任务条目的纯映射。
 *
 * 用户拍板 #3：at → 一次性；everySec >= 60 → minute 间隔（向上取整到分钟）；
 * < 60 秒 / 非法 / 过期 → 跳过并计数。grant/confirmed/budget 一律不迁移。
 */
import { join } from "node:path";
import type {
  ExternalImportAutomationItem,
  ExternalImportAutomationTrigger,
} from "@quin/shared";
import { isObjectRecord, readJsonFile, readTrimmedString } from "./sessionImportUtils.js";

export interface ReasonixScheduleMapResult {
  item?: ExternalImportAutomationItem;
  skipReason?: string;
}

const MAX_TITLE_LENGTH = 60;

/** 无 label 时用 prompt 首行兜底，最多 60 个字符（按码点截断，避免切坏代理对）。 */
function fallbackTitle(prompt: string): string {
  const firstLine = prompt.split(/\r?\n/u)[0]?.trim() ?? "";
  return Array.from(firstLine).slice(0, MAX_TITLE_LENGTH).join("") || "Reasonix schedule";
}

/** 把单条 Reasonix schedule 映射为导入条目；无法映射时返回跳过原因。 */
export function mapReasonixSchedule(schedule: unknown, nowMs: number): ReasonixScheduleMapResult {
  if (!isObjectRecord(schedule)) return { skipReason: "invalid_schedule" };
  const id = readTrimmedString(schedule.id);
  if (!id) return { skipReason: "missing_id" };
  const prompt = readTrimmedString(schedule.prompt);
  if (!prompt) return { skipReason: "missing_prompt" };
  const trigger = isObjectRecord(schedule.trigger) ? schedule.trigger : null;
  if (!trigger) return { skipReason: "missing_trigger" };
  const kind = readTrimmedString(trigger.kind);
  let mapped: ExternalImportAutomationTrigger;
  if (kind === "at") {
    const atMs = Date.parse(readTrimmedString(trigger.at) ?? "");
    if (!Number.isFinite(atMs)) return { skipReason: "invalid_at" };
    if (atMs <= nowMs) return { skipReason: "expired" };
    mapped = { kind: "once", atMs };
  } else if (kind === "every") {
    const everySec = trigger.everySec;
    if (typeof everySec !== "number" || !Number.isFinite(everySec) || everySec <= 0) {
      return { skipReason: "invalid_interval" };
    }
    if (everySec < 60) return { skipReason: "interval_under_60s" };
    mapped = { kind: "interval", intervalMinutes: Math.ceil(everySec / 60) };
  } else {
    return { skipReason: "unsupported_trigger" };
  }
  const target = isObjectRecord(schedule.target) ? schedule.target : null;
  const workspacePath = target ? readTrimmedString(target.workspace) : undefined;
  const title = readTrimmedString(schedule.label) ?? fallbackTitle(prompt);
  return {
    item: {
      kind: "automation",
      key: `schedules:${id}`,
      title,
      prompt,
      ...(workspacePath ? { workspacePath } : {}),
      trigger: mapped,
    },
  };
}

/** 扫描 `<state>/schedules/schedules.json`，输出可映射的定时任务与跳过计数、runs 细分计数。 */
export async function scanReasonixAutomations(input: {
  state: string;
  nowMs: number;
}): Promise<{ items: ExternalImportAutomationItem[]; skipped: number; breakdown?: Record<string, number> }> {
  const parsed = await readJsonFile(join(input.state, "schedules", "schedules.json"));
  if (!parsed) return { items: [], skipped: 0 };
  const items: ExternalImportAutomationItem[] = [];
  let skipped = 0;
  for (const schedule of Array.isArray(parsed.schedules) ? parsed.schedules : []) {
    const result = mapReasonixSchedule(schedule, input.nowMs);
    if (result.item) items.push(result.item);
    else skipped += 1;
  }
  const runs = Array.isArray(parsed.runs) ? parsed.runs.length : 0;
  return { items, skipped, breakdown: { runs } };
}
