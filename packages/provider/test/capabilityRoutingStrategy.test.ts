import assert from "node:assert/strict";
import test from "node:test";
import { capabilityUnitPrice } from "../src/config/pricing.js";
import { createCapabilityPriceLookup, createCapabilityRouting } from "../src/capability-routing.js";
import {
  ProviderApiConfig,
  ProviderConfig,
  ProviderConfigMap,
} from "../src/config/provider-config.js";
import type { ProviderCapability } from "../src/config/provider-data-schema.js";

/**
 * 成本感知路由（PRD-Luan-Work.md FR-10.7：同能力选最便宜，策略可选）。
 *
 * 三条要钉住的判断：
 *   ① `cheapest` 按单价升序，**没有价格的排在有价者之后**（未知不是便宜）；
 *   ② 同价时保持"本地优先 + 用户顺序"的稳定基础序（排序不吞掉用户的偏好）；
 *   ③ `fixed` 完全不重排；缺省策略仍是 `local-first`（FR-10.9 的默认不能被我改掉）。
 */

const api = (baseUrl: string) =>
  new ProviderApiConfig({ type: "openai-chat-completions", baseUrl });

function mapOf(
  entries: Array<[string, { capabilities?: readonly ProviderCapability[]; local?: boolean }]>,
) {
  return new ProviderConfigMap(
    entries.map(([id, spec]) => [
      id,
      new ProviderConfig({
        ...(spec.capabilities ? { capabilities: spec.capabilities } : {}),
        access: spec.local
          ? { type: "local" as const }
          : { apiKey: "sk-test", type: "api-key" as const },
        api: api(`https://${id}.example.com/v1`),
      }),
    ]) as never,
  );
}

const PROVIDERS = [
  ["pricey", {}],
  ["cheap", {}],
  ["unpriced", {}],
  ["local-free", { local: true }],
] as const;

const pricing = (providerId: string): number | undefined =>
  providerId === "pricey"
    ? 10
    : providerId === "cheap"
      ? 0.5
      : providerId === "local-free"
        ? 0
        : undefined;

test("cheapest：按单价升序，没价格的排在有价者之后", () => {
  const routing = createCapabilityRouting({
    cheapestPriceOf: (providerId) => pricing(providerId),
    providers: mapOf([...PROVIDERS]),
    strategy: "cheapest",
  });

  assert.deepEqual(routing.chain("text"), ["local-free", "cheap", "pricey", "unpriced"]);
  assert.equal(routing.resolveDefault("text"), "local-free");
});

test("cheapest：同价时保持本地优先 + 用户顺序（排序不吞掉偏好）", () => {
  const routing = createCapabilityRouting({
    // 三家同价：应该保持"本地优先，其余按用户顺序"。
    cheapestPriceOf: () => 1,
    defaults: undefined,
    order: ["third", "first", "local-b", "local-a"],
    providers: mapOf([
      ["third", {}],
      ["first", {}],
      ["local-b", { local: true }],
      ["local-a", { local: true }],
    ]),
    strategy: "cheapest",
  });

  assert.deepEqual(routing.chain("text"), ["local-b", "local-a", "third", "first"]);
});

test("cheapest：没有价格函数时退化为稳定基础序（不编造价格）", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["cloud", {}],
      ["local", { local: true }],
    ]),
    strategy: "cheapest",
  });

  assert.deepEqual(routing.chain("text"), ["local", "cloud"]);
});

test("fixed：完全按用户顺序，本地也不提权", () => {
  const routing = createCapabilityRouting({
    order: ["cloud-a", "local-b"],
    providers: mapOf([
      ["cloud-a", {}],
      ["local-b", { local: true }],
    ]),
    strategy: "fixed",
  });

  assert.deepEqual(routing.chain("text"), ["cloud-a", "local-b"]);
});

test("缺省策略仍是 local-first（FR-10.9 的默认不被这次改动动到）", () => {
  const routing = createCapabilityRouting({
    cheapestPriceOf: () => 1,
    providers: mapOf([
      ["cloud", {}],
      ["local", { local: true }],
    ]),
  });

  assert.deepEqual(routing.chain("text"), ["local", "cloud"]);
});

test("cheapest 只影响排序，不影响可用性与能力过滤", () => {
  const routing = createCapabilityRouting({
    cheapestPriceOf: () => 1,
    providers: mapOf([
      ["image-only", { capabilities: ["image"] }],
      ["text-a", {}],
    ]),
    strategy: "cheapest",
  });

  assert.deepEqual(routing.chain("text"), ["text-a"]);
  assert.deepEqual(routing.chain("image"), ["image-only"]);
});

