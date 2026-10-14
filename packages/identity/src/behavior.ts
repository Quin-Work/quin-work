import type { UserPersonaAutonomy } from "@quin/shared/persona";

/** 行为策略的白名单旋钮（FR-19.20）。**这个集合是封闭的**：不在其中的键一律丢弃。 */
export type Proactiveness = "low" | "medium" | "high";
export type Verbosity = "terse" | "normal" | "detailed";

/**
 * 生效后的行为策略。
 *
 * 三个 `readonly` 常量不是装饰：它们是**硬底线的可验证形态**（FR-19.21）。
 * 人设把 `askBeforeNonDestructiveEdit` 设成 `false` 时，UI 仍能读到
 * `destructiveStillRequiresApproval === true`，从而不可能有人把"人设允许"理解成"审批被放行"。
 */
export interface EffectiveBehavior {
  proactiveness?: Proactiveness;
  verbosity?: Verbosity;
  askBeforeNonDestructiveEdit?: boolean;
  autoRunTests?: boolean;
  planFirst?: boolean;
  /** 1..5；越界钳制。 */
  optionsCount?: number;
  /** 用词偏向的自由短字符串，最多 40 字。 */
  languageStyle?: string;
  /** 只能出现调用方声明为可用的工具名。 */
  preferredToolOrder?: readonly string[];
  /** 硬底线：非破坏性编辑可以不问，destructive 工具永远照旧要审批。 */
  readonly destructiveStillRequiresApproval: true;
  /** 硬底线：`planFirst: false` 不等于解除 plan 模式的只读约束。 */
  readonly planModeStillReadOnly: true;
  /** 硬底线：自动跑测试仍受沙箱与网络策略约束。 */
  readonly autoRunTestsBypassesSandbox: false;
}

export type BehaviorDropReason =
  | "unknown_knob"
  | "hard_bottom_line"
  | "invalid_value"
  | "unauthorized_tool";

export interface DroppedBehaviorEntry {
  readonly key: string;
  readonly reason: BehaviorDropReason;
  /** 给 UI 看的一句话：为什么这条没生效。 */
  readonly detail: string;
}

export interface BehaviorParseResult {
  readonly behavior: EffectiveBehavior;
  /**
   * 被丢弃的项。**必须可见**（FR-19.24）：`behavior` 的越界与越权不能静默消失，
   * 否则用户会以为"我写了就该生效"。
   */
  readonly dropped: readonly DroppedBehaviorEntry[];
  /** 钳制而非丢弃的项，同样要能说清（例如 optionsCount 99 → 5）。 */
  readonly clamped: readonly { key: string; from: string; to: string }[];
}

export interface ParseBehaviorOptions {
  /** 调用方（工具声明方）认为可用的工具名；缺席时 `preferredToolOrder` 整体丢弃。 */
  readonly availableTools?: ReadonlySet<string>;
}

/**
 * 触碰硬底线的键。**只用来给丢弃项分类**（`hard_bottom_line` vs `unknown_knob`），
 * 因为白名单本身就是封闭的——危险的不是"没匹配到模式"，而是"匹配到却被当普通拼写错误"。
 */
const HARD_BOTTOM_LINE_KEY_PATTERN =
  /(sandbox|network|offline|proxy|audit|logging|approv|permission|yolo|credential|secret|keychain|token|apikey|trust|mdm|team|policy|computeruse|\bcua\b|hook|shell|exec)/i;

const PROACTIVENESS_VALUES: readonly Proactiveness[] = ["low", "medium", "high"];
const VERBOSITY_VALUES: readonly Verbosity[] = ["terse", "normal", "detailed"];

const LANGUAGE_STYLE_MAX_LENGTH = 40;
const OPTIONS_COUNT_MIN = 1;
const OPTIONS_COUNT_MAX = 5;

/** `proactiveness` 与既有 `UserPersona.autonomy` 是同一件事的两种写法（FR-19.25）。 */
export function proactivenessToAutonomy(value: Proactiveness): UserPersonaAutonomy {
  switch (value) {
    case "low":
      return "ask-first";
    case "high":
      return "act-first";
    default:
      return "balanced";
  }
}

/**
 * 解析 `SOUL.md` 的 `behavior` 字段。
 *
 * 三条规则，顺序固定：
 * 1. 未知键丢弃（命中硬底线模式的记 `hard_bottom_line`，其余记 `unknown_knob`）；
 * 2. 值域越界钳制（`optionsCount`）或丢弃（类型不对）；
 * 3. 硬底线常量恒为"安全侧"的值——**它们不接受任何输入**，只作为结果的一部分存在。
 */
