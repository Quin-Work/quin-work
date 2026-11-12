/**
 * 草稿项目归属意图（draftProjectId）的解析与冷恢复。
 *
 * 归属是 Host 侧事实，但 renderer 只把它放在 store 内存里；Electron 重启或手机重建 Root
 * 之后 store 为空，远端草稿就会因为 `draftProjectReady=false` 而不预热、不能发送。
 * 所以归属必须同时写进 workspace 导航作用域（localStorage），冷恢复时再读回来。
 *
 * 语义（与 `startDraft` 保持一致）：显式交付才改写归属，缺省沿用已有记录；
 * 完全没有记录时回 `undefined`，交给 `startDraft` 沿用当前 store 值，避免把归属清空。
 */
import type { VirtualProject } from "@quin/services";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";
import { resolveDraftProjectIdFromProjectTree } from "@/root/draftProjectAttribution.js";
import {
  readComposerWorkspaceScope,
  rememberComposerWorkspaceScope,
  resolveComposerScope,
} from "@/v4/composer/composerDraftStore.js";

export interface ComposerDraftProjectIntent {
  projectId: string | null;
}

/**
 * 解析本次新建草稿应交付的项目归属。
 *
 * - `projectId` 有值（含 null = 显式未归类）：本次意图就是归属事实，立即写入导航作用域。
 * - `projectId` 为 undefined：读取该 workspace 已记住的归属；没有记录时返回 undefined，
 *   由 `startDraft` 沿用当前草稿归属（同项目重入不能丢项目）。
 */
export function resolveComposerDraftProjectIntent(
  workspacePath: string,
  workspaceIdentity: string | undefined,
  projectId: string | null | undefined,
  clientNamespace: string,
): string | null | undefined {
  if (projectId !== undefined) {
    rememberComposerWorkspaceScope(
      workspacePath,
      workspaceIdentity,
      resolveComposerScope(projectId, workspaceIdentity, clientNamespace),
    );
    return projectId;
  }
  return readComposerWorkspaceScope(workspacePath, workspaceIdentity, clientNamespace)?.projectId;
}

/**
 * 冷恢复：把持久化的草稿归属回填到 store。
 *
 * 带门禁：已有 active task 或归属已经交付过的 workspace 不动，避免重启恢复会话时被草稿意图覆盖。
 * 返回恢复的归属；没有记录或已被门禁拦下时返回 null。
 */
export function restoreComposerDraftProjectIntent({
  workspacePath,
  workspaceIdentity,
  clientNamespace,
}: {
  workspacePath: string;
  workspaceIdentity?: string;
  clientNamespace: string;
}): ComposerDraftProjectIntent | null {
  const scope = readComposerWorkspaceScope(
    workspacePath,
    workspaceIdentity,
    clientNamespace,
  );
  if (!scope) {
    return null;
  }
  const store = useQuinSessionStore.getState();
  const current = store.getWorkspaceState(workspacePath, workspaceIdentity);
  if (current.activeTaskId || current.draftProjectId !== undefined) {
    return null;
  }
  store.startDraft(workspacePath, undefined, workspaceIdentity, {
    projectId: scope.projectId,
  });
  return { projectId: scope.projectId };
}

/**
 * 冷恢复兜底：导航作用域没有记录时（换设备、清过存储、旧版本从未写过作用域），
 * 按 Host 项目树反解归属——工作区是某个项目的根就算它的成员，且只认唯一命中。
 *
 * 与 localStorage 路径同一道门禁：已有 active task 或归属已交付过的 workspace 不动。
 * 命中后把归属写回导航作用域，下一次冷恢复就不必再读项目树。
 */
export function restoreComposerDraftProjectIntentFromProjectTree(params: {
  workspacePath: string;
  workspaceIdentity?: string;
  clientNamespace: string;
  tree: { projects: readonly VirtualProject[] } | null | undefined;
}): ComposerDraftProjectIntent | null {
  const { workspacePath, workspaceIdentity, clientNamespace, tree } = params;
  const store = useQuinSessionStore.getState();
  const current = store.getWorkspaceState(workspacePath, workspaceIdentity);
  if (current.activeTaskId || current.draftProjectId !== undefined) {
    return null;
  }
  const projectId = resolveDraftProjectIdFromProjectTree(tree, {
    workspacePath,
    workspaceIdentity,
  });
  if (!projectId) {
    return null;
  }
  store.startDraft(workspacePath, undefined, workspaceIdentity, { projectId });
  rememberComposerWorkspaceScope(
    workspacePath,
    workspaceIdentity,
    resolveComposerScope(projectId, workspaceIdentity, clientNamespace),
  );
  return { projectId };
}
