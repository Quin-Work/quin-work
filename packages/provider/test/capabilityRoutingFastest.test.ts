import assert from "node:assert/strict";
import test from "node:test";
import { createCapabilityRouting } from "../src/capability-routing.js";
import { createCapabilityLatencyLedger } from "../src/capability-latency.js";
import {
  ProviderApiConfig,
  ProviderConfig,
  ProviderConfigMap,
} from "../src/config/provider-config.js";
import type { ProviderCapability } from "../src/config/provider-data-schema.js";

/**
 * `fastest` 路由（PRD-Quin-Work.md FR-10.7 的第二个策略）。
 *
 * 与 `cheapest` 共用同一条排序口径（未知排最后、同值保持稳定基础序），
 * 所以这里钉的是**它特有的**三件事：
 *   ① 按实测耗时升序，快的当默认；
 *   ② **样本不足的 provider 视为未知**，排在有样本者之后（与"未知不是便宜"同一条规则）；
 *   ③ 没有账本（没装配观测）时不重排——不能因为用户选了"最快"就把顺序打乱成随机的。
 */

const api = (baseUrl: string) => new ProviderApiConfig({ type: "openai-chat-completions", baseUrl });

type Spec = { capabilities?: readonly ProviderCapability[] };
const IDS = ["slow", "fast", "unsampled", "local-first"] as const;

function mapOf(entries: readonly (readonly [string, Spec])[]): ProviderConfigMap {
  return new ProviderConfigMap(
    entries.map(([id, spec]) => [
      id,
      new ProviderConfig({
        ...(spec.capabilities ? { capabilities: spec.capabilities } : {}),
        access: { apiKey: "sk-test", type: "api-key" as const },
        api: api(`https://${id}.example.com/v1`),
      }),
    ]) as never,
  );
}

const imageProviders = mapOf(IDS.map((id) => [id, { capabilities: ["image"] }] as const));
const ttsProviders = mapOf(IDS.map((id) => [id, { capabilities: ["tts"] }] as const));

test("fastest：按实测耗时升序，快的排在最前", () => {
  const ledger = createCapabilityLatencyLedger({ minSamples: 1 });
  ledger.record({ capability: "image", durationMs: 900, providerId: "slow" });
  ledger.record({ capability: "image", durationMs: 120, providerId: "fast" });
  ledger.record({ capability: "image", durationMs: 300, providerId: "local-first" });

  const routing = createCapabilityRouting({
    fastestLatencyOf: ledger.lookup,
    providers: imageProviders,
    strategy: "fastest",
  });

  assert.deepEqual(routing.chain("image"), ["fast", "local-first", "slow", "unsampled"]);
});

test("fastest：没有样本的 provider 排在已知之后（未知不是快）", () => {
  const ledger = createCapabilityLatencyLedger();
  for (const durationMs of [500, 510, 520]) {
    ledger.record({ capability: "tts", durationMs, providerId: "slow" });
  }
  // 只有 2 条样本 → 低于下限，视为未知。
  ledger.record({ capability: "tts", durationMs: 1, providerId: "fast" });
  ledger.record({ capability: "tts", durationMs: 1, providerId: "fast" });

  const routing = createCapabilityRouting({
    fastestLatencyOf: ledger.lookup,
    providers: ttsProviders,
    strategy: "fastest",
  });

  const chain = routing.chain("tts");
  assert.equal(chain[0], "slow", "有样本的 510ms 仍快于「样本不足的 1ms」");
  assert.deepEqual(
    chain,
    ["slow", "fast", "unsampled", "local-first"],
    "已知的排最前，其余按稳定基础序（用户顺序）跟在其后",
  );
  for (const unknown of ["fast", "unsampled", "local-first"] as const) {
    assert.ok(chain.indexOf(unknown) > chain.indexOf("slow"), `${unknown} 是未知，必须排在已知之后`);
  }
});

test("fastest：没有延迟账本（未装配观测）时保持用户顺序，不重排", () => {
  const routing = createCapabilityRouting({
    providers: imageProviders,
    strategy: "fastest",
  });
  assert.deepEqual(routing.chain("image"), [...IDS]);
});

test("fastest：不改变可用性判断（只排已有项，不凭空造出可用项）", () => {
  const routing = createCapabilityRouting({
    fastestLatencyOf: () => 1,
    providers: mapOf(IDS.map((id) => [id, {}] as const)),
    strategy: "fastest",
  });
  // 默认能力是 text：图像链为空，排序策略不该把它变成有。
  assert.deepEqual(routing.chain("image"), []);
  assert.equal(routing.availability("image").available, false);
});
