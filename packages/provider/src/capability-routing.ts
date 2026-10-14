import type { ProviderConfig, ProviderConfigMap } from "./config/provider-config.js";
import {
  providerSupportsCapability,
  resolveProviderCapabilities,
} from "./config/provider-config.js";
import type { ProviderCapability } from "./config/provider-data-schema.js";
import type { ProviderId } from "./config/ids.js";
import { builtinPricingFor } from "./config/builtin-pricing.js";
import { capabilityUnitPrice } from "./config/pricing.js";
import type { CapabilityPricing } from "@quin/shared/model-pricing";
import type { CapabilityRoutingStrategy } from "@quin/shared/usage-routing";

/**
 * 能力驱动的 provider 路由（PRD-Quin-Work.md FR-3.15）。
 *
 * 「每个能力各自维护默认 provider 与降级链，互不干扰」——这句话在这层的落法是：
 * 把**同一份 provider 顺序**按能力切一次，每个能力得到自己那条有序链，链首即默认。
 * 之所以不引入"每能力一份独立的默认 provider 设置"：那会出现两套真相
 * （用户拖过的顺序 vs. 另存的默认项），而它们的漂移形态是"设置里显示的是 A、实际跑的是 B"。
 * 需要显式默认时的扩展点在 `defaults` 参数里留着，语义是"覆盖链首"，不改变链本身。
 *
 * 「互不干扰」是可测的：只做图像的 provider 不会出现在文本链里，反之亦然。
 */

/**
 * 路由策略类型来自 `@quin/shared/usage-routing`：设置项与路由实现共用同一份取值，
 * 两处各写一遍字符串迟早漂移（同一取舍见 usage-budget）。
 */
export type { CapabilityRoutingStrategy } from "@quin/shared/usage-routing";
export type { UsageRoutingSettings } from "@quin/shared/usage-routing";

export interface CapabilityRoutingInput {
  /** provider 层叠后的有效配置（内置 + 个人已合并）。 */
  providers: ProviderConfigMap;
  /** 用户拖出来的顺序；缺省时按 map 的插入顺序。 */
  order?: readonly ProviderId[] | undefined;
  /** 显式默认（覆盖链首）；缺省时链首即默认。 */
  defaults?: Partial<Record<ProviderCapability, ProviderId>> | undefined;
  /** 路由策略；缺省 `local-first`（FR-10.9）。 */
  strategy?: CapabilityRoutingStrategy | undefined;
  /**
   * `cheapest` 用：该 provider 在这个能力上的单价（同一能力内单位相同，可比）。
   *
   * 由调用方注入而不是在这里读模型配置：路由输入只有 provider 级配置，
   * 价格挂在**模型**上；把"哪家更便宜"的判断留在能同时看到模型的地方，
   * 比在这里重新实现一遍价格解析可靠。
   */
  cheapestPriceOf?:
    | ((providerId: ProviderId, capability: ProviderCapability) => number | undefined)
    | undefined;
  /**
   * `fastest` 用：该 provider 在这个能力上的**实测**耗时（毫秒，越小越快）。
   *
   * 由调用方注入，理由与 `cheapestPriceOf` 同源——但多一层：延迟是**观察**出来的事实，
   * 只有真正发起请求的那一层看得到。注入方必须自己保证"样本足够才给数"
   * （见 `createCapabilityLatencyLedger` 的口径 3）；这里只按给出来的数排序，
   * 不去猜一个没样本的 provider 有多快。
   */
  fastestLatencyOf?:
    | ((providerId: ProviderId, capability: ProviderCapability) => number | undefined)
    | undefined;
}

export interface CapabilityRouting {
  /** 该能力的可用 provider（有序）：链首是默认，其余是降级顺序。 */
  chain(capability: ProviderCapability): readonly ProviderId[];
  /** 默认 provider；没有可用项时返回 undefined。 */
  resolveDefault(capability: ProviderCapability): ProviderId | undefined;
  /**
   * 该能力的可用性结论。没有可用 provider 时给出**可执行**的引导文案
   * （PRD 要求"给出明确引导"），而不是让调用方自己拼一句"没有 provider"。
   */
  availability(capability: ProviderCapability):
    | { available: true; defaultProviderId: ProviderId }
    | {
        available: false;
        reason: string;
      };
}

