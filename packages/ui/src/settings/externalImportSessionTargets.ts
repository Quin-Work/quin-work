import type { IServiceAccessor } from "@quin/services";
import type { ExternalImportedSession, ExternalImportedSessionCandidate } from "@quin/shared";

/**
 * 会话记录的**工作区归属决策**。
 *
 * 归属只在 renderer 决定：只有这里知道用户当前开了哪些项目（远端 workspace 不参与——
 * 本地 host 写不进去，混进来只会把会话挂到读不到的地方）。main 只按给定归属解析正文，
 * 落库层只按给定归属建 task，三处不再各猜一次。
 */

/** Windows 路径大小写不敏感：不归一化会把同一个目录当成两个工作区。 */
export function normalizeWorkspacePath(path: string): string {
  const normalized = path.replace(/\\/g, "/").replace(/\/+$/u, "");
  return /^[a-z]:/iu.test(normalized) ? normalized.toLowerCase() : normalized;
}

export function workspaceLeafLabel(path: string): string {
  return path.replace(/\\/g, "/").split("/").filter(Boolean).pop() ?? path;
}

/**
 * 来源端记录的原路径命中 Quin 已有工作区时返回那个工作区（用索引里的规范路径，不用来源的原串）。
 * 命中与否**只认这一处判定**：UI 的计数与落库的归属都从这里出，两处口径不能各说各话。
 */
function matchedWorkspacePath(
  candidate: ExternalImportedSessionCandidate,
  workspaceIndex: ReadonlyMap<string, string>,
): string | undefined {
  if (!candidate.workspacePath) {
    return undefined;
  }
  return workspaceIndex.get(normalizeWorkspacePath(candidate.workspacePath));
}

/**
 * 扫描结果按**可归入原项目**折算。
 *
 * 来源端记了工作目录的会话都能归到对应项目：已有项目用索引里的规范路径，
 * 还没登记的项目在导入时按原目录幂等创建（见 ensureSessionWorkspaceProjects）。
 * 只有来源根本没记工作目录的会话才需要用户指定目标项目。
 */
export function summarizeSessions(
  candidates: readonly ExternalImportedSessionCandidate[],
): {
  total: number;
  matched: number;
} {
  // 只有真的解析出可见消息的会话才算可导入；空壳会话不该出现在计数里。
  const importable = candidates.filter((candidate) => candidate.messageCount > 0);
  const matched = importable.filter((candidate) => hasSourceWorkspacePath(candidate)).length;
  return { total: importable.length, matched };
}

/** 来源端是否记录了可用工作目录（决定导入时能否归入原目录对应的项目）。 */
export function hasSourceWorkspacePath(candidate: ExternalImportedSessionCandidate): boolean {
  return typeof candidate.workspacePath === "string" && candidate.workspacePath.trim().length > 0;
}

/** 项目服务最小结构：只声明会话导入需要的幂等登记入口（支持复用登记与按 id 改名）。 */
export interface ExternalImportSessionProjectRegistrar {
  saveProject(input: {
    roots?: string[];
    reuseExistingRoot?: boolean;
    id?: string;
    name?: string;
  }): Promise<unknown>;
}

/** 从 saveProject 返回值里读主 root 的规范路径与项目身份。 */
function readProjectSnapshot(project: unknown): {
  id?: string;
  name?: string;
  canonicalRoot?: string;
} {
  if (typeof project !== "object" || project === null) return {};
  const record = project as { id?: unknown; name?: unknown; roots?: unknown };
  const roots = record.roots;
  const first = Array.isArray(roots) && roots.length > 0 ? roots[0] : undefined;
  const rootPath =
    typeof first === "object" && first !== null
      ? (first as { rootPath?: unknown }).rootPath
      : undefined;
  return {
    ...(typeof record.id === "string" && record.id.trim() ? { id: record.id } : {}),
    ...(typeof record.name === "string" && record.name.trim() ? { name: record.name } : {}),
    ...(typeof rootPath === "string" && rootPath.trim() ? { canonicalRoot: rootPath } : {}),
  };
}

/**
 * 导入前把来源会话记录的工作目录登记为 Quin 项目（幂等）。
 *
 * - 每个来源工作目录都调用 `saveProject({ roots: [path], reuseExistingRoot: true })`：
 *   项目已存在则复用，不存在则登记；即使索引里已有该路径也要登记——它可能只是
 *   已打开的 workspace tab 而不是已保存项目，不补登记会话落库后就没有 project_id；
 * - 登记后会话按唯一 root 自动归入对应项目；
 * - 目录已不存在等失败不阻断导入：该会话保持未匹配，由调用方回落到目标工作区。
 *
 * 返回扩展后的新 Map，不修改入参。
 */
