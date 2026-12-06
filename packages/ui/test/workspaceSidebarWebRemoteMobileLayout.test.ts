// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IPlatformService } from "@quin/shared";

const { setPendingSettingsSectionMock } = vi.hoisted(() => ({
  setPendingSettingsSectionMock: vi.fn(),
}));

vi.stubGlobal(
  "ResizeObserver",
  class ResizeObserverMock {
    disconnect() {}
    observe() {}
    unobserve() {}
  },
);

const workspaceTab = {
  id: "tab-1",
  kind: "workspace" as const,
  label: "Project",
  workspacePath: "/tmp/project",
};

const tabStoreState = {
  activeTabId: workspaceTab.id,
  tabs: [workspaceTab],
  expandedWorkspacePaths: new Set([workspaceTab.workspacePath]),
  activateTab: vi.fn(),
  closeTab: vi.fn(),
  collapseAllWorkspaceTabs: vi.fn(),
  expandAllWorkspaceTabs: vi.fn(),
  openSettingsTab: vi.fn(),
  reorderWorkspaceTabs: vi.fn(),
  toggleWorkspaceExpanded: vi.fn(),
};

vi.mock("@dnd-kit/core", () => ({
  DndContext: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  DragOverlay: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  KeyboardSensor: function KeyboardSensor() {},
  PointerSensor: function PointerSensor() {},
  closestCenter: vi.fn(),
  useSensor: vi.fn(() => ({})),
  useSensors: vi.fn(() => []),
}));

vi.mock("@dnd-kit/sortable", () => ({
  SortableContext: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  sortableKeyboardCoordinates: vi.fn(),
  useSortable: vi.fn(() => ({
    attributes: {},
    isDragging: false,
    listeners: {},
    setActivatorNodeRef: vi.fn(),
    setNodeRef: vi.fn(),
    transform: null,
    transition: undefined,
  })),
  verticalListSortingStrategy: {},
}));

vi.mock("@/ControlHintTooltip.js", () => ({
  ControlHintTooltip: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@/NewTaskButtonGroup.js", () => ({
  NewTaskButtonGroup: () => createElement("div", { "data-testid": "new-task-button-group" }),
}));

vi.mock("@/TaskSearchDialog.js", () => ({
  TaskSearchDialog: () => null,
}));

vi.mock("@/BotsDialog.js", () => ({
  BotsDialog: () => null,
}));

vi.mock("@/WebRemoteControlTaskIndex.js", () => ({
  WebRemoteControlTaskIndex: ({
    renderBeforePinnedTasks,
  }: {
    renderBeforePinnedTasks?: () => ReactNode;
  }) => createElement("div", { "data-testid": "remote-task-index" }, renderBeforePinnedTasks?.()),
}));

vi.mock("@/WorkspaceArchivedTasksFlatSection.js", () => ({
  WorkspaceArchivedTasksFlatSection: () =>
    createElement("div", { "data-testid": "archived-tasks" }),
}));

vi.mock("@/WorkspacePinnedTasksSection.js", () => ({
  WorkspacePinnedTasksSection: () => createElement("div", { "data-testid": "pinned-tasks" }),
}));

vi.mock("@/WorkspaceTimelineTasksSection.js", () => ({
  WorkspaceTimelineTasksSection: () => createElement("div", { "data-testid": "timeline-tasks" }),
}));

vi.mock("@/WorkspaceGroupedTasksSection.js", () => ({
  WorkspaceGroupedTasksSection: () => createElement("div", { "data-testid": "grouped-tasks" }),
}));

vi.mock("@/WorkspaceSidebarFooter.js", () => ({
  WorkspaceSidebarFooter: () => createElement("footer", { "data-testid": "sidebar-footer" }),
}));

vi.mock("@/SortableWorkspaceSidebar.js", () => ({
  SortableWorkspaceSidebarItem: ({ tab }: { tab: typeof workspaceTab }) =>
    createElement("li", { "data-testid": "workspace-sidebar-item" }, tab.label),
  restrictVerticalDragWithinContainer: vi.fn(),
}));

vi.mock("@/hooks/useWorkspaceTaskLists.js", () => ({
  useWorkspaceTaskLists: () => ({
    groups: [],
    loadingByWorkspaceKey: {},
  }),
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }) => id,
    },
    localePreference: "en-US",
    setLocalePreference: vi.fn(),
  }),
}));

