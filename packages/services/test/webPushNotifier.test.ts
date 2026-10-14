import assert from "node:assert/strict";
import test from "node:test";
import {
  WEB_PUSH_TASK_FINISHED_KIND,
  buildTaskFinishedPushPayload,
  createWebPushNotifier,
  shouldNotifyTaskFinished,
} from "../src/notifications/webPushNotifier.js";
import type { WebPushSendSummary } from "../src/notifications/webPushService.js";

/**
 * 推送的生产者侧决策（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 推送是**打扰**，判据必须可单测：发早了用户点开一个还在转的界面，发晚了就失去意义。
 * 今天唯一的判据是「运行中任务数从有到无」。
 */

const SUMMARY: WebPushSendSummary = { delivered: 1, droppedExpired: 0, failed: 0, skippedExpired: 0 };

function notifierWith(subscriptionCount: number, send?: () => Promise<WebPushSendSummary>) {
  const calls: Array<{ payload: string; ttlSeconds?: number | undefined }> = [];
  const failures: unknown[] = [];
  const notifier = createWebPushNotifier({
    onFailure: (error) => failures.push(error),
    service: {
      async send(input) {
        calls.push({ payload: input.payload, ttlSeconds: input.ttlSeconds });
        if (send) return await send();
        return SUMMARY;
      },
      subscriptionCount: () => subscriptionCount,
    },
  });
  return { calls, failures, notifier };
}

test("判据：只有「从有到无」才发（0→0、0→N、N→N 都不发）", () => {
  assert.equal(shouldNotifyTaskFinished({ next: 0, previous: 1 }), true);
  assert.equal(shouldNotifyTaskFinished({ next: 0, previous: 5 }), true);
  assert.equal(shouldNotifyTaskFinished({ next: 0, previous: 0 }), false, "本来就没任务在跑");
  assert.equal(shouldNotifyTaskFinished({ next: 1, previous: 0 }), false, "用户自己发起，不用通知");
  assert.equal(shouldNotifyTaskFinished({ next: 2, previous: 1 }), false, "还没结束");
});

test("载荷只给 kind 与落点，不给文案（文案由 SW 按浏览器语言决定）", () => {
  const payload = JSON.parse(buildTaskFinishedPushPayload()) as Record<string, unknown>;
  assert.equal(payload.kind, WEB_PUSH_TASK_FINISHED_KIND);
  assert.deepEqual(payload.data, { url: "/" });
  assert.equal(payload.title, undefined, "宿主没有语言环境，硬编一种语言会在另一种语言用户那里露馅");
  assert.equal(payload.body, undefined);
});

test("满足判据且**有订阅**时才真的发，并带上时效性 TTL", async () => {
  const { calls, notifier } = notifierWith(2);
  const summary = await notifier.notifyTaskCountChanged({ next: 0, previous: 1 });

  assert.deepEqual(summary, SUMMARY);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.payload, buildTaskFinishedPushPayload());
  assert.equal(calls[0]?.ttlSeconds, 6 * 60 * 60, "过夜的任务结束通知没有意义");
});

test("判据不满足时不发（连序列化都不做）", async () => {
  const { calls, notifier } = notifierWith(2);
  assert.equal(await notifier.notifyTaskCountChanged({ next: 3, previous: 1 }), undefined);
  assert.equal(await notifier.notifyTaskCountChanged({ next: 0, previous: 0 }), undefined);
  assert.equal(calls.length, 0);
});

test("没有订阅时早退（不去白跑一遍发送）", async () => {
  const { calls, notifier } = notifierWith(0);
  assert.equal(await notifier.notifyTaskCountChanged({ next: 0, previous: 1 }), undefined);
  assert.equal(calls.length, 0);
});

test("发送抛错只留痕，绝不打断宿主的任务生命周期回调", async () => {
  const { failures, notifier } = notifierWith(1, async () => {
    throw new Error("unexpected");
  });
  const result = await notifier.notifyTaskCountChanged({ next: 0, previous: 1 });
  assert.equal(result, undefined);
  assert.equal(failures.length, 1);
  assert.match(String(failures[0]), /unexpected/u);
});
