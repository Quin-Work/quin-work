/**
 * 语音录制的前置条件：本地转写已启用，或存在一个勾了「语音识别（ASR）」能力且
 * 端点/凭据完整的模型 provider。
 *
 * 2026-12-17 起远程 ASR 不再由语音页单独配置；录音按钮在两者都没配置时不能直接开录，
 * 而是提示用户去设置页完成配置（设置 › 语音 的「启用本地转写」或 设置 › 模型 的
 * 「语音识别（ASR）」能力）。
 */

import type { ProviderCapability } from "@quin/provider";
import type { ProviderSettingsView } from "@quin/services";

type ProviderView = ProviderSettingsView["providers"][number];

function providerDeclaresCapability(provider: ProviderView, capability: ProviderCapability): boolean {
  const declared = provider.effectiveConfig.capabilities;
  const capabilities = declared && declared.length > 0 ? declared : ["text"];
  return capabilities.includes(capability);
}

function providerHasBaseUrl(provider: ProviderView): boolean {
  return (provider.effectiveConfig.api?.baseUrl ?? "").trim().length > 0;
}

function providerHasUsableCredential(provider: ProviderView): boolean {
  const access = provider.effectiveConfig.access;
  if (!access) return false;
  // 本地 provider 没有 Key；API Key 类型必须填了 Key 才算可用（否则上游一定 401）。
  if (access.type === "api-key") {
    return typeof access.apiKey === "string" && access.apiKey.trim().length > 0;
  }
  if (access.type === "zhipu-account") {
    return access.entitled !== false;
  }
  return true;
}

/** 该 provider 是否可以直接承担某项媒体能力（启用、声明能力、端点与凭据都就绪）。 */
export function providerReadyForCapability(
  provider: ProviderView,
  capability: ProviderCapability,
): boolean {
  if (!provider.enabled || provider.executable === false) return false;
  if (!providerDeclaresCapability(provider, capability)) return false;
  if (!providerHasBaseUrl(provider)) return false;
  return providerHasUsableCredential(provider);
}

/**
 * 找到可用的能力 provider：优先用户显式指定的 providerId，其次按设置页顺序取第一个。
 * 供录音门禁与 DeepSeek WAV 适配（需要知道目标厂商）共用。
 */
export function findReadyProviderForCapability(
  view: ProviderSettingsView | null | undefined,
  capability: ProviderCapability,
  preferredProviderId?: string | null,
): ProviderView | null {
  const providers = view?.providers ?? [];
  if (preferredProviderId) {
    const preferred = providers.find((provider) => provider.providerId === preferredProviderId);
    if (preferred && providerReadyForCapability(preferred, capability)) return preferred;
  }
  return providers.find((provider) => providerReadyForCapability(provider, capability)) ?? null;
}

export interface VoiceRecordingAvailability {
  /** 是否可以开始录音（或至少无法判定时放行，交给命令侧报错）。 */
  ready: boolean;
  localEnabled: boolean;
  /** 是否至少有一个可用的 ASR provider。 */
  asrProviderReady: boolean;
  /** Provider 设置视图尚未加载完成：不拦截，避免首次点击误提示。 */
  unknown: boolean;
}

export function resolveVoiceRecordingAvailability(params: {
  localEnabled: boolean;
  providerView: ProviderSettingsView | null | undefined;
  preferredProviderId?: string | null;
}): VoiceRecordingAvailability {
  const localEnabled = params.localEnabled === true;
  const unknown = params.providerView === null || params.providerView === undefined;
  const across = findReadyProviderForCapability(
    params.providerView,
    "stt",
    params.preferredProviderId,
  );
  const asrProviderReady = across !== null;
  return {
    ready: localEnabled || asrProviderReady || unknown,
    localEnabled,
    asrProviderReady,
    unknown,
  };
}