vi.mock("@/store/quinSessionStore.js", () => ({
  selectWorkspaceQuinState: () => ({ activeTaskId: "task-1" }),
  useQuinSessionStore: (selector: (state: { selectDraftProvider: () => void }) => unknown) =>
    selector({ selectDraftProvider: vi.fn() }),
}));

vi.mock("@/store/StoreProvider.js", () => ({
  useOptionalQuinStore: () => null,
  useQuinStore: (selector: (state: { setTheme: () => void }) => unknown) =>
    selector({ setTheme: vi.fn() }),
}));

vi.mock("@/store/TabStoreProvider.js", () => ({
  useTabStore: (selector: (state: typeof tabStoreState) => unknown) => selector(tabStoreState),
  // 手机远控侧栏现在与桌面共用 ProjectSidebar，会走到 useProjectRemoteSync 的可选 tab store，
  // 以及任务导航的 store API；两者都只需要读状态。
  useOptionalTabStore: (selector: (state: typeof tabStoreState) => unknown) =>
    selector(tabStoreState),
  useTabStoreApi: () => ({ getState: () => tabStoreState }),
}));

vi.mock("@/settings/CodingPlanUpgradeDialogProvider.js", () => ({
  useCodingPlanUpgradeDialog: () => ({
    openCodingPlanUpgrade: vi.fn(),
  }),
}));

vi.mock("@/lib/settingsNavigation.js", () => ({
  setPendingSettingsSection: setPendingSettingsSectionMock,
}));

function createSidebarProps(overrides: Record<string, unknown> = {}) {
  return {
    isDesktop: false,
    isWindowsDesktop: false,
    onCancelRemoteProject: vi.fn(async () => {}),
    onConnectRemote: vi.fn(async () => ""),
    onCreateTask: vi.fn(),
    onLogin: vi.fn(),
    onLogout: vi.fn(),
    onReconnectRemoteWorkspace: vi.fn(async () => {}),
    onSelectRemoteProject: vi.fn(async () => {}),
    onSelectTask: vi.fn(),
    reconnectingRemoteWorkspaceKeys: [],
    remoteWorkspaceErrorByWorkspaceKey: {},
    selectedProvider: "codex",
    theme: "light",
    user: null,
    webRemoteControlWorkspaceSwitcher: {
      listWorkspaces: vi.fn(async () => ({ tasks: [], workspaces: [] })),
      switchWorkspace: vi.fn(async () => {}),
    },
    workspacePath: workspaceTab.workspacePath,
    ...overrides,
  };
}

async function createSidebarElement(overrides: Record<string, unknown> = {}) {
  const { WorkspaceSidebar } = await import("@/WorkspaceSidebar.js");
  // 快捷键特性后侧栏经 useShortcutCommandLabel → useSettings 读 ServiceContext 与 PlatformContext，
  // 裸渲染需提供最小 ServiceProvider/PlatformProvider（onSettingsChanged 可选，空 platform 即可）
  const { ServiceProvider } = await import("@/hooks/useServices.js");
  const { PlatformProvider } = await import("@/hooks/usePlatform.js");
  const { createSettingsTestServices } = await import("./lib/settingsTestServices.js");

  return createElement(
    ServiceProvider,
    { services: createSettingsTestServices() },
    createElement(
      PlatformProvider,
      { platform: {} as unknown as IPlatformService },
      createElement(
        WorkspaceSidebar,
        createSidebarProps(overrides) as Parameters<typeof WorkspaceSidebar>[0],
      ),
    ),
  );
}

async function renderSidebar(overrides: Record<string, unknown> = {}) {
  return renderToStaticMarkup(await createSidebarElement(overrides));
}

