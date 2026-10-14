import type { QuinSessionStateSnapshot } from "@quin/shared";
import { createServiceLogger } from "#src/logger/serviceLogger.js";
import { repairImportedClaudeSessionSnapshot } from "#src/session/claude-native/importedClaudeHistoryRepair.js";
import type { IQuinAgentService } from "#src/agent-runtime/quinAgent.js";
import type {
  QuinSessionReadParams,
  QuinSessionResumeParams,
} from "#src/session-runtime/quinSession.js";

const logger = createServiceLogger("quin-session-service");

export async function repairEmptyImportedClaudeSessionSnapshot(params: {
  agentService: IQuinAgentService;
  snapshot: QuinSessionStateSnapshot;
  target: QuinSessionResumeParams | QuinSessionReadParams;
}): Promise<QuinSessionStateSnapshot> {
  const repaired = await repairImportedClaudeSessionSnapshot({
    snapshot: params.snapshot,
    target: {
      workspacePath: params.target.workspacePath,
      workspaceIdentity: params.target.workspaceIdentity,
      taskId: params.target.sessionId,
      ...("mcpServers" in params.target && params.target.mcpServers
        ? { mcpServers: params.target.mcpServers }
        : {}),
    },
    createSession: (input) => params.agentService.createSession(input),
    onRepair: (history) => {
      logger.warn(
        undefined,
        `[quin-session-service] Claude 导入 session 历史异常，按 ${history.source} 回填 taskId=${params.target.sessionId}`,
      );
    },
  });
  return repaired ?? params.snapshot;
}
