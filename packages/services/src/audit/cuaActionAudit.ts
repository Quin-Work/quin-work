import { createHash } from "node:crypto";

import { createServiceLogger } from "../logger/serviceLogger.js";
import { AuditEventClass, AuditOutcome, buildAuditEvent, type AuditEvent } from "./events.js";

/**
 * Computer Use 的动作审计（PRD FR-7.9，P0）：**每次动作**都要留下
 * 目标应用、动作、元素、结果与截图哈希。
 *
 * 三条刻意的取舍：
 *
 * 1. **归 `destructive_tool` 类，不新开一类**。FR-4.7 把事件类别钉成八类（`AuditEventClass`），
 *    Computer Use 的动作本就是"工具执行"那一类；只读动作（截图、窗口列表）也记同一条，
 *    靠 `detail.actionKind`（`read` / `write`）区分——要给审计加第九类得先改 FR-4.7 的口径。
 * 2. **只记事实，不记内容**：`type` 这类动作只写字符长度（与 `redactCuaParams` 同一口径），
 *    文本内容、窗口标题一律不进审计——审计文件是长期留存、供人翻阅的。
 * 3. **截图只记哈希**：图本身可能包含用户屏幕上的任何东西，落盘等于把隐私归档；
 *    但哈希足以回答"这条记录与那张图是不是同一张"（校验、对账、防篡改）。
 */

const log = createServiceLogger("services:audit");

export interface CuaActionAuditInput {
  /** 动作名（`click` / `type` / `screenshot` …）。 */
  method: string;
  /** 只读动作也留痕，但要用 `actionKind` 与写动作分开。 */
  isReadOnly: boolean;
  /** `denied` 是权限判定拒绝；`failed` 是执行真的失败了；`succeeded` 是执行完成。 */
  outcome: "denied" | "failed" | "succeeded";
  /** 目标应用的可执行文件路径（权限判定那条链上解析出来的身份）。 */
  targetExePath?: string | undefined;
  /** 目标应用的显示名（拿不到就是空，不编一个）。 */
  targetName?: string | undefined;
  /** 元素/坐标证据：无障碍树寻址时是元素名，坐标兜底时是 `x,y`。 */
  element?: string | undefined;
  /** 实际命中的元素名（FR-7.5）：寻址给的是选择器，这一项才是"真的点到了谁"。 */
  elementName?: string | undefined;
  /** 若有截图结果：其 sha256（hex）。**只有哈希，没有图**。 */
  screenshotSha256?: string | undefined;
  /** 截图时涂黑的敏感区域数（FR-7.8）：这是"屏蔽真的跑了"的凭据。 */
  maskedRegions?: number | undefined;
  /** 拒绝来自哪条规则（FR-6.9 / FR-7.11 的规则号）：让"被拒"可聚合，不必去猜原因文本。 */
  ruleId?: string | undefined;
  /** 失败原因等补充事实（标量，长度由 `sanitizeAuditDetail` 收敛）。 */
  detail?: Record<string, unknown> | undefined;
  /** 关联的任务/会话 id。 */
  taskId?: string | undefined;
  /** 关联的顶层任务链（宿主 run id）。 */
  traceId?: string | undefined;
}

function outcomeOf(input: CuaActionAuditInput): AuditOutcome {
  if (input.outcome === "denied") return AuditOutcome.Denied;
  if (input.outcome === "failed") return AuditOutcome.Failed;
  return AuditOutcome.Succeeded;
}

/**
 * 审计里的"对象"取**目标应用**（FR-7.9 明确要求的第一项）。
 * 拿不到应用身份时退化到动作名——宁可记成 `click`，也不要写一个编出来的应用名。
 */
function targetOf(input: CuaActionAuditInput): string {
  return input.targetName?.trim() || input.targetExePath?.trim() || input.method;
}

