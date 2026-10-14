import assert from "node:assert/strict";
import test from "node:test";
import type { NetworkActivityEntry } from "@quin/shared";
import { summarizeNetworkActivity } from "../src/lib/networkActivityView.js";

/**
 * 出网记录的展示聚合（FR-3.9 设置页那层）。
 *
 * 两个用户会真的依赖的结论必须钉住：
 * 1. **按 host 合并**——用户的问法是"在跟谁说话"，不是"发了多少次请求"；
 * 2. **被打过叉的目标排在最前**（最近时间倒序天然把"刚被拦的那个"顶上来），
 *    而且它的 `lastReason` 必须是被拦那次的原因，不能是稍早放行那次的原因。
 */

function entry(overrides: Partial<NetworkActivityEntry> = {}): NetworkActivityEntry {
  return {
    atMs: 1,
    decision: "allowed",
    host: "a.test",
    method: "GET",
    reason: "unrestricted",
    ...overrides,
  };
}

test("按 host 合并：条数、被拦条数、最近时间各自累计", () => {
  const summary = summarizeNetworkActivity([
    entry({ atMs: 300, host: "api.test" }),
    entry({ atMs: 200, decision: "blocked", host: "api.test", reason: "offline_blocked" }),
    entry({ atMs: 100, host: "other.test" }),
  ]);

  assert.equal(summary.total, 3);
  assert.equal(summary.blockedCount, 1);
  assert.equal(summary.hosts.length, 2);

  const api = summary.hosts.find((row) => row.host === "api.test");
  assert.equal(api?.count, 2);
  assert.equal(api?.blockedCount, 1);
  assert.equal(api?.lastAtMs, 300);
  // 最近一次是"放行"，所以原因也应是放行那次的原因。
  assert.equal(api?.lastReason, "unrestricted");
});

test("最近被拦的目标排在最前，且原因取自那次拦截", () => {
  const summary = summarizeNetworkActivity([
    entry({ atMs: 500, decision: "blocked", host: "blocked.test", reason: "offline_blocked" }),
    entry({ atMs: 100, host: "quiet.test" }),
  ]);

  assert.equal(summary.hosts[0]?.host, "blocked.test");
  assert.equal(summary.hosts[0]?.lastReason, "offline_blocked");
  assert.equal(summary.blockedCount, 1);
});

test("同刻多目标时按 host 名稳定排序（不依赖输入顺序）", () => {
  const forward = summarizeNetworkActivity([
    entry({ atMs: 7, host: "a.test" }),
    entry({ atMs: 7, host: "b.test" }),
  ]);
  const reversed = summarizeNetworkActivity([
    entry({ atMs: 7, host: "b.test" }),
    entry({ atMs: 7, host: "a.test" }),
  ]);

  assert.deepEqual(
    forward.hosts.map((row) => row.host),
    ["a.test", "b.test"],
  );
  assert.deepEqual(
    reversed.hosts.map((row) => row.host),
    ["a.test", "b.test"],
  );
});

test("空记录：全零且不产生空行", () => {
  const summary = summarizeNetworkActivity([]);

  assert.equal(summary.total, 0);
  assert.equal(summary.blockedCount, 0);
  assert.deepEqual(summary.hosts, []);
});

test("全部被拦时 blockedCount 等于总数（界面据此说“全被拦下了”）", () => {
  const summary = summarizeNetworkActivity([
    entry({ atMs: 2, decision: "blocked", host: "x.test", reason: "offline_blocked" }),
    entry({ atMs: 1, decision: "blocked", host: "y.test", reason: "offline_blocked" }),
  ]);

  assert.equal(summary.blockedCount, 2);
  assert.equal(summary.total, 2);
});
