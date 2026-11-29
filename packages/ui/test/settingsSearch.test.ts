// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import zhCN from "@/i18n/locales/zh-CN.js";
import { SettingsSearch } from "@/settings-search/SettingsSearch.js";
import { SettingsSearchTargetContext } from "@/settings-search/SettingsSearchTarget.js";
import {
  createSettingsPageConfig,
} from "@/settings/settingsPageConfig.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";

// cmdk / Radix Dialog 在 jsdom 下需要 ResizeObserver 与 scrollIntoView。
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
};
Element.prototype.scrollIntoView ??= function scrollIntoView(): void {};

const sections = createSettingsPageConfig({
  isDesktop: true,
  isMacDesktop: true,
  isWindowsDesktop: false,
}).settingsSections;

const availability = {
  desktop: true,
  macDesktop: true,
  windowsHost: false,
  tray: false,
  notWindows: true,
  desktopNotLinux: true,
  computerUse: true,
};

function renderSearch() {
  const onSelect = vi.fn();
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(SettingsSearch, { sections, availability, onSelect }),
    ),
  );
  return onSelect;
}

async function openAndQuery(text: string) {
  fireEvent.click(screen.getByTestId("settings-search-open"));
  const dialog = await screen.findByTestId("settings-search-dialog");
  fireEvent.change(within(dialog).getByTestId("settings-search-input"), {
    target: { value: text },
  });
  return dialog;
}

afterEach(cleanup);

describe("SettingsSearch", () => {
  it("命中具体设置项后返回分区与条目 id", async () => {
    const onSelect = renderSearch();
    const dialog = await openAndQuery("界面字号");

    fireEvent.click(await within(dialog).findByText("界面字号"));

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith({
        section: "appearance",
        setting: "settings.uiFontSize",
      }),
    );
  });

  it("没有命中时给出明确空态", async () => {
    const onSelect = renderSearch();
    const dialog = await openAndQuery("qqqqzzzz");

    expect(await within(dialog).findByTestId("settings-search-empty")).toBeTruthy();
    expect(within(dialog).getByTestId("settings-search-empty").textContent).toBe(
      zhCN["settings.searchNoResults"],
    );
    expect(dialog.querySelector("[data-settings-search-result]")).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("分区名仍可搜到该分区并直达（原来按分区过滤的能力）", async () => {
    const onSelect = renderSearch();
    const dialog = await openAndQuery("浏览器");

    const sectionResult = await waitFor(() => {
      const found = dialog.querySelector('[data-settings-search-result="browser"]');
      expect(found).toBeTruthy();
      return found as HTMLElement;
    });
    // 分区条目展示的是分区标题本身（设置项条目展示的是条目文案 + 分区副标题）。
    expect(within(sectionResult).getByText(zhCN["settings.browser.title"])).toBeTruthy();

    fireEvent.click(sectionResult);

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith({ section: "browser", setting: undefined }),
    );
  });

  it("Quin 独有分区（桌面宠物）也能作为分区结果出现", async () => {
    const onSelect = renderSearch();
    const dialog = await openAndQuery(zhCN["settings.desktopPet.title"]);

    const sectionResult = dialog.querySelector('[data-settings-search-result="desktopPet"]');
    expect(sectionResult).toBeTruthy();

    fireEvent.click(sectionResult as HTMLElement);

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith({ section: "desktopPet", setting: undefined }),
    );
  });
});

describe("设置行定位", () => {
  it("命中目标后高亮对应设置行，未命中的行不受影响", async () => {
    const { container } = render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(
          SettingsSearchTargetContext.Provider,
          { value: { id: "settings.uiFontSize" } },
          createElement(SettingsRow, {
            searchId: "settings.uiFontSize",
            label: "界面字号",
            control: createElement("span", null, "control"),
          }),
          createElement(SettingsRow, {
            searchId: "settings.themeMode",
            label: "主题模式",
            control: createElement("span", null, "control"),
          }),
        ),
      ),
    );

    expect(
      container.querySelector('[data-settings-search-id="settings.uiFontSize"]')?.getAttribute(
        "data-settings-search-highlighted",
      ),
    ).toBe("true");
    expect(
      container.querySelector('[data-settings-search-id="settings.themeMode"]')?.getAttribute(
        "data-settings-search-highlighted",
      ),
    ).toBeNull();
  });
});
