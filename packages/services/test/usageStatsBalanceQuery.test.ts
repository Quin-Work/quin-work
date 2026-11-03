import { describe, expect, it, vi } from "vitest";
import type { UsageBalanceSnapshot } from "../src/usage-stats/providers/types.js";
import type { UsageBalanceRunner } from "../src/usage-stats/providers/queryRunner.js";
import { createUsageStatsService, resolveOAuthFamily } from "../src/usage-stats/usageStatsService.js";
import { usageQueryCredentialKey } from "../src/usage-stats/usageQueryCredentialStore.js";

/**
 * `getUsageBalance` 的服务层接线：
 * ① 显式关闭返回 null；未配置时按凭据模式默认（reuse/account 查、dedicated 不查）；
 * ② 命中不了适配器返回 null；③ 凭据来源按适配器的 credential 模式分流；
 * ④ 缺凭据不请求厂商，直接 auth_failed；⑤ 运行器结果原样透传。
 */

interface ProviderConfigInput {
  providerId: string;
  templateId?: string;
  baseUrl?: string;
  usageQuery?: { adapterId: string; enabled: boolean; credentialMode: string };
  access?: Record<string, unknown>;
}

/** `provider` 为 null 表示设置视图里没有该 provider（如 account:* 账号套餐）。 */
function createSettingsView(provider: ProviderConfigInput | null) {
  if (!provider) {
    return { revision: 1, providerTemplates: [], providerOrder: [], providers: [] } as never;
  }
  return {
    revision: 1,
    providerTemplates: [],
    providerOrder: [provider.providerId],
    providers: [
      {
        providerId: provider.providerId,
        providerName: provider.providerId,
        templateId: provider.templateId,
        enabled: true,
        executable: true,
        effectiveConfig: {
          ...(provider.usageQuery ? { usageQuery: provider.usageQuery } : {}),
          ...(provider.access ? { access: provider.access } : {}),
          ...(provider.baseUrl ? { api: { type: "openai-chat-completions", baseUrl: provider.baseUrl } } : {}),
        },
        issues: [],
        models: [],
      },
    ],
  } as never;
}

function createCredentialService(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    load: vi.fn(async (key: string) => values.get(key) ?? null),
    save: vi.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
    delete: vi.fn(async (key: string) => {
      values.delete(key);
    }),
  };
}

function createRunner(result: UsageBalanceSnapshot) {
  const query = vi.fn(async () => result);
  return { runner: { query } as UsageBalanceRunner, query };
}

function createService(input: {
  provider: ProviderConfigInput | null;
  credentials?: Record<string, string>;
  runner?: UsageBalanceRunner;
}) {
  return createUsageStatsService({
    quinAgentService: {
      getAppUsageStats: vi.fn(async () => ({})),
    } as never,
    credentialService: createCredentialService(input.credentials),
    providerSettings: { getView: async () => createSettingsView(input.provider) },
    ...(input.runner ? { usageBalanceRunner: input.runner } : {}),
  });
}

function balanceSnapshot(overrides: Partial<UsageBalanceSnapshot> = {}): UsageBalanceSnapshot {
  return {
    providerId: "deepseek",
    adapterId: "deepseek",
    kind: "balance",
    balance: { amount: 42.18, currency: "CNY" },
    fetchedAt: 1_900_000_000_000,
    ...overrides,
  };
}

const DEEPSEEK = {
  providerId: "deepseek",
  templateId: "deepseek",
  baseUrl: "https://api.deepseek.com",
  usageQuery: { adapterId: "deepseek", enabled: true, credentialMode: "reuse-api-key" },
  access: { type: "api-key", apiKey: "sk-provider-key" },
} as const;

const OPENROUTER = {
  providerId: "openrouter",
  templateId: "openrouter",
  baseUrl: "https://openrouter.ai/api/v1",
  usageQuery: { adapterId: "openrouter", enabled: true, credentialMode: "dedicated" },
} as const;

