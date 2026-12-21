import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WorkspaceSidebarFooter } from "@/WorkspaceSidebarFooter.js";
import { resolveSidebarCurrentCodingPlanUsageSource } from "@/lib/codingPlanUsageSources.js";
import { BUILTIN_MODEL_PROVIDER_IDS } from "@quin/shared";

const mockFooterSettings = vi.hoisted(() => ({
  current: {
    modelProviderFamilySelectedKeys: {} as Record<string, string>,
    providerFamilyDomain: undefined as "zai" | "bigmodel" | undefined,
  },
}));

vi.mock("@/ControlHintTooltip.js", () => ({
  ControlHintTooltip: ({ children, title }: { children: unknown; title: string }) =>
    createElement("span", { "data-tooltip-title": title }, children),
}));

vi.mock("@/WorkspaceWebRemoteControlTrigger.js", () => ({
  WorkspaceWebRemoteControlTrigger: () =>
    createElement("button", {
      "data-testid": "web-remote-control-trigger",
    }),
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => ({
    executeDesktopCommand: vi.fn(),
    getDesktopZoomLevel: () => Promise.resolve({ zoomLevel: 0 }),
    onDesktopZoomLevelChanged: () => () => {},
    openExternal: vi.fn(),
  }),
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    locale: "zh-CN",
    intl: {
      formatMessage: ({ id }: { id: string }) => id,
    },
  }),
}));

vi.mock("@/store/StoreProvider.js", () => ({
  useOptionalQuinStore: () => null,
  useQuinStore: (selector: (state: { isRestoringOAuthSession: boolean }) => unknown) =>
    selector({ isRestoringOAuthSession: false }),
}));

vi.mock("@/hooks/useModelProviders.js", () => ({
  useModelProviders: () => ({
    modelProviders: [],
    loading: false,
  }),
}));

vi.mock("@/hooks/useSettingService.js", () => ({
  useSettings: () => ({
    settings: mockFooterSettings.current,
    update: vi.fn(),
  }),
}));