/**
 * provider 是否"可用"。
 *
 * 判据刻意保守：声明了该能力、没被隐藏、且配了 API 端点。
 * 不在这里判断钥匙是否填全——那是各 provider 自己的准入校验（`validateComplete`）的事，
 * 混进来会让"没有 key"与"没有端点"变成同一种失败，而它们的修复动作完全不同。
 */
function isUsable(map: ProviderConfigMap, providerId: ProviderId, capability: ProviderCapability) {
  const config = map.get(providerId);
  if (!config) return false;
  if (config.visibility === "hidden") return false;
  if (config.api == null) return false;
  return providerSupportsCapability(config, capability);
}

/**
 * 本地推理（`access.type === "local"`）：本机在跑、没有钥匙、不出网。
 *
 * PRD 把"本地优先"定为默认（FR-3、FR-10.9）：**检测到可用本地模型时默认走本地，云端只由用户
 * 显式升级**。判据用 `access.type` 而不是 baseUrl 是否 loopback——类型是配置层的事实，
 * 猜 URL 会在代理、容器网络、自定义 host 上给出错误答案。
 */
export function isLocalProvider(config: ProviderConfig | undefined): boolean {
  return config?.access?.type === "local";
}

/**
 * 组内保持用户原有顺序：本地优先是**排序**，不是替用户重排他的偏好。
 *
 * 导出给"模型推荐"那条路用（`resolveInitialModelSelection` 的 `fastest` 分支）：
 * 排序口径只能有一份实现，否则两条路迟早给出不同的推荐。
 */
export function orderProviderIdsLocalFirst(
  providers: ProviderConfigMap,
  ids: readonly ProviderId[],
): readonly ProviderId[] {
  const local: ProviderId[] = [];
  const remote: ProviderId[] = [];
  for (const id of ids) {
    (isLocalProvider(providers.get(id)) ? local : remote).push(id);
  }
  return [...local, ...remote];
}

/**
 * 按一个**越小越好**的度量升序（FR-10.7 的 `cheapest` 与 `fastest` 共用）。
 *
 * 两条口径（对价格与延迟同样成立）：
 * 1. **没有度量的排在有度量者之后**——"未知"既不是"便宜"也不是"快"，把未知当 0 会让
 *    用户以为选到了最优的那家；
 * 2. **度量相同（或都未知）时保持原顺序**（稳定排序），因为排序之外的偏好
 *    （本地优先、用户拖动）已经体现在进函数的那份 ids 里。
 */
export function orderProviderIdsByMetric(
  ids: readonly ProviderId[],
  capability: ProviderCapability,
  metricOf:
    | ((providerId: ProviderId, capability: ProviderCapability) => number | undefined)
    | undefined,
): readonly ProviderId[] {
  if (!metricOf) return ids;
  return [...ids]
    .map((providerId, index) => ({ index, metric: metricOf(providerId, capability), providerId }))
    .sort((left, right) => {
      const leftUnknown = left.metric === undefined || !Number.isFinite(left.metric);
      const rightUnknown = right.metric === undefined || !Number.isFinite(right.metric);
      if (leftUnknown !== rightUnknown) return leftUnknown ? 1 : -1;
      if (leftUnknown) return left.index - right.index;
      return left.metric! - right.metric! || left.index - right.index;
    })
    .map((entry) => entry.providerId);
}