describe("getUsageBalance", () => {
  it("usageQuery 显式关闭返回 null，且不读取凭据 / 不查询", async () => {
    const { runner, query } = createRunner(balanceSnapshot());
    const service = createService({
      provider: { ...DEEPSEEK, usageQuery: { ...DEEPSEEK.usageQuery, enabled: false } },
      runner,
    });

    await expect(service.getUsageBalance({ providerId: "deepseek" })).resolves.toBeNull();
    expect(query).not.toHaveBeenCalled();
  });

  it("未配置 usageQuery + reuse-api-key：默认查询（零配置）", async () => {
    const { runner, query } = createRunner(balanceSnapshot());
    const service = createService({ provider: { ...DEEPSEEK, usageQuery: undefined }, runner });

    await service.getUsageBalance({ providerId: "deepseek" });

    expect(query).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({ credential: { token: "sk-provider-key" } }),
    );
  });

  it("未配置 usageQuery + account-oauth：读账号 oauth 镜像并以裸 Authorization 查询", async () => {
    const providerId = "account:zai-individual-coding-plan";
    const { runner, query } = createRunner(
      balanceSnapshot({ providerId, adapterId: "bigmodel-zai", kind: "plan", balance: undefined }),
    );
    // 生产态：provider 存在于设置视图，但没有 usageQuery；令牌在 oauth:zai:access_token，
    // 而不是任何 usage-query:<providerId>:apiKey 键。
    const service = createService({
      provider: {
        providerId,
        templateId: "zai-api",
        baseUrl: "https://api.z.ai",
        access: { type: "oauth", access: "oauth-access-token" },
      },
      credentials: { "oauth:zai:access_token": "oauth-access-token" },
      runner,
    });

    await service.getUsageBalance({ providerId });

    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        providerId,
        credential: { token: "oauth-access-token", scheme: "raw" },
      }),
    );
  });

  it("account-oauth：provider 不在设置视图时同样从 oauth 镜像取令牌", async () => {
    const providerId = "account:bigmodel-individual-coding-plan";
    const { runner, query } = createRunner(
      balanceSnapshot({ providerId, adapterId: "bigmodel-zai", kind: "plan", balance: undefined }),
    );
    const service = createService({
      provider: null,
      // 首尾空白必须归一化后再发请求。
      credentials: { "oauth:bigmodel:access_token": "  bigmodel-oauth-token  " },
      runner,
    });

    await service.getUsageBalance({ providerId });

    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        credential: { token: "bigmodel-oauth-token", scheme: "raw" },
      }),
    );
  });

  it("未配置 usageQuery + dedicated：返回 null，且不查询", async () => {
    const { runner, query } = createRunner(balanceSnapshot());
    const service = createService({ provider: { ...OPENROUTER, usageQuery: undefined }, runner });

    await expect(service.getUsageBalance({ providerId: "openrouter" })).resolves.toBeNull();
    expect(query).not.toHaveBeenCalled();
  });

  it("没有命中内置适配器返回 null", async () => {
    const service = createService({
      provider: {
        providerId: "custom-anthropic",
        templateId: "anthropic",
        baseUrl: "https://api.anthropic.com",
        usageQuery: { adapterId: "anthropic", enabled: true, credentialMode: "reuse-api-key" },
        access: { type: "api-key", apiKey: "sk-ant" },
      },
    });
    await expect(service.getUsageBalance({ providerId: "custom-anthropic" })).resolves.toBeNull();
  });

  it("provider 不在设置视图中返回 null", async () => {
    const service = createService({ provider: DEEPSEEK });
    await expect(service.getUsageBalance({ providerId: "unknown-provider" })).resolves.toBeNull();
  });

  it("usageQuery.adapterId 与命中的适配器不一致：视为配置过期，返回 null 且不查询", async () => {
    const { runner, query } = createRunner(balanceSnapshot());
    const service = createService({
      provider: {
        ...DEEPSEEK,
        usageQuery: { adapterId: "openrouter", enabled: true, credentialMode: "reuse-api-key" },
      },
      runner,
    });

    await expect(service.getUsageBalance({ providerId: "deepseek" })).resolves.toBeNull();
    expect(query).not.toHaveBeenCalled();
  });

  it("reuse-api-key：复用 provider 的 API Key", async () => {
    const { runner, query } = createRunner(balanceSnapshot());
    const service = createService({ provider: DEEPSEEK, runner });

    const snapshot = await service.getUsageBalance({ providerId: "deepseek" });

    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        providerId: "deepseek",
        baseUrl: "https://api.deepseek.com",
        credential: { token: "sk-provider-key" },
      }),
    );
    expect(snapshot).toEqual(balanceSnapshot());
  });

  it("dedicated：使用凭据存储里的专用凭据", async () => {
    const { runner, query } = createRunner(
      balanceSnapshot({
        providerId: "openrouter",
        adapterId: "openrouter",
        kind: "balance",
        balance: { amount: 37.5, currency: "USD" },
      }),
    );
    const service = createService({
      provider: OPENROUTER,
      credentials: { [usageQueryCredentialKey("openrouter", "apiKey")]: "sk-or-v1-dedicated" },
      runner,
    });

    await service.getUsageBalance({ providerId: "openrouter" });

    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        credential: { token: "sk-or-v1-dedicated" },
      }),
    );
  });

  it("凭据缺失：不请求厂商，返回 auth_failed 类型化快照", async () => {
    const { runner, query } = createRunner(balanceSnapshot());
    const service = createService({ provider: OPENROUTER, runner });

    const snapshot = await service.getUsageBalance({ providerId: "openrouter" });

    expect(query).not.toHaveBeenCalled();
    expect(snapshot).toMatchObject({
      providerId: "openrouter",
      adapterId: "openrouter",
      kind: "balance",
      unavailableReason: "auth_failed",
    });
  });

  it("account-oauth 缺账号令牌时 kind 为 plan，且不发起网络", async () => {
    const providerId = "account:bigmodel-individual-coding-plan";
    const { runner, query } = createRunner(balanceSnapshot());
    const service = createService({
      provider: {
        providerId,
        templateId: "bigmodel-api",
        baseUrl: "https://open.bigmodel.cn/api/paas/v4",
        usageQuery: { adapterId: "bigmodel-zai", enabled: true, credentialMode: "account-oauth" },
      },
      credentials: { [usageQueryCredentialKey(providerId, "apiKey")]: "wrong-source-key" },
      runner,
    });

    const snapshot = await service.getUsageBalance({ providerId });

    // 旧实现会把 usage-query:*:apiKey 当令牌，掩盖真实缺陷；现在它不能充当账号令牌。
    expect(query).not.toHaveBeenCalled();
    expect(snapshot).toMatchObject({
      adapterId: "bigmodel-zai",
      kind: "plan",
      unavailableReason: "auth_failed",
    });
  });

  it("普通个人 zai-api provider：按 templateId 兜底解析 zai 家族 OAuth 令牌", async () => {
    const providerId = "zai-api";
    const { runner, query } = createRunner(
      balanceSnapshot({ providerId, adapterId: "bigmodel-zai", kind: "plan", balance: undefined }),
    );
    const service = createService({
      provider: {
        providerId,
        templateId: "zai-api",
        baseUrl: "https://api.z.ai",
        access: { type: "api-key", apiKey: "sk-personal" },
      },
      credentials: { "oauth:zai:access_token": "personal-zai-token" },
      runner,
    });

    await service.getUsageBalance({ providerId });

    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        providerId,
        credential: { token: "personal-zai-token", scheme: "raw" },
      }),
    );
  });

  it("运行器结果原样透传（含 stale）", async () => {
    const stale = balanceSnapshot({ stale: true });
    const { runner } = createRunner(stale);
    const service = createService({ provider: DEEPSEEK, runner });

    await expect(service.getUsageBalance({ providerId: "deepseek" })).resolves.toBe(stale);
  });

  it("未装配 providerSettings（远端 workspace）抛 usage_stats_unavailable", async () => {
    const service = createUsageStatsService({
      quinAgentService: { getAppUsageStats: vi.fn(async () => ({})) } as never,
      credentialService: createCredentialService(),
    });

    await expect(service.getUsageBalance({ providerId: "deepseek" })).rejects.toThrow(
      "usage_stats_unavailable",
    );
  });
});