describe("WorkspaceSidebar Web remote mobile layout", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  // Bugfix: 该用例需要 SSR WorkspaceSidebar；pre-push 全量并发时首次导入和渲染偶尔超过默认 5s。
  // 子组件已经尽量 mock，剩余成本来自被测布局自身，局部放宽避免误报。
  it("places remote tasks and workspace navigation in one mobile scroll area", async () => {
    const html = await renderSidebar();

    expect(html).toContain('data-web-remote-navigation-scroll="true"');
    expect(html).toContain("max-md:overflow-y-auto");
    // 2026-12-05：远控壳与桌面共用项目侧栏（WorkspaceSidebar 去掉了旧的
    // `!isWebRemoteControlSidebar` 分支），任务区改由项目侧栏挂载点承载。
    // 本用例是纯 SSR 布局断言，不装配目录数据源，所以停在占位态即可。
    expect(html).toContain('data-testid="project-sidebar-mount"');
    expect(html).not.toContain('data-testid="remote-task-index"');
    // Bugfix: 远控模式已把全局任务索引合并进主任务区，不再渲染重复的 workspace 列表项。
    // 这里显式断言缺失，防止回归到“同屏两段列表”。
    expect(html).not.toContain('data-testid="workspace-sidebar-item"');
    // 顶部空白拖拽条已移交给 40px 全宽标题栏：侧栏自身不再声明拖拽区。
    expect(html).not.toContain("[app-region:drag]");
    expect(html).not.toContain("bots.title");
    expect(html).not.toContain("workspace.openWorkspace");

    // 顶部五个入口仍由侧栏自己渲染（新建任务 / 搜索 / 定时任务 / 插件市场 / 资料库）。
    expect(html).toContain('data-testid="new-task-button-group"');
    const newTaskIndex = html.indexOf('data-testid="new-task-button-group"');
    // 2026-12-05：筛选/视图入口已随任务区一起移动到项目侧栏列表头；项目侧栏在没有
    // 目录数据源时整体停在占位态，内部入口（project.view）不参与本 SSR 用例。
    // 这里只保留「顶部入口在上、任务区在下」的布局顺序断言。
    const listRegionIndex = html.indexOf('data-testid="sidebar-task-list-region"');
    expect(newTaskIndex).toBeGreaterThan(-1);
    expect(listRegionIndex).toBeGreaterThan(newTaskIndex);
    // D37：手机 /remote 不承载 Automations；合并 main 后不能恢复桌面入口。
    expect(html).not.toContain("workspace.openScheduledSettings");
    // 插件市场与资料库入口在远控壳里保持渲染（行为与桌面一致），
    // 是否可用由主视图路由决定，不再由侧栏区分形态。
    expect(html).toContain("workspace.openPluginsSettings");
    expect(html).toContain("library.title");
    // 搜索入口是命令面板：远控侧栏顶部同样渲染，文案与快捷键都来自 commandCenter.*。
    expect(html).toContain("commandCenter.open");
  }, 15_000);

  it.skip("opens the workspace plugin marketplace from the home shortcut", async () => {
    const onOpenPluginStore = vi.fn();

    render(await createSidebarElement({ onOpenPluginStore }));
    fireEvent.click(screen.getByRole("button", { name: "workspace.openPluginsSettings" }));

    expect(onOpenPluginStore).toHaveBeenCalledTimes(1);
    expect(setPendingSettingsSectionMock).not.toHaveBeenCalled();
    expect(tabStoreState.openSettingsTab).not.toHaveBeenCalled();
  });

  it.skip("归档视图打开后将关闭按钮的 tooltip label 切换为 Close", async () => {

    render(await createSidebarElement());
    const archiveButton = screen.getByRole("button", {
      name: "workspaceSidebar.toggleArchivedTasks",
    });

    fireEvent.click(archiveButton);

    expect(screen.getByRole("button", { name: "common.close" })).toBe(archiveButton);
  });

  it.skip("places plugins immediately after automations on the desktop home sidebar", async () => {

    render(await createSidebarElement({ webRemoteControlWorkspaceSwitcher: undefined }));
    const automationsButton = screen.getByRole("button", {
      name: "workspace.openScheduledSettings",
    });
    const pluginsButton = screen.getByRole("button", {
      name: "workspace.openPluginsSettings",
    });

    expect(pluginsButton.querySelector("svg")?.classList.contains("lucide-blocks")).toBe(true);
    expect(
      automationsButton.compareDocumentPosition(pluginsButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("does not keep the removed task toolbar search state", () => {
    const sidebarSource = readFileSync(
      resolve(process.cwd(), "packages/ui/src/WorkspaceSidebar.tsx"),
      "utf8",
    );

    expect(sidebarSource).not.toContain("webRemoteTaskSearchOpen");
    expect(sidebarSource).not.toContain("webRemoteTaskSearchQuery");
  });
});
