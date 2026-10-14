import type { LuanSessionStateSnapshot } from "@luan/shared";
import { createServiceLogger } from "#src/logger/serviceLogger.js";
import { repairImportedClaudeSessionSnapshot } from "#src/session/claude-native/importedClaudeHistoryRepair.js";
import type { ILuanAgentService } from "#src/agent-runtime/luanAgent.js";
import type {
  LuanSessionReadParams,
  LuanSessionResumeParams,
} from "#src/session-runtime/luanSession.js";

const logger = createServiceLogger("luan-session-service");

export async function repairEmptyImportedClaudeSessionSnapshot(params: {
  agentService: ILuanAgentService;
  snapshot: LuanSessionStateSnapshot;
  target: LuanSessionResumeParams | LuanSessionReadParams;
}): Promise<LuanSessionStateSnapshot> {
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
        `[luan-session-service] Claude 导入 session 历史异常，按 ${history.source} 回填 taskId=${params.target.sessionId}`,
      );
    },
  });
  return repaired ?? params.snapshot;
}
