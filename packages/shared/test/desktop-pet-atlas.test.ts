import assert from "node:assert/strict";
import test from "node:test";
import {
  ATLAS_ROWS,
  PET_LOOK_MAX_DISTANCE_PX,
  atlasRowForKey,
  resolveLookCell,
  resolvePetLifecycle,
} from "../src/desktop-pet-atlas.js";

test("行序与 Codex v2 契约一致，第 12 行为 sleeping", () => {
  assert.deepEqual(
    ATLAS_ROWS.map((row) => row.key),
    [
      "idle", "running-right", "running-left", "waving", "jumping",
      "failed", "waiting", "running", "review", "look-000", "look-180", "sleeping",
    ],
  );
  assert.equal(ATLAS_ROWS[11]?.frames, 8);
});

test("每行帧数与时长表长度一致", () => {
  for (const row of ATLAS_ROWS) {
    assert.equal(row.durationsMs.length, row.frames, row.key);
  }
});

test("时长表锁定契约值，长停顿放在末帧", () => {
  // 完整数组：首帧与末帧偏长的两段式节奏
  assert.deepEqual(atlasRowForKey("idle").durationsMs, [280, 110, 110, 140, 140, 320]);
  assert.deepEqual(atlasRowForKey("waving").durationsMs, [140, 140, 140, 280]);
  assert.deepEqual(atlasRowForKey("jumping").durationsMs, [140, 140, 140, 140, 280]);

  // 循环行走：前 7 帧等长，末帧停留更久
  const runningRight = atlasRowForKey("running-right").durationsMs;
  assert.equal(runningRight.length, 8);
  assert.deepEqual(runningRight.slice(0, 7), [120, 120, 120, 120, 120, 120, 120]);
  assert.equal(runningRight[7], 220);

  const runningLeft = atlasRowForKey("running-left").durationsMs;
  assert.equal(runningLeft.length, 8);
  assert.deepEqual(runningLeft.slice(0, 7), [120, 120, 120, 120, 120, 120, 120]);
  assert.equal(runningLeft[7], 220);

  // 只锁定末帧的几行：防止再次把长停顿挪到首位
  assert.equal(atlasRowForKey("failed").durationsMs.at(-1), 240);
  assert.equal(atlasRowForKey("waiting").durationsMs.at(-1), 260);
  assert.equal(atlasRowForKey("running").durationsMs.at(-1), 220);
  assert.equal(atlasRowForKey("review").durationsMs.at(-1), 280);
  assert.equal(atlasRowForKey("sleeping").durationsMs.at(-1), 420);
});

test("atlasRowForKey 按 key 取行，未知 key 抛错", () => {
  assert.equal(atlasRowForKey("sleeping").row, 11);
  assert.equal(atlasRowForKey("idle").frames, 6);
  const invalidKey = "not-a-key" as Parameters<typeof atlasRowForKey>[0];
  assert.throws(() => atlasRowForKey(invalidKey), /unknown atlas row/u);
});

test("视线方向按 22.5 度分档，0 度为正上方", () => {
  assert.deepEqual(resolveLookCell(0, -100), { row: 9, col: 0 });
  assert.deepEqual(resolveLookCell(100, 0), { row: 9, col: 4 });
  assert.deepEqual(resolveLookCell(0, 100), { row: 10, col: 0 });
  assert.deepEqual(resolveLookCell(-100, 0), { row: 10, col: 4 });
  assert.deepEqual(resolveLookCell(-38, -92), { row: 10, col: 7 });
});

test("死区与非法输入回落到正面", () => {
  assert.equal(resolveLookCell(0, 0), null);
  assert.equal(resolveLookCell(10, 10), null);
  assert.equal(resolveLookCell(Number.NaN, 10), null);
});

test("死区边界：距离恰好 30 仍回落，31 开始生效", () => {
  assert.equal(resolveLookCell(30, 0), null);
  assert.equal(resolveLookCell(0, 30), null);
  assert.notEqual(resolveLookCell(31, 0), null);
});

test("最大跟随距离：恰好 800 仍跟随，801 回落 null", () => {
  assert.equal(PET_LOOK_MAX_DISTANCE_PX, 800);
  // 边界含在跟随范围内。
  assert.notEqual(resolveLookCell(800, 0), null);
  assert.notEqual(resolveLookCell(0, -800), null);
  // 超过 1px 即回落 idle。
  assert.equal(resolveLookCell(801, 0), null);
  assert.equal(resolveLookCell(0, 801), null);
  // 斜向按欧氏距离判定：565√2 ≈ 799 跟随，600√2 ≈ 848.5 回落。
  assert.notEqual(resolveLookCell(565, 565), null);
  assert.equal(resolveLookCell(600, 600), null);
});

test("最大跟随距离可按参数覆盖，死区语义保持不变", () => {
  // 自定义上限 100：100 跟随，101 回落。
  assert.notEqual(resolveLookCell(0, -100, 30, 100), null);
  assert.equal(resolveLookCell(0, -101, 30, 100), null);
  // 上限不影响死区：距离 50 仍在上限内，但落在死区外才跟随。
  assert.notEqual(resolveLookCell(0, -50, 30, 100), null);
  assert.equal(resolveLookCell(0, -25, 30, 100), null);
});

test("生命周期优先级：等待 > 运行 > 失败 > 庆祝 > 挥手 > 走动 > 睡眠 > 空闲", () => {
  const base = {
    attentionCount: 0,
    runningCount: 0,
    justCompleted: false,
    justFailed: false,
    userInteracted: false,
    taskJustStarted: false,
    walkingDirection: null,
    sleeping: false,
  } as const;
  assert.equal(resolvePetLifecycle({ ...base, attentionCount: 1, runningCount: 2 }), "waiting");
  assert.equal(resolvePetLifecycle({ ...base, runningCount: 2, justFailed: true }), "running");
  assert.equal(resolvePetLifecycle({ ...base, runningCount: 1, taskJustStarted: true }), "review");
  assert.equal(resolvePetLifecycle({ ...base, justFailed: true, sleeping: true }), "failed");
  assert.equal(resolvePetLifecycle({ ...base, justCompleted: true }), "jumping");
  assert.equal(resolvePetLifecycle({ ...base, userInteracted: true }), "waving");
  assert.equal(resolvePetLifecycle({ ...base, walkingDirection: "left" }), "walking");
  assert.equal(resolvePetLifecycle({ ...base, sleeping: true }), "sleeping");
  assert.equal(resolvePetLifecycle(base), "idle");
});