export function createCapabilityRouting(input: CapabilityRoutingInput): CapabilityRouting {
  const ids = input.order?.length ? [...input.order] : [...input.providers.keys()];
  // 顺序里没提到的 provider 也要能参与（用户新加一个但还没拖过顺序）。
  for (const id of input.providers.keys()) {
    if (!ids.includes(id)) ids.push(id);
  }
  const strategy = input.strategy ?? "local-first";

  // 链首 = 默认。策略在这里落地（FR-10.7 / FR-10.9）：
  // - local-first：本地优先，组内保持用户顺序；
  // - cheapest：按单价升序（无价格最后），本地优先只作为同价时的稳定顺序基础；
  // - fastest：按**实测**耗时升序（无样本最后），基础序同上；
  // - fixed：完全按用户顺序，不做任何重排。
  // 用户设了显式默认（`defaults`）时，上面几种都只决定"其余部分的降级顺序"。
  const chainOf = (capability: ProviderCapability): readonly ProviderId[] => {
    const usable = ids.filter((id) => isUsable(input.providers, id, capability));
    if (strategy === "fixed") return usable;
    if (strategy === "cheapest" || strategy === "fastest") {
      // 先按本地优先给出稳定基础序，再按度量排序：度量相同（或都未知）时本地仍然靠前。
      const base = orderProviderIdsLocalFirst(input.providers, usable);
      const metricOf =
        strategy === "cheapest" ? input.cheapestPriceOf : input.fastestLatencyOf;
      return orderProviderIdsByMetric(base, capability, metricOf);
    }
    return orderProviderIdsLocalFirst(input.providers, usable);
  };

  return {
    chain: chainOf,
    resolveDefault(capability) {
      const explicit = input.defaults?.[capability];
      const chain = chainOf(capability);
      // 显式默认只覆盖链首：它必须自己也可用，否则退回链首（而不是凭空相信一个配置项）。
      if (explicit && chain.includes(explicit)) return explicit;
      return chain[0];
    },
    availability(capability) {
      const defaultProviderId = this.resolveDefault(capability);
      if (defaultProviderId === undefined) {
        return {
          available: false,
          reason:
            `没有可用于「${capability}」的 provider。请在设置里添加一个并在能力里勾选「${capability}」` +
            `（本地模型可在同一处用模板一键添加）。`,
        };
      }
      return { available: true, defaultProviderId };
    },
  };
}

/** 供 UI 展示"这个 provider 能干哪些活"；缺省是文本（见 `resolveProviderCapabilities`）。 */
export function describeProviderCapabilities(
  providers: ProviderConfigMap,
  providerId: ProviderId,
): readonly ProviderCapability[] {
  return resolveProviderCapabilities(providers.get(providerId));
}

/**
 * 构造"这家 provider 在这个能力上多贵"的查询（FR-10.7 的 `cheapest` 用）。
 *
 * 价格挂在**模型**上，而能力链是 provider 级的，所以这个换算必须有人做——
 * 放在这里而不是 `createCapabilityRouting` 里，是因为路由输入只有 provider 级配置。
 * 取该 provider 里**该能力最便宜的模型**：用户排的是一家 provider，实际调用的是它某个模型，
 * 用最便宜那个代表"这家最低能到什么价"，与"选最便宜"的意图一致。
 */
export function createCapabilityPriceLookup(
  providers: readonly {
    readonly providerId: ProviderId;
    readonly models: readonly {
      readonly config: { readonly pricing?: CapabilityPricing | null | undefined };
      /** 缺省时不做内置价兜底（调用方没给就说明它不知道模型是谁）。 */
      readonly modelId?: string | undefined;
    }[];
  }[],
): (providerId: ProviderId, capability: ProviderCapability) => number | undefined {
  const byProvider = new Map<ProviderId, (capability: ProviderCapability) => number | undefined>();
  for (const provider of providers) {
    byProvider.set(provider.providerId, (capability) => {
      const prices = provider.models
        .map((model) =>
          capabilityUnitPrice(
            capability,
            // 优先级与账本一致：**用户/目录配置 > 内置参考价**。
            // 没有这一步，`cheapest` 在"用户没填价"时完全排不了序（表现是策略选了却按原顺序走）。
            model.config.pricing ??
              (model.modelId === undefined
                ? undefined
                : builtinPricingFor({ modelId: model.modelId, providerId: provider.providerId })),
          ),
        )
        .filter((price): price is number => price !== undefined);
      return prices.length === 0 ? undefined : Math.min(...prices);
    });
  }
  return (providerId, capability) => byProvider.get(providerId)?.(capability);
}
