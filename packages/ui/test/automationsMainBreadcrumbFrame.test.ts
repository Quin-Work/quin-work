// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AutomationsMainBreadcrumbFrame } from "@/settings/AutomationsMainBreadcrumbFrame.js";
import { SettingsBreadcrumbReporter } from "@/settings/SettingsHeaderBreadcrumb.js";

// 顶栏右侧的帮助入口与窗控各自依赖 Intl/Platform/更新状态等 Provider；本文件只验证
// 面包屑投影与拖拽区结构，替身足以表达「挂着谁」，避免为它们拖入整套 Provider。
vi.mock("@/WorkspaceHelpMenuButton.js", () => ({
  WorkspaceHelpMenuButton: () => createElement("div", { "data-testid": "help-menu-button" }),
}));
vi.mock("@/DesktopWindowControls.js", () => ({
  DesktopWindowControls: () => createElement("div", { "data-testid": "window-controls" }),
}));

afterEach(cleanup);

describe("AutomationsMainBreadcrumbFrame", () => {
  it("projects automation edit navigation into the workspace drag header", async () => {
    const onBack = vi.fn();
    render(
      createElement(
        AutomationsMainBreadcrumbFrame,
        {
          isDesktop: true,
          leadingInsetClassName: false,
          sectionLabel: "Automations",
          showWindowControls: false,
          ariaLabel: "Automation path",
        },
        createElement(SettingsBreadcrumbReporter, {
          items: [{ label: "Daily summary" }],
          onSectionSelect: onBack,
        }),
      ),
    );

    expect(
      (await screen.findByRole("navigation", { name: "Automation path" }))
        .textContent,
    ).toBe("AutomationsDaily summary");
    screen.getByRole("button", { name: "Automations" }).click();
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("keeps the desktop drag header blank for the list level", () => {
    render(
      createElement(AutomationsMainBreadcrumbFrame, {
        isDesktop: true,
        leadingInsetClassName: false,
        sectionLabel: "Automations",
        showWindowControls: false,
        ariaLabel: "Automation path",
        children: createElement("div", null, "List"),
      }),
    );

    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByTestId("automations-main-drag-region")).not.toBeNull();
  });

  it("补回帮助入口，并只在自绘窗控平台渲染窗口按钮", () => {
    render(
      createElement(AutomationsMainBreadcrumbFrame, {
        isDesktop: true,
        leadingInsetClassName: "ps-28",
        sectionLabel: "Automations",
        showWindowControls: true,
        ariaLabel: "Automation path",
        children: createElement("div", null, "List"),
      }),
    );

    expect(screen.getByTestId("help-menu-button")).not.toBeNull();
    expect(screen.getByTestId("window-controls")).not.toBeNull();
    // 留白类直接落在拖拽条上，与 WorkspaceHeader 共用同一份规则。
    expect(screen.getByTestId("automations-main-drag-region").className).toContain("ps-28");

    cleanup();
    render(
      createElement(AutomationsMainBreadcrumbFrame, {
        isDesktop: true,
        leadingInsetClassName: false,
        sectionLabel: "Automations",
        showWindowControls: false,
        ariaLabel: "Automation path",
        children: createElement("div", null, "List"),
      }),
    );

    expect(screen.getByTestId("help-menu-button")).not.toBeNull();
    expect(screen.queryByTestId("window-controls")).toBeNull();
  });
});
