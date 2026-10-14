import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

/**
 * 记忆面板两处缺口在**接线层**的约束（PRD-Quin-Work.md FR-18.M4）。
 *
 * 纯规则在 `memorySearch.test.ts` / `memorySessionJump.test.ts` 里锁住了；这里补的是
 * 那些测试碰不到的部分：组件有没有真的用上它们、有没有偷偷退回"只按文件名过滤"、
 * 跳转前有没有关掉设置页、复制按钮还在不在。UI 包没有渲染器，只能钉源码契约
 * （先例见 `memoryLifecycleSweep.test.ts`）。
 */

const uiRoot = resolve(import.meta.dirname, "..");

function read(relativePath: string): string {
  return readFileSync(resolve(uiRoot, relativePath), "utf8");
}

test("列表过滤改走内容搜索：不再只按文件名 includes", () => {
  const viewer = read("src/settings/MemorySettingsViewer.tsx");

  assert.equal(
    /file\.name\.toLocaleLowerCase\(\)\.includes/u.test(viewer),
    false,
    "只按文件名过滤的写法必须彻底消失（它正是缺口本身）",
  );
  assert.match(viewer, /useMemoryContentSearch\(/u, "过滤要走按内容搜索的 hook");
  assert.match(viewer, /formatMemoryMatchReason\(/u, "命中理由要渲染出来");
  assert.match(viewer, /TID_SETTINGS_MEMORY_FILE_MATCH/u, "命中理由要能被 E2E 定位");
  assert.match(viewer, /TID_SETTINGS_MEMORY_SEARCH_SKIPPED/u, "未参与搜索的条目数要能被 E2E 定位");
  assert.match(viewer, /settings\.memory\.viewer\.filesEmpty/u, "「没条目」与「没命中」要分开");
});

test("正文读取复用详情页同一条读取能力，不另写读盘逻辑", () => {
  const hook = read("src/settings/useMemoryContentSearch.ts");

  assert.match(hook, /service\.readProjectMemoryFile\(/u, "只能走 IMemoryService 的读取方法");
  assert.equal(/readFileSync|node:fs|window\.quin/u.test(hook), false, "不得绕过服务层自己读文件");
});

test("详情页保留复制入口，跳转只在结论为 jump 时出现", () => {
  const viewer = read("src/settings/MemorySettingsViewer.tsx");
  const detail = read("src/settings/MemoryEntryDetail.tsx");
  const parts = read("src/settings/MemoryEntryDetailParts.tsx");

  assert.match(
    viewer,
    /resolveMemorySessionJump\(/u,
    "能不能跳由纯函数判定（工作区坐标在 viewer 手上）",
  );
  assert.match(viewer, /fileWorkspaceId: selectedWorkspace\.id/u, "判定要带上条目所属的工作区");
  assert.match(detail, /MemoryEntryOriginSessionRow/u, "来源会话行由拆分模块渲染");
  assert.match(
    detail,
    /originSessionJump\.kind === "missing" \? null/u,
    "missing 时整行不渲染：没有目标就没有可点的东西",
  );
  assert.match(parts, /settings\.memory\.editor\.copySessionId/u, "复制按钮只增不减");
  assert.match(parts, /TID_SETTINGS_MEMORY_JUMP_SESSION/u, "跳转按钮带 test-id");
  assert.match(
    parts,
    /decision\.kind === "jump" && onJump/u,
    "拿不到回调或结论不是 jump 时不渲染一个点了没用的按钮",
  );
  assert.match(parts, /TID_SETTINGS_MEMORY_JUMP_BLOCKED/u, "不可跳时要把原因写在行内");
});

test("跳转先选中会话再关设置页，用的是当前工作区的坐标", () => {
  const section = read("src/settings/MemorySettingsSection.tsx");

  assert.match(section, /setActiveTaskId\(activeWorkspacePath, taskId, activeWorkspaceIdentity\)/u);
  assert.match(section, /onCloseSettings\?\.\(\)/u, "关设置页复用设置页注入的入口");
  assert.match(
    section,
    /resolveMemoryWorkspaceIdForName\(/u,
    "当前工作区要按前缀反查，不能假定用户选中的范围就是当前工作区",
  );
  assert.equal(
    /activateTabByPath|useTabStore/u.test(section),
    false,
    "不另造一套导航机制：关闭设置页只能走设置页给的 onCloseSettings",
  );
});
