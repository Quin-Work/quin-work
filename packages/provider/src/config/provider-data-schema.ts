import { z } from "zod";
import { sparseShape } from "@quin/shared/config-schema";

export const providerApiTypeDataSchema = z.enum([
  "anthropic-messages",
  "openai-chat-completions",
  "openai-responses",
  // 2026-12-01 新增 Google 原生协议，见 docs/design/v2/model/google-gemini-protocols.md
  "google-interactions",
  "google-generative-ai",
]);
export const providerGroupDataSchema = z.enum([
  "standard-personal",
  "zai-family",
  "bigmodel-family",
  /**
   * 本地 provider 组（FR-3.1）：Ollama / llama.cpp / vLLM / LM Studio / 任意
   * OpenAI 兼容的 localhost。**单独成组**是为了让它排在列表首位——本地优先不是口号，
   * 而是"打开 provider 列表第一眼看到的就是本机在跑的那个"。
   */
  "local",
]);
export const zhipuAccountModeDataSchema = z.enum([
  "start-plan",
  "individual-coding-plan",
  "team-coding-plan",
  "off-peak",
  // 加速卡访问类别；与 quinProviderAccountAccessSchema.mode 同值，改动需同步两处。
  "highspeed",
]);
export const providerVisibilityDataSchema = z.enum(["visible", "hidden"]);

/**
 * Provider 的能力声明（PRD-Quin-Work.md FR-3.13，N6 裁决）。
 *
 * **图像与视频都是可选的**：一个 provider 可以只做图像、只做视频、或两者都做。
 * `text` 是默认能力——既有 provider 的配置里没有这个字段，读取时按 `["text"]` 处理，
 * 这样加字段不会让老配置失效，也不会让它们突然被路由到图像/语音任务上。
 */
export const providerCapabilityDataSchema = z.enum([
  "text",
  "image",
  "video",
  "embedding",
  "stt",
  "tts",
  "ocr",
]);
export type ProviderCapability = z.infer<typeof providerCapabilityDataSchema>;

/** 显式声明为空数组是**配置错误**（一个什么都不能做的 provider 没有意义），不是"默认文本"。 */
export const providerCapabilitiesDataSchema = z
  .array(providerCapabilityDataSchema)
  .min(1)
  .readonly();
export const providerLogoDataSchema = z
  .object({ type: z.literal("builtin"), key: z.string().min(1) })
  .strict();

const nonBlankRequiredString = z.string().refine((value) => value.trim().length > 0, {
  message: "必填配置不能为空",
  params: { configIssueCode: "required-field-missing" },
});

export const apiKeyAccessDataSchema = z
  .object({
    type: z.enum(["api-key", "zhipu-coding-plan-api-key"]),
    apiKey: z.string().nullable().optional(),
    apiKeyManagementUrl: z.string().url().nullable().optional(),
  })
  .strict();
export const completeApiKeyAccessDataSchema = apiKeyAccessDataSchema.extend({
  apiKey: nonBlankRequiredString,
});

/**
 * 本地 provider 的访问方式（FR-3.1 / FR-3.2）：**没有 API Key 这个字段**。
 *
 * 这就是「按 `access.type` 分支放宽」的落法——不是把 api-key 的必填校验改成"有时可以不填"
 * （那会让所有 provider 的钥匙校验都松一格），而是本地模板用**另一个类型**，
 * 从结构上就不存在"必填的钥匙"。本机在跑的推理服务通常确实不看这个头。
 */
export const localAccessDataSchema = z.object({ type: z.literal("local") }).strict();

export const completeZhipuAccountAccessDataSchema = z
  .object({
    type: z.literal("zhipu-account"),
    accountType: z.enum(["zai", "bigmodel"]),
    mode: zhipuAccountModeDataSchema,
    entitled: z.boolean(),
  })
  .strict();
export const zhipuAccountAccessDataSchema = z
  .object({
    ...sparseShape(completeZhipuAccountAccessDataSchema.shape),
    type: completeZhipuAccountAccessDataSchema.shape.type,
  })
  .strict();
export const providerAccessDataSchema = z.discriminatedUnion("type", [
  apiKeyAccessDataSchema,
  localAccessDataSchema,
  zhipuAccountAccessDataSchema,
]);
export const completeProviderAccessDataSchema = z.discriminatedUnion("type", [
  completeApiKeyAccessDataSchema,
  localAccessDataSchema,
  completeZhipuAccountAccessDataSchema,
]);

export const completeProviderApiDataSchema = z
  .object({
    type: providerApiTypeDataSchema,
    baseUrl: nonBlankRequiredString.pipe(z.string().url()),
    headers: z.record(z.string(), z.string()).readonly().nullable().optional(),
  })
  .strict();
export const providerApiDataSchema = z
  .object({
    ...sparseShape(completeProviderApiDataSchema.shape),
    baseUrl: z.string().url().nullable().optional(),
  })
  .strict();
// Personal 允许暂存编辑中的 endpoint；完整 schema 仍拒绝，且只影响该 Provider 的准入。
export const personalProviderApiDataSchema = providerApiDataSchema.extend({
  baseUrl: z.string().nullable().optional(),
});

/**
 * 额度查询配置（对话底部用量状态栏，Task 12）：**只存适配器与凭据来源，不存凭据值本身**。
 *
 * 凭据按 `providerId` 引用（Task 12b 落到 credentials.json），这样 `provider_config.json`
 * 依旧可以安全地同步/分享，而不会把 Key 带出去。
 */
export const providerUsageQueryDataSchema = z
  .object({
    adapterId: z.string().min(1),
    enabled: z.boolean(),
    credentialMode: z.enum(["reuse-api-key", "dedicated", "account-oauth"]),
  })
  .strict();
export type ProviderUsageQueryData = z.infer<typeof providerUsageQueryDataSchema>;

const modelIdsDataSchema = z.array(z.string().min(1)).readonly().nullable().optional();
export const providerConfigDataSchema = z
  .object({
    group: providerGroupDataSchema.nullable().optional(),
    logo: providerLogoDataSchema.nullable().optional(),
    access: providerAccessDataSchema.nullable().optional(),
    api: providerApiDataSchema.nullable().optional(),
    builtinModelIds: modelIdsDataSchema,
    personalModelIds: modelIdsDataSchema,
    modelOrder: modelIdsDataSchema,
    visibility: providerVisibilityDataSchema.nullable().optional(),
    /** 缺省 = `["text"]`（见 `resolveProviderCapabilities`）。 */
    capabilities: providerCapabilitiesDataSchema.nullable().optional(),
    /** 缺省 = 未配置额度查询（状态栏不显示额度格）。 */
    usageQuery: providerUsageQueryDataSchema.optional(),
  })
  .strict();
export const completeProviderConfigDataSchema = providerConfigDataSchema.extend({
  group: providerGroupDataSchema,
  access: completeProviderAccessDataSchema,
  api: completeProviderApiDataSchema,
});

export const providerTemplateNameMapDataSchema = z
  .object({
    "zh-CN": z.string().min(1).optional(),
    "en-US": z.string().min(1).optional(),
  })
  .strict();
export const providerTemplateDataSchema = z
  .object({
    templateId: z.string().min(1),
    templateNameMap: providerTemplateNameMapDataSchema,
    config: providerConfigDataSchema,
  })
  .strict();
