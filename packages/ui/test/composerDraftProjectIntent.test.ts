import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  readComposerWorkspaceScope,
  resolveComposerScope,
  rememberComposerWorkspaceScope,
} from "@/v4/composer/composerDraftStore.js";
import {
  resolveComposerDraftProjectIntent,
  restoreComposerDraftProjectIntent,
} from "@/root/composerDraftIntent.js";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";

const NAMESPACE = "mobile:device-a";
// 与生产同形：remote:ssh:<host>:<port>:<username>:<posixPath>
const identity = "remote:ssh:server-a:22:me:/srv/app";
const workspace = identity;
const projectId = "project-alpha";
const otherProjectId = "project-beta";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => void values.set(key, value),
  removeItem: (key: string) => void values.delete(key),
};
const scopeKeys = () =>
  [...values.keys()].filter((key) => key.startsWith("quin-composer-workspace-scope:v1:"));

/** 模拟 Electron 重启 / 手机重建 Root：renderer 内存全部丢失，只剩 localStorage。 */
const simulateReload = () => {
  useQuinSessionStore.setState({ workspaces: {} });
};

const draftProjectIdOf = () =>
  useQuinSessionStore.getState().getWorkspaceState(workspace, identity).draftProjectId;

describe("草稿归属作用域持久化与冷恢复", () => {
  beforeEach(() => {
    values.clear();
    simulateReload();
    vi.stubGlobal("window", { localStorage: storage });
  });
  afterEach(() => {
    simulateReload();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("TD-PD01 写入归属后重载，冷恢复仍拿到 draftProjectId", () => {
    // 1) 项目行新建任务：显式交付归属，同时落盘导航作用域。
    const intent = resolveComposerDraftProjectIntent(workspace, identity, projectId, NAMESPACE);
    expect(intent).toBe(projectId);
    useQuinSessionStore
      .getState()
      .startDraft(workspace, undefined, identity, { projectId: intent });
    expect(draftProjectIdOf()).toBe(projectId);
    expect(scopeKeys()).toHaveLength(1);

    // 2) 重载：store 内存清空，只剩持久化记录。
    simulateReload();
    expect(draftProjectIdOf()).toBeUndefined();

    // 3) 冷恢复：与 Root 启动同一条读取路径回填归属。
    expect(
      restoreComposerDraftProjectIntent({
        workspacePath: workspace,
        workspaceIdentity: identity,
        clientNamespace: NAMESPACE,
      }),
    ).toEqual({ projectId });
    expect(draftProjectIdOf()).toBe(projectId);
  });

  it("TD-PD02 缺省不覆盖：显式归属继续生效，没有记录时不改写 store", () => {
    useQuinSessionStore.getState().startDraft(workspace, undefined, identity, {
      projectId: projectId,
    });
    // 没有作用域记录时返回 undefined，交由 startDraft 沿用当前归属。
    expect(
      resolveComposerDraftProjectIntent(workspace, identity, undefined, NAMESPACE),
    ).toBeUndefined();
    expect(
      restoreComposerDraftProjectIntent({
        workspacePath: workspace,
        workspaceIdentity: identity,
        clientNamespace: NAMESPACE,
      }),
    ).toBeNull();
    expect(draftProjectIdOf()).toBe(projectId);

    // 显式未归类（null）也要被记住，冷恢复读回来仍是 null（不预热、不发送）。
    expect(resolveComposerDraftProjectIntent(workspace, identity, null, NAMESPACE)).toBeNull();
    simulateReload();
    expect(
      restoreComposerDraftProjectIntent({
        workspacePath: workspace,
        workspaceIdentity: identity,
        clientNamespace: NAMESPACE,
      }),
    ).toEqual({ projectId: null });
    expect(draftProjectIdOf()).toBeNull();
  });

  it("TD-PD03 冷恢复不覆盖已有会话或已交付归属", () => {
    rememberComposerWorkspaceScope(
      workspace,
      identity,
      resolveComposerScope(otherProjectId, identity, NAMESPACE),
    );
    useQuinSessionStore.getState().setActiveTaskId(workspace, "task-1", identity);
    expect(
      restoreComposerDraftProjectIntent({
        workspacePath: workspace,
        workspaceIdentity: identity,
        clientNamespace: NAMESPACE,
      }),
    ).toBeNull();
    expect(useQuinSessionStore.getState().getWorkspaceState(workspace, identity).activeTaskId).toBe(
      "task-1",
    );
    expect(draftProjectIdOf()).toBeUndefined();

    // 归属已在本进程交付过时同样不重放，避免把新选择打回旧记录。
    useQuinSessionStore.getState().startDraft(workspace, undefined, identity, {
      projectId,
    });
    expect(
      restoreComposerDraftProjectIntent({
        workspacePath: workspace,
        workspaceIdentity: identity,
        clientNamespace: NAMESPACE,
      }),
    ).toBeNull();
    expect(draftProjectIdOf()).toBe(projectId);
  });

  it("TD-PD04 作用域按客户端命名空间与 Host 身份隔离", () => {
    rememberComposerWorkspaceScope(
      workspace,
      identity,
      resolveComposerScope(projectId, identity, NAMESPACE),
    );
    expect(readComposerWorkspaceScope(workspace, identity, "mobile:device-b")).toBeUndefined();
    expect(readComposerWorkspaceScope(workspace, identity, NAMESPACE)).toEqual({
      clientNamespace: NAMESPACE,
      hostId: "remote:ssh:server-a:22:me",
      projectId,
    });
    // 同路径另一台 Host：键不同，不能共享归属。
    const otherHostIdentity = "remote:ssh:server-b:22:me:/srv/app";
    expect(readComposerWorkspaceScope(otherHostIdentity, otherHostIdentity, NAMESPACE)).toBe(
      undefined,
    );
  });
});