export function buildCuaActionAuditEvent(input: CuaActionAuditInput): AuditEvent {
  return buildAuditEvent({
    class: AuditEventClass.DestructiveTool,
    detail: {
      actionKind: input.isReadOnly ? "read" : "write",
      method: input.method,
      ...(input.targetExePath === undefined ? {} : { targetExePath: input.targetExePath }),
      ...(input.element === undefined ? {} : { element: input.element }),
      ...(input.elementName === undefined ? {} : { elementName: input.elementName }),
      ...(input.screenshotSha256 === undefined ? {} : { screenshotSha256: input.screenshotSha256 }),
      ...(input.maskedRegions === undefined ? {} : { maskedRegions: input.maskedRegions }),
      ...(input.ruleId === undefined ? {} : { ruleId: input.ruleId }),
      ...(input.taskId === undefined ? {} : { taskId: input.taskId }),
      ...input.detail,
    },
    outcome: outcomeOf(input),
    target: targetOf(input),
    ...(input.traceId === undefined ? {} : { traceId: input.traceId }),
  });
}

/** 截图的 sha256（hex）。输入是 base64（能力层返回的形状）。 */
export function cuaScreenshotSha256(base64: string): string {
  return createHash("sha256").update(Buffer.from(base64, "base64")).digest("hex");
}

/**
 * 从能力层的返回结果里提取"截图哈希"。
 *
 * 形状按能力层的实际返回判定（`{ base64, byteLength, format }`），而不是按方法名猜：
 * `screenshot` 与 `get_app_state` 都会带图，将来再多一个带图的方法也不必改这里。
 * 返回 `undefined` 表示这次结果里没有图——**不编哈希**。
 */
export function cuaResultScreenshotSha256(result: unknown): string | undefined {
  if (typeof result !== "object" || result === null) return undefined;
  const value = result as Record<string, unknown>;
  const base64 = typeof value.base64 === "string" ? value.base64 : undefined;
  if (base64 === undefined || base64 === "") return undefined;
  return cuaScreenshotSha256(base64);
}

/**
 * 从能力层的返回结果里提取"这次涂黑了几处敏感区域"（FR-7.8）。
 *
 * 形状按实际返回判定：`screenshot()` 直接带 `maskedRegions`，`get_app_state` 把它藏在 `screenshot` 里；
 * 老版本脚本没有这个字段就返回 `undefined`——**不编 0**（"没这个信息" ≠ "确认过没有密码框"）。
 */
export function cuaResultMaskedRegions(result: unknown): number | undefined {
  const fromShallow = readMaskedRegions(result);
  if (fromShallow !== undefined) return fromShallow;
  if (typeof result === "object" && result !== null) {
    return readMaskedRegions((result as Record<string, unknown>).screenshot);
  }
  return undefined;
}

function readMaskedRegions(value: unknown): number | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const raw = (value as Record<string, unknown>).maskedRegions;
  return typeof raw === "number" && Number.isFinite(raw) && raw >= 0 ? raw : undefined;
}

/**
 * 从能力层返回里取"这次动作真的命中了哪个元素"（FR-7.5）。
 * `click_element` 的结果带 `element`；坐标点击没有这一项——那就没有，**不编一个名字**。
 */
export function cuaResultElementName(result: unknown): string | undefined {
  if (typeof result !== "object" || result === null) return undefined;
  const element = (result as Record<string, unknown>).element;
  if (typeof element !== "object" || element === null) return undefined;
  const name = (element as Record<string, unknown>).name;
  if (typeof name !== "string") return undefined;
  const trimmed = name.trim();
  if (trimmed !== "") return trimmed;
  const autoId = (element as Record<string, unknown>).autoId;
  return typeof autoId === "string" && autoId.trim() !== "" ? autoId.trim() : undefined;
}

/** 未注入 sink 时是 no-op；注入了就写一条，失败只留痕不抛出（审计不该拖垮执行）。 */
export async function recordCuaActionAudit(
  appendAudit: ((event: AuditEvent) => Promise<unknown>) | undefined,
  input: CuaActionAuditInput,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append Computer Use action audit event", error),
): Promise<void> {
  if (!appendAudit) return;
  try {
    await appendAudit(buildCuaActionAuditEvent(input));
  } catch (error) {
    onFailure(error);
  }
}
