import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function readSource(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("side pane toggle empty state", () => {
  it("keeps the header toggle free of implicit tab creation fallbacks", () => {
    const source = readSource("packages/ui/src/App.tsx");
    const start = source.indexOf("const handleToggleSidePane = useCallback");
    const end = source.indexOf("const runVisibleWorkspaceCommand", start);
    const toggleSource = source.slice(start, end);

    expect(toggleSource).toContain("handleToggleSidePaneCollapse();");
    expect(toggleSource).not.toContain("handleToggleBrowser(");
    expect(toggleSource).not.toContain("handleToggleGit(");
    expect(toggleSource).not.toContain("handleOpenGit(");
  });

  it("renders an Open tab launcher aligned with upstream (one files entry)", () => {
    const source = readSource("packages/ui/src/app-shell/AnimatedSidePanePanel.tsx");
    const launcherSource = readSource("packages/ui/src/new-tab-launcher/NewTabLauncher.tsx");
    const rowSource = readSource("packages/ui/src/app-shell/SidePaneLauncherRow.tsx");

    expect(source).toContain('id: "files"');
    expect(source).toContain('id: "terminal"');
    expect(source).toContain('id: "browser"');
    expect(source).toContain('id: "review"');
    expect(source).toContain('id: "selection-side-conversation"');
    expect(source).toContain('data-side-pane-add-item="selection-side-conversation"');
    // 工具行由起始页模块渲染，壳层只注入入口清单。
    expect(source).toContain("<NewTabLauncher");
    expect(launcherSource).toContain("<SidePaneLauncherRow");
    expect(source).toContain('id: "fileManager.title"');
    expect(source).toContain('id: "fileManager.empty"');
    expect(source).toContain('id: "sidePane.openTab"');
    // 文件是**一个**入口，不按 pdf/docx/xlsx/pptx 拆成多项。
    expect(source).not.toContain('id: "files.pdf"');
    expect(source).not.toContain('id: "files.docx"');
    expect(source).not.toContain('id: "files.xlsx"');
    expect(source).not.toContain('id: "files.pptx"');
    expect(source).toContain("hasRenderedSidePane ? (");
    // 完整视图下面板 tab 栏仍在（对话 tab 固定在第一位），空标签集合改由内容区覆盖层承接启动页。
    expect(source).toContain("visibleTabs.length === 0 && !fullView ? openTabLauncher : null");
    // 新标签页是真实 tab：内容区按类型渲染同一个启动页（不带面板标题栏）。
    expect(source).toContain('tab.type === "new-tab" ?');
    // 截图 surface prepare 期间，即使当前对话没有可见 tab，也要保留后台 browser-use
    // 的实际布局，不能回退为 display:none。
    // 断言跨行无关：prettier 会把长布尔表达式拆行，事实仍是「截图筹备期保留挂载」。
    expect(source).toMatch(
      /visibleTabs\.length === 0 &&\s*!screenshotSurfaceRequest &&\s*!fullView &&\s*"hidden"/,
    );
    expect(source).toContain("保留 TabsContent 挂载");
    expect(source).toContain("openTabLauncher");
    expect(source).toContain("side-pane-open-tab-shell");
    expect(source).toContain("@container/launcher");
    expect(rowSource).toContain("data-side-pane-open-tab-item={itemId}");
    expect(rowSource).toContain("size-6 text-foreground-subtle");
    expect(rowSource).toContain("buttonVariants");
  });

  it("新建起始页标签：展开即补标签，内容打开后就地替换启动页", () => {
    const source = readSource("packages/ui/src/hooks/useAppPanels.ts");

    // 展开空面板必须有真实标签，否则用户看不到搜索框所在的起始页。
    expect(source).toContain("ensureSidePaneTab(current, currentSidePaneScope())");
    expect(source).toContain("commitOpenedSidePaneState(activateNewTabSidePane)");

    // 从起始页打开的工具接管启动页的位置；多个起始页并存时只替换被点击的那个。
    const openerStart = source.indexOf("const commitOpenedSidePaneState = useCallback");
    const openerEnd = source.indexOf("const hasVisibleSidePaneTabs", openerStart);
    const openerSource = source.slice(openerStart, openerEnd);
    expect(openerSource).toContain('launcher?.type !== "new-tab"');
    expect(openerSource).toContain('opened.type === "new-tab"');

    // 起始页是入口不是内容，关闭后不进「最近关闭」列表。
    expect(source).toContain('tab.type !== "new-tab"');
  });

  it("collapses the side pane after closing the final tab", () => {
    const source = readSource("packages/ui/src/hooks/useAppPanels.ts");
    const syncStart = source.indexOf("const syncSidePaneCollapsedWithTabs = useCallback");
    const syncEnd = source.indexOf("const handleOpenCodeViewer", syncStart);
    const syncSource = source.slice(syncStart, syncEnd);

    expect(syncStart).toBeGreaterThanOrEqual(0);
    expect(syncSource).not.toContain("setIsSidePaneCollapsed(false);");
    expect(syncSource).toContain("setIsSidePaneCollapsed(true);");

    const closeTabStart = source.indexOf("const handleCloseSidePaneTab = useCallback");
    const closeOtherTabStart = source.indexOf(
      "const handleCloseOtherSidePaneTabs = useCallback",
      closeTabStart,
    );
    const closeTabSource = source.slice(closeTabStart, closeOtherTabStart);

    expect(closeTabSource).toContain("const next = commitSidePaneState((current) =>");
    expect(closeTabSource).toContain("closeSidePaneTabForParent(");
    expect(closeTabSource).toContain("syncSidePaneCollapsedWithTabs(next);");

    const closeAllStart = source.indexOf("const handleCloseAllSidePaneTabs = useCallback");
    const reopenStart = source.indexOf("const handleReopenClosedSidePaneTab = useCallback");
    const closeAllSource = source.slice(closeAllStart, reopenStart);

    expect(closeAllSource).toContain("const next = closeVisibleSidePaneTabs(");
    expect(closeAllSource).toContain("syncSidePaneCollapsedWithTabs(next);");
  });

  it("截图准备不参与侧栏展开，surface 改由固定的后台承载层提供尺寸", () => {
    const source = readSource("packages/ui/src/app-shell/WorkspaceShellLayout.tsx");
    const sidePanePanelStart = source.indexOf(
      "} = useAnimatedResizablePanel({",
      source.indexOf("sidePanePanelRef"),
    );
    const sidePanePanelEnd = source.indexOf("const mobileSidePanePanelRef", sidePanePanelStart);
    const panelSource = source.slice(sidePanePanelStart, sidePanePanelEnd);

    expect(panelSource).toContain('open: workspaceMainView === "chat" && isSidePaneOpen');
    expect(panelSource).not.toContain("Boolean(screenshotSurfaceRequest)");

    const browserSource = readSource("packages/ui/src/browser-use/BrowserUseSidePaneContent.tsx");
    expect(browserSource).toContain('position: "fixed"');
    expect(browserSource).toContain("left: 0");
    expect(browserSource).toContain("viewport.height + 48");
  });

  it("switching conversation scope applies the resolved active tab and collapsed state together", () => {
    const source = readSource("packages/ui/src/hooks/useAppPanels.ts");
    const start = source.indexOf("const scopeKey =");
    const end = source.indexOf("const handleOpenCodeViewer", start);
    const scopeSyncSource = source.slice(start, end);

    expect(start).toBeGreaterThanOrEqual(0);
    expect(scopeSyncSource).toContain("resolveSidePaneScopeState(");
    expect(scopeSyncSource).toContain("setIsSidePaneCollapsed(resolved.isSidePaneCollapsed);");
    expect(scopeSyncSource).toContain("return resolved.sidePaneState;");
  });

  it("BrowserViewReady 只在 origin session 仍 active 时展开并激活", () => {
    const source = readSource("packages/ui/src/hooks/useAppPanels.ts");
    const start = source.indexOf("const handleBrowserViewReady = useCallback");
    const end = source.indexOf("useEffect(() =>", start);
    const handlerSource = source.slice(start, end);

    expect(start).toBeGreaterThanOrEqual(0);
    expect(handlerSource).toContain("revealSidePaneForCurrentOwner();");
    expect(handlerSource).toContain("applyBrowserUseSidePaneEvent(");
    expect(handlerSource).toContain("ownerTaskId: sidePaneOwnerIdRef.current");
    expect(handlerSource).toContain("if (result.shouldReveal)");
    expect(handlerSource).toContain('result.shouldReveal ? "展开并激活" : "后台挂载"');
  });
});
