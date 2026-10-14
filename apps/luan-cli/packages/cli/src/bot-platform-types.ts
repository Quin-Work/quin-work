/**
 * 聊天 Bot 的注入点类型（PRD-Luan-Work.md FR-16）。
 *
 * 单独一个文件是为了避开循环依赖：`bot-platforms`、`bot-http-boundaries` 与
 * `bot-command` 都要用到它，放在任何一边都会让另外两边互相 import。
 */

export type TelegramHttpPost = (
  url: string,
  body: string,
  init?: { signal?: AbortSignal },
) => Promise<{ body: string; ok: boolean; status: number }>;
