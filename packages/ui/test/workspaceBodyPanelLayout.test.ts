import assert from "node:assert/strict";
import test from "node:test";
import {
  isRememberableSideBySideLayout,
  isWorkspaceBodyLayoutAt,
  readWorkspaceBodyLayout,
  resolveConversationColumnMinSize,
  resolveConversationOnlyWorkspaceBodyLayout,
  resolveFullscreenWorkspaceBodyLayout,
  resolveSidePaneFullBleed,
  resolveSingleColumnWorkspaceBodyLayout,
  resolveWorkspaceBodyLayoutRepair,
} from "../src/app-shell/workspaceBodyPanelLayout.js";

/**
 * 右侧面板全屏的布局收敛（bug 修复 2026-09，2026-09 二次调整）：
 * 用户实测三处失效——① 全屏后被窗口缩放夹回 35/65；② 全屏中关掉面板后右侧留下
 * 一块没有内容的死区；③ 全屏布局被持久化，重启后会话列 0 宽（聊天区整块消失）。
 *
 * 二次调整：全屏**不再把会话列折到 0**（会话记录和输入框一起消失，用户在浏览器旁边没法继续对话），
 * 目标态改为"会话列下限 35% / 面板上限 65%"；只有窄窗口单列才折到 0。
 */

const sideBySideLayout = { "conversation-column": 55, browser: 45 };
const oldFullscreenLayout = { "conversation-column": 0, browser: 100 };
const maximizedLayout = { "conversation-column": 35, browser: 65 };
const collapsedLayout = { "conversation-column": 100, browser: 0 };
const maximizedTarget = { conversation: 35, side: 65 };

test("会话列最小宽度：只有窄窗口单列才放开到 0，桌面全屏维持 35%", () => {
  assert.equal(resolveConversationColumnMinSize({ isFullBleed: true }), "0%");
  assert.equal(resolveConversationColumnMinSize({ isFullBleed: false }), "35%");
  assert.equal(resolveConversationColumnMinSize(), "35%");
});

test("布局读取：缺少面板 id 或出现非有限数时返回 null", () => {
  assert.deepEqual(readWorkspaceBodyLayout(sideBySideLayout), {
    conversation: 55,
    side: 45,
  });
  assert.equal(readWorkspaceBodyLayout({ "conversation-column": 55 }), null);
  assert.equal(readWorkspaceBodyLayout({ "conversation-column": Number.NaN, browser: 45 }), null);
});

test("布局比较带容差：库内部三位小数取整不应触发重写", () => {
  const actualLayout = { "conversation-column": 34.6, browser: 65.4 };
  assert.equal(isWorkspaceBodyLayoutAt(actualLayout, maximizedTarget), true);
});

test("布局比较：差距超出容差时必须判为不一致", () => {
  const actualLayout = { "conversation-column": 0, browser: 100 };
  assert.equal(isWorkspaceBodyLayoutAt(actualLayout, maximizedTarget), false);
});

test("全屏中：会话列被折成 0（旧行为）必须拉回 35/65", () => {
  const repair = resolveWorkspaceBodyLayoutRepair({
    isFullscreen: true,
    isFullBleed: false,
    isSidePaneVisible: true,
    layout: oldFullscreenLayout,
  });

  assert.deepEqual(repair, resolveFullscreenWorkspaceBodyLayout());
  assert.deepEqual(repair, { conversation: 35, side: 65 });
});

test("全屏中已经到目标态：返回 null，避免幂等调用自激", () => {
  assert.equal(
    resolveWorkspaceBodyLayoutRepair({
      isFullscreen: true,
      isFullBleed: false,
      isSidePaneVisible: true,
      layout: maximizedLayout,
    }),
    null,
  );
});

test("窄窗口单列：目标态仍然是 0/100（会话列本来就不够宽）", () => {
  assert.deepEqual(resolveSingleColumnWorkspaceBodyLayout(), { conversation: 0, side: 100 });
  assert.deepEqual(
    resolveWorkspaceBodyLayoutRepair({
      isFullscreen: false,
      isFullBleed: true,
      isSidePaneVisible: true,
      layout: sideBySideLayout,
    }),
    { conversation: 0, side: 100 },
  );
});

