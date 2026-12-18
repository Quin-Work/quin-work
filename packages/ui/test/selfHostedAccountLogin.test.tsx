// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  formatMessage: vi.fn(({ id }: { id: string }) => id),
  openExternal: vi.fn(),
  registerOAuthState: vi.fn(),
  rememberPending: vi.fn(),
  settings: {
    selfHostedEntitlement: { baseUrl: "https://saved.example.com" },
  } as {
    selfHostedEntitlement?: { baseUrl?: string };
  },
  update: vi.fn(async (_patch: unknown) => undefined),
}));

vi.mock("@/hooks/useSettingService.js", () => ({
  useSettings: () => ({
    settings: mocks.settings,
    loading: false,
    error: null,
    update: mocks.update,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => ({
    openExternal: mocks.openExternal,
    registerOAuthState: mocks.registerOAuthState,
  }),
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: mocks.formatMessage } }),
}));

vi.mock("@/selfHostedAccount/pendingSelfHostedLogin.js", () => ({
  clearPendingSelfHostedLogin: vi.fn(),
  readPendingSelfHostedLogin: vi.fn(),
  rememberPendingSelfHostedLogin: mocks.rememberPending,
}));

vi.mock("@quin/services", () => ({
  buildSelfHostedDesktopStartUrl: ({ baseUrl, state }: { baseUrl: string; state: string }) =>
    `${baseUrl}/api/auth/oidc/start?client=desktop&state=${state}`,
  exchangeSelfHostedCode: vi.fn(),
  resolveSelfHostedHandoff: vi.fn(),
}));

import { useSelfHostedAccountLogin } from "@/hooks/useSelfHostedAccountLogin.js";

function Harness({ override }: { override?: string }) {
  const { beginLogin } = useSelfHostedAccountLogin();
  return createElement(
    "button",
    { onClick: () => void beginLogin(override), type: "button" },
    "begin",
  );
}

describe("useSelfHostedAccountLogin", () => {
  beforeEach(() => {
    mocks.openExternal.mockClear();
    mocks.registerOAuthState.mockClear();
    mocks.rememberPending.mockClear();
    mocks.settings = {
      selfHostedEntitlement: { baseUrl: "https://saved.example.com" },
    };
  });

  afterEach(() => {
    cleanup();
  });

  it("浏览器授权优先使用当前登录弹窗传入的企业地址", async () => {
    render(createElement(Harness, { override: "http://localhost:8787" }));

    fireEvent.click(screen.getByRole("button", { name: "begin" }));

    await waitFor(() => {
      expect(mocks.rememberPending).toHaveBeenCalledWith({
        baseUrl: "http://localhost:8787",
        state: expect.any(String),
      });
    });
    const openedUrl = mocks.openExternal.mock.calls[0]?.[0] as string;
    expect(openedUrl).toContain("http://localhost:8787/api/auth/oidc/start");
    expect(openedUrl).not.toContain("saved.example.com");
  });

  it("未传入地址时沿用设置中已保存的企业地址", async () => {
    render(createElement(Harness));

    fireEvent.click(screen.getByRole("button", { name: "begin" }));

    await waitFor(() => {
      expect(mocks.rememberPending).toHaveBeenCalledWith({
        baseUrl: "https://saved.example.com",
        state: expect.any(String),
      });
    });
  });
});
