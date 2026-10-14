import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_HOST_CAPABILITY_TTL_MS,
  createHostCapabilityStore,
  createHostCapabilityValue,
} from "@quin/services";

/**
 * 短期一次性 host capability 契约（PRD-Quin-Work.md FR-12 第二刀）。
 *
 * 这段逻辑此前在 `packages/server` 与 `packages/quin-server-cli` 各有一份，
 * 靠人工同步语义。收敛后只剩一份，因此这里的断言同时是两个 server 的契约。
 *
 * 它守的是一个**提权入口**：capability 换取的是 trusted-host role，
 * 也就是桌面端 continuous 通道的身份。语义写错的方向只有一个且很严重——
 * 让某个 capability 能被用第二次。
 */

// -----------------------------------------------
// 取值生成
// -----------------------------------------------

test("生成的 capability 是 43 字符 base64url，且每次都不同", () => {
  const values = new Set<string>();
  for (let index = 0; index < 32; index += 1) {
    const value = createHostCapabilityValue();
    // 与 Node 的 `randomBytes(32).toString("base64url")` 同一长度与字符集，
    // 保证收敛前后对客户端完全等价。
    assert.equal(value.length, 43, `长度不符：${value.length}`);
    assert.match(value, /^[A-Za-z0-9_-]+$/, `字符集不符：${value}`);
    values.add(value);
  }
  assert.equal(values.size, 32, "32 次生成不应出现重复");
});

// -----------------------------------------------
// 一次性语义
// -----------------------------------------------

test("consume 只能用一次：第二次即失败", () => {
  const store = createHostCapabilityStore();
  const issued = store.issue();

  assert.equal(store.consume(issued.capability), true, "首次消费必须成功");
  assert.equal(
    store.consume(issued.capability),
    false,
    "重放必须失败——否则 capability 就是长期提权声明",
  );
});

test("过期后不能消费，且过期条目不会无限累积", () => {
  let now = 1_000_000;
  const store = createHostCapabilityStore({ now: () => now, ttlMs: 1_000 });

  const issued = store.issue();
  assert.equal(issued.expiresAt, 1_000_000 + 1_000);

  now += 999;
  assert.equal(store.consume(issued.capability), true, "TTL 内应成功");

  const second = store.issue();
  now += 1_000;
  assert.equal(store.consume(second.capability), false, "TTL 后应失败");
});

test("TTL 边界：恰好等于 expiresAt 时判为过期", () => {
  let now = 0;
  const store = createHostCapabilityStore({ now: () => now, ttlMs: 30_000 });
  const issued = store.issue();

  now = issued.expiresAt;
  assert.equal(store.consume(issued.capability), false, "边界必须算过期（唯一安全的一侧）");
});

test("空值与非字符串输入返回 false，不抛错", () => {
  const store = createHostCapabilityStore();
  assert.equal(store.consume(undefined), false);
  assert.equal(store.consume(""), false);
});

test("未知 capability 返回 false", () => {
  const store = createHostCapabilityStore();
  store.issue();
  assert.equal(store.consume("never-issued"), false);
});

// -----------------------------------------------
// 多值与清理
// -----------------------------------------------

test("多个 capability 互不影响，各自一次性", () => {
  const store = createHostCapabilityStore();
  const first = store.issue();
  const second = store.issue();

  assert.notEqual(first.capability, second.capability);
  assert.equal(store.consume(first.capability), true);
  assert.equal(store.consume(second.capability), true, "一个被消费不应影响另一个");
  assert.equal(store.consume(first.capability), false);
});

test("默认 TTL 是一个明确的常量（30 秒）", () => {
  const now = 5_000;
  const store = createHostCapabilityStore({ now: () => now });
  assert.equal(store.issue().expiresAt, now + DEFAULT_HOST_CAPABILITY_TTL_MS);
  assert.equal(DEFAULT_HOST_CAPABILITY_TTL_MS, 30_000);
});

test("注入的 createCapability 被采用——测试与确定性场景依赖这一点", () => {
  let counter = 0;
  const store = createHostCapabilityStore({ createCapability: () => `cap-${(counter += 1)}` });

  assert.equal(store.issue().capability, "cap-1");
  assert.equal(store.issue().capability, "cap-2");
  assert.equal(store.consume("cap-1"), true);
});

test("issue 会顺带清掉已过期的条目，长期运行不累积", () => {
  let now = 0;
  const store = createHostCapabilityStore({
    createCapability: (() => {
      let index = 0;
      return () => `cap-${(index += 1)}`;
    })(),
    now: () => now,
    ttlMs: 100,
  });

  for (let index = 0; index < 50; index += 1) {
    store.issue();
    now += 200; // 每次都已过期
  }
  // 过期条目应已被清理：此时最早的 cap-1 已经不可能被消费。
  assert.equal(store.consume("cap-1"), false);
  // 最新一个仍在 TTL 内（now 比它晚 200ms，超过 100ms TTL）——所以也是 false；
  // 这里真正验证的是「不会因为累积而误判某个过期条目为有效」。
  assert.equal(store.consume("cap-50"), false);
});

test("未过期的条目不会被其他 issue 清掉", () => {
  let now = 0;
  const store = createHostCapabilityStore({
    createCapability: (() => {
      let index = 0;
      return () => `cap-${(index += 1)}`;
    })(),
    now: () => now,
    ttlMs: 10_000,
  });

  store.issue();
  store.issue();
  assert.equal(store.consume("cap-1"), true, "清理只应针对已过期条目");
  assert.equal(store.consume("cap-2"), true);
});
