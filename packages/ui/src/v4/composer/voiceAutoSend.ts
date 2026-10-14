// 语音转写之后「插进输入框」还是「替你发出去」（PRD-Luan-Work.md FR-14.17 / FR-14.28）。
//
// 决策与执行分家：这个文件只有**纯函数**，不碰编辑器也不碰命令通路。
// 这样三档的行为（以及默认值、空转写的兜底）可以在 node:test 里钉死，
// 而真机上"确实发出去了没有"由 composer 与命令层的 ACK 决定。

import { resolveVoiceAutoSendMode } from "@luan/shared";

/**
 * 转写结果要做的事。
 *
 * - `insert`：插进输入框等用户自己发（默认档，也是所有拿不准时的兜底）；
 * - `send`：插入后立刻发送；
 * - `send-with-undo`：插入后先留一个撤销窗口，窗口内可取消；不取消就到点发送。
 *
 * 第三档不叫 `send-then-recall`：本仓库**没有**"撤回已发送消息"的协议能力
 * （`deleteQueueItem` 只能删还在队列里的输入，`editUserQuery` 是整轮 rewind/fork），
 * 所以"撤销"只能是"还没发出去之前反悔"。名字与实现在这里对齐，避免界面说一套做一套。
 */
export type VoiceAutoSendAction = "insert" | "send" | "send-with-undo";

/**
 * 档位 + 转写文本 → 该做的事。
 *
 * `mode` 取 `unknown` 是刻意的：它是设置容错的最后一道门——`setting.json` 里手写的
 * 档位字符串也会走到这里，而"把内容发出去"这个动作不能靠猜，认不出来就退回 `insert`。
 */
export function resolveVoiceAutoSendAction(params: {
  readonly mode?: unknown;
  readonly text: string;
}): VoiceAutoSendAction {
  // 空（或纯空白）转写永远只走插入：自动发一条空消息对用户是纯损失，
  // 而插入之后至少还能自己补一句（服务端已经滤过空结果，这里是最后一道）。
  if (params.text.trim().length === 0) return "insert";
  switch (resolveVoiceAutoSendMode(params.mode)) {
    case "auto":
      return "send";
    case "auto-with-undo":
      return "send-with-undo";
    default:
      return "insert";
  }
}

/** 倒计时刷新间隔：够跟着秒数走，又不至于每帧都重渲染一条提示。 */
export const VOICE_AUTO_SEND_TICK_MS = 200;

/**
 * 距离到点还剩几秒（给界面显示；向上取整）。
 *
 * 向上取整而不是四舍五入：窗口是 8 秒时，界面上应该依次出现 8…1，最后一秒过完才发送。
 * 用 `Math.round` 会让"还剩 0.4 秒"显示成 0，看起来像已经发出去了。
 */
export function voiceAutoSendSecondsRemaining(deadlineMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
}
