/**
 * Bot 入站消息的滑动窗口限流（PRD FR-16.7）。
 *
 * 为什么按 `(platform, senderId, chatId)` 而不是只按 `senderId` 限：
 * 同一个用户在私聊与群聊里是两个独立的对话上下文，合并限流会让"在 A 群发了太多、B 私聊也被拒"，
 * 看起来像权限问题而不是频率问题。
 *
 * 为什么在**准入**层做而不是在回复投递层做：
 * 准入拒绝意味着这一条消息从一开始就不进 agent 队列——不消耗配额、不产生费用、不占会话锁。
 * 如果等 agent 跑完再拒，成本已经花了。
 */

export const BOT_RATE_LIMIT_WINDOW_MS = 60_000;
export const BOT_RATE_LIMIT_MAX_PER_WINDOW = 10;

export interface BotRateLimitEntry {
  /** 本窗口内已受理的消息时间戳（毫秒），按插入序排列——过期即从头丢弃。 */
  timestamps: number[];
}

export interface BotRateLimitState {
  /** key = `${platform}:${senderId}:${chatId}`。 */
  readonly entries: Map<string, BotRateLimitEntry>;
}

export function createBotRateLimitState(): BotRateLimitState {
  return { entries: new Map() };
}

/** 滑动窗口判据：把本条记入后窗口不超限则放行；超限则**不记**（被拒的消息不占配额）。 */
export function admitBotMessage(
  state: BotRateLimitState,
  input: {
    readonly platform: string;
    readonly senderId: string;
    readonly chatId: string;
    readonly now: number;
  },
  options?: {
    readonly windowMs?: number | undefined;
    readonly maxPerWindow?: number | undefined;
  },
): { readonly allowed: boolean; readonly retryAfterMs: number } {
  const windowMs = options?.windowMs ?? BOT_RATE_LIMIT_WINDOW_MS;
  const maxPerWindow = options?.maxPerWindow ?? BOT_RATE_LIMIT_MAX_PER_WINDOW;
  const key = `${input.platform}:${input.senderId}:${input.chatId}`;
  let entry = state.entries.get(key);
  if (!entry) {
    entry = { timestamps: [] };
    state.entries.set(key, entry);
  }
  // 过期时间戳先清掉（滑动窗口左界 = now - windowMs）。
  entry.timestamps = entry.timestamps.filter((timestamp) => input.now - timestamp < windowMs);
  if (entry.timestamps.length >= maxPerWindow) {
    const oldest = entry.timestamps[0] ?? 0;
    return { allowed: false, retryAfterMs: oldest + windowMs - input.now };
  }
  entry.timestamps.push(input.now);
  return { allowed: true, retryAfterMs: 0 };
}

