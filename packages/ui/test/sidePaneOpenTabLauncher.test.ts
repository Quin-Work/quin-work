import assert from "node:assert/strict";
import test from "node:test";
import { resolveOpenTabLauncherItemIds } from "../src/app-shell/animatedSidePanePanelModel.js";

/**
 * 侧边面板**空态**的「打开标签页」清单。
 *
 * 这是用户在没有标签页时唯一看得见的入口清单，漏掉一项等于该能力"没入口"。
 * 对齐 ZCode v3.18 后的口径：**文件 → 浏览器 → 终端 → 审查 → 画布**；
 * 文件/浏览器按能力开关出现，画布可按环境（office 模式）关掉。
 *
 * ⚠ 已知缺口：`audit`（安全事件审计）在设计批次里规划过空态入口，但 `canOpenAudit`
 * 与对应入口至今没有实现——侧栏标签类型里有 `audit`，空态清单里没有。补实现时
 * 同时改这里与 `AnimatedSidePanePanel.tsx` 的传入参数。
 */

test("默认清单：文件 → 浏览器 → 终端 → 审查 → 画布", () => {
  const ids = resolveOpenTabLauncherItemIds({
    developerToolsEnabled: false,
    hasReviewTab: false,
  });

  assert.deepEqual(ids, ["files", "browser", "terminal", "review", "canvas"]);
});

test("画布可按环境关掉（office 模式不提供）", () => {
  const ids = resolveOpenTabLauncherItemIds({
    canOpenCanvas: false,
    developerToolsEnabled: false,
    hasReviewTab: false,
  });

  assert.deepEqual(ids, ["files", "browser", "terminal", "review"]);
});

test("文件管理器与内置浏览器各自独立开关", () => {
  assert.deepEqual(
    resolveOpenTabLauncherItemIds({
      canOpenFileManager: false,
      developerToolsEnabled: false,
      hasReviewTab: false,
    }),
    ["browser", "terminal", "review", "canvas"],
  );
  assert.deepEqual(
    resolveOpenTabLauncherItemIds({
      developerToolsEnabled: false,
      hasReviewTab: false,
      supportsEmbeddedBrowser: false,
    }),
    ["files", "terminal", "review", "canvas"],
  );
});

test("已有审查标签时不再重复提供审查入口，其余顺序不受影响", () => {
  const ids = resolveOpenTabLauncherItemIds({
    developerToolsEnabled: true,
    hasReviewTab: true,
  });

  assert.deepEqual(ids, ["files", "browser", "terminal", "canvas", "developer-tools"]);
});

test("选中内容侧对话排在最后，不影响其余入口", () => {
  const ids = resolveOpenTabLauncherItemIds({
    canOpenSelectionSideConversation: true,
    developerToolsEnabled: false,
    hasReviewTab: false,
    supportsEmbeddedBrowser: false,
  });

  assert.deepEqual(ids, [
    "files",
    "terminal",
    "review",
    "canvas",
    "selection-side-conversation",
  ]);
});
