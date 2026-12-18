// @vitest-environment jsdom
// 「获取模型列表」弹窗的布局契约：右上角关闭按钮是 DialogContent 的标准件，
// 任何同级操作按钮都不能与它重叠（此前「重新探测」放在 header 右侧，把关闭按钮整个盖住）。
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProviderModelDiscovery } from "@/settings/model-provider-section/ProviderModelDiscovery.js";

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));
vi.mock("@/i18n/formatters.js", () => ({
  useLocaleFormatters: () => ({ number: (value: number) => String(value) }),
}));

afterEach(() => {
  cleanup();
});

async function openPicker(): Promise<void> {
  render(
    <ProviderModelDiscovery
      existingModelIds={[]}
      onDiscover={async () => ({
        success: true,
        endpoint: "http://127.0.0.1:8080/v1/models",
        models: ["model-a"],
        protocol: "openai-models",
      })}
      onImport={async () => undefined}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "settings.modelProvider.discovery.button" }));
  await waitFor(() => {
    expect(screen.getByText("settings.modelProvider.picker.title")).toBeTruthy();
  });
}

describe("获取模型列表弹窗", () => {
  it("关闭按钮是弹窗右上角的标准件，且不与其它操作重叠", async () => {
    await openPicker();

    const closeButton = document.querySelector('[data-slot="dialog-content"] [data-slot="dialog-close"]');
    expect(closeButton).not.toBeNull();

    // 标题区只放标题与说明；操作按钮一律进工具栏行。
    const header = document.querySelector('[data-slot="dialog-header"]');
    expect(header).not.toBeNull();
    expect(header?.querySelector("button")).toBeNull();
  });

  it("搜索框独占一行，全选/全不选/重新探测与「仅显示已选」同处下方工具行", async () => {
    await openPicker();

    const refresh = screen.getByRole("button", {
      name: "settings.modelProvider.picker.refresh",
    });
    expect(refresh.closest('[data-slot="dialog-header"]')).toBeNull();
    const search = screen.getByLabelText("settings.modelProvider.picker.search");
    expect(search.className).toContain("w-full");
    // 刷新按钮与「仅显示已选」在同一行（搜索框的下一行），不再挤占搜索框宽度。
    const toolRow = search.nextElementSibling;
    expect(toolRow?.contains(refresh)).toBe(true);
    expect(toolRow?.textContent).toContain("settings.modelProvider.picker.onlySelected");
    expect(toolRow?.textContent).toContain("settings.modelProvider.picker.selectAll");
    expect(toolRow?.textContent).toContain("settings.modelProvider.picker.selectNone");
  });
});
