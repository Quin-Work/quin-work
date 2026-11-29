// 标准调用示例：用内存版端口展示「预览 → 执行」的语义（执行后才删，blocked 时什么都不写）。
import { executeSessionDeletionWith, previewSessionDeletionWith } from "./permanent-deletion.js";
import type { SessionDeletionHost } from "./contract.js";

export async function exampleDeletionFlow(
  host: SessionDeletionHost,
  params: { sessionId: string; workspace: { workspacePath: string } },
  revision: string,
  operationId: string,
) {
  const preview = await previewSessionDeletionWith(host, params);
  if (preview.blockedReason) return { status: "blocked" as const, reason: preview.blockedReason };
  return executeSessionDeletionWith(host, { ...params, revision, operationId });
}