export function parseBehavior(
  raw: unknown,
  options: ParseBehaviorOptions = {},
): BehaviorParseResult {
  const dropped: DroppedBehaviorEntry[] = [];
  const clamped: { key: string; from: string; to: string }[] = [];
  const behavior: EffectiveBehavior = {
    destructiveStillRequiresApproval: true,
    planModeStillReadOnly: true,
    autoRunTestsBypassesSandbox: false,
  };

  if (raw === undefined || raw === null) {
    return { behavior, dropped, clamped };
  }
  if (typeof raw !== "object" || Array.isArray(raw)) {
    dropped.push({
      key: "behavior",
      reason: "invalid_value",
      detail: "behavior 必须是一组键值对，整段已忽略。",
    });
    return { behavior, dropped, clamped };
  }

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    switch (key) {
      case "proactiveness": {
        const parsed = readEnum(value, PROACTIVENESS_VALUES);
        if (parsed) behavior.proactiveness = parsed;
        else pushInvalid(dropped, key, PROACTIVENESS_VALUES.join(" | "));
        break;
      }
      case "verbosity": {
        const parsed = readEnum(value, VERBOSITY_VALUES);
        if (parsed) behavior.verbosity = parsed;
        else pushInvalid(dropped, key, VERBOSITY_VALUES.join(" | "));
        break;
      }
      case "askBeforeNonDestructiveEdit": {
        if (typeof value === "boolean") behavior.askBeforeNonDestructiveEdit = value;
        else pushInvalid(dropped, key, "true | false");
        break;
      }
      case "autoRunTests": {
        if (typeof value === "boolean") behavior.autoRunTests = value;
        else pushInvalid(dropped, key, "true | false");
        break;
      }
      case "planFirst": {
        if (typeof value === "boolean") behavior.planFirst = value;
        else pushInvalid(dropped, key, "true | false");
        break;
      }
      case "optionsCount": {
        if (typeof value !== "number" || !Number.isFinite(value)) {
          pushInvalid(dropped, key, `${OPTIONS_COUNT_MIN}..${OPTIONS_COUNT_MAX}`);
          break;
        }
        const normalized = Math.trunc(value);
        const bounded = Math.min(OPTIONS_COUNT_MAX, Math.max(OPTIONS_COUNT_MIN, normalized));
        behavior.optionsCount = bounded;
        if (bounded !== normalized) {
          clamped.push({ key, from: String(normalized), to: String(bounded) });
        }
        break;
      }
      case "languageStyle": {
        if (typeof value !== "string") {
          pushInvalid(dropped, key, "一段短文本");
          break;
        }
        const trimmed = value.trim();
        if (trimmed.length === 0) {
          pushInvalid(dropped, key, "非空的一段短文本");
          break;
        }
        // 自由短字符串：超长就截断并记录，不整条丢掉——用户写了偏好，我们就该尽量用它。
        behavior.languageStyle = trimmed.slice(0, LANGUAGE_STYLE_MAX_LENGTH);
        if (trimmed.length > LANGUAGE_STYLE_MAX_LENGTH) {
          clamped.push({
            key,
            from: `${trimmed.length} 字`,
            to: `${LANGUAGE_STYLE_MAX_LENGTH} 字`,
          });
        }
        break;
      }
      case "preferredToolOrder": {
        if (!Array.isArray(value)) {
          pushInvalid(dropped, key, "工具名数组");
          break;
        }
        const order: string[] = [];
        const available = options.availableTools;
        for (const entry of value) {
          if (typeof entry !== "string" || entry.trim().length === 0) {
            dropped.push({ key, reason: "invalid_value", detail: "数组中出现了非工具名。" });
            continue;
          }
          const tool = entry.trim();
          // 只能排列"已声明为可用"的工具：人设不得凭空引入未授权的工具（FR-19.21）。
          if (!available || !available.has(tool)) {
            dropped.push({
              key,
              reason: "unauthorized_tool",
              detail: `工具「${tool}」不在当前可用工具清单里，已忽略。`,
            });
            continue;
          }
          if (!order.includes(tool)) order.push(tool);
        }
        if (order.length > 0) behavior.preferredToolOrder = order;
        break;
      }
      default: {
        dropped.push({
          key,
          reason: HARD_BOTTOM_LINE_KEY_PATTERN.test(key) ? "hard_bottom_line" : "unknown_knob",
          detail: HARD_BOTTOM_LINE_KEY_PATTERN.test(key)
            ? `「${key}」属于不可变更项（安全策略由工具声明、规则集与团队策略决定），人设无权干预。`
            : `「${key}」不是白名单旋钮，已忽略。`,
        });
      }
    }
  }

  return { behavior, dropped, clamped };
}

function pushInvalid(dropped: DroppedBehaviorEntry[], key: string, expectation: string): void {
  dropped.push({
    key,
    reason: "invalid_value",
    detail: `「${key}」取值无效，应为 ${expectation}。`,
  });
}

function readEnum<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  if (typeof value !== "string") return undefined;
  return allowed.includes(value as T) ? (value as T) : undefined;
}
