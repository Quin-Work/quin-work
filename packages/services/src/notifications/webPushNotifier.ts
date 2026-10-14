/**
 * 推送的**生产者**侧决策（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 为什么"什么时候该发"要单独一层：推送是**打扰**。发早了（任务还在跑）会让用户点开一个
 * 还在转的界面；发晚了（等下一次交互）就失去意义。所以判据写在一处、可单测，而不是散在
 * 事件回调里靠感觉。
 *
 * 今天只实现一条判据——**「从有到无」**：运行中的任务数由 >0 落到 0，说明这一批任务结束了。
 * 刻意**不做**的：
 * - 从 0 → 0 不发（没有任务结束，只是别的计数变化）；
 * - 从 0 → N 不发（用户主动发起任务时他就在看界面，不需要通知）；
 * - 抖动（0→1→0 的快速来回）不额外去抖：宿主侧的任务计数本身就来自任务生命周期，
 *   再加一层时间去抖只会让"到底发不发"更难推理。
 */

import type { WebPushSendSummary } from "./webPushService.js";
import type { WebPushService } from "./webPushService.js";

/** 结构化载荷的 `kind`：文案由 **Service Worker** 按 `navigator.language` 本地化。 */
export const WEB_PUSH_TASK_FINISHED_KIND = "task-finished";
/** 通知落点：应用根路径。会话级深链需要会话 id，而任务计数事件里没有它。 */
const NOTIFICATION_URL = "/";

/** 判据：运行中任务数「从有到无」。 */
export function shouldNotifyTaskFinished(input: { readonly next: number; readonly previous: number }): boolean {
  return input.previous > 0 && input.next === 0;
}

/**
 * 任务结束的推送载荷。
 *
 * **不给 `title`/`body`**：宿主没有语言环境，硬编一种语言会在另一种语言的用户那里露馅。
 * 只给 `kind`，由 SW 侧（浏览器里，知道 `navigator.language`）决定文案。
 */
export function buildTaskFinishedPushPayload(): string {
  return JSON.stringify({ data: { url: NOTIFICATION_URL }, kind: WEB_PUSH_TASK_FINISHED_KIND });
}

export interface WebPushNotifier {
  /** 在任务计数变化时调用；不满足判据就什么都不做。 */
  notifyTaskCountChanged(input: {
    readonly next: number;
    readonly previous: number;
  }): Promise<WebPushSendSummary | undefined>;
}

export function createWebPushNotifier(input: {
  /** 失败时留痕（推送失败不该打断宿主的主流程）。 */
  readonly onFailure?: ((error: unknown) => void) | undefined;
  readonly service: Pick<WebPushService, "send" | "subscriptionCount">;
}): WebPushNotifier {
  return {
    async notifyTaskCountChanged(counts) {
      if (!shouldNotifyTaskFinished(counts)) return undefined;
      // 没有订阅时不发：`send()` 本来就会空转，但这里早退能省掉一次 JSON 序列化与异步调度。
      if (input.service.subscriptionCount() === 0) return undefined;
      try {
        return await input.service.send({
          payload: buildTaskFinishedPushPayload(),
          // 任务结束通知的时效性：留着过夜没有意义（用户已经看到或已经不在意了）。
          ttlSeconds: 6 * 60 * 60,
        });
      } catch (error) {
        // 上层已经保证网络错误不抛（`sendWebPush` 分类返回），这里是兜底：
        // 推送绝不能把宿主的任务生命周期回调打断。
        input.onFailure?.(error);
        return undefined;
      }
    },
  };
}