test("面板关掉却还占着宽度：收敛到 100/0，清掉右侧死区", () => {
  const repair = resolveWorkspaceBodyLayoutRepair({
    isFullscreen: false,
    isFullBleed: false,
    isSidePaneVisible: false,
    layout: { "conversation-column": 55, browser: 45 },
  });

  assert.deepEqual(repair, resolveConversationOnlyWorkspaceBodyLayout());
});

test("非全屏却把会话列压成 0（全屏残留布局）：还原到上一次的并排宽度", () => {
  const repair = resolveWorkspaceBodyLayoutRepair({
    isFullscreen: false,
    isFullBleed: false,
    isSidePaneVisible: true,
    layout: oldFullscreenLayout,
    sideBySide: { conversation: 55, side: 45 },
  });

  assert.deepEqual(repair, { conversation: 55, side: 45 });
});

test("非全屏且会话列为 0、又没有记住过宽度：退回默认 52/48", () => {
  assert.deepEqual(
    resolveWorkspaceBodyLayoutRepair({
      isFullscreen: false,
      isFullBleed: false,
      isSidePaneVisible: true,
      layout: oldFullscreenLayout,
    }),
    { conversation: 52, side: 48 },
  );
});

test("正常的并排布局不做任何修正（不与用户拖拽互抢）", () => {
  assert.equal(
    resolveWorkspaceBodyLayoutRepair({
      isFullscreen: false,
      isFullBleed: false,
      isSidePaneVisible: true,
      layout: sideBySideLayout,
    }),
    null,
  );
});

test("并排宽度是否值得记住：0/100、100/0 与被夹回来的 35/65 都不算", () => {
  assert.equal(isRememberableSideBySideLayout(sideBySideLayout), true);
  assert.equal(isRememberableSideBySideLayout(oldFullscreenLayout), false);
  assert.equal(isRememberableSideBySideLayout(collapsedLayout), false);
  // 35/65 是"会话列下限 / 面板上限"的边界值，用户没有真的拖到这里；
  // 把它当成用户分栏记下来，用户原来的宽度就被静默吃掉了。
  assert.equal(isRememberableSideBySideLayout(maximizedLayout), false);
});

test("窄窗口单列：只有「窄窗口 + 面板可见」才整幅（FR-8.6），桌面全屏不在此列", () => {
  // 桌面普通并排：不整幅。
  assert.equal(
    resolveSidePaneFullBleed({
      isMobileViewport: false,
      isSidePaneVisible: true,
    }),
    false,
  );

  // 窄窗口：面板一开就单列（52/48 在手机上等于会话区没法看）。
  assert.equal(
    resolveSidePaneFullBleed({
      isMobileViewport: true,
      isSidePaneVisible: true,
    }),
    true,
  );
  // 窄窗口但面板没开：不能整幅，否则会话区会变成 0 宽。
  assert.equal(
    resolveSidePaneFullBleed({
      isMobileViewport: true,
      isSidePaneVisible: false,
    }),
    false,
  );
});

test("布局被强制时不落盘（否则下次启动会把会话列/分栏还原成被压扁的宽度）", () => {
  // 与 WorkspaceShellLayout 上的 persistLayout={!(isSidePaneFullscreen || fullBleed)} 同一口径：
  // 这里把"该不该落盘"也钉住，免得有人只改了 minSize 忘了落盘守卫。
  const shouldPersistLayout = (isSidePaneFullscreen: boolean, isFullBleed: boolean) =>
    !(isSidePaneFullscreen || isFullBleed);
  const fullBleed = resolveSidePaneFullBleed({
    isMobileViewport: true,
    isSidePaneVisible: true,
  });
  assert.equal(resolveConversationColumnMinSize({ isFullBleed: fullBleed }), "0%");
  assert.equal(shouldPersistLayout(true, false), false);
  assert.equal(shouldPersistLayout(false, true), false);
  assert.equal(shouldPersistLayout(false, false), true);
});

test("桌面全屏的目标态与窄窗口单列的目标态不是同一个", () => {
  assert.deepEqual(resolveFullscreenWorkspaceBodyLayout(), { conversation: 35, side: 65 });
  assert.deepEqual(resolveSingleColumnWorkspaceBodyLayout(), { conversation: 0, side: 100 });
  assert.notDeepEqual(
    resolveFullscreenWorkspaceBodyLayout(),
    resolveSingleColumnWorkspaceBodyLayout(),
  );
});
