import {
  validateModelSelectionOptions,
  type ModelSelection,
  type ProviderRegistryView,
} from "./registry.js";
import {
  isLocalProvider,
  orderProviderIdsByMetric,
  orderProviderIdsLocalFirst,
  type CapabilityRoutingStrategy,
} from "./capability-routing.js";
import { ProviderConfig, ProviderConfigMap } from "./config/provider-config.js";

export type InitialModelSelectionResolution =
  | {
      /** `local-first` = 本地优先走通的推荐（FR-10.9）；`registry-fallback` = 没有本地模型时的老路径。 */
      readonly source: "configured-default" | "fastest" | "local-first" | "registry-fallback";
      readonly selection: ModelSelection;
    }
  | { readonly source: "none" };

/**
 * 把注册表视图投影成路由输入（与 CLI 侧 `capability-routing-for-port` 同一套投影）。
 *
 * 两份投影出现在两个树里（宿主与 agent），但**排序实现只有一份**——投影只是"把视图摆成
 * 路由看得懂的形状"，顺序语义仍然在 `createCapabilityRouting` 里。
 */
function toRoutingProviderMap(registry: ProviderRegistryView): ProviderConfigMap {
  return new ProviderConfigMap(
    registry.providers.map((provider) => [
      provider.providerId,
      new ProviderConfig(provider.config as never),
    ]) as never,
  );
}

interface ModelSelectionCompletionView {
  readonly providers: readonly {
    readonly providerId: string;
    readonly models: readonly {
      readonly modelId: string;
      readonly config: {
        readonly optionSpecs: {
          readonly reasoningLevel: { readonly values: readonly string[] };
        };
      };
    }[];
  }[];
}

export function resolveInitialModelSelection(input: {
  readonly configuredDefault?: ModelSelection;
  readonly registry: ProviderRegistryView;
  /**
   * 该 provider 在文本能力上的实测耗时（FR-10.7 的 `fastest`）。
   * 由宿主注入：账本在宿主进程里（agent 的 TTFT 事实 → host 级观察者），
   * 这里只负责"按它排序"，不关心数据从哪来。
   */
  readonly fastestTextLatencyOf?: ((providerId: string) => number | undefined) | undefined;
  /** 路由策略；只有 `fastest` 会改变这条推荐路径的行为。 */
  readonly strategy?: CapabilityRoutingStrategy | undefined;
}): InitialModelSelectionResolution {
  // 这里只构造 Host 的初始推荐，不解析已有会话意图。失效默认是可丢弃偏好，
  // 应继续按 Registry 顺序推荐；不能把历史选择留空的规则误用于新草稿初始化。
  if (input.configuredDefault) {
    if (isSelectable(input.registry, input.configuredDefault)) {
      return {
        source: "configured-default",
        selection: freezeSelection(input.configuredDefault),
      };
    }
  }

  // `fastest`（FR-10.7）：按**实测首字耗时**排序，再取第一个可选模型。
  // 排序规则复用路由层的两份实现（本地优先做稳定基础序 + 按度量升序、未知排最后）——
  // 抄一遍就会有两个真相，而两条路给出的推荐迟早会不一致。
  // 注意这里**不套路由的"可用性"判据**（那要求 provider 配了端点）：这条推荐路径历来不
  // 这么要求，照搬会让"设了最快之后某个没配端点的 provider 突然不被推荐"。
  if (input.strategy === "fastest" && input.fastestTextLatencyOf) {
    const map = toRoutingProviderMap(input.registry);
    const configuredIds = input.registry.providers.map((provider) => provider.providerId);
    const base = orderProviderIdsLocalFirst(map, configuredIds);
    const orderedProviderIds = orderProviderIdsByMetric(base, "text", (providerId) =>
      input.fastestTextLatencyOf!(String(providerId)),
    );
    for (const providerId of orderedProviderIds) {
      const provider = input.registry.providers.find((entry) => entry.providerId === providerId);
      for (const model of provider?.models ?? []) {
        const selection = completeNewModelSelection(input.registry, {
          modelId: model.modelId,
          providerId,
        });
        if (selection) {
          return { selection: freezeSelection(selection), source: "fastest" };
        }
      }
    }
    // 一个可选模型都没有：落到下面的既有路径（宁可给出一个能用的推荐，也不返回空）。
  }

  // 仅用于全新草稿的 Host 初始推荐；历史未绑定状态不能进入这个初始化分支。
  // 本地优先（FR-10.9）分两轮扫：先本地、再其余——"检测到可用本地模型时默认走本地"。
  // 两轮而不是一次排序，是为了让"没有本地模型"这条路上一切照旧（顺序、来源标签都不变）。
  for (const preferLocal of [true, false]) {
    for (const provider of input.registry.providers) {
      if (provider.config.visibility === "hidden") continue;
      if (isLocalProvider(provider.config) !== preferLocal) continue;
      for (const model of provider.models) {
        const selection = completeNewModelSelection(input.registry, {
          providerId: provider.providerId,
          modelId: model.modelId,
        });
        if (selection) {
          return {
            source: preferLocal ? "local-first" : "registry-fallback",
            selection: freezeSelection(selection),
          };
        }
      }
    }
  }
  return { source: "none" };
}

/** 仅在用户主动选模型或全新初始化时构造最高档；不能用于恢复/重解析已有选择。 */
export function completeNewModelSelection(
  registry: ModelSelectionCompletionView,
  selection: ModelSelection,
): ModelSelection | undefined {
  const model = registry.providers
    .find((provider) => provider.providerId === selection.providerId)
    ?.models.find((candidate) => candidate.modelId === selection.modelId);
  const reasoningLevel = model?.config.optionSpecs.reasoningLevel.values.at(-1);
  if (!reasoningLevel) return undefined;
  return {
    providerId: selection.providerId,
    modelId: selection.modelId,
    options: { reasoningLevel },
  };
}

/**
 * 规范化一份待提交的 Selection。
 * 已有选择缺失或失效时只保留模型身份，等待用户选择档位；主动选模型另走 completion。
 * 任何执行入口都必须在此之后再次确认 Selection 完整，不能静默补档位。
 */
export function normalizeModelSelection(
  registry: ModelSelectionCompletionView,
  selection: ModelSelection,
): ModelSelection | undefined {
  const model = registry.providers
    .find((provider) => provider.providerId === selection.providerId)
    ?.models.find((candidate) => candidate.modelId === selection.modelId);
  if (!model) return undefined;
  const values = model.config.optionSpecs.reasoningLevel.values;
  const reasoningLevel = selection.options?.reasoningLevel;
  if (reasoningLevel !== undefined && values.includes(reasoningLevel)) return selection;
  return {
    providerId: selection.providerId,
    modelId: selection.modelId,
  };
}

function isSelectable(registry: ProviderRegistryView, selection: ModelSelection): boolean {
  const provider = registry.providers.find(
    (candidate) => candidate.providerId === selection.providerId,
  );
  if (provider?.config.visibility === "hidden") return false;
  const model = provider?.models.find((candidate) => candidate.modelId === selection.modelId);
  if (!model) return false;
  return validateModelSelectionOptions(model, selection).ok;
}

function freezeSelection(selection: ModelSelection): ModelSelection {
  return Object.freeze({
    providerId: selection.providerId,
    modelId: selection.modelId,
    ...(selection.options ? { options: Object.freeze({ ...selection.options }) } : {}),
  });
}
