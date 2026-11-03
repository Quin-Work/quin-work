// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProviderUsageQueryData } from "@quin/provider";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ServiceProvider } from "@/hooks/useServices.js";
import { ProviderDetailFeedbackBoundary } from "@/settings/model-provider-section/ProviderDetailFeedback.js";
import { ProviderUsageQuerySection } from "@/settings/model-provider-section/ProviderUsageQuerySection.js";

interface SectionProps {
  providerId: string;
  templateId?: string;
  value?: ProviderUsageQueryData;
  onValueChange?: (next: ProviderUsageQueryData) => void;
}

type UsageStatsStub = Record<string, unknown>;

/** 区块挂载后会先探测凭据；所有断言都在探测完成之后进行。 */
function renderSection(
  props: SectionProps,
  usageStatsService: UsageStatsStub,
  options: { feedback?: boolean } = {},
) {
  const section = createElement(ProviderUsageQuerySection, props);
  const content = options.feedback
    ? createElement(ProviderDetailFeedbackBoundary, null, section)
    : section;
  return render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(ServiceProvider, { services: { usageStatsService } as never }, content),
    ),
  );
}

function createService(overrides: UsageStatsStub = {}): UsageStatsStub {
  return {
    hasUsageQueryCredential: vi.fn(async () => false),
    saveUsageQueryCredential: vi.fn(async () => undefined),
    getUsageBalance: vi.fn(async () => null),
    ...overrides,
  };
}

