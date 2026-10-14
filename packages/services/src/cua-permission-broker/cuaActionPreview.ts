import type { WindowsDevHelperPermissionRequest } from "./windowsCuaHelperHostSupport.js";

/**
 * 动作前预览（PRD FR-7.7）：把一次写动作**用人话描述出来**，让人在批准前知道会发生什么。
 *
 * 为什么必须过这一层：Computer Use 的请求里只有 `{method, params}`（`click x=820 y=460`），
 * 直接把它抛给用户等于让他盲批——而盲批正是这类功能最容易失去信任的地方。
 * 预览负责回答三个问题：**对谁做**（哪个应用）、**做什么**（点/输入/按键/拖拽/启动）、**大概在哪**。
 *
 * 三条刻意的取舍：
 * - **不描述不可见内容**：输入文本只说长度（"输入 12 个字符"），绝不回显内容——
 *   用户打的可能是密码，预览不该把它印在屏幕上；
 * - **坐标只在有窗口身份时才有意义**：拿不到应用就如实说"未知应用"，不要编一个窗口标题；
 * - **纯函数**：描述不进日志、不发网络，能被用例逐条钉住（这也是唯一能在无人值守下验证的部分）。
 */

export type CuaActionKind = "click" | "drag" | "key" | "launch" | "scroll" | "type" | "write";

export interface CuaActionPreview {
  readonly kind: CuaActionKind;
  /** 给用户看的一句话（中文；UI 若需要其它语言，按 kind + 参数自行拼）。 */
  readonly summary: string;
  /** 目标应用名（拿不到就是 `undefined`，UI 据此说"未知应用"而不是编一个）。 */
  readonly targetAppName?: string | undefined;
}

/**
 * 键名的**展示**写法：`Control_L + s` → `Ctrl + S`。
 *
 * 与执行路径的键名白名单是两件事：那边要安全（只放行已知键），这边要人看得懂
 * （用户对"Ctrl"有直觉，对"Control_L"没有）。两边共用同一批名字，改动时一起看。
 */
export function formatKeyForPreview(key: string): string {
  const lower = key
    .trim()
    .toLowerCase()
    .replace(/_(l|r)$/u, "");
  if (/^[a-z]$/u.test(lower)) return lower.toUpperCase();
  if (lower === "control" || lower === "ctrl") return "Ctrl";
  if (lower === "escape" || lower === "esc") return "Esc";
  if (lower === "return") return "Enter";
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function readNumber(params: Record<string, unknown>, key: string): number | undefined {
  const value = params[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function atPoint(params: Record<string, unknown>): string {
  const x = readNumber(params, "x");
  const y = readNumber(params, "y");
  return x === undefined || y === undefined ? "" : `（${Math.round(x)}, ${Math.round(y)}）`;
}

/** 一次写动作 → 一句人话。未知方法返回 `undefined`（调用方据此说"无法描述这次操作"）。 */
export function describeCuaAction(input: {
  readonly request: WindowsDevHelperPermissionRequest;
}): CuaActionPreview | undefined {
  const { method, params, targetApp } = input.request;
  const where = targetApp === undefined ? "未知应用" : targetApp.name || targetApp.exePath;
  const base: { readonly targetAppName?: string } =
    targetApp === undefined ? {} : { targetAppName: targetApp.name || targetApp.exePath };

  switch (method) {
    case "click": {
      const double = params.double === true;
      const button = params.button === "right" ? "右键" : "左键";
      return {
        ...base,
        kind: "click",
        summary: `在 ${where} ${double ? "双击" : "单击"}${button}${atPoint(params)}`,
      };
    }
    case "move_mouse":
      return { ...base, kind: "click", summary: `把鼠标移到 ${where}${atPoint(params)}` };
    case "scroll": {
      const amount = readNumber(params, "amount") ?? 0;
      const direction = amount >= 0 ? "向上" : "向下";
      return {
        ...base,
        kind: "scroll",
        summary: `在 ${where} 滚动 ${Math.abs(amount)} 格${direction}`,
      };
    }
    case "type": {
      const text = typeof params.text === "string" ? params.text : "";
      // **只说长度**：内容可能是密码，预览不该回显。
      return { ...base, kind: "type", summary: `在 ${where} 输入 ${text.length} 个字符` };
    }
    case "press_keys": {
      const keys = Array.isArray(params.keys)
        ? params.keys.filter((key): key is string => typeof key === "string")
        : [];
      const combo = keys.map((key) => formatKeyForPreview(key)).join(" + ");
      return { ...base, kind: "key", summary: `在 ${where} 按下 ${combo || "（未指定按键）"}` };
    }
    case "drag": {
      const fromX = readNumber(params, "fromX");
      const fromY = readNumber(params, "fromY");
      const toX = readNumber(params, "toX");
      const toY = readNumber(params, "toY");
      const route =
        fromX === undefined || fromY === undefined || toX === undefined || toY === undefined
          ? ""
          : `从（${Math.round(fromX)}, ${Math.round(fromY)}）拖到（${Math.round(toX)}, ${Math.round(toY)}）`;
      return { ...base, kind: "drag", summary: `在 ${where} ${route}` };
    }
    case "launch_app": {
      const target = typeof params.target === "string" ? params.target : "";
      return { kind: "launch", summary: `启动 ${target === "" ? "（未指定目标）" : target}` };
    }
    case "write_clipboard": {
      const text = typeof params.text === "string" ? params.text : "";
      return { kind: "write", summary: `写入剪贴板（${text.length} 个字符）` };
    }
    default:
      return undefined;
  }
}
