/**
 * 无障碍树寻址（PRD FR-7.5）：**元素优先于坐标**。
 *
 * 为什么值得单独一层：坐标点击"能点但说不清点了什么"——无法断言、无法重试、无法回归，
 * 换一次窗口大小或 DPI 就全废。元素寻址把动作变成"点这个按钮"，于是可以等待、可以复核、可以审计。
 * 坐标点击保留为兜底（FR-7.5 明确要求它存在），但默认路径是元素。
 *
 * 选择器是一段**可读的键值串**（不是 CSS，也不是 XPath）：
 * `autoId=saveButton;type=Button;nameContains=保存`
 * - 全部条件按 AND 组合；空串条件不参与；
 * - 未知键**直接报错**：写错一个键却匹配到别的元素，比找不到更危险；
 * - 匹配口径写在这里一处，脚本只负责按四元组过滤（避免两边各有一套"相等"的定义）。
 */

export interface CuaElementSelector {
  /** UIA AutomationId（最稳：开发者写死的 id）。 */
  readonly autoId?: string | undefined;
  /** Name 精确匹配（大小写不敏感）。 */
  readonly name?: string | undefined;
  /** Name 包含匹配（大小写不敏感）：界面文案被本地化时更实用。 */
  readonly nameContains?: string | undefined;
  /** 控件类型（ControlType 的短名，如 `Button` / `Edit` / `MenuItem`）。 */
  readonly type?: string | undefined;
}

const SELECTOR_KEYS = ["autoId", "name", "nameContains", "type"] as const;

/** 选择器为空、键未知、值缺失都要吵：静默降级会把"点错了"变成一次真实点击。 */
export function parseCuaSelector(raw: string): CuaElementSelector {
  const text = raw.trim();
  if (text === "") {
    throw new Error("元素选择器不能为空（例：autoId=saveButton;type=Button）");
  }
  const selector: Record<string, string> = {};
  for (const part of text.split(";")) {
    const trimmed = part.trim();
    if (trimmed === "") continue;
    const index = trimmed.indexOf("=");
    if (index <= 0) {
      throw new Error(`元素选择器片段缺少 key=value：${trimmed}`);
    }
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!(SELECTOR_KEYS as readonly string[]).includes(key)) {
      throw new Error(`未知的选择器键：${key}（可用：${SELECTOR_KEYS.join(" / ")}）`);
    }
    if (value === "") {
      throw new Error(`选择器键 ${key} 的值是空的`);
    }
    if (selector[key] !== undefined) {
      throw new Error(`选择器键 ${key} 出现了两次`);
    }
    selector[key] = value;
  }
  if (Object.keys(selector).length === 0) {
    throw new Error("元素选择器没有任何条件");
  }
  return selector;
}

/** 选择器 → 脚本参数（顺序固定：autoId / name / type / nameContains；空串表示"不限"）。 */
export function buildSelectorArgs(selector: CuaElementSelector): readonly string[] {
  return [
    selector.autoId ?? "",
    selector.name ?? "",
    selector.type ?? "",
    selector.nameContains ?? "",
  ];
}

export interface CuaElementInfo {
  readonly autoId: string;
  readonly controlType: string;
  readonly name: string;
  readonly rect: {
    readonly height: number;
    readonly width: number;
    readonly x: number;
    readonly y: number;
  };
  readonly center: { readonly x: number; readonly y: number };
}

/**
 * 解析元素脚本的 TSV 输出：`name<TAB>autoId<TAB>controlType<TAB>x<TAB>y<TAB>w<TAB>h`。
 * 空输出 = 没找到（返回 undefined，**不抛错**：找不到是正常的业务结果，由调用方决定要不要重试）。
 * 找到但坐标是坏的 = 也只能当没找到：拿不到可点的点，等于找不到。
 */
export function parseElementInfo(stdout: string): CuaElementInfo | undefined {
  const line = stdout.split(/\r?\n/u).find((entry) => entry.trim() !== "");
  if (line === undefined) return undefined;
  const parts = line.split("\t");
  if (parts.length < 7) return undefined;
  const [name, autoId, controlType, xRaw, yRaw, widthRaw, heightRaw] = parts;
  const x = Number(xRaw);
  const y = Number(yRaw);
  const width = Number(widthRaw);
  const height = Number(heightRaw);
  if (![x, y, width, height].every((value) => Number.isFinite(value))) return undefined;
  if (width <= 0 || height <= 0) return undefined;
  return {
    autoId: autoId ?? "",
    center: { x: Math.round(x + width / 2), y: Math.round(y + height / 2) },
    controlType: controlType ?? "",
    name: name ?? "",
    rect: { height, width, x, y },
  };
}
