import type { PetInteraction } from "@quin/shared";

/** 气泡答案整体序列化上限，防止渲染层构造超大 payload 压垮主进程。 */
export const TASK_POPUP_ANSWER_MAX_CHARS = 65_536;
/** permission 补充说明长度上限。 */
export const TASK_POPUP_FREE_TEXT_MAX_CHARS = 4_096;

/** 仅接受原型为 Object.prototype / null 的普通对象，排除数组、Date、类实例等。 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** 序列化长度；循环引用、BigInt 等无法序列化的值返回 null 视为非法。 */
function serializedLength(value: unknown): number | null {
  try {
    const serialized = JSON.stringify(value);
    return typeof serialized === "string" ? serialized.length : null;
  } catch {
    return null;
  }
}

/**
 * 校验气泡提交的 answer 是否仍可安全转发给主窗口。
 * 只做形状/白名单/长度校验，不解释业务语义（由主窗口 resolveInteraction 决定）。
 */
export function validateTaskPopupAnswer(
  interaction: PetInteraction,
  answer: unknown,
): boolean {
  if (!isPlainObject(answer)) return false;
  const answerSize = serializedLength(answer);
  if (answerSize === null || answerSize > TASK_POPUP_ANSWER_MAX_CHARS) return false;

  if (interaction.kind === "permission") {
    const { optionId, freeText } = answer;
    if (typeof optionId !== "string") return false;
    // 选项必须来自当前交互的白名单，防止伪造 optionId。
    if (!interaction.options.some((option) => option.optionId === optionId)) return false;
    if (freeText !== undefined) {
      if (
        typeof freeText !== "string" ||
        freeText.length > TASK_POPUP_FREE_TEXT_MAX_CHARS
      ) {
        return false;
      }
    }
    return true;
  }

  const { action, content } = answer;
  if (action !== "accept" && action !== "decline" && action !== "cancel") return false;
  // content 可缺省；存在时必须为普通对象，并同样受整体长度上限约束。
  if (content !== undefined) {
    if (!isPlainObject(content)) return false;
    const contentSize = serializedLength(content);
    if (contentSize === null || contentSize > TASK_POPUP_ANSWER_MAX_CHARS) return false;
  }
  return true;
}
