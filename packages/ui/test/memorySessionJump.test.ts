import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeMemoryWorkspaceSlug,
  resolveMemorySessionJump,
  resolveMemoryWorkspaceIdForName,
} from "../src/settings/memorySessionJump.js";

/**
 * 「跳回原会话」的决策（PRD-Luan-Work.md FR-18.M4：`originSessionId` 可点击跳回原会话）。
 *
 * 这里钉住的是**不许跳的那些情况**：会话 id 缺失、条目属于别的工作区、当前工作区无法确认。
 * 错了不会报错，只会把用户送到一个内容不对的会话里——比不跳更难发现，所以规则必须先判死。
 */

test("三态之一：同工作区且有会话 id → 给出可跳的 taskId", () => {
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: "luan-work-0123456789abcdef",
      fileWorkspaceId: "luan-work-0123456789abcdef",
      originSessionId: "session-1",
    }),
    { kind: "jump", taskId: "session-1" },
  );
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: "w",
      fileWorkspaceId: "w",
      originSessionId: "  session-1  ",
    }),
    { kind: "jump", taskId: "session-1" },
    "首尾空白不该被带进 store 的 taskId",
  );
});

test("三态之二：条目属于别的工作区 → 提示而不是硬跳", () => {
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: "here-0123456789abcdef",
      fileWorkspaceId: "there-0123456789abcdef",
      originSessionId: "session-1",
    }),
    { kind: "other-workspace" },
  );
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: null,
      fileWorkspaceId: "there-0123456789abcdef",
      originSessionId: "session-1",
    }),
    { kind: "other-workspace" },
    "反查不出当前工作区时也按不可跳处理：拿不准就不动",
  );
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: "here",
      fileWorkspaceId: undefined,
      originSessionId: "session-1",
    }),
    { kind: "other-workspace" },
  );
});

test("三态之三：没有来源会话 id → 没有可跳的目标", () => {
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: "w",
      fileWorkspaceId: "w",
      originSessionId: "   ",
    }),
    { kind: "missing" },
  );
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: "w",
      fileWorkspaceId: "w",
      originSessionId: undefined,
    }),
    { kind: "missing" },
  );
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: "w",
      fileWorkspaceId: "w",
      originSessionId: null,
    }),
    { kind: "missing" },
    "会话 id 缺失优先于工作区判断：连目标都没有，谈跳哪里没有意义",
  );
});

test("工作区前缀折算与 CLI 侧同一套规则", () => {
  assert.equal(normalizeMemoryWorkspaceSlug("Luan-Work"), "luan-work");
  assert.equal(normalizeMemoryWorkspaceSlug("  /d/projects/luan-work/  "), "d-projects-luan-work");
  assert.equal(normalizeMemoryWorkspaceSlug("我的项目"), "", "没有 ASCII 字母数字就没有前缀");
  assert.equal(normalizeMemoryWorkspaceSlug("!!!"), "");
});

test("当前工作区按可读前缀反查记忆工作区 id", () => {
  const workspaces = [
    { id: "luan-work-0123456789abcdef", label: "luan-work" },
    { id: "other-0123456789abcdef", label: "other" },
  ];

  assert.equal(
    resolveMemoryWorkspaceIdForName({ workspaceName: "luan-work", workspaces }),
    "luan-work-0123456789abcdef",
  );
  assert.equal(
    resolveMemoryWorkspaceIdForName({ workspaceName: "没有这个项目", workspaces }),
    null,
    "反查不到就是不知道，不能拿列表里第一条来凑",
  );
  assert.equal(resolveMemoryWorkspaceIdForName({ workspaceName: "!!!", workspaces }), null);
  assert.equal(resolveMemoryWorkspaceIdForName({ workspaceName: null, workspaces }), null);
});

test("纯中文目录名反查不出结论：宁可不跳，也不能把两个中文项目当成同一个", () => {
  // CLI 会把折算为空的名字写成 `project-<hash>`，所以目录里可能出现 label 为 `project` 的条目；
  // 这里**故意不套用那个兜底**：中文名全都会折算成空，套上就等于让两个不同项目互相命中。
  const workspaces = [{ id: "project-0123456789abcdef", label: "project" }];

  assert.equal(resolveMemoryWorkspaceIdForName({ workspaceName: "我的项目", workspaces }), null);
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: resolveMemoryWorkspaceIdForName({
        workspaceName: "我的项目",
        workspaces,
      }),
      fileWorkspaceId: "project-0123456789abcdef",
      originSessionId: "session-1",
    }),
    { kind: "other-workspace" },
    "拿不到结论时如实提示「无法确认」，而不是硬跳",
  );
});

test("同名项目（不同目录、不同哈希）反查不唯一 → null，宁可不跳也不跳错", () => {
  const workspaces = [
    { id: "app-aaaaaaaaaaaaaaaa", label: "app" },
    { id: "app-bbbbbbbbbbbbbbbb", label: "app" },
  ];

  assert.equal(resolveMemoryWorkspaceIdForName({ workspaceName: "app", workspaces }), null);
  assert.deepEqual(
    resolveMemorySessionJump({
      currentWorkspaceId: resolveMemoryWorkspaceIdForName({ workspaceName: "app", workspaces }),
      fileWorkspaceId: "app-aaaaaaaaaaaaaaaa",
      originSessionId: "session-1",
    }),
    { kind: "other-workspace" },
    "反查不唯一时最终决策必须是不可跳",
  );
});
