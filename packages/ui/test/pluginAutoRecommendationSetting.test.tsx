// @vitest-environment jsdom
// 插件自动推荐开关：决定本轮输入是否开放插件发现工具面（安装卡片的前提）。
// 设置值落盘后由 Root / useSettingService 转成运行时偏好下发给 agent 服务。
import { createElement, type ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PluginAutoRecommendationSetting } from "@/settings/PluginAutoRecommendationSetting.js";

const mocks = vi.hoisted(() => ({
  update: vi.fn(async (_patch: unknown) => undefined),
  toast: vi.fn(),
  settings: {} as Record<string, unknown>,
}));

vi.mock("@/hooks/useSettingService.js", () => ({
  useSettings: () => ({ settings: mocks.settings, loading: false, update: mocks.update }),
}));
vi.mock("@/components/ui/toast.js", () => ({ toast: mocks.toast }));
vi.mock("@/logger.js", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));
vi.mock("@/settings/SettingsPageParts.js", () => ({
  SettingsRow: ({
    label,
    description,
    control,
  }: {
    label: ReactNode;
    description?: ReactNode;
    control: ReactNode;
  }) =>
    createElement(
      "div",
      { "data-testid": "settings-row" },
      createElement("span", { "data-testid": "row-label" }, label),
      createElement("span", { "data-testid": "row-description" }, description),
      control,
    ),
}));
vi.mock("@/components/ui/switch.js", () => ({
  Switch: ({ checked, onCheckedChange, ...props }: Record<string, unknown>) =>
    createElement("button", {
      ...props,
      "data-checked": String(checked),
      onClick: () => (onCheckedChange as (next: boolean) => void)(!checked),
    }),
}));

describe("插件自动推荐设置行", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.settings = {};
  });

  afterEach(() => {
    cleanup();
  });

  it("默认关闭，打开后按字段名落盘", async () => {
    render(createElement(PluginAutoRecommendationSetting));

    const control = screen.getByTestId("settings-plugin-auto-recommendation");
    expect(control.getAttribute("data-checked")).toBe("false");

    fireEvent.click(control);

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith({ pluginAutoRecommendationEnabled: true }),
    );
  });

  it("已开启时反映为打开，并可关闭", async () => {
    mocks.settings = { pluginAutoRecommendationEnabled: true };
    render(createElement(PluginAutoRecommendationSetting));

    const control = screen.getByTestId("settings-plugin-auto-recommendation");
    expect(control.getAttribute("data-checked")).toBe("true");

    fireEvent.click(control);

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith({ pluginAutoRecommendationEnabled: false }),
    );
  });

  it("保存失败时提示重试，不静默吞掉", async () => {
    mocks.update.mockRejectedValueOnce(new Error("disk full"));
    render(createElement(PluginAutoRecommendationSetting));

    fireEvent.click(screen.getByTestId("settings-plugin-auto-recommendation"));

    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith("settings.pluginAutoRecommendationSaveError"),
    );
  });
});
