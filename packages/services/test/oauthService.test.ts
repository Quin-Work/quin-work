// 品牌迁移清理（FR-4.14 口径）：官方 ZAI/BigModel OAuth provider 集成已从源码删除
// （src/oauth/providers/ 目录整体移除，OAuthService 的 adapters 改为纯外部注入）。
// 本文件原 78 个用例中约 66 个依赖"内置 provider 已注册"的旧行为或已删的
// BIGMODEL_OAUTH_PROVIDER_CONFIG / ZAI_OAUTH_PROVIDER_CONFIG / ZaiProviderAdapter 符号，
// 已随集成下线一并移除；仅保留仍测现存 OAuthService 凭据框架层的用例：
//   - 登录归因凭据的兼容读取（OAuthCredentialRepo）
//   - deep-link 登录失败/取消的会话一致性（inline adapter 注入）
//   - 凭据解密失败后的强制登出与派生 provider 清理
//   - refreshToken 命名空间边界、App logout / provider unlink 凭据清理
// 依赖注入式 adapter 才能恢复的 restoreCachedSession / restoreSession 家族
// （缓存恢复、legacy profile 后台迁移、JWT 过期失效等仍现存的行为）需重写夹具，
// 留待后续轮次处理，本轮不做。
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CREDENTIAL_DECRYPT_ERROR_CODE,
  BIGMODEL_PROVIDER_ID,
  ZAI_PROVIDER_ID,
  type ApiClient,
  type OAuthProviderId,
  type OAuthTokenSet,
  type OAuthUserProfile,
} from "@quin/shared";
import type { ICredentialService } from "../src/credential/credential.js";
import type { OAuthProviderAdapter } from "../src/oauth/providerAdapter.js";
import { OAuthService } from "../src/oauth/oauthService.js";
import { OAuthCredentialRepo } from "../src/oauth/repo/oauthCredentialRepo.js";

const DESKTOP_OAUTH_CALLBACK_URI = "quin://oauth/callback";

// Windows 机器上设置了 ZAI_TEST_OAUTH_ORIGIN 等环境变量，会覆盖测试预期的 test 端点值
// 过滤掉这些可能污染测试的环境变量
const OAUTH_ENV_KEYS_TO_OMIT = new Set([
  "QUIN_ENV",
  "QUIN_ENDPOINT_ORIGIN",
  "ZAI_TEST_OAUTH_ORIGIN",
  "ZAI_PRODUCTION_OAUTH_ORIGIN",
  "ZAI_OAUTH_ORIGIN",
  "ZAI_TEST_OAUTH_CLIENT_ID",
  "ZAI_PRODUCTION_OAUTH_CLIENT_ID",
  "ZAI_OAUTH_CLIENT_ID",
  "BIGMODEL_TEST_API_BASE_URL",
  "BIGMODEL_PRODUCTION_API_BASE_URL",
  "BIGMODEL_API_BASE_URL",
  "ZAI_TEST_BUSINESS_BASE_URL",
  "ZAI_PRODUCTION_BUSINESS_BASE_URL",
  "ZAI_BUSINESS_BASE_URL",
  "QUIN_TEST_BASE_URL",
  "QUIN_PRODUCTION_BASE_URL",
  "QUIN_BASE_URL",
]);
const cleanProcessEnv = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !OAUTH_ENV_KEYS_TO_OMIT.has(key)),
) as Record<string, string | undefined>;

const credentialStore = new Map<string, string>();

const credentialServiceStub: ICredentialService = {
  load: async (key: string) => credentialStore.get(key) ?? null,
  save: async (key: string, value: string) => {
    credentialStore.set(key, value);
  },
  delete: async (key: string) => {
    credentialStore.delete(key);
  },
};

const OAUTH_SESSION_CREDENTIAL_KEYS = [
  "oauth:active_provider",
  "oauth:bigmodel:access_token",
  "oauth:bigmodel:refresh_token",
  "oauth:bigmodel:user_info",
  "oauth:zai:access_token",
  "oauth:zai:refresh_token",
  "oauth:zai:user_info",
  "quinjwttoken",
] as const;