describe("resolveOAuthFamily", () => {
  it("account:* 前缀直接判定家族", () => {
    expect(resolveOAuthFamily({ providerId: "account:zai-individual-coding-plan" })).toBe("zai");
    expect(resolveOAuthFamily({ providerId: "account:bigmodel-individual-coding-plan" })).toBe(
      "bigmodel",
    );
  });

  it("普通个人 provider 按 templateId 前缀兜底", () => {
    expect(resolveOAuthFamily({ providerId: "zai-api", templateId: "zai-api" })).toBe("zai");
    expect(resolveOAuthFamily({ providerId: "custom-zai", templateId: "bigmodel-api" })).toBe(
      "bigmodel",
    );
  });

  it("按 accountType 兜底（zhipu-account 访问方式）", () => {
    expect(resolveOAuthFamily({ providerId: "my-provider", accountType: "zai" })).toBe("zai");
    expect(resolveOAuthFamily({ providerId: "my-provider", accountType: "bigmodel" })).toBe(
      "bigmodel",
    );
  });

  it("普通 provider 返回 null", () => {
    expect(resolveOAuthFamily({ providerId: "deepseek", templateId: "deepseek" })).toBeNull();
    expect(resolveOAuthFamily({ providerId: "openrouter" })).toBeNull();
  });
});
