import assert from "node:assert/strict";
import test from "node:test";
import { resolveInitialModelSelection } from "../src/model-selection-config.js";
import type { ProviderRegistryView } from "../src/registry.js";

/**
 * 全新草稿的初始推荐（PRD-Quin-Work.md FR-10.9）。
 *
 * 「检测到可用本地模型时默认走本地」在这里的落法是：**没有显式默认时**先扫本地 provider。
 * 三条要钉住的判断：
 *   ① 有本地模型 → 推荐本地，来源标成 `local-first`（可观测，不是碰巧顺序对）；
 *   ② 没有本地模型 → 一切照旧（老路径、老来源标签）；
 *   ③ 用户配了显式默认 → 显式默认优先，云端也能被推荐（"云端仅显式升级"要能生效）。
 */

const provider = (input: {
  providerId: string;
  local?: boolean;
  hidden?: boolean;
  models: readonly string[];
}): ProviderRegistryView["providers"][number] =>
  ({
    config: {
      access: input.local ? { type: "local" } : { apiKey: "sk-test", type: "api-key" },
      ...(input.hidden ? { visibility: "hidden" } : {}),
    },
    models: input.models.map((modelId) => ({
      config: { optionSpecs: { reasoningLevel: { values: ["low", "high"] } } },
      modelId,
    })),
    providerId: input.providerId,
  }) as never;

const view = (providers: ProviderRegistryView["providers"]): ProviderRegistryView =>
  ({ providers, revision: 1 }) as never;

test("有本地模型：推荐本地，来源是 local-first（云端排前面也不影响）", () => {
  const resolution = resolveInitialModelSelection({
    registry: view([
      provider({ models: ["cloud-1"], providerId: "cloud-a" }),
      provider({ local: true, models: ["local-1"], providerId: "local-b" }),
    ]),
  });

  assert.equal(resolution.source, "local-first");
  assert.equal(resolution.source === "none" ? "" : resolution.selection.providerId, "local-b");
});

test("没有本地模型：照旧走 registry 顺序（老路径不变）", () => {
  const resolution = resolveInitialModelSelection({
    registry: view([
      provider({ models: ["cloud-1"], providerId: "cloud-a" }),
      provider({ models: ["cloud-2"], providerId: "cloud-b" }),
    ]),
  });

  assert.equal(resolution.source, "registry-fallback");
  if (resolution.source !== "none") assert.equal(resolution.selection.providerId, "cloud-a");
});

test("用户配了显式默认：显式默认优先（云端也能当默认）", () => {
  const resolution = resolveInitialModelSelection({
    // 显式默认必须自带档位：`isSelectable` 会校验档位，缺档位按"不可选"处理
    // （这条规则本身在别处有测试，这里只是把合法的默认交给函数）。
    configuredDefault: {
      modelId: "cloud-1",
      options: { reasoningLevel: "high" },
      providerId: "cloud-a",
    },
    registry: view([
      provider({ models: ["cloud-1"], providerId: "cloud-a" }),
      provider({ local: true, models: ["local-1"], providerId: "local-b" }),
    ]),
  });

  assert.equal(resolution.source, "configured-default");
  if (resolution.source !== "none") assert.equal(resolution.selection.providerId, "cloud-a");
});

test("隐藏的本地 provider 不算「可用本地模型」", () => {
  const resolution = resolveInitialModelSelection({
    registry: view([
      provider({ hidden: true, local: true, models: ["local-1"], providerId: "local-b" }),
      provider({ models: ["cloud-1"], providerId: "cloud-a" }),
    ]),
  });

  assert.equal(resolution.source, "registry-fallback");
});

test("一个都没有：返回 none（而不是编一个不存在的 provider）", () => {
  assert.deepEqual(resolveInitialModelSelection({ registry: view([]) }), { source: "none" });
});

/**
 * `fastest` 策略下的初始推荐（FR-10.7 × FR-10.9）。
 *
 * 三条要钉住的：
 *   ① 选了最快 → 按实测耗时升序推荐，**本地优先退化为稳定基础序**（同价/同耗时它仍靠前）；
 *   ② **没有样本时与没设策略完全一样**——未知不是快，不能因为"没数据"就改推荐；
 *   ③ 非 `fastest` 策略（含缺省）行为不变：本地优先仍然是两轮扫描，来源标签也不变。
 */

test("fastest：按实测耗时推荐（快的排前面）", () => {
  const resolution = resolveInitialModelSelection({
    fastestTextLatencyOf: (providerId) =>
      providerId === "cloud-slow" ? 900 : providerId === "cloud-fast" ? 120 : undefined,
    registry: view([
      provider({ models: ["m1"], providerId: "cloud-slow" }),
      provider({ models: ["m1"], providerId: "cloud-fast" }),
    ]),
    strategy: "fastest",
  });
  assert.equal(resolution.source, "fastest");
  assert.equal(resolution.source === "fastest" ? resolution.selection.providerId : "", "cloud-fast");
});

test("fastest：没有样本时与没设策略一样（未知不是快）", () => {
  const withoutLatency = resolveInitialModelSelection({
    fastestTextLatencyOf: () => undefined,
    registry: view([
      provider({ models: ["m1"], providerId: "first" }),
      provider({ models: ["m1"], providerId: "second" }),
    ]),
    strategy: "fastest",
  });
  assert.equal(withoutLatency.source === "none" ? "none" : withoutLatency.selection.providerId, "first");
});

test("fastest：样本不足（lookup 返回 undefined）的 provider 排在有样本者之后", () => {
  const resolution = resolveInitialModelSelection({
    fastestTextLatencyOf: (providerId) => (providerId === "has-samples" ? 500 : undefined),
    registry: view([
      provider({ models: ["m1"], providerId: "no-samples" }),
      provider({ models: ["m1"], providerId: "has-samples" }),
    ]),
    strategy: "fastest",
  });
  assert.equal(
    resolution.source === "none" ? "none" : resolution.selection.providerId,
    "has-samples",
  );
});

test("非 fastest 策略：行为与来源标签都不变（本地优先仍是两轮扫描）", () => {
  for (const strategy of ["local-first", "cheapest", "fixed"] as const) {
    const resolution = resolveInitialModelSelection({
      // 即便给了延迟数据，非 fastest 也不该用它。
      fastestTextLatencyOf: () => 1,
      registry: view([
        provider({ models: ["m1"], providerId: "cloud" }),
        provider({ local: true, models: ["m1"], providerId: "local" }),
      ]),
      strategy,
    });
    assert.equal(resolution.source, "local-first", `${strategy} 不该走 fastest 分支`);
    assert.equal(resolution.source === "none" ? "" : resolution.selection.providerId, "local");
  }
});