export async function ensureSessionWorkspaceProjects(params: {
  candidates: readonly ExternalImportedSessionCandidate[];
  workspaceIndex: ReadonlyMap<string, string>;
  projectService: ExternalImportSessionProjectRegistrar | null | undefined;
}): Promise<Map<string, string>> {
  const index = new Map(params.workspaceIndex);
  const projectService = params.projectService;
  if (!projectService) return index;
  const attempted = new Set<string>();
  const preferredNameByKey = new Map<string, string>();
  for (const candidate of params.candidates) {
    const preferredName = candidate.workspaceName?.trim();
    const workspacePath = candidate.workspacePath?.trim();
    if (!workspacePath) continue;
    const key = normalizeWorkspacePath(workspacePath);
    if (preferredName && !preferredNameByKey.has(key)) {
      preferredNameByKey.set(key, preferredName);
    }
    if (attempted.has(key)) continue;
    attempted.add(key);
    try {
      // 即使索引里已有该路径（可能只是已打开的 workspace tab，而非已保存项目），
      // 也要幂等登记：否则会话导入后没有 project_id，项目树里看不到。
      const project = await projectService.saveProject({
        roots: [workspacePath],
        reuseExistingRoot: true,
      });
      const snapshot = readProjectSnapshot(project);
      const projectName = preferredNameByKey.get(key);
      if (projectName && snapshot.id && snapshot.name !== projectName) {
        // 来源端项目有明确显示名（如 Global）：登记后按项目 id 改名，失败不影响归属。
        try {
          await projectService.saveProject({ id: snapshot.id, name: projectName });
        } catch {
          // 改名失败保持目录名派生名
        }
      }
      const canonical = snapshot.canonicalRoot ?? workspacePath;
      index.set(key, canonical);
      index.set(normalizeWorkspacePath(canonical), canonical);
    } catch {
      // 目录已不存在或项目服务拒绝：保持未匹配，不阻断其它会话。
    }
  }
  return index;
}

/**
 * 为一批会话解析最终工作区：先登记来源工作目录对应的项目，再逐条决定归属。
 * 返回 main 解析正文用的 `sessionTargets` 列表。
 */
export async function resolveSessionImportTargets(params: {
  candidates: readonly ExternalImportedSessionCandidate[];
  workspaceIndex: ReadonlyMap<string, string>;
  unmatchedTarget: string;
  projectService: ExternalImportSessionProjectRegistrar | null | undefined;
}): Promise<Array<{ sessionId: string; workspacePath: string }>> {
  const index = await ensureSessionWorkspaceProjects({
    candidates: params.candidates,
    workspaceIndex: params.workspaceIndex,
    projectService: params.projectService,
  });
  const targets: Array<{ sessionId: string; workspacePath: string }> = [];
  for (const candidate of params.candidates) {
    const target = resolveTargetWorkspacePath({
      candidate,
      workspaceIndex: index,
      unmatchedTarget: params.unmatchedTarget,
    });
    if (target) targets.push({ sessionId: candidate.sessionId, workspacePath: target });
  }
  return targets;
}

/**
 * 一条来源会话的目标工作区：原路径命中 Quin 已有工作区就挂回去，
 * 否则落到用户指定的目标工作区；都没有则返回 null，这条如实跳过。
 */
export function resolveTargetWorkspacePath(params: {
  candidate: ExternalImportedSessionCandidate;
  workspaceIndex: ReadonlyMap<string, string>;
  unmatchedTarget: string;
}): string | null {
  return (
    matchedWorkspacePath(params.candidate, params.workspaceIndex) ?? (params.unmatchedTarget || null)
  );
}

/** 把 main 解析出的会话交给 quinTaskService 落库，并折算成报告计数。 */
export async function persistExternalSessions(params: {
  sessions: ExternalImportedSession[];
  quinTaskService: IServiceAccessor["quinTaskService"] | null | undefined;
  workspacePath: string;
  workspaceIdentity?: string;
}): Promise<{ imported: number; skipped: number; failed: number }> {
  if (params.sessions.length === 0 || !params.quinTaskService) {
    return { imported: 0, skipped: 0, failed: 0 };
  }
  const report = await params.quinTaskService.importExternalSessions({
    sessions: params.sessions,
    workspacePath: params.workspacePath,
    ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
  });
  return {
    imported: report.imported.length,
    skipped: report.skipped.length,
    failed: report.failed.length,
  };
}
