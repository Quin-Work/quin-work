import assert from "node:assert/strict";
import test from "node:test";
import {
  runWithCapabilityFallback,
  type CapabilityAttemptResult,
} from "../src/capability-fallback.js";
import {
  ProviderApiConfig,
  ProviderConfig,
  ProviderConfigMap,
} from "../src/config/provider-config.js";
import { createCapabilityRouting } from "../src/capability-routing.js";
import type { ProviderId } from "../src/config/ids.js";

/**
 * 降级链执行者（PRD-Luan-Work.md FR-10.8）。
 *
 * 链本身早就有序，缺的是"失败后按顺序换下一个"的执行者。四条要钉住的判断：
 *   ① 点名不走降级；② 不可换 provider 的失败立即停（不许把同一个错误说 N 遍）；
 *   ③ 降级要有记录（`downgraded` + 试过谁）；④ 全失败要列出试过谁。
 */

const api = (baseUrl: string) =>
  new ProviderApiConfig({ type: "openai-chat-completions", baseUrl });

/** 这些用例都在验证"图像能力"的降级，所以 provider 必须真的声明 image（缺省只有 text）。 */
function routingOf(entries: Array<[string, { local?: boolean }]>) {
  return createCapabilityRouting({
    providers: new ProviderConfigMap(
      entries.map(([id, spec]) => [
        id,
        new ProviderConfig({
          access: spec.local
            ? { type: "local" as const }
            : { apiKey: "sk-test", type: "api-key" as const },
          api: api(`https://${id}.example.com/v1`),
          capabilities: ["image"],
        }),
      ]) as never,
    ),
  });
}

const ok = <T>(value: T): CapabilityAttemptResult<T> => ({ ok: true, value });
const retryable = (message: string): CapabilityAttemptResult<never> => ({
  message,
  ok: false,
  retryable: true,
});
const fatal = (message: string): CapabilityAttemptResult<never> => ({
  message,
  ok: false,
  retryable: false,
});

test("链首成功：不降级，attempted 只记链首", async () => {
  const result = await runWithCapabilityFallback({
    attempt: async () => ok("img"),
    capability: "image",
    routing: routingOf([
      ["local-a", { local: true }],
      ["cloud-b", {}],
    ]),
  });

  assert.deepEqual(result, {
    attempted: ["local-a" as ProviderId],
    downgraded: false,
    ok: true,
    providerId: "local-a",
    value: "img",
  });
});

test("链首失败、备用成功：标注降级并记下试过谁", async () => {
  const result = await runWithCapabilityFallback({
    attempt: async (providerId) => (providerId === "local-a" ? retryable("连接被拒") : ok("img")),
    capability: "image",
    routing: routingOf([
      ["local-a", { local: true }],
      ["cloud-b", {}],
    ]),
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.providerId, "cloud-b");
    assert.equal(result.downgraded, true);
    assert.deepEqual(result.attempted, ["local-a", "cloud-b"]);
  }
});

test("不可换 provider 的失败立即停：同一个错误不该在链上重复 N 遍", async () => {
  const tried: string[] = [];
  const result = await runWithCapabilityFallback({
    attempt: async (providerId) => {
      tried.push(providerId);
      return fatal("提示词为空");
    },
    capability: "image",
    routing: routingOf([
      ["a", {}],
      ["b", {}],
      ["c", {}],
    ]),
  });

  assert.equal(result.ok, false);
  assert.deepEqual(tried, ["a"], "只要第一次是「这次请求本身不合法」，就不该继续换 provider");
  if (!result.ok) assert.equal(result.message, "提示词为空");
});

test("点名时不降级：指定了就是那一个，失败如实报错", async () => {
  const tried: string[] = [];
  const result = await runWithCapabilityFallback({
    attempt: async (providerId) => {
      tried.push(providerId);
      return retryable("上游 503");
    },
    capability: "image",
    requestedProviderId: "cloud-b" as ProviderId,
    routing: routingOf([
      ["local-a", { local: true }],
      ["cloud-b", {}],
    ]),
  });

  assert.equal(result.ok, false);
  assert.deepEqual(tried, ["cloud-b"]);
});

test("全失败：消息里列出每个试过的 provider，而不是只回最后一条", async () => {
  const result = await runWithCapabilityFallback({
    attempt: async (providerId) => retryable(`失败于 ${providerId}`),
    capability: "image",
    routing: routingOf([
      ["a", {}],
      ["b", {}],
    ]),
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.deepEqual(result.attempted, ["a", "b"]);
    assert.match(result.message, /「a」：失败于 a/u);
    assert.match(result.message, /「b」：失败于 b/u);
  }
});

test("只试过一个 provider 时：原样返回它那句话（不加包装）", async () => {
  const result = await runWithCapabilityFallback({
    attempt: async () => retryable("请求超时（timeout）"),
    capability: "image",
    routing: routingOf([["only", {}]]),
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.message, "请求超时（timeout）");
    assert.deepEqual(result.attempted, ["only"]);
  }
});

test("没有可用 provider：直接给出可执行的引导（不经过 attempt）", async () => {
  let called = 0;
  // 这个 provider 没有声明图像能力（缺省只有文本），所以图像链是空的。
  const textOnlyRouting = createCapabilityRouting({
    providers: new ProviderConfigMap([
      [
        "text-only",
        new ProviderConfig({
          access: { apiKey: "sk-test", type: "api-key" as const },
          api: api("https://text-only.example.com/v1"),
        }),
      ],
    ] as never),
  });
  const result = await runWithCapabilityFallback({
    attempt: async () => {
      called += 1;
      return ok("img");
    },
    capability: "image",
    routing: textOnlyRouting,
  });

  assert.equal(result.ok, false);
  assert.equal(called, 0);
  if (!result.ok) assert.match(result.message, /没有可用于「image」的 provider/u);
});