function expectDeletedOAuthSessionCredentials(
  deletedKeys: string[],
  additionalKeys: readonly string[] = [],
) {
  expect(new Set(deletedKeys)).toEqual(
    new Set([...OAUTH_SESSION_CREDENTIAL_KEYS, ...additionalKeys]),
  );
  expect(deletedKeys).not.toContain("auth_token");
  expect(deletedKeys).not.toContain("refresh_token");
}

function createMockCredentialDecryptError(message = "Serialized credential decrypt failure") {
  return Object.assign(new Error(message), { code: CREDENTIAL_DECRYPT_ERROR_CODE });
}

function expectProviderLogoutNotifications(
  onProviderLogout: ReturnType<typeof vi.fn>,
  expectedProviders: readonly OAuthProviderId[],
) {
  expect(onProviderLogout).toHaveBeenCalledTimes(expectedProviders.length);
  expect(new Set(onProviderLogout.mock.calls.map(([provider]) => provider))).toEqual(
    new Set(expectedProviders),
  );
}

function createMockApiClient(mockFetch: typeof fetch): ApiClient {
  return {
    request: mockFetch,
  };
}

function createBigModelService(
  overrides?: ConstructorParameters<typeof OAuthService>[1],
): OAuthService {
  return new OAuthService(credentialServiceStub, {
    env: {
      ...cleanProcessEnv,
      BIGMODEL_OAUTH_APP_SECRET: "unit-test-secret",
    },
    apiClient: createMockApiClient(vi.fn<typeof fetch>()),
    ...overrides,
  });
}

