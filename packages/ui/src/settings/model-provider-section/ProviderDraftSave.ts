import {
  isApiKeyAccess,
  type ProviderApiType,
  type ProviderCapability,
  type ProviderUsageQueryData,
} from "@quin/provider";
import {
  getProviderFormLabel,
  type ProviderSettingsFormProvider,
} from "@/lib/providerSettingsFormTypes.js";

export interface ProviderDraftValues {
  nameValue: string;
  apiFormat: ProviderApiType;
  baseUrlValue: string;
  apiKeyValue: string;
  /**
   * 能力声明（FR-3.13 / FR-3.14）。缺省 `["text"]` 与 schema 同源：
   * 表单展示的初始值必须与"没声明时按文本处理"一致，否则未动过的表单一保存就写出一份显式声明。
   */
  capabilities: readonly ProviderCapability[];
  /**
   * 额度查询配置（用量状态栏）。`undefined` 表示本次表单不管理该字段（保持原值）；
   * `null` 表示用户清除了配置。凭据值从不在这里——只存适配器与凭据来源。
   */
  usageQuery?: ProviderUsageQueryData | null;
}

/** 能力比较与顺序无关：勾选顺序不该产生一次"脏保存"。 */
function sameCapabilities(
  a: readonly ProviderCapability[],
  b: readonly ProviderCapability[],
): boolean {
  if (a.length !== b.length) return false;
  const left = [...a].sort();
  const right = [...b].sort();
  return left.every((value, index) => value === right[index]);
}

/**
 * 额度查询配置的逐字段比较。
 *
 * 不用 `JSON.stringify`：对象键序不同会被当成内容变化，产生一次无意义的写盘。
 * `undefined` 与 `null` 语义不同（不管理 vs 清除），所以只在都为空时视为相同。
 */
function sameUsageQuery(
  a: ProviderUsageQueryData | null | undefined,
  b: ProviderUsageQueryData | null | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.adapterId === b.adapterId &&
    a.enabled === b.enabled &&
    a.credentialMode === b.credentialMode
  );
}

function normalizeConfiguredBaseUrl(value: string): string {
  const normalized = value.trim().replace(/\/+$/, "");
  if (!normalized) return "";

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return normalized;
    const marker = `${parsed.protocol}//${parsed.host}`;
    const duplicateIndex = normalized.indexOf(marker, marker.length);
    if (duplicateIndex < 0) return normalized;
    const firstUrl = normalized.slice(0, duplicateIndex).replace(/\/+$/, "");
    const secondUrl = normalized.slice(duplicateIndex).replace(/\/+$/, "");
    // 旧设置页曾把完整 Base URL 再作为 path 拼接；仅折叠两段完全相同的安全形态。
    return firstUrl === secondUrl ? firstUrl : normalized;
  } catch {
    return normalized;
  }
}

export function resolvePendingProviderDraftSave({
  provider,
  draft,
  readOnlyEndpoints,
  nameConfirmed = false,
}: {
  provider: ProviderSettingsFormProvider;
  draft: ProviderDraftValues;
  readOnlyEndpoints?: boolean;
  nameConfirmed?: boolean;
  now: () => number;
}): ProviderSettingsFormProvider | null {
  const label = draft.nameValue.trim();
  const baseURL = normalizeConfiguredBaseUrl(draft.baseUrlValue);
  // ID 和默认协议只用于空配置的表单展示，不是用户覆盖；脏检查与表单初始化必须同源。
  // 名称只在 Enter/失焦确认；连接的闲时保存、测试和卸载不能夹带未确认的名称。
  const labelChanged = nameConfirmed && label !== getProviderFormLabel(provider);
  const typeChanged =
    !readOnlyEndpoints && draft.apiFormat !== (provider.config.api?.type ?? "anthropic-messages");
  const urlChanged = !readOnlyEndpoints && baseURL !== (provider.config.api?.baseUrl ?? "");
  const keyChanged =
    isApiKeyAccess(provider.config.access) &&
    draft.apiKeyValue !== (provider.config.access.apiKey ?? "");
  const currentCapabilities = provider.config.capabilities ?? ["text"];
  const capabilitiesChanged = !sameCapabilities(draft.capabilities, currentCapabilities);
  // `undefined` 表示表单不管理额度查询，不能把"没渲染过"当成一次清空。
  const usageQueryChanged =
    draft.usageQuery !== undefined &&
    !sameUsageQuery(draft.usageQuery, provider.config.usageQuery);
  if (
    !labelChanged &&
    !typeChanged &&
    !urlChanged &&
    !keyChanged &&
    !capabilitiesChanged &&
    !usageQueryChanged
  ) {
    return null;
  }

  // 表单只拥有名称、连接类型、地址和 Key；重建整个 api 会删除隐藏 headers，
  // 保存 Effective 对象又会把继承字段物化。分别在各自基线上只应用修改过的叶子。
  const apiChanges = {
    ...(typeChanged || (urlChanged && !provider.config.api?.type) ? { type: draft.apiFormat } : {}),
    ...(urlChanged ? { baseUrl: baseURL || undefined } : {}),
  };
  const api =
    typeChanged || urlChanged ? { ...provider.config.api, ...apiChanges } : provider.config.api;
  const access =
    keyChanged && isApiKeyAccess(provider.config.access)
      ? { ...provider.config.access, apiKey: draft.apiKeyValue }
      : provider.config.access;
  const config = {
    ...provider.config,
    access,
    api,
    // 能力是叶字段：只在真的改过时写入，避免把"未声明"物化成显式 `["text"]`。
    ...(capabilitiesChanged ? { capabilities: [...draft.capabilities] } : {}),
    // 额度查询同理：只写变化过的值。`null` 表示清除，undefined 键在序列化时被丢弃。
    ...(usageQueryChanged ? { usageQuery: draft.usageQuery ?? undefined } : {}),
  };

  const personalConfig = {
    ...provider.personalConfig,
    ...(keyChanged && isApiKeyAccess(provider.config.access)
      ? {
          access: {
            ...provider.personalConfig.access,
            type: provider.config.access.type,
            apiKey: draft.apiKeyValue,
          },
        }
      : {}),
    ...(typeChanged || urlChanged
      ? { api: { ...provider.personalConfig.api, ...apiChanges } }
      : {}),
    ...(capabilitiesChanged ? { capabilities: [...draft.capabilities] } : {}),
    ...(usageQueryChanged ? { usageQuery: draft.usageQuery ?? undefined } : {}),
  };

  // 终判同样按字段比较 usageQuery：否则键序差异会被当作"其实改了"，产出无意义保存。
  const configChangedIgnoringUsageQuery =
    JSON.stringify({ ...config, usageQuery: undefined }) !==
    JSON.stringify({ ...provider.config, usageQuery: undefined });
  if (
    !labelChanged &&
    !configChangedIgnoringUsageQuery &&
    sameUsageQuery(config.usageQuery, provider.config.usageQuery)
  ) {
    return null;
  }
  return {
    ...provider,
    ...(labelChanged ? { providerName: label || null, providerNameUpdate: label || null } : {}),
    config,
    personalConfig,
  };
}
