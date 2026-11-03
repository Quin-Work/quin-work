/**
 * 额度查询适配器的 **isomorphic 纯数据元数据**（不引入任何 Node API）。
 *
 * renderer 与 services 共用这一份数据：
 * - 设置页据此决定是否显示「额度查询」配置区块、渲染哪些凭据字段；
 * - 状态栏据此决定当前 provider 是否具备额度查询能力。
 *
 * 运行期适配器（带 `query` 实现、会发 HTTP 请求）留在
 * `packages/services/src/usage-stats/providers/adapters`，不能进 renderer。
 * 两份数据的 `id` / `credential` / `credentialFields` 必须保持一致，
 * 由 services 侧测试交叉断言（见 usageQueryCredentialStore.test.ts）。
 */

export type UsageCredentialMode = "reuse-api-key" | "dedicated" | "account-oauth";

export type UsageCredentialField =
  | "apiKey"
  | "accessKeyId"
  | "secretAccessKey"
  | "cookie"
  | "userId"
  | "serviceToken";

export interface UsageBalanceAdapterMeta {
  id: string;
  label: string;
  credential: UsageCredentialMode;
  credentialFields?: UsageCredentialField[];
  /** 命中的内置模板 id / providerId 前缀；用于设置页与状态栏判断是否提供额度查询。 */
  templateIds: string[];
  /** account:* 家族前缀（如 "account:zai-"），无则为空数组。 */
  accountPrefixes?: string[];
  /** 接口未经验证。UI 必须显示相应提示。 */
  unverified?: boolean;
}

/** account 家族 provider id 的统一前缀。 */
const ACCOUNT_PREFIX = "account:";

/**
 * 已适配额度查询的厂商。
 *
 * 顺序即命中优先级；`templateIds` 同时用于匹配 providerId 与 templateId，
 * 因为用户自定义 provider 的 id 可以任意，但模板 id 来自内置目录。
 */
export const USAGE_BALANCE_ADAPTERS: readonly UsageBalanceAdapterMeta[] = [
  {
    id: "deepseek",
    label: "DeepSeek",
    credential: "reuse-api-key",
    templateIds: ["deepseek"],
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    credential: "dedicated",
    credentialFields: ["apiKey"],
    templateIds: ["openrouter"],
  },
  {
    id: "bigmodel-zai",
    label: "BigModel / Z.ai",
    credential: "account-oauth",
    templateIds: ["bigmodel-api", "zai-api"],
    accountPrefixes: ["account:bigmodel-", "account:zai-"],
  },
  // 以下适配器由后续批次接线；接口尚未经真账号验证，UI 需展示「未验证」提示。
  {
    id: "moonshot-kimi",
    label: "Moonshot Kimi",
    credential: "dedicated",
    credentialFields: ["apiKey"],
    templateIds: ["moonshot-kimi"],
    unverified: true,
  },
  {
    id: "minimax",
    label: "MiniMax",
    // MiniMax 的额度接口复用推理 key（设计矩阵 / Task 13.5），不落独立凭据。
    credential: "reuse-api-key",
    templateIds: ["minimax"],
    unverified: true,
  },
  {
    id: "xiaomi-mimo",
    label: "Xiaomi MiMo",
    credential: "dedicated",
    // Cookie 只是认证的一部分，查询额度还需要 userId 与 serviceToken（Task 13.6）。
    credentialFields: ["cookie", "userId", "serviceToken"],
    templateIds: ["xiaomi-mimo", "xiaomi-mimo-token-plan"],
    unverified: true,
  },
  {
    id: "opencode-go",
    label: "OpenCode Go",
    credential: "reuse-api-key",
    templateIds: ["opencode-go-chat", "opencode-go-messages", "opencode-go-responses"],
    unverified: true,
  },
];

/**
 * 命中额度查询适配器元数据。
 *
 * - `account:*` provider 只按 `accountPrefixes` 命中，不回落 templateIds，
 *   避免把「其他账号套餐」误报成 bigmodel/zai；
 * - 普通 provider 先看 templateId（内置目录来源更可靠），再看 providerId。
 */
export function findUsageBalanceAdapterMeta(ctx: {
  providerId?: string;
  templateId?: string;
}): UsageBalanceAdapterMeta | null {
  const providerId = ctx.providerId ?? "";
  const templateId = ctx.templateId;

  // account:* 家族只按前缀命中，不回落 templateIds，避免误报成普通模板适配器。
  if (providerId.startsWith(ACCOUNT_PREFIX)) {
    return (
      USAGE_BALANCE_ADAPTERS.find((adapter) =>
        adapter.accountPrefixes?.some((prefix) => providerId.startsWith(prefix)),
      ) ?? null
    );
  }

  // 两趟遍历：templateId 来自内置目录，比用户自定义的 providerId 更可靠。
  // 必须先在所有适配器里比完 templateId，再退回 providerId，避免注册顺序干扰。
  if (templateId) {
    const byTemplate = USAGE_BALANCE_ADAPTERS.find((adapter) =>
      adapter.templateIds.includes(templateId),
    );
    if (byTemplate) return byTemplate;
  }
  if (providerId) {
    return (
      USAGE_BALANCE_ADAPTERS.find((adapter) => adapter.templateIds.includes(providerId)) ?? null
    );
  }
  return null;
}

/**
 * 明确不支持额度查询的模板（无公开额度接口 / 需要官方控制台 / 纯本地）。
 * 值用于 UI 提示；前缀兜底见下。
 */
export const UNSUPPORTED_USAGE_TEMPLATE_IDS: ReadonlySet<string> = new Set([
  "opencode-zen-chat",
  "opencode-zen-messages",
  "opencode-zen-responses",
  "qwen-alibaba-model-studio-cn",
  "qwen-alibaba-model-studio-intl",
  "anthropic",
  "openai",
  "xai",
  "local-llama-cpp",
  "local-lm-studio",
  "local-ollama",
  "local-openai-compatible",
  "local-vllm",
]);

/** 上游新增模板的兜底前缀：整族都不支持额度查询。 */
const UNSUPPORTED_TEMPLATE_PREFIXES: readonly string[] = [
  "opencode-zen-",
  "qwen-",
  "local-",
];

/**
 * 该模板是否支持额度查询。
 * 缺省 templateId 视为不支持（无法判断即不展示，避免误导）。
 */
export function isUsageQuerySupported(templateId?: string): boolean {
  if (!templateId) return false;
  if (UNSUPPORTED_USAGE_TEMPLATE_IDS.has(templateId)) return false;
  if (UNSUPPORTED_TEMPLATE_PREFIXES.some((prefix) => templateId.startsWith(prefix))) return false;
  return USAGE_BALANCE_ADAPTERS.some((adapter) => adapter.templateIds.includes(templateId));
}
