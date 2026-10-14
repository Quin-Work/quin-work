import assert from "node:assert/strict";
import test from "node:test";
import { ServiceCollection } from "../src/collection.js";
import {
  disposeServiceResources,
  disposeServiceResourcesAndWait,
  registerCapabilityLatencyFlushForDispose,
} from "../src/node.js";

/**
 * 退出前把挂起的延迟账本落盘（PRD-Quin-Work.md FR-10.7）。
 *
 * 为什么必须有这一层测试：账本按 5 秒一批定期写、排期用的定时器又是 `unref` 的——
 * "进程退出时没人调用 flush()" 不会报错、不会崩，只是**静默丢掉最后几秒的样本**，
 * 症状是 `fastest` 路由"时灵时不灵"。这类错误只有在退出路径上有断言才拦得住。
 *
 * 两条路径（同步 `disposeServiceResources` 与异步 `disposeServiceResourcesAndWait`）
 * 都必须覆盖：桌面 Host 关窗走前者、需要等 Agent 进程树收口时走后者，漏一条就漏一半场景。
 */

test("同步释放路径会 flush 挂起的账本，且重复释放不重复写", () => {
  const services = new ServiceCollection();
  const flushes: string[] = [];
  registerCapabilityLatencyFlushForDispose(services, [{ flush: () => flushes.push("text") }]);

  disposeServiceResources(services);
  assert.deepEqual(flushes, ["text"]);

  // 关 app 的路径可能被走两次（close 之后再兜底 dispose），第二次不该再写一遍文件。
  disposeServiceResources(services);
  assert.deepEqual(flushes, ["text"]);
});

test("异步收口路径同样会 flush", async () => {
  const services = new ServiceCollection();
  const flushes: string[] = [];
  registerCapabilityLatencyFlushForDispose(services, [{ flush: () => flushes.push("text") }]);

  await disposeServiceResourcesAndWait(services);
  assert.deepEqual(flushes, ["text"]);
});

test("账本落盘失败不阻断资源回收（持久化是锦上添花）", () => {
  const services = new ServiceCollection();
  registerCapabilityLatencyFlushForDispose(services, [
    {
      flush: () => {
        throw new Error("disk full");
      },
    },
  ]);

  assert.doesNotThrow(() => disposeServiceResources(services));
});
