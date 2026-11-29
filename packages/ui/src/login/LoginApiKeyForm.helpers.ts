import { isApiKeyAccess, resolveProviderTemplateName } from "@quin/provider";
import type { ModelSelectionView, ProviderSettingsView } from "@quin/services";
import type { AppSettings, Locale, ProviderFamilyDomain } from "@quin/shared";
import { resolveBilingualLocale } from "@quin/shared";
import { encodeCustomModelValue } from "@/lib/quinCustomModelValue.js";

/** 欢迎页下拉的一行：直接复用内置 Provider Template，不再单独维护一份供应商清单。 */
export type LoginApiKeyProviderOption = ProviderSettingsView["providerTemplates"][number];

/**
 * 默认供应商固定为 DeepSeek。
 * 本地优先的首次接入不能把默认项绑到需要境外账号的供应商；DeepSeek 在 zh-CN / en-US 下
 * 都能直接自助签约 API Key，因此作为两种语言环境统一的默认值。
 */
export const LOGIN_API_KEY_DEFAULT_TEMPLATE_ID = "deepseek";

/**
 * 欢迎页只保留「一个供应商一个入口」。
 * Zhipu 走中国站标准 API（`bigmodel-standard-api`），Coding Plan 两个模板与 Zhipu 国际站
 * （`zai-standard-api`，同一批模型、域名不同）都不在首次接入路径上——它们仍可在设置页自行添加。
 */
const LOGIN_API_KEY_HIDDEN_TEMPLATE_IDS: ReadonlySet<string> = new Set([
  "zai-api",
  "zai-standard-api",
  "bigmodel-api",
]);

/** 下拉固定顺序：默认项 → Kimi → Zhipu，其余保持内置配置顺序。 */
const LOGIN_API_KEY_PREFERRED_TEMPLATE_IDS: readonly string[] = [
  LOGIN_API_KEY_DEFAULT_TEMPLATE_ID,
  "moonshot-kimi",
  "bigmodel-standard-api",
];

/**
 * 欢迎页文案覆盖。
 * Zhipu 是同一家公司的统一品牌：下拉里出现「Z.ai」「BigModel」两个产品线品牌名会让首次接入的人
 * 误以为是两个供应商。设置页仍用内置模板原名，改动只作用于欢迎页这一处。
 */
const LOGIN_API_KEY_TEMPLATE_LABEL_OVERRIDES: ReadonlyMap<string, string> = new Map([
  ["bigmodel-standard-api", "Zhipu"],
]);

export function listLoginApiKeyProviderOptions(
  templates: ProviderSettingsView["providerTemplates"],
): LoginApiKeyProviderOption[] {
  const usable = templates.filter(
    (template) =>
      isApiKeyAccess(template.config.access) &&
      !LOGIN_API_KEY_HIDDEN_TEMPLATE_IDS.has(template.templateId),
  );
  // 首选顺序只决定「谁在前」，不在列表里的模板按内置配置顺序接在后面（排序必须稳定）。
  const preferred = LOGIN_API_KEY_PREFERRED_TEMPLATE_IDS.flatMap((templateId) =>
    usable.filter((template) => template.templateId === templateId),
  );
  const preferredIds = new Set(LOGIN_API_KEY_PREFERRED_TEMPLATE_IDS);
  return [...preferred, ...usable.filter((template) => !preferredIds.has(template.templateId))];
}

export function resolveLoginApiKeyProviderLabel(
  option: LoginApiKeyProviderOption | null,
  locale: Locale,
): string {
  if (!option) {
    return "";
  }
  const override = LOGIN_API_KEY_TEMPLATE_LABEL_OVERRIDES.get(option.templateId);
  // 其余名称取自内置模板的 templateNameMap，避免每种语言各硬编码一份品牌名。
  return (
    override ?? resolveProviderTemplateName(option.templateId, option, resolveBilingualLocale(locale))
  );
}

/**
 * 只有 Z.ai / BigModel 需要在跳过登录时确认 provider family 运行域。
 * 其余供应商不属于任何 family，跳过时不写该字段，否则设置页会误判用户选过智谱域。
 */
function resolveLoginApiKeyFamilyDomain(templateId: string | null): ProviderFamilyDomain | null {
  if (!templateId) {
    return null;
  }
  if (templateId.startsWith("zai")) {
    return "zai";
  }
  if (templateId.startsWith("bigmodel")) {
    return "bigmodel";
  }
  return null;
}

export function buildLoginApiKeySkipSettings(
  templateId: string | null,
  now: number,
): Pick<
  AppSettings,
  "providerFamilyDomain" | "providerFamilyDomainUpdatedAt" | "providerFamilyDomainMigrated"
> {
  const familyDomain = resolveLoginApiKeyFamilyDomain(templateId);
  return {
    ...(familyDomain ? { providerFamilyDomain: familyDomain } : {}),
    providerFamilyDomainUpdatedAt: now,
    providerFamilyDomainMigrated: true,
  };
}

export function shouldShowLoginApiKeyLink(
  apiKeyValue: string,
  apiKeyUrl: string | undefined,
): boolean {
  return Boolean(apiKeyUrl) && apiKeyValue.trim().length === 0;
}

export function buildLoginApiKeyDefaultModelPreferenceFromSelection(
  view: ModelSelectionView,
  providerId: string,
): string | null {
  const firstModel = view.providers.find((provider) => provider.providerId === providerId)
    ?.models[0]?.modelId;
  return firstModel ? encodeCustomModelValue(providerId, firstModel) : null;
}

export function resolveHydratedLoginApiKeyValue({
  savedApiKey,
  userEdited,
}: {
  savedApiKey: string;
  userEdited: boolean;
}): string | null {
  if (userEdited) {
    return null;
  }
  return savedApiKey.trim();
}
