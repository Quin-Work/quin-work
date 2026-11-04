import assert from "node:assert/strict";
import test from "node:test";
import type { PetTask } from "@quin/shared";
import {
  POPUP_COMPLETION_HOLD_MS,
  isCompletionHoldActive,
  resolveNextCompletionExpiry,
  selectPopupTasks,
} from "../src/main/desktopPet/desktopPetPopupCompletion.js";

const task = (threadId: string, status: PetTask["status"]): PetTask => ({
  threadId,
  title: threadId,
  status,
});

test("完成保持窗口：1.5s 内有效，到点即失效，缺省时间戳视为不保持", () => {
  assert.equal(POPUP_COMPLETION_HOLD_MS, 1_500);
  const at = 1_000_000;
  assert.equal(isCompletionHoldActive(at, at), true);
  assert.equal(isCompletionHoldActive(at, at + 1_499), true);
  assert.equal(isCompletionHoldActive(at, at + 1_500), false);
  assert.equal(isCompletionHoldActive(undefined, at), false);
  assert.equal(isCompletionHoldActive(at, at + 5_000, 6_000), true);
});

test("气泡任务选择：非完成全保留，completed 仅在保持窗口内保留", () => {
  const now = 1_000_000;
  const tasks = [
    task("attention", "attention"),
    task("running", "running"),
    task("just-done", "completed"),
    task("old-done", "completed"),
    task("history", "completed"),
  ];
  const completedAt = new Map<string, number>([
    ["just-done", now - 500],
    ["old-done", now - 2_000],
  ]);
  assert.deepEqual(
    selectPopupTasks(tasks, completedAt, now).map((item) => item.threadId),
    ["attention", "running", "just-done"],
  );
});

test("attention 任务保持在完成态之前（继承聚合排序）", () => {
  const now = 1_000_000;
  // 聚合结果已按 attention → error → running → completed 排序，筛选不得打乱顺序。
  const tasks = [task("ask", "attention"), task("done", "completed")];
  const completedAt = new Map([["done", now]]);
  assert.deepEqual(
    selectPopupTasks(tasks, completedAt, now).map((item) => item.threadId),
    ["ask", "done"],
  );
});

test("最近完成保持到期时间取所有保持任务的尽早值", () => {
  const now = 1_000_000;
  const tasks = [task("a", "completed"), task("b", "completed"), task("c", "running")];
  const completedAt = new Map<string, number>([
    ["a", now - 1_000],
    ["b", now - 100],
  ]);
  assert.equal(resolveNextCompletionExpiry(tasks, completedAt, now), now + 500);
});

test("没有仍在保持的完成态时没有到期时间", () => {
  const now = 1_000_000;
  assert.equal(resolveNextCompletionExpiry([], new Map(), now), null);
  assert.equal(
    resolveNextCompletionExpiry(
      [task("done", "completed")],
      new Map([["done", now - 2_000]]),
      now,
    ),
    null,
  );
});
