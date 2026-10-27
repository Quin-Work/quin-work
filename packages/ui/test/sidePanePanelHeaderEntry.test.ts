// 右侧面板头部只能有一个「放大」入口。
//
// 历史上同时存在两个：完整视图 toggle（进入/退出完整视图）与全屏按钮（Maximize，旧的全屏）。
// 两者语义重复，用户看到两个放大图标。这里用源码断言钉住结果——面板外层依赖 store/服务，
// 单独渲染成本远高于收益（同类源码断言先例：pinnedTaskFileTreeAction.test.ts）。
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const panelSource = readFileSync(
  new URL("../src/app-shell/AnimatedSidePanePanel.tsx", import.meta.url),
  "utf8",
);

describe("AnimatedSidePanePanel 头部按钮", () => {
  it("只保留完整视图 toggle 作为放大入口", () => {
    expect(panelSource).toContain("<SidePaneFullViewToggleButton");
    // 旧全屏按钮的 DOM 标记、文案与 prop 都必须彻底消失，避免"删了渲染还留着壳"。
    expect(panelSource).not.toContain("data-side-pane-fullscreen");
    expect(panelSource).not.toContain("sidePane.enterFullscreen");
    expect(panelSource).not.toContain("sidePane.exitFullscreen");
    expect(panelSource).not.toContain("fullscreenToggleButton");
    expect(panelSource).not.toContain("onToggleFullscreen");
  });

  it("保留关闭面板按钮", () => {
    expect(panelSource).toContain("<WorkspaceSidePaneToggleButton");
    expect(panelSource).toContain("onToggleSidePane={onCloseSidePane}");
  });
});