afterEach(() => {
  credentialStore.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("oauthService", () => {
  it("reads the temporary expiring attribution record written by an earlier branch revision", async () => {
    await credentialServiceStub.save(
      "oauth:login_attribution",
      JSON.stringify({
        params: { channel_id: "migrated-channel", utm_campaign: "launch" },
        expiresAt: 1,
      }),
    );
    const repo = new OAuthCredentialRepo(credentialServiceStub);

    await expect(repo.loadLoginAttribution()).resolves.toEqual({
      channel_id: "migrated-channel",
      utm_campaign: "launch",
    });
  });

  it("keeps polling available when deep-link token exchange fails", async () => {
    let rejectExchange!: (error: Error) => void;
    const exchangeStarted = new Promise<never>((_, reject) => {
      rejectExchange = reject;
    });
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/api/v1/oauth/cli/init")) {
        return new Response(
          JSON.stringify({
            code: 0,
            data: {
              authorize_url: "https://example.com/authorize?state=flow-state",
              expires_at: 2_000_000_300,
              flow_id: "flow-1",
              poll_interval_sec: 1,
              poll_token: "poll-token",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/api/v1/oauth/cli/poll/flow-1")) {
        return new Response(
          JSON.stringify({
            code: 0,
            data: {
              status: "ready",
              token: "poll-jwt",
              user: { user_id: "poll-user", name: "Poll User" },
              bigmodel: { access_token: "poll-provider-token" },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const service = new OAuthService(credentialServiceStub, {
      apiClient: createMockApiClient(fetchMock),
      adapters: [
        {
          providerId: BIGMODEL_PROVIDER_ID,
          meta: { id: BIGMODEL_PROVIDER_ID, displayName: "BigModel", enabled: true, order: 1 },
          redirectUri: DESKTOP_OAUTH_CALLBACK_URI,
          buildAuthorizeUrl: ({ state }) => `https://example.com/authorize?state=${state}`,
          parseCallbackParams: (url) => ({
            code: new URL(url).searchParams.get("code") ?? "",
            state: new URL(url).searchParams.get("state") ?? "",
          }),
          exchangeToken: async () => exchangeStarted,
          normalizePolledTokenSet: async ({ accessToken, quinJwtToken }) => ({
            accessToken,
            quinJwtToken,
          }),
          normalizeError: (error: unknown) => (error instanceof Error ? error : new Error(String(error))),
        },
      ],
      now: () => 2_000_000_000_000,
    });

    const started = await service.startOAuthWithPolling(BIGMODEL_PROVIDER_ID);
    const deepLink = service.handleCallback(
      `quin://oauth/callback?state=${started.state}&code=deep-link-code`,
    );
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    rejectExchange(new Error("deep-link exchange failed"));
    await expect(deepLink).rejects.toThrow("deep-link exchange failed");

    await expect(service.pollPendingOAuth()).resolves.toEqual({
      kind: "session",
      provider: BIGMODEL_PROVIDER_ID,
      userInfo: { id: "poll-user", username: "Poll User", displayName: "Poll User" },
    });
    expect(await credentialServiceStub.load("oauth:bigmodel:access_token")).toBe(
      "poll-provider-token",
    );
  });

  it("does not persist a deep-link result after cancellation", async () => {
    let resolveExchange!: (tokenSet: OAuthTokenSet) => void;
    const exchange = new Promise<OAuthTokenSet>((resolve) => {
      resolveExchange = resolve;
    });
    const service = new OAuthService(credentialServiceStub, {
      adapters: [
        {
          providerId: BIGMODEL_PROVIDER_ID,
          meta: { id: BIGMODEL_PROVIDER_ID, displayName: "BigModel", enabled: true, order: 1 },
          redirectUri: DESKTOP_OAUTH_CALLBACK_URI,
          buildAuthorizeUrl: ({ state }) => `https://example.com/authorize?state=${state}`,
          parseCallbackParams: (url) => ({
            code: new URL(url).searchParams.get("code") ?? "",
            state: new URL(url).searchParams.get("state") ?? "",
          }),
          exchangeToken: async () => exchange,
          normalizeError: (error: unknown) => (error instanceof Error ? error : new Error(String(error))),
        },
      ],
    });
    const { state } = await service.startOAuth(BIGMODEL_PROVIDER_ID);
    const callback = service.handleCallback(`quin://oauth/callback?state=${state}&code=late`);
    await Promise.resolve();
    await service.cancelPending();
    resolveExchange({ accessToken: "cancelled-token" });
    await expect(callback).resolves.toBeNull();
    expect(await credentialServiceStub.load("oauth:active_provider")).toBeNull();
    expect(await credentialServiceStub.load("quinjwttoken")).toBeNull();
  });

  it("does not infer active provider from legacy token keys", async () => {
    const service = createBigModelService();

    await credentialServiceStub.save("auth_token", "legacy-token");

    await expect(service.getActiveProvider()).resolves.toBeNull();
    await expect(credentialServiceStub.load("oauth:active_provider")).resolves.toBeNull();
  });

  it("clears OAuth login credentials when active provider cannot be decrypted", async () => {
    const onProviderLogout = vi.fn(async () => {});
    const deletedKeys: string[] = [];
    const brokenCredentialService: ICredentialService = {
      load: async (key: string) => {
        if (key === "oauth:active_provider") {
          throw createMockCredentialDecryptError();
        }
        return `${key}-value`;
      },
      save: async () => {},
      delete: async (key: string) => {
        deletedKeys.push(key);
      },
    };
    const service = new OAuthService(brokenCredentialService, {
      adapters: [],
      onProviderLogout,
    });

    await expect(service.getActiveProvider()).resolves.toBeNull();

    expectDeletedOAuthSessionCredentials(deletedKeys);
    expectProviderLogoutNotifications(onProviderLogout, [BIGMODEL_PROVIDER_ID, ZAI_PROVIDER_ID]);
  });

  it("keeps corrupt OAuth recovery successful when derived provider cleanup fails", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onProviderLogout = vi.fn(async () => {
      throw new Error("model provider config write failed");
    });
    const deletedKeys: string[] = [];
    const brokenCredentialService: ICredentialService = {
      load: async (key: string) => {
        if (key === "oauth:active_provider") {
          throw createMockCredentialDecryptError();
        }
        return `${key}-value`;
      },
      save: async () => {},
      delete: async (key: string) => {
        deletedKeys.push(key);
      },
    };
    const service = new OAuthService(brokenCredentialService, {
      adapters: [],
      onProviderLogout,
    });

    await expect(service.getActiveProvider()).resolves.toBeNull();

    expectDeletedOAuthSessionCredentials(deletedKeys);
    expectProviderLogoutNotifications(onProviderLogout, [BIGMODEL_PROVIDER_ID, ZAI_PROVIDER_ID]);
    expect(warnSpy).toHaveBeenCalled();
  });

  it("clears OAuth login credentials when cached user info cannot be decrypted", async () => {
    const onProviderLogout = vi.fn(async () => {});
    const deletedKeys: string[] = [];
    const brokenCredentialService: ICredentialService = {
      load: async (key: string) => {
        if (key === "oauth:active_provider") {
          return ZAI_PROVIDER_ID;
        }
        if (key === "oauth:zai:user_info") {
          throw createMockCredentialDecryptError();
        }
        return `${key}-value`;
      },
      save: async () => {},
      delete: async (key: string) => {
        deletedKeys.push(key);
      },
    };
    const service = new OAuthService(brokenCredentialService, {
      adapters: [
        {
          providerId: ZAI_PROVIDER_ID,
          meta: {
            id: ZAI_PROVIDER_ID,
            displayName: "Z.ai",
            enabled: true,
            order: 1,
          },
          redirectUri: DESKTOP_OAUTH_CALLBACK_URI,
          parseCallbackParams: () => ({ code: "", state: "" }),
          buildAuthorizeUrl: () => "https://example.com/auth",
          exchangeToken: async () => ({ accessToken: "unused" }),
          normalizeError: (error: unknown) =>
            error instanceof Error ? error : new Error(String(error)),
        },
      ],
      onProviderLogout,
    });

    await expect(service.restoreCachedSession()).resolves.toBeNull();

    expectDeletedOAuthSessionCredentials(deletedKeys);
    expectProviderLogoutNotifications(onProviderLogout, [BIGMODEL_PROVIDER_ID, ZAI_PROVIDER_ID]);
  });

  it("clears registered OAuth provider credentials when cached user info cannot be decrypted", async () => {
    const customProviderId = "custom-oauth" as OAuthProviderId;
    const onProviderLogout = vi.fn(async () => {});
    const deletedKeys: string[] = [];
    const brokenCredentialService: ICredentialService = {
      load: async (key: string) => {
        if (key === "oauth:active_provider") {
          return customProviderId;
        }
        if (key === `oauth:${customProviderId}:user_info`) {
          throw createMockCredentialDecryptError();
        }
        return `${key}-value`;
      },
      save: async () => {},
      delete: async (key: string) => {
        deletedKeys.push(key);
      },
    };
    const service = new OAuthService(brokenCredentialService, {
      adapters: [
        {
          providerId: customProviderId,
          meta: {
            id: customProviderId,
            displayName: "Custom OAuth",
            enabled: true,
            order: 9,
          },
          redirectUri: "quin://custom-auth/callback",
          parseCallbackParams: () => ({ code: "", state: "" }),
          buildAuthorizeUrl: () => "https://example.com/auth",
          exchangeToken: async () => ({ accessToken: "unused" }),
          normalizeError: (error: unknown) =>
            error instanceof Error ? error : new Error(String(error)),
        },
      ],
      onProviderLogout,
    });

    await expect(service.restoreCachedSession()).resolves.toBeNull();

    expectDeletedOAuthSessionCredentials(deletedKeys, [
      `oauth:${customProviderId}:access_token`,
      `oauth:${customProviderId}:refresh_token`,
      `oauth:${customProviderId}:user_info`,
    ]);
    expectProviderLogoutNotifications(onProviderLogout, [
      BIGMODEL_PROVIDER_ID,
      ZAI_PROVIDER_ID,
      customProviderId,
    ]);
  });

  it("refresh only reads namespaced keys and ignores legacy keys", async () => {
    const refreshAdapter: OAuthProviderAdapter = {
      providerId: BIGMODEL_PROVIDER_ID,
      meta: {
        id: BIGMODEL_PROVIDER_ID,
        displayName: "BigModel",
        enabled: true,
        order: 0,
      },
      redirectUri: DESKTOP_OAUTH_CALLBACK_URI,
      parseCallbackParams: () => ({ code: "", state: "" }),
      buildAuthorizeUrl: () => "https://example.com/auth",
      exchangeToken: async () => ({ accessToken: "unused" }),
      refreshToken: async (tokenSet: OAuthTokenSet) => ({
        accessToken: `${tokenSet.accessToken}-refreshed`,
        refreshToken: tokenSet.refreshToken,
      }),
      fetchUserInfo: async (): Promise<OAuthUserProfile> => ({
        id: "u-1",
        username: "tester",
        displayName: "Tester",
      }),
      normalizeError: (error: unknown) =>
        error instanceof Error ? error : new Error(String(error)),
    };

    const service = createBigModelService({ adapters: [refreshAdapter] });

    await credentialServiceStub.save("oauth:active_provider", BIGMODEL_PROVIDER_ID);
    await credentialServiceStub.save("auth_token", "legacy-access");
    await credentialServiceStub.save("refresh_token", "legacy-refresh");

    await expect(service.refreshToken()).rejects.toThrow(/refresh_token/);

    expect(await credentialServiceStub.load("oauth:bigmodel:access_token")).toBeNull();
    expect(await credentialServiceStub.load("oauth:bigmodel:refresh_token")).toBeNull();
    expect(await credentialServiceStub.load("auth_token")).toBe("legacy-access");
    expect(await credentialServiceStub.load("refresh_token")).toBe("legacy-refresh");
  });

  it("app logout clears active provider credentials", async () => {
    const onProviderLogout = vi.fn(async () => {});
    const service = createBigModelService({ onProviderLogout });

    await credentialServiceStub.save("oauth:active_provider", ZAI_PROVIDER_ID);
    await credentialServiceStub.save("oauth:zai:access_token", "token");
    await credentialServiceStub.save("oauth:zai:refresh_token", "refresh");
    await credentialServiceStub.save(
      "oauth:zai:user_info",
      JSON.stringify({ user_id: "account-a", name: "Ada" }),
    );
    await credentialServiceStub.save("quinjwttoken", "zai-jwt");
    await credentialServiceStub.save(
      "oauth:login_attribution",
      JSON.stringify({ channel_id: "google_ads" }),
    );

    await service.logout();

    expect(await credentialServiceStub.load("oauth:active_provider")).toBeNull();
    expect(await credentialServiceStub.load("oauth:zai:access_token")).toBeNull();
    expect(await credentialServiceStub.load("oauth:zai:refresh_token")).toBeNull();
    expect(await credentialServiceStub.load("oauth:zai:user_info")).toBeNull();
    expect(await credentialServiceStub.load("quinjwttoken")).toBeNull();
    expect(await credentialServiceStub.load("oauth:login_attribution")).toBe(
      JSON.stringify({ channel_id: "google_ads" }),
    );
    expect(onProviderLogout).toHaveBeenCalledWith(ZAI_PROVIDER_ID, "account-a");
  });

  it("provider unlink logs out the matching active provider", async () => {
    const onProviderLogout = vi.fn(async () => {});
    const service = createBigModelService({ onProviderLogout });

    await credentialServiceStub.save("oauth:active_provider", BIGMODEL_PROVIDER_ID);
    await credentialServiceStub.save("oauth:bigmodel:access_token", "token");
    await credentialServiceStub.save("oauth:bigmodel:refresh_token", "refresh");
    await credentialServiceStub.save(
      "oauth:bigmodel:user_info",
      JSON.stringify({ id: "account-b", username: "Ada", displayName: "Ada" }),
    );
    await credentialServiceStub.save("quinjwttoken", "bigmodel-jwt");

    await service.logout(BIGMODEL_PROVIDER_ID);

    expect(await credentialServiceStub.load("oauth:active_provider")).toBeNull();
    expect(await credentialServiceStub.load("oauth:bigmodel:access_token")).toBeNull();
    expect(await credentialServiceStub.load("oauth:bigmodel:refresh_token")).toBeNull();
    expect(await credentialServiceStub.load("oauth:bigmodel:user_info")).toBeNull();
    expect(await credentialServiceStub.load("quinjwttoken")).toBeNull();
    expect(onProviderLogout).toHaveBeenCalledWith(BIGMODEL_PROVIDER_ID, "account-b");
  });

  it("provider unlink does not clear non-active provider credentials", async () => {
    const onProviderLogout = vi.fn(async () => {});
    const service = createBigModelService({ onProviderLogout });

    await credentialServiceStub.save("oauth:active_provider", ZAI_PROVIDER_ID);
    await credentialServiceStub.save("oauth:zai:access_token", "zai-token");
    await credentialServiceStub.save("oauth:bigmodel:access_token", "bigmodel-token");

    await service.logout(BIGMODEL_PROVIDER_ID);

    expect(await credentialServiceStub.load("oauth:active_provider")).toBe(ZAI_PROVIDER_ID);
    expect(await credentialServiceStub.load("oauth:zai:access_token")).toBe("zai-token");
    expect(await credentialServiceStub.load("oauth:bigmodel:access_token")).toBe("bigmodel-token");
    expect(onProviderLogout).not.toHaveBeenCalled();
  });
});