vi.mock("@/hooks/useUsageEntitlement.js", () => ({
  useUsageEntitlement: () => ({
    snapshot: null,
    loading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/settings/model-provider-section/useEnterpriseCodingPlanProducts.js", () => ({
  useEnterpriseCodingPlanProducts: () => ({
    snapshot: null,
    loading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

describe("WorkspaceSidebarFooter web remote control tooltip", () => {
  beforeEach(() => {
    mockFooterSettings.current = {
      modelProviderFamilySelectedKeys: {},
      providerFamilyDomain: undefined,
    };
  });

  it.skip("keeps long profile names constrained inside the footer row", () => {
    const html = renderToStaticMarkup(
      createElement(WorkspaceSidebarFooter, {
        theme: "dark",
        localeMenuValue: "zh-CN",
        onLocaleChange: () => {},
        onThemeChange: () => {},
        onSettingsButtonClick: () => {},
        user: {
          id: "user-long-name",
          username: "very-very-very-very-very-very-long-user-name",
          displayName: "VeryVeryVeryVeryVeryVeryVeryVeryLongDisplayName",
        },
      }),
    );

    expect(html).toContain("min-w-0 flex-1");
    expect(html).toContain("overflow-hidden");
    expect(html).toContain("text-left");
    expect(html).toContain("truncate text-ui-base font-semibold");
  });

  it("resolves sidebar usage to the current workspace connection only", () => {
    const teamSources = [
      {
        id: "team:bigmodel:team-a:org-a:project-a" as const,
        providerId: BUILTIN_MODEL_PROVIDER_IDS.bigmodelTeamCodingPlan,
        label: "BigModel - Team A",
        accountAccess: {
          type: "zhipu-account" as const,
          family: "bigmodel" as const,
          planKind: "team-coding-plan" as const,
          productId: "team-a",
          organizationId: "org-a",
          projectId: "project-a",
        },
      },
      {
        id: "team:bigmodel:team-b:org-b:project-b" as const,
        providerId: BUILTIN_MODEL_PROVIDER_IDS.bigmodelTeamCodingPlan,
        label: "Team B Plan",
        accountAccess: {
          type: "zhipu-account" as const,
          family: "bigmodel" as const,
          planKind: "team-coding-plan" as const,
          productId: "team-b",
          organizationId: "org-b",
          projectId: "project-b",
        },
      },
    ];

    expect(
      resolveSidebarCurrentCodingPlanUsageSource({
        selections: {
          bigmodel: {
            kind: "team-coding-plan",
            productId: "team-b",
            organizationId: "org-b",
            projectId: "project-b",
          },
        },
        selectedProviderId: BUILTIN_MODEL_PROVIDER_IDS.bigmodelTeamCodingPlan,
        accountAccesses: {
          bigmodel: {
            type: "zhipu-account",
            family: "bigmodel",
            mode: "individual-coding-plan",
          },
        },
        teamSources,
      }),
    ).toMatchObject({
      audience: "team",
      sourceId: "team:bigmodel:team-b:org-b:project-b",
      teamSource: { accountAccess: { projectId: "project-b" } },
    });
    expect(
      resolveSidebarCurrentCodingPlanUsageSource({
        selections: { bigmodel: { kind: "individual-coding-plan" } },
        selectedProviderId: BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan,
        accountAccesses: {
          bigmodel: {
            type: "zhipu-account",
            family: "bigmodel",
            mode: "individual-coding-plan",
          },
        },
        teamSources,
      }),
    ).toMatchObject({
      audience: "individual",
      sourceId: BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan,
    });
  });

  it("does not guess a Team usage source after its product identity changes", () => {
    expect(
      resolveSidebarCurrentCodingPlanUsageSource({
        selections: {
          bigmodel: {
            kind: "team-coding-plan",
            productId: "product-old",
            organizationId: "org-a",
            projectId: "project-a",
          },
        },
        selectedProviderId: BUILTIN_MODEL_PROVIDER_IDS.bigmodelTeamCodingPlan,
        accountAccesses: {
          bigmodel: {
            type: "zhipu-account",
            family: "bigmodel",
            planKind: "individual-coding-plan",
          },
        },
        teamSources: [
          {
            id: "team:bigmodel:product-current:org-a:project-a",
            providerId: BUILTIN_MODEL_PROVIDER_IDS.bigmodelTeamCodingPlan,
            label: "BigModel - Team A",
            accountAccess: {
              type: "zhipu-account",
              family: "bigmodel",
              planKind: "team-coding-plan",
              productId: "product-current",
              organizationId: "org-a",
              projectId: "project-a",
            },
          },
        ],
      }),
    ).toBeNull();
  });

  it.skip("does not wrap the remote control trigger in a second tooltip", () => {
    const html = renderToStaticMarkup(
      createElement(WorkspaceSidebarFooter, {
        theme: "dark",
        localeMenuValue: "zh-CN",
        onLocaleChange: () => {},
        onThemeChange: () => {},
        onSettingsButtonClick: () => {},
        workspacePath: "/tmp/project",
        isDesktop: true,
      }),
    );

    expect(html).toContain('data-testid="web-remote-control-trigger"');
    expect(html).not.toContain('data-tooltip-title="webRemoteControl.trigger"');
  });

  it("shows desktop zoom commands under an interface zoom submenu", () => {
    const source = readFileSync(
      resolve(process.cwd(), "packages/ui/src/WorkspaceSidebarFooter.tsx"),
      "utf8",
    );

    expect(source).toContain("{isDesktop ? (");
    expect(source).toContain('id: "sidebar.settings.interfaceZoom"');
    expect(source).toContain("<DropdownMenuSubContent");
    expect(source).toContain("DesktopCommandIds.ZoomIn");
    expect(source).toContain("DesktopCommandIds.ZoomOut");
    expect(source).toContain("DesktopCommandIds.ResetZoom");
    expect(source).toContain('id: "titleBar.menu.view.zoomIn"');
    expect(source).toContain('id: "titleBar.menu.view.zoomOut"');
    expect(source).toContain('id: "titleBar.menu.view.actualSize"');
  });

  it("keeps the interface zoom submenu gated to desktop mode", () => {
    const source = readFileSync(
      resolve(process.cwd(), "packages/ui/src/WorkspaceSidebarFooter.tsx"),
      "utf8",
    );

    expect(source).toContain("{isDesktop ? (");
    expect(source).toContain(") : null}");
  });

  it("keeps profile menu grouped as language theme zoom usage auth", () => {
    const source = readFileSync(
      resolve(process.cwd(), "packages/ui/src/WorkspaceSidebarFooter.tsx"),
      "utf8",
    );

    const localeIndex = source.indexOf('id: "settings.locale"');
    const themeIndex = source.indexOf('id: "settings.themeMode"');
    const zoomIndex = source.indexOf('id: "sidebar.settings.interfaceZoom"');
    const usageIndex = source.indexOf("<WorkspaceSidebarFooterUsageSummary");
    const loginIndex = source.indexOf('id: "app.login"');
    const logoutIndex = source.indexOf('id: "app.logout"');
    const separatorBeforeAuthIndex = source.indexOf("<DropdownMenuSeparator />", usageIndex);

    expect(localeIndex).toBeGreaterThan(-1);
    expect(themeIndex).toBeGreaterThan(localeIndex);
    expect(zoomIndex).toBeGreaterThan(themeIndex);
    expect(usageIndex).toBeGreaterThan(zoomIndex);
    expect(separatorBeforeAuthIndex).toBeGreaterThan(usageIndex);
    expect(loginIndex).toBeGreaterThan(separatorBeforeAuthIndex);
    expect(logoutIndex).toBeGreaterThan(separatorBeforeAuthIndex);
  });


  it("keeps settings-page usage stats separate from the back button", () => {
    const footerSource = readFileSync(
      resolve(process.cwd(), "packages/ui/src/WorkspaceSidebarFooter.tsx"),
      "utf8",
    );
    const settingsSource = readFileSync(
      resolve(process.cwd(), "packages/ui/src/SettingsPage.tsx"),
      "utf8",
    );

    expect(footerSource).toContain("onUsageClick,");
    expect(footerSource).toContain(
      "const usageButtonClick = onUsageClick ?? onSettingsButtonClick;",
    );
    expect(footerSource).toContain("onUsageClick={usageButtonClick}");
    // 设置页左侧导航直接到底，不再复用工作区 footer：usage 入口与返回按钮都不在这里。
    expect(settingsSource).not.toContain("<WorkspaceSidebarFooter");
    expect(settingsSource).not.toContain("handleOpenUsageSettings");
  });

  it("adds the desktop help submenu below usage stats instead of duplicating non-help actions", () => {
    const source = readFileSync(
      resolve(process.cwd(), "packages/ui/src/WorkspaceSidebarFooter.tsx"),
      "utf8",
    );

    // macOS 没有可见的系统帮助菜单栏：左下角头像菜单在「使用统计」下方提供等价帮助子菜单。
    const usageIndex = source.indexOf("<WorkspaceSidebarFooterUsageSummary");
    const helpIndex = source.indexOf('id: "titleBar.menu.help"');
    expect(helpIndex).toBeGreaterThan(usageIndex);
    expect(source).not.toContain("helpMenuActions.openIssueReport");
    expect(source).toContain("helpMenuActions.exportLogs");
    expect(source).toContain("DesktopCommandIds.OpenResourceManager");
    expect(source).toContain("DesktopCommandIds.ShowAbout");
    // 其它重复入口仍不放进头像菜单。
    expect(source).not.toContain('id: "sidebar.menu.community"');
    expect(source).not.toContain("<DropdownMenuItem onSelect={onSettingsButtonClick}>");
    expect(source).not.toContain("runExportLogsAction");
  });

  it("keeps usage remaining mounted across profile menu toggles", () => {
    const source = readFileSync(
      resolve(process.cwd(), "packages/ui/src/WorkspaceSidebarFooter.tsx"),
      "utf8",
    );

    // 此用例验证菜单保持挂载，不应绑定会随国际化文案调整的宽度。
    expect(source).toMatch(/<DropdownMenuContent\b[^>]*\bforceMount\s*>/);
    expect(source).toContain("<WorkspaceSidebarFooterUsageSummary");
    expect(source).not.toContain("enabled={profileMenuOpen}");
  });

});
