import type { VirtualProject } from "@quin/services";
import { remoteHostIdFromWorkspaceIdentity } from "@quin/shared";

/** 路径比较口径：统一分隔符、去尾斜杠、大小写不敏感由调用方决定（这里保持大小写）。 */
export function normalizeAttributionPath(path: string): string {
  const normalized = path.replace(/\\/g, "/").replace(/\/+/g, "/");
  const trimmed = normalized.replace(/^\/+|\/+$/g, "");
  return `/${trimmed}`;
}

/**
 * 按 Host 项目事实反解草稿归属（D6 冷恢复兜底）。
 *
 * 归属的权威事实在 Host：项目根（`VirtualProject.roots[].rootPath`）与工作区路径相等即为其成员。
 * 一条工作区可能同时是多个项目的 root（共享目录、历史 fork），**只有唯一命中时才认定**——
 * 猜错的后果比"暂不归属"更糟：草稿会写到别的项目下拉起。
 *
 * hostId 可解析时一并参与匹配（同一路径在本地与远端是两件事）；解析不出就只按路径匹配，
 * 但仍要求唯一命中。
 */
export function resolveDraftProjectIdFromProjectTree(
  tree: { projects: readonly VirtualProject[] } | null | undefined,
  params: { workspacePath: string; workspaceIdentity?: string | null },
): string | null {
  const targetPath = normalizeAttributionPath(params.workspacePath);
  if (!targetPath || targetPath === "/") return null;
  const hostId = params.workspaceIdentity
    ? remoteHostIdFromWorkspaceIdentity(params.workspaceIdentity.trim())
    : null;
  const matched = new Set<string>();
  for (const project of tree?.projects ?? []) {
    if (project.deleted) continue;
    if (hostId && project.hostId !== hostId) continue;
    const ownsWorkspace = project.roots.some(
      (root) => normalizeAttributionPath(root.rootPath) === targetPath,
    );
    if (ownsWorkspace) matched.add(project.id);
  }
  return matched.size === 1 ? (matched.values().next().value ?? null) : null;
}
