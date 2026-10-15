import type { IServiceAccessor } from "@quin/services";
import type { ExternalImportedSession, ExternalImportedSessionCandidate } from "@quin/shared";

/**
 * 任务记录的**工作区归属决策**。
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

/** 只有真的解析出可见消息的会话才算可导入；空壳会话不该出现在计数里。 */
export function summarizeSessions(candidates: readonly ExternalImportedSessionCandidate[]): {
  total: number;
  matched: number;
} {
  const importable = candidates.filter((candidate) => candidate.messageCount > 0);
  const matched = importable.filter((candidate) => Boolean(candidate.workspacePath)).length;
  return { total: importable.length, matched };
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
  if (params.candidate.workspacePath) {
    const matched = params.workspaceIndex.get(
      normalizeWorkspacePath(params.candidate.workspacePath),
    );
    if (matched) return matched;
  }
  return params.unmatchedTarget || null;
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
