import assert from "node:assert/strict";
import test from "node:test";
import { getNetworkActivityLog } from "@quin/shared";
import { createNetworkActivityService } from "../src/network/networkActivityService.js";

/**
 * 出网记录的读取面（FR-3.9 第二层：Host → 渲染层）。
 *
 * 这层几乎没有逻辑，所以断言的不是"它能读"，而是**它读的就是出网点写的那一份**：
 * 如果实现里另外攒一份副本，就会出现"拦截记的是 A、页面看的是 B"——
 * 而那正是隐私面板最不能出的错（用户据此判断"到底发出去没有"）。
 */

test("读到的就是出网点写进全局缓冲的那一条（不是副本）", async () => {
  const log = getNetworkActivityLog();
  log.clear();

  try {
    log.record({
      atMs: 1790000000000,
      decision: "blocked",
      host: "api.example.com",
      method: "POST",
      reason: "offline_blocked",
    });

    const snapshot = await createNetworkActivityService().snapshot();

    assert.equal(snapshot.length, 1);
    assert.deepEqual(snapshot[0], {
      atMs: 1790000000000,
      decision: "blocked",
      host: "api.example.com",
      method: "POST",
      reason: "offline_blocked",
    });
  } finally {
    log.clear();
  }
});

test("clear 清的是同一份缓冲（读数随之归零）", async () => {
  const log = getNetworkActivityLog();
  log.clear();
  log.record({ atMs: 1, decision: "allowed", host: "a.test", method: "GET", reason: "loopback" });

  const service = createNetworkActivityService();
  await service.clear();

  assert.deepEqual(await service.snapshot(), []);
  assert.equal(log.size(), 0);
});

test("最新在前：渲染层不需要自己倒序", async () => {
  const log = getNetworkActivityLog();
  log.clear();

  try {
    for (const atMs of [1, 2, 3]) {
      log.record({ atMs, decision: "allowed", host: "a.test", method: "GET", reason: "loopback" });
    }

    assert.deepEqual(
      (await createNetworkActivityService().snapshot()).map((entry) => entry.atMs),
      [3, 2, 1],
    );
  } finally {
    log.clear();
  }
});
