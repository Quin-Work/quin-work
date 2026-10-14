import type { CuaActionAuditInput } from "../audit/cuaActionAudit.js";
import type { WindowsDevHelperTargetApp } from "./windowsCuaHelperHostSupport.js";

/**
 * Helper → 宿主的**动作审计上行**（PRD FR-7.9 的落盘来源）。
 *
 * 为什么走这条回传而不是宿主自己记：宿主只看得到"权限询问 + 判定"，看不到动作**真的做了什么**——
 * 结果（成功/失败）和截图哈希都只存在于 Helper 那一侧。FR-7.9 要的正是这几项，
 * 所以由 Helper 把每次动作的结果摘要报上来，宿主负责落审计日志（唯一写入路径在宿主）。
 *
 * 与权限询问的关键差别：**这里坏消息不致命**。权限询问格式漂移会让人"点什么都不动"，
 * 必须当场停下；一条审计行格式不对却把正在干活的 Helper 判死，代价远大于收益。
 * 所以解析不出来的动作审计一律返回 `undefined`（"这条不是动作审计"），
 * 由调用方继续走后面的 `ready` 分支。
 */

export const CUA_HELPER_CONTROL_PROTOCOL = "luan-cua-windows-dev/v1";

/**
 * 解析 Helper 报上来的目标应用身份。
 *
 * 缺 `exePath` 或 `processId` 一律当作**没有身份**（返回 `undefined`），不返回半份：
 * 调用方据此拒绝写动作或退化到动作名，而不是拿一个残缺的身份去授权。
 */
export function parseHelperTargetApp(raw: unknown): WindowsDevHelperTargetApp | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const app = raw as Record<string, unknown>;
  const exePath = typeof app.exePath === "string" ? app.exePath.trim() : "";
  const processId = typeof app.processId === "number" ? app.processId : 0;
  if (exePath === "" || processId <= 0) return undefined;
  return {
    exePath,
    name: typeof app.name === "string" ? app.name : "",
    processId,
  };
}

function cuaElementOf(params: Record<string, unknown>): string | undefined {
  // 元素优先：无障碍树寻址（FR-7.5）给的是可断言的元素名；坐标是兜底。
  const selector = typeof params.selector === "string" ? params.selector.trim() : "";
  if (selector !== "") return selector;
  const x = typeof params.x === "number" ? params.x : undefined;
  const y = typeof params.y === "number" ? params.y : undefined;
  if (x === undefined || y === undefined) return undefined;
  return `${x},${y}`;
}

/**
 * 审计行里的目标应用：**只要 `exePath` 就算数**（`pid` 不参与审计归属，缺了不影响这条记录）。
 * 与权限询问那条口径不同——那里缺 `pid` 就是"拿不到身份"，会直接影响授权判定，
 * 所以两个解析器分开写，免得为了复用把授权口径放松。
 */
function parseReportedTargetApp(
  raw: unknown,
): { readonly exePath: string; readonly name: string } | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const app = raw as Record<string, unknown>;
  const exePath = typeof app.exePath === "string" ? app.exePath.trim() : "";
  if (exePath === "") return undefined;
  return { exePath, name: typeof app.name === "string" ? app.name : "" };
}

export function parseHelperActionAudit(message: unknown): CuaActionAuditInput | undefined {
  if (!message || typeof message !== "object") return undefined;
  const value = message as Record<string, unknown>;
  if (value.protocol !== CUA_HELPER_CONTROL_PROTOCOL) return undefined;
  if (value.type !== "action_audit") return undefined;
  const decision = value.decision;
  if (decision !== "allowed" && decision !== "denied" && decision !== "failed") return undefined;
  const method = typeof value.method === "string" ? value.method.trim() : "";
  if (method === "") return undefined;

  const params =
    value.params && typeof value.params === "object"
      ? (value.params as Record<string, unknown>)
      : {};
  const element = cuaElementOf(params);
  const screenshotSha256 =
    typeof value.screenshotSha256 === "string" ? value.screenshotSha256.trim() : "";
  const targetApp = parseReportedTargetApp(value.targetApp);
  const rawMasked = value.maskedRegions;
  const maskedRegions =
    typeof rawMasked === "number" && Number.isFinite(rawMasked) && rawMasked >= 0
      ? rawMasked
      : undefined;

  return {
    isReadOnly: value.isReadOnly === true,
    method,
    // Helper 的 `allowed` 是"dispatch 返回了结果"之后发的，等价于执行完成。
    outcome: decision === "allowed" ? "succeeded" : decision,
    ...(targetApp === undefined
      ? {}
      : { targetExePath: targetApp.exePath, targetName: targetApp.name }),
    ...(element === undefined ? {} : { element }),
    ...(screenshotSha256 === "" ? {} : { screenshotSha256 }),
    ...(maskedRegions === undefined ? {} : { maskedRegions }),
    ...(typeof value.ruleId === "string" && value.ruleId.trim() !== ""
      ? { ruleId: value.ruleId.trim() }
      : {}),
    ...(typeof value.elementName === "string" && value.elementName.trim() !== ""
      ? { elementName: value.elementName.trim() }
      : {}),
    ...(typeof value.detail === "string" && value.detail !== ""
      ? { detail: { reason: value.detail } }
      : {}),
  };
}
