// @vitest-environment jsdom
/**
 * 登录弹窗的个人使用 / 企业使用双入口。
 *
 * 默认保持个人使用（OAuth / API Key）可直接操作，避免破坏既有登录入口；
 * 切到企业使用后提供企业地址、账号、密码登录，并保留自托管实例浏览器授权。
 */
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TID_LOGIN_SELF_HOSTED_CONNECT_BUTTON, TID_LOGIN_USE_API_KEY_BUTTON } from "@quin/shared";

const oauthState = vi.hoisted(() => ({
  status: "idle" as "idle" | "waiting" | "error",
  error: null as string | null,
  loadingProviders: false,
  providers: [
    { id: "bigmodel", displayName: "BigModel", enabled: true, order: 0 },
    { id: "zai", displayName: "Z.AI", enabled: true, order: 1 },
  ] as Array<{ id: string; displayName: string; enabled: boolean; order: number }>,
  startLogin: vi.fn(),
}));

const selfHostedState = vi.hoisted(() => ({
  beginLogin: vi.fn(async (_baseUrlOverride?: string) => undefined),
  error: null as string | null,
  status: "idle" as "idle" | "waiting" | "error" | "success",
}));

const settingsState = vi.hoisted(() => ({
  settings: {} as {
    selfHostedEntitlement?: { baseUrl?: string; token?: string };
  },
  update: vi.fn(async (_patch: unknown) => undefined),
}));

const storeState = vi.hoisted(() => ({
  oauthError: null as string | null,
  setOAuthError: vi.fn(),
  markLoginEntryAttemptStatus: vi.fn(),
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => ({
    executeDesktopCommand: vi.fn().mockResolvedValue(undefined),
    getDesktopWindowChromeState: async () => ({ isMaximized: false }),
    onDesktopWindowChromeStateChanged: () => () => undefined,
  }),
}));

vi.mock("@/hooks/useOAuth.js", () => ({
  useOAuth: () => ({
    startLogin: oauthState.startLogin,
    cancel: vi.fn(),
    reset: vi.fn(),
    status: oauthState.status,
    error: oauthState.error,
    providers: oauthState.providers,
    activeProvider: null,
    loadingProviders: oauthState.loadingProviders,
    pendingProvider: null,
    refreshProviders: vi.fn(),
  }),
}));

vi.mock("@/hooks/useSelfHostedAccountLogin.js", () => ({
  useSelfHostedAccountLogin: () => ({
    beginLogin: selfHostedState.beginLogin,
    canBegin: true,
    completeIfPending: vi.fn(async () => false),
    error: selfHostedState.error,
    status: selfHostedState.status,
  }),
}));

vi.mock("@/hooks/useSettingService.js", () => ({
  useSettings: () => ({
    settings: settingsState.settings,
    loading: false,
    error: null,
    update: settingsState.update,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }) => id,
    },
  }),
}));

vi.mock("@/store/StoreProvider.js", () => ({
  useOptionalQuinStore: () => null,
  useQuinStore: (selector: (state: unknown) => unknown) =>
    selector({
      user: null,
      oauthError: storeState.oauthError,
      setOAuthError: storeState.setOAuthError,
      oauthSuccessSeq: 0,
      lastOAuthSuccessProvider: null,
      loginEntryRequest: null,
      loginEntryAttempt: null,
      clearLoginEntryRequest: vi.fn(),
      markLoginEntryAttemptStatus: storeState.markLoginEntryAttemptStatus,
    }),
}));

async function renderWelcomeScreen() {
  const { WelcomeScreen } = await import("@/WelcomeScreen.js");
  const onComplete = vi.fn();
  const view = render(createElement(WelcomeScreen, { onComplete }));
  return { onComplete, view };
}

function getEnterpriseTab() {
  return screen.getByRole("tab", { name: "onboarding.entry.enterprise" });
}

function getPersonalTab() {
  return screen.getByRole("tab", { name: "onboarding.entry.personal" });
}

