import assert from "node:assert/strict";
import test from "node:test";
import { resolveOpenTabLauncherItemIds } from "../src/app-shell/animatedSidePanePanelModel.js";

/**
 * 侧边面板**空态**的「打开标签页」清单。
 *
 * 这是用户在没有标签页时唯一看得见的入口清单，漏掉一项等于该能力"没入口"——
 * 画布（FR-20）此前只挂在标题栏的「+」菜单上，空态里没有，于是"产物已经铺在画布上"
 * 对第一次打开侧边栏的人完全不可见。这里把清单顺序与门槛钉住。
 */

test("默认清单包含画布与审计，且都排在终端之前（内容/翻阅面在工具面之前）", () => {
  const ids = resolveOpenTabLauncherItemIds({
    developerToolsEnabled: false,
    hasReviewTab: false,
  });

  assert.deepEqual(ids, ["review", "canvas", "audit", "terminal", "browser"]);
});

test("画布可按环境关掉（office 模式不提供）", () => {
  const ids = resolveOpenTabLauncherItemIds({
    canOpenCanvas: false,
    developerToolsEnabled: false,
    hasReviewTab: false,
  });

  assert.deepEqual(ids, ["review", "audit", "terminal", "browser"]);
});

test("审计也可按环境关掉，且与画布各自独立", () => {
  const ids = resolveOpenTabLauncherItemIds({
    canOpenAudit: false,
    developerToolsEnabled: false,
    hasReviewTab: false,
  });

  assert.deepEqual(ids, ["review", "canvas", "terminal", "browser"]);
});

test("审计排在画布之后、终端之前：它没有别的入口，漏掉即等于没有", () => {
  const ids = resolveOpenTabLauncherItemIds({
    developerToolsEnabled: false,
    hasReviewTab: false,
  });
  assert.equal(ids.indexOf("audit"), ids.indexOf("canvas") + 1);
  assert.equal(ids.indexOf("audit") < ids.indexOf("terminal"), true);
});

test("已有审查标签时不再重复提供审查入口，其余顺序不受影响", () => {
  const ids = resolveOpenTabLauncherItemIds({
    developerToolsEnabled: true,
    hasReviewTab: true,
  });

  assert.deepEqual(ids, ["canvas", "audit", "terminal", "browser", "developer-tools"]);
});

test("浏览器与开发者工具仍按各自开关出现，侧栏会话最前", () => {
  const ids = resolveOpenTabLauncherItemIds({
    canOpenSelectionSideConversation: true,
    developerToolsEnabled: false,
    hasReviewTab: false,
    supportsEmbeddedBrowser: false,
  });

  assert.deepEqual(ids, ["selection-side-conversation", "review", "canvas", "audit", "terminal"]);
});