test("单价查询（capabilityUnitPrice）：按能力取可比单价，没配价就是 undefined（不是 0）", () => {
  assert.equal(
    capabilityUnitPrice("text", { text: { inputPerMillionTokens: 3, outputPerMillionTokens: 9 } }),
    3,
  );
  assert.equal(capabilityUnitPrice("image", { image: { perImage: 0.04 } }), 0.04);
  assert.equal(capabilityUnitPrice("video", { video: { perSecond: 0.1 } }), 0.1);
  assert.equal(capabilityUnitPrice("tts", { tts: { perThousandChars: 0.02 } }), 0.02);
  // 两种语音计价都配时取每分钟（注释里写明了取其一，不编混合数）。
  assert.equal(
    capabilityUnitPrice("tts", { tts: { perMinute: 0.01, perThousandChars: 0.02 } }),
    0.01,
  );
  // 免费模型是 0，与"没配价"必须分开。
  assert.equal(
    capabilityUnitPrice("text", { text: { inputPerMillionTokens: 0, outputPerMillionTokens: 0 } }),
    0,
  );
  assert.equal(capabilityUnitPrice("text", undefined), undefined);
  assert.equal(
    capabilityUnitPrice("image", { text: { inputPerMillionTokens: 1, outputPerMillionTokens: 1 } }),
    undefined,
  );
});

test("createCapabilityPriceLookup：取该 provider 该能力下最便宜的模型价", () => {
  const lookup = createCapabilityPriceLookup([
    {
      models: [
        { config: { pricing: { image: { perImage: 0.5 } } } },
        { config: { pricing: { image: { perImage: 0.1 } } } },
      ],
      providerId: "multi",
    },
    { models: [{ config: {} }], providerId: "unpriced" },
  ]);

  assert.equal(lookup("multi", "image"), 0.1);
  assert.equal(lookup("unpriced", "image"), undefined);
  assert.equal(lookup("missing", "image"), undefined);
});

/**
 * 内置参考价接进"最便宜"（PRD-Luan-Work.md FR-10：成本追踪 + `cheapest` 策略）。
 *
 * 没有这一步，`cheapest` 在"用户没填价"时**完全排不了序**（表现是策略选了却按原顺序走，
 * 而且不报错）。接上之后仍要守住同一条优先级：**用户/目录配置 > 内置参考价**。
 */
test("价格查询：没配置价格时用内置参考价（DeepSeek 默认供应商开箱就能排序）", () => {
  const lookup = createCapabilityPriceLookup([
    {
      models: [{ config: {}, modelId: "deepseek-flash" }],
      providerId: "deepseek",
    },
  ]);
  // 文本轴的可比单价取输入价（见 capabilityUnitPrice 的口径）。
  assert.equal(lookup("deepseek", "text"), 0.3);
});

test("价格查询：配置的价优先于内置价（内置价只是兜底）", () => {
  const lookup = createCapabilityPriceLookup([
    {
      models: [{ config: { pricing: { text: { inputPerMillionTokens: 99, outputPerMillionTokens: 99 } } }, modelId: "deepseek-flash" }],
      providerId: "deepseek",
    },
  ]);
  assert.equal(lookup("deepseek", "text"), 99, "内置价不能盖掉用户填的价");
});

test("价格查询：没给 modelId 时不做内置兜底（不知道模型是谁就别猜价）", () => {
  const lookup = createCapabilityPriceLookup([
    { models: [{ config: {} }], providerId: "deepseek" },
  ]);
  assert.equal(lookup("deepseek", "text"), undefined);
});

test("`cheapest` 端到端：两家都没填价时，也能按内置参考价选出便宜的", () => {
  const routing = createCapabilityRouting({
    cheapestPriceOf: createCapabilityPriceLookup([
      { models: [{ config: {}, modelId: "deepseek-flash" }], providerId: "deepseek" },
      { models: [{ config: {}, modelId: "unknown-model" }], providerId: "zhipu" },
    ]),
    // 用与其它用例同一套 provider 构造（capabilities + access + api），否则会被判成"不可用"。
    providers: mapOf([
      ["deepseek", { capabilities: ["text"] }],
      ["zhipu", { capabilities: ["text"] }],
    ]),
    strategy: "cheapest",
  });

  // zhipu 这边没有任何价格信息（未知 ≠ 便宜），所以应当选有内置价的 deepseek。
  assert.equal(routing.resolveDefault("text"), "deepseek");
});
