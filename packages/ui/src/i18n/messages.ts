import { logger } from "../logger.js";

/**
 * 消息解析与缺键告警（PRD-Luan-Work.md FR-9.2）。
 *
 * 缺键的**行为**不变：仍然回退成消息 id（渲染出一串 key 而不是空白），
 * 因为「少一句文案」比「整个界面白屏」可接受得多。变的是它不再**静默**——
 * 以前只有用户截图才能发现的问题，现在开发时立刻出现在控制台。
 *
 * 生产构建下走 `logger.lifecycle.warn`：它会把事件转给桌面主进程，
 * 也就是「仍然回退，但留下记录」里的那份记录。renderer 的普通 `warn` 在生产被禁，
 * 用它会得到「配了告警却什么都看不到」的假象。
 */

const warnedMessageIds = new Set<string>();

export interface ResolvedMessage {
  missing: boolean;
  text: string;
}

/** 解析一条消息；缺键不抛错，返回 `missing: true` 让调用方决定怎么留痕。 */
export function resolveMessageText(
  messages: Readonly<Record<string, string>>,
  id: string,
  values?: Record<string, unknown> | undefined,
): ResolvedMessage {
  const template = messages[id];
  if (template === undefined) return { missing: true, text: id };
  if (!values) return { missing: false, text: template };

  let text = template;
  for (const [key, value] of Object.entries(values)) {
    text = text.replaceAll(`{${key}}`, String(value));
  }
  return { missing: false, text };
}

/**
 * 同一个 id 只报一次。
 *
 * 不这么做的话，一处缺键会在每帧渲染时告警一次，控制台与主进程日志同时被淹没，
 * 反而把「哪几个键缺了」这个真正有用的信息埋掉。
 */
export function reportMissingMessage(locale: string, id: string): void {
  if (warnedMessageIds.has(id)) return;
  warnedMessageIds.add(id);
  logger.lifecycle.warn(`Missing i18n message: ${id} (locale=${locale})`);
}

/** 测试用：清掉「已告警」去重表，避免用例之间互相影响。 */
export function resetMissingMessageWarningsForTests(): void {
  warnedMessageIds.clear();
}