function countPasswordInputs(container: HTMLElement): number {
  return container.querySelectorAll('input[type="password"]').length;
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ProviderUsageQuerySection", () => {
  it("未知自定义 provider（无 templateId）完全不渲染区块", () => {
    const custom = renderSection({ providerId: "custom-local" }, createService());
    expect(custom.container.innerHTML).toBe("");

    const ollama = renderSection({ providerId: "local-ollama" }, createService());
    expect(ollama.container.innerHTML).toBe("");
  });

  it("unknown 模板（未分类）：完全不渲染，不显示「暂不支持」说明行", () => {
    const { container } = renderSection(
      { providerId: "custom-brand-new", templateId: "brand-new-unknown-template" },
      createService(),
    );
    expect(container.innerHTML).toBe("");
  });

  it("opencode-zen-chat：渲染一行不支持说明，无开关 / 输入框 / 测试按钮", () => {
    const { container } = renderSection(
      { providerId: "opencode-zen", templateId: "opencode-zen-chat" },
      createService(),
    );
    const notice = container.querySelector('[data-testid="provider-usage-query-unsupported"]');
    expect(notice?.textContent).toContain("额度用量查询");
    expect(notice?.textContent).toContain("暂不可用");
    expect(screen.queryByTestId("provider-usage-query-enabled")).toBeNull();
    expect(screen.queryByTestId("provider-usage-query-test")).toBeNull();
    expect(container.querySelectorAll("input").length).toBe(0);
  });

  it("anthropic：同样只渲染不支持说明行", () => {
    const { container } = renderSection(
      { providerId: "custom-anthropic", templateId: "anthropic" },
      createService(),
    );
    expect(
      container.querySelector('[data-testid="provider-usage-query-unsupported"]'),
    ).toBeTruthy();
    expect(screen.queryByTestId("provider-usage-query-enabled")).toBeNull();
    expect(countPasswordInputs(container)).toBe(0);
  });

  it("reuse-api-key：显示复用文案与测试按钮，不渲染密码框", async () => {
    const { container } = renderSection(
      { providerId: "deepseek", templateId: "deepseek" },
      createService(),
    );
    await screen.findByTestId("provider-usage-query-section");
    expect(container.textContent).toContain("自动复用当前 API Key");
    expect(screen.getByTestId("provider-usage-query-test")).toBeTruthy();
    expect(countPasswordInputs(container)).toBe(0);
  });

  it("dedicated：按 credentialFields 渲染对应数量的密码框", async () => {
    const openRouter = renderSection(
      { providerId: "openrouter", templateId: "openrouter" },
      createService(),
    );
    await screen.findByTestId("provider-usage-query-section");
    expect(countPasswordInputs(openRouter.container)).toBe(1);

    cleanup();
    const xiaomi = renderSection(
      { providerId: "xiaomi-mimo", templateId: "xiaomi-mimo" },
      createService(),
    );
    await screen.findByTestId("provider-usage-query-section");
    expect(countPasswordInputs(xiaomi.container)).toBe(3);
    expect(xiaomi.container.textContent).toContain("Cookie");
    expect(xiaomi.container.textContent).toContain("User ID");
    expect(xiaomi.container.textContent).toContain("Service Token");
  });

  it("unverified 适配器显示未验证提示", async () => {
    renderSection({ providerId: "moonshot-kimi", templateId: "moonshot-kimi" }, createService());
    expect((await screen.findByTestId("provider-usage-query-unverified")).textContent).toContain(
      "该厂商接口未经验证",
    );

    cleanup();
    renderSection({ providerId: "deepseek", templateId: "deepseek" }, createService());
    await screen.findByTestId("provider-usage-query-section");
    expect(screen.queryByTestId("provider-usage-query-unverified")).toBeNull();
  });

  it("RPC 抛 usage_stats_unavailable 时不渲染区块", async () => {
    const hasUsageQueryCredential = vi.fn(async () => {
      throw new Error("usage_stats_unavailable");
    });
    const { container } = renderSection(
      { providerId: "openrouter", templateId: "openrouter" },
      createService({ hasUsageQueryCredential }),
    );

    await waitFor(() => expect(hasUsageQueryCredential).toHaveBeenCalledTimes(1));
    expect(container.querySelector('[data-testid="provider-usage-query-section"]')).toBeNull();
  });

  it("未提供 value 时：reuse-api-key / account-oauth 默认开，dedicated 默认关", async () => {
    // dedicated：需要用户先填专用凭据，默认关闭。
    renderSection({ providerId: "openrouter", templateId: "openrouter" }, createService());
    const dedicated = await screen.findByTestId("provider-usage-query-enabled");
    expect(dedicated.getAttribute("aria-checked")).toBe("false");

    // reuse-api-key：复用当前 API Key，零配置默认开启。
    cleanup();
    renderSection({ providerId: "deepseek", templateId: "deepseek" }, createService());
    const reuse = await screen.findByTestId("provider-usage-query-enabled");
    expect(reuse.getAttribute("aria-checked")).toBe("true");

    // account-oauth：账号登录态，零配置默认开启。
    cleanup();
    renderSection({ providerId: "account:zai-individual-coding-plan" }, createService());
    const account = await screen.findByTestId("provider-usage-query-enabled");
    expect(account.getAttribute("aria-checked")).toBe("true");
  });

  it("已保存的显式 enabled=false 覆盖默认开启", async () => {
    renderSection(
      {
        providerId: "deepseek",
        templateId: "deepseek",
        value: { adapterId: "deepseek", enabled: false, credentialMode: "reuse-api-key" },
      },
      createService(),
    );
    const toggle = await screen.findByTestId("provider-usage-query-enabled");
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  });

  it("挂载时以 { providerId, templateId } 探测是否已配置", async () => {
    const hasUsageQueryCredential = vi.fn(async () => false);
    renderSection(
      { providerId: "openrouter", templateId: "openrouter" },
      createService({ hasUsageQueryCredential }),
    );

    await screen.findByTestId("provider-usage-query-section");
    expect(hasUsageQueryCredential).toHaveBeenCalledWith({
      providerId: "openrouter",
      templateId: "openrouter",
    });
  });

  it("has === true 时显示「已配置」", async () => {
    const hasUsageQueryCredential = vi.fn(async () => true);
    renderSection(
      { providerId: "openrouter", templateId: "openrouter" },
      createService({ hasUsageQueryCredential }),
    );

    expect((await screen.findByTestId("provider-usage-query-configured")).textContent).toBe(
      "已配置",
    );
  });

  it("保存成功后清空输入框", async () => {
    const hasUsageQueryCredential = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const saveUsageQueryCredential = vi.fn(async () => undefined);
    renderSection(
      { providerId: "xiaomi-mimo", templateId: "xiaomi-mimo" },
      createService({ hasUsageQueryCredential, saveUsageQueryCredential }),
      { feedback: true },
    );

    const cookie = (await screen.findByTestId(
      "provider-usage-query-credential-cookie",
    )) as HTMLInputElement;
    const userId = screen.getByTestId("provider-usage-query-credential-userId") as HTMLInputElement;
    const serviceToken = screen.getByTestId(
      "provider-usage-query-credential-serviceToken",
    ) as HTMLInputElement;
    fireEvent.change(cookie, { target: { value: "cookie-a" } });
    fireEvent.change(userId, { target: { value: "user-1" } });
    fireEvent.change(serviceToken, { target: { value: "token-1" } });

    fireEvent.click(screen.getByTestId("provider-usage-query-save"));

    await waitFor(() => expect(saveUsageQueryCredential).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(cookie.value).toBe(""));
    expect(userId.value).toBe("");
    expect(serviceToken.value).toBe("");
    expect(await screen.findByText("额度查询凭据已保存")).toBeTruthy();
  });

  it("未配置时只填部分字段不发起保存", async () => {
    const hasUsageQueryCredential = vi.fn(async () => false);
    const saveUsageQueryCredential = vi.fn(async () => undefined);
    renderSection(
      { providerId: "xiaomi-mimo", templateId: "xiaomi-mimo" },
      createService({ hasUsageQueryCredential, saveUsageQueryCredential }),
      { feedback: true },
    );

    const cookie = await screen.findByTestId("provider-usage-query-credential-cookie");
    fireEvent.change(cookie, { target: { value: "cookie-a" } });
    fireEvent.click(screen.getByTestId("provider-usage-query-save"));

    expect(await screen.findByText("请填写全部凭据字段")).toBeTruthy();
    expect(saveUsageQueryCredential).not.toHaveBeenCalled();
  });

  it("测试查询失败显示独立文案", async () => {
    const getUsageBalance = vi.fn(async () => {
      throw new Error("boom");
    });
    renderSection(
      { providerId: "deepseek", templateId: "deepseek" },
      createService({ getUsageBalance }),
      { feedback: true },
    );

    fireEvent.click(await screen.findByTestId("provider-usage-query-test"));
    expect(await screen.findByText("测试失败：boom")).toBeTruthy();
  });

  it("测试查询：调用时带上 templateId（自定义 provider 靠它命中适配器）", async () => {
    const getUsageBalance = vi.fn(async () => ({
      providerId: "deepseek",
      adapterId: "deepseek",
      kind: "balance",
      balance: { amount: 42.18, currency: "CNY" },
      fetchedAt: 1,
    }));
    renderSection(
      { providerId: "deepseek", templateId: "deepseek" },
      createService({ getUsageBalance }),
      { feedback: true },
    );

    fireEvent.click(await screen.findByTestId("provider-usage-query-test"));
    await waitFor(() =>
      expect(getUsageBalance).toHaveBeenCalledWith({
        providerId: "deepseek",
        templateId: "deepseek",
      }),
    );
  });

  it("测试查询返回 null（无可用适配器）不当作成功", async () => {
    const getUsageBalance = vi.fn(async () => null);
    renderSection(
      { providerId: "deepseek", templateId: "deepseek" },
      createService({ getUsageBalance }),
      { feedback: true },
    );

    fireEvent.click(await screen.findByTestId("provider-usage-query-test"));
    // 失败以快照返回：null 表示没有适配器，必须按失败呈现。
    expect(await screen.findByText("暂不可用")).toBeTruthy();
    expect(screen.queryByText("查询成功")).toBeNull();
  });

  it("测试查询返回 unavailableReason 时不当作成功，复用状态栏原因文案", async () => {
    const getUsageBalance = vi.fn(async () => ({
      providerId: "deepseek",
      adapterId: "deepseek",
      kind: "balance",
      fetchedAt: 1,
      unavailableReason: "auth_failed",
    }));
    renderSection(
      { providerId: "deepseek", templateId: "deepseek" },
      createService({ getUsageBalance }),
      { feedback: true },
    );

    fireEvent.click(await screen.findByTestId("provider-usage-query-test"));
    expect(await screen.findByText("凭据无效或已过期")).toBeTruthy();
    expect(screen.queryByText("查询成功")).toBeNull();
  });

  it("测试查询拿到可用快照时显示成功", async () => {
    const getUsageBalance = vi.fn(async () => ({
      providerId: "deepseek",
      adapterId: "deepseek",
      kind: "balance",
      balance: { amount: 42.18, currency: "CNY" },
      fetchedAt: 1,
    }));
    renderSection(
      { providerId: "deepseek", templateId: "deepseek" },
      createService({ getUsageBalance }),
      { feedback: true },
    );

    fireEvent.click(await screen.findByTestId("provider-usage-query-test"));
    expect(await screen.findByText("查询成功")).toBeTruthy();
  });
});
