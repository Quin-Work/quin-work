// 从 IModelSelectionService 视图现取「用户已配置且已选择的模型」。
// providerRuntime/registry 不在 ServiceCollection 上（藏在 services 包模块私有
// WeakMap 里），IModelSelectionService.getView() 是 server 侧唯一同源事实来源。
//
// 降级规则（2026-10-16 桌面验证发现）：未设置「默认模型」时 preferredSelection
// 是 registry 首推，可能落在**内置未配置 key 的模板 provider**（如 z.ai/智谱的
// anthropic 端点，排在 personal 之前）——匿名调用必然失败。此时按视图顺序
// 降级到下一个**已配置 apiKey** 的 provider（用户在设置里填过 key 的才算
// 「已配置」），这是「使用已配置的模型」语义的正确实现。
import type { ServiceCollection } from "@quin/services";
import { IModelSelectionService } from "@quin/services";
import type {
  PromptPolishModelCredential,
  ResolvePromptPolishCredential,
} from "./promptPolishModelCaller.js";

/**
 * IModelSelectionService.getView() 视图的最小结构切面：只声明本闭包关心的字段。
 * 序列化产物里 config.api / config.access 均可空（Personal 暂存编辑态）、
 * baseUrl 可为 null、providers 是 readonly 数组、access 是按 type 分支的联合
 * （local 形态没有 apiKey 字段）——逐层 optional 的切面一次性化解这些摩擦。
 */
interface ModelSelectionServiceViewLike {
  getView: () => Promise<{
    preferredSelection?: { providerId: string; modelId: string } | undefined;
    providers: ReadonlyArray<{
      providerId: string;
      models?: ReadonlyArray<{ modelId: string }> | undefined;
      config: {
        api?: { type?: string; baseUrl?: string | null | undefined } | undefined;
        access?: { apiKey?: string | null | undefined } | undefined;
      };
    }>;
  }>;
}

/** 视图里单个 provider 的最小切面（与 providers 元素同形，独立声明便于复用）。 */
interface ProviderViewLike {
  providerId: string;
  models?: ReadonlyArray<{ modelId: string }> | undefined;
  config: {
    api?: { type?: string; baseUrl?: string | null | undefined } | undefined;
    access?: { apiKey?: string | null | undefined } | undefined;
  };
}

/**
 * 把视图里的一个 provider + 模型转成上游凭证；缺协议/端点或**未配置 apiKey**
 * 时返回 undefined（由调用方按序尝试下一个 provider）。
 */
function toCredential(
  provider: ProviderViewLike,
  modelId: string,
): PromptPolishModelCredential | undefined {
  const protocol = provider.config.api?.type;
  const baseUrl = provider.config.api?.baseUrl;
  const apiKey = provider.config.access?.apiKey ?? null;
  // 无静态 key 的内置/账号模板不参与润色（账号型 key 走凭证服务，本闭包拿不到）。
  if (!protocol || !baseUrl || !apiKey) return undefined;
  return {
    providerId: provider.providerId,
    modelId,
    baseUrl,
    apiKey,
    protocol: protocol as PromptPolishModelCredential["protocol"],
  };
}

/** 每次调用现取视图（模型配置可能在运行中变化，不缓存）。 */
export function resolvePromptPolishCredential(
  services: ServiceCollection,
): ResolvePromptPolishCredential {
  return async () => {
    // descriptor 是 branded 类型，切面只取 getView 一角——鸭子类型断言。
    const modelSelection = services.getOptional(IModelSelectionService) as unknown as
      | ModelSelectionServiceViewLike
      | undefined;
    if (!modelSelection) return undefined;
    const view = await modelSelection.getView();
    // 候选顺序：preferredSelection 的 provider 优先，其余按视图顺序兜底（去重）。
    const preferredProviderId = view.preferredSelection?.providerId;
    const orderedProviderIds = [
      ...(preferredProviderId ? [preferredProviderId] : []),
      ...view.providers.map((p) => p.providerId),
    ];
    const seen = new Set<string>();
    let fallbackModelId = view.preferredSelection?.modelId ?? "";
    for (const providerId of orderedProviderIds) {
      if (seen.has(providerId)) continue;
      seen.add(providerId);
      const provider = view.providers.find((p) => p.providerId === providerId);
      if (!provider) continue;
      // 首选 provider 用它选中的模型；降级 provider 用该 provider 视图下的首个模型。
      const modelId =
        providerId === preferredProviderId
          ? (view.preferredSelection?.modelId ?? "")
          : (provider.models?.[0]?.modelId ?? fallbackModelId);
      const credential = toCredential(provider, modelId);
      if (credential) return credential;
    }
    return undefined;
  };
}
