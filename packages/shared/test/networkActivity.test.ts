import assert from "node:assert/strict";
import test from "node:test";
import {
  describeNetworkHost,
  createNetworkActivityLog,
  type NetworkActivityEntry,
} from "@luan/shared";

/**
 * Host 出网记录（PRD-Luan-Work.md FR-3.9 的数据层）。
 *
 * 三条边界值得钉住，它们都是"隐私仪表盘"这类功能的经典翻车点：
 * 1. **只记 host**：预签名 URL 的 query 里带凭据，记了就等于把它留在内存里；
 * 2. **有界**：内部数组必须真的停在容量上——"记录"这类代码最容易被写成无限增长；
 * 3. **快照是副本且最新在前**：读的人改不动内部状态，也不会拿到上一轮的顺序。
 */

function entry(atMs: number, host = "api.example.com"): NetworkActivityEntry {
  return { atMs, decision: "allowed", host, method: "GET", reason: "unrestricted" };
}

test("只取主机：路径、query、片段与凭据都不进记录", () => {
  assert.equal(
    describeNetworkHost("https://api.example.com/v1/chat?key=SECRET#frag"),
    "api.example.com",
  );
  assert.equal(describeNetworkHost("https://user:pass@api.example.com/v1"), "api.example.com");
  assert.equal(describeNetworkHost("http://127.0.0.1:11434/v1/models"), "127.0.0.1:11434");
  assert.equal(describeNetworkHost("HTTPS://API.Example.COM/V1"), "api.example.com");
});

test("非 http(s) 与非 URL 一律返回空串（调用方据此跳过记录）", () => {
  for (const value of [
    "file:///tmp/x",
    "data:text/plain,hi",
    "luan-artifact://abc",
    "not a url",
    "",
  ]) {
    assert.equal(describeNetworkHost(value), "", `${value} 不该被当成出网目标`);
  }
});

test("快照最新在前", () => {
  const log = createNetworkActivityLog();
  log.record(entry(1));
  log.record(entry(2));
  log.record(entry(3));

  assert.deepEqual(
    log.snapshot().map((item) => item.atMs),
    [3, 2, 1],
  );
});

test("容量是硬的：写满后覆盖最旧的一条，条数不再增长", () => {
  const log = createNetworkActivityLog({ maxEntries: 3 });
  for (const atMs of [1, 2, 3, 4, 5]) {
    log.record(entry(atMs));
  }

  assert.equal(log.size(), 3);
  assert.deepEqual(
    log.snapshot().map((item) => item.atMs),
    [5, 4, 3],
  );
});

test("快照是副本：读的人改不动内部状态", () => {
  const log = createNetworkActivityLog();
  log.record(entry(1, "first.test"));
  const [snapshot] = log.snapshot();
  assert.ok(snapshot);
  snapshot.host = "tampered.test";

  assert.equal(log.snapshot()[0]?.host, "first.test");
});

test("clear 之后回到空，且可以继续记", () => {
  const log = createNetworkActivityLog({ maxEntries: 2 });
  log.record(entry(1));
  log.record(entry(2));
  log.clear();

  assert.equal(log.size(), 0);
  assert.deepEqual(log.snapshot(), []);

  log.record(entry(9));
  assert.deepEqual(
    log.snapshot().map((item) => item.atMs),
    [9],
  );
});

test("容量兜底：非法容量至少留一条，不会变成 0 条静默丢弃", () => {
  const log = createNetworkActivityLog({ maxEntries: 0 });
  log.record(entry(1));
  log.record(entry(2));

  assert.equal(log.size(), 1);
  assert.equal(log.snapshot()[0]?.atMs, 2);
});