describe("WelcomeScreen 个人使用 / 企业使用", () => {
  beforeEach(() => {
    oauthState.status = "idle";
    oauthState.error = null;
    oauthState.loadingProviders = false;
    selfHostedState.beginLogin.mockClear();
    selfHostedState.error = null;
    selfHostedState.status = "idle";
    settingsState.settings = {};
    settingsState.update.mockClear();
    storeState.oauthError = null;
    storeState.setOAuthError.mockClear();
    storeState.markLoginEntryAttemptStatus.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("个人使用只展示 API Key 入口，不展示 Z.ai 与 BigModel", async () => {
    await renderWelcomeScreen();

    expect(getPersonalTab().getAttribute("aria-selected")).toBe("true");
    expect(getEnterpriseTab().getAttribute("aria-selected")).toBe("false");
    expect(screen.getByTestId(TID_LOGIN_USE_API_KEY_BUTTON)).toBeTruthy();
    expect(screen.queryByText("login.oauth.button.zai")).toBeNull();
    expect(screen.queryByText("login.oauth.button.bigmodel")).toBeNull();
    expect(screen.queryByPlaceholderText("onboarding.entry.baseUrlPlaceholder")).toBeNull();
  });

  it("可以切到企业使用填写企业地址、账号、密码，并可切回个人使用", async () => {
    await renderWelcomeScreen();

    fireEvent.click(getEnterpriseTab());

    expect(getEnterpriseTab().getAttribute("aria-selected")).toBe("true");
    expect(screen.getByPlaceholderText("onboarding.entry.baseUrlPlaceholder")).toBeTruthy();
    expect(screen.getByPlaceholderText("onboarding.entry.usernamePlaceholder")).toBeTruthy();
    expect(screen.getByPlaceholderText("onboarding.entry.passwordPlaceholder")).toBeTruthy();
    expect(screen.queryByTestId(TID_LOGIN_USE_API_KEY_BUTTON)).toBeNull();
    expect(screen.getByTestId(TID_LOGIN_SELF_HOSTED_CONNECT_BUTTON)).toBeTruthy();

    fireEvent.click(getPersonalTab());

    expect(screen.getByTestId(TID_LOGIN_USE_API_KEY_BUTTON)).toBeTruthy();
    expect(screen.queryByText("login.oauth.button.zai")).toBeNull();
    expect(screen.queryByText("login.oauth.button.bigmodel")).toBeNull();
    expect(screen.queryByPlaceholderText("onboarding.entry.baseUrlPlaceholder")).toBeNull();
  });

  it("企业登录缺少必填项时提示，不发网络请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await renderWelcomeScreen();

    fireEvent.click(getEnterpriseTab());
    fireEvent.click(screen.getByRole("button", { name: "onboarding.entry.login" }));

    expect(screen.getByText("onboarding.entry.required")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("企业地址会先规范化，再调用 /api/auth/login，成功保存企业地址与令牌并完成登录", async () => {
    const fetchMock = vi.fn(async () => ({
      headers: { get: () => null },
      json: async () => ({
        token: "session-token",
        user: {
          displayName: "张三",
          role: "member",
          userId: "user-1",
          username: "zhangsan",
        },
      }),
      status: 200,
    }));
    vi.stubGlobal("fetch", fetchMock);
    const { onComplete } = await renderWelcomeScreen();

    fireEvent.click(getEnterpriseTab());
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.baseUrlPlaceholder"), {
      target: { value: "team.example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.usernamePlaceholder"), {
      target: { value: "zhangsan" },
    });
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.passwordPlaceholder"), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "onboarding.entry.login" }));

    await waitFor(() => {
      expect(settingsState.update).toHaveBeenCalledWith({
        selfHostedEntitlement: {
          baseUrl: "https://team.example.com",
          token: "session-token",
        },
      });
    });
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledWith("enterprise");
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://team.example.com/api/auth/login",
      expect.objectContaining({
        body: JSON.stringify({ password: "secret", usernameOrEmail: "zhangsan" }),
        method: "POST",
      }),
    );
    await waitFor(() => {
      expect(
        (screen.getByPlaceholderText("onboarding.entry.passwordPlaceholder") as HTMLInputElement)
          .value,
      ).toBe("");
    });
  });

  it("账号或密码错误时展示错误提示，不保存令牌也不关闭登录弹窗", async () => {
    const fetchMock = vi.fn(async () => ({
      headers: { get: () => null },
      json: async () => ({ error: "invalid" }),
      status: 401,
    }));
    vi.stubGlobal("fetch", fetchMock);
    const { onComplete } = await renderWelcomeScreen();

    fireEvent.click(getEnterpriseTab());
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.baseUrlPlaceholder"), {
      target: { value: "https://team.example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.usernamePlaceholder"), {
      target: { value: "zhangsan" },
    });
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.passwordPlaceholder"), {
      target: { value: "wrong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "onboarding.entry.login" }));

    await waitFor(() => {
      expect(screen.getByText("onboarding.entry.invalidCredentials")).toBeTruthy();
    });
    expect(settingsState.update).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("企业地址无效时展示地址错误提示，不发网络请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await renderWelcomeScreen();

    fireEvent.click(getEnterpriseTab());
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.baseUrlPlaceholder"), {
      target: { value: "ftp://team.example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.usernamePlaceholder"), {
      target: { value: "zhangsan" },
    });
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.passwordPlaceholder"), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "onboarding.entry.login" }));

    expect(screen.getByText("onboarding.entry.invalidUrl")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("切换离开企业使用时会清空已输入的密码", async () => {
    await renderWelcomeScreen();

    fireEvent.click(getEnterpriseTab());
    const passwordInput = screen.getByPlaceholderText(
      "onboarding.entry.passwordPlaceholder",
    ) as HTMLInputElement;
    fireEvent.change(passwordInput, { target: { value: "secret" } });
    expect(passwordInput.value).toBe("secret");

    fireEvent.click(getPersonalTab());
    fireEvent.click(getEnterpriseTab());

    expect(
      (screen.getByPlaceholderText("onboarding.entry.passwordPlaceholder") as HTMLInputElement)
        .value,
    ).toBe("");
  });

  it("企业地址会回填已保存的自托管地址", async () => {
    settingsState.settings = {
      selfHostedEntitlement: { baseUrl: "https://saved.example.com" },
    };
    await renderWelcomeScreen();

    fireEvent.click(getEnterpriseTab());

    expect(
      (screen.getByPlaceholderText("onboarding.entry.baseUrlPlaceholder") as HTMLInputElement)
        .value,
    ).toBe("https://saved.example.com");
  });

  it("自托管实例浏览器授权会使用当前填写的企业地址，而不是只读已保存配置", async () => {
    await renderWelcomeScreen();

    fireEvent.click(getEnterpriseTab());
    fireEvent.change(screen.getByPlaceholderText("onboarding.entry.baseUrlPlaceholder"), {
      target: { value: "localhost:8787" },
    });
    fireEvent.click(screen.getByTestId(TID_LOGIN_SELF_HOSTED_CONNECT_BUTTON));

    await waitFor(() => {
      expect(selfHostedState.beginLogin).toHaveBeenCalledWith("http://localhost:8787");
    });
  });
});
