import { ServiceChannels } from "@luan/shared";
import type {
  TraceId,
  LuanAgentMcpServer,
  LuanDeliveryKind,
  LuanMessageWithParts,
  ModelSelection,
  LuanPermissionRequestParams,
  LuanProviderRuntimeHeadersRequestParams,
  LuanUserInputRequestParams,
  LuanUserInputResponse,
  LuanSessionInfo,
  LuanSessionImportHistory,
  LuanSessionEvent,
  LuanSessionMode,
  LuanSessionPersistence,
  LuanSessionStateSnapshot,
  LuanStateUpdatedNotification,
  LuanWorkspacePresentation,
} from "@luan/shared";
import { createServiceDescriptor } from "#src/descriptors.js";
import type { ProviderRuntimeHeadersUiResponse } from "#src/agent-runtime/luanAgent.js";

export interface LuanSessionWorkspaceTarget {
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
}

export type LuanSessionReadWorkspacePresentationParams = LuanSessionWorkspaceTarget;

export interface LuanTaskTarget extends LuanSessionWorkspaceTarget {
  sessionId: string;
}

export interface LuanSessionCreateParams extends LuanSessionWorkspaceTarget {
  /** 仅导入事务使用的预分配 ID；普通新会话继续由 Agent 分配。 */
  sessionId?: string;
  sessionTraceId?: TraceId;
  parentSessionId?: string;
  mode?: LuanSessionMode;
  model?: ModelSelection;
  persistence?: LuanSessionPersistence;
  thoughtLevel?: string;
  mcpServers?: LuanAgentMcpServer[];
  importedHistory?: LuanSessionImportHistory;
}

export interface LuanSessionResumeParams extends LuanTaskTarget {
  model?: ModelSelection;
  thoughtLevel?: string;
  mcpServers?: LuanAgentMcpServer[];
  /**
   * 默认广播 resume 得到的历史快照，并让 shadow 订阅请求初始 snapshot。
   * 续聊发送前的 runtime 预恢复会关闭它，避免旧终态快照覆盖本地已开始的新输入运行态。
   */
  broadcastSnapshot?: boolean;
}

export interface LuanSessionListParams extends LuanSessionWorkspaceTarget {
  includeArchived?: boolean;
  limit?: number;
}

export interface LuanSessionReadParams extends LuanTaskTarget {
  deliveryKind?: LuanDeliveryKind;
  messageLimit?: number;
  afterSeq?: number;
}

export interface LuanSessionMessagesParams extends LuanTaskTarget {
  afterMessageId?: string;
  limit?: number;
}

export interface LuanSessionEventsParams extends LuanTaskTarget {
  afterSeq?: number;
  limit?: number;
}

export interface LuanSessionSetModelParams extends LuanTaskTarget {
  model: ModelSelection;
  expectedRevision?: number;
  persistAsWorkspaceLastUsed?: boolean;
}

export interface LuanSessionSetThoughtLevelParams extends LuanTaskTarget {
  thoughtLevel?: string;
  expectedRevision?: number;
  persistAsWorkspaceLastUsed?: boolean;
}

export interface LuanSessionSetModeParams extends LuanTaskTarget {
  mode: LuanSessionMode;
  expectedRevision?: number;
}

export interface LuanSessionRespondProviderRuntimeHeadersParams extends LuanTaskTarget {
  requestId: string;
  response: ProviderRuntimeHeadersUiResponse;
}

export interface LuanSessionSubscribeParams extends LuanTaskTarget {
  deliveryKind: LuanDeliveryKind;
  afterSeq?: number;
  includeSnapshot?: boolean;
  eventCoalescing?: {
    mode: "background-summary";
    intervalMs?: number;
  };
}

export type LuanSessionServiceEvent =
  | { type: "session.event"; event: LuanSessionEvent }
  | { type: "state.updated"; notification: LuanStateUpdatedNotification }
  | { type: "permission.request"; request: LuanPermissionRequestParams }
  | { type: "userInput.request"; request: LuanUserInputRequestParams }
  | {
      type: "userInput.response";
      requestId: string;
      response: LuanUserInputResponse;
    }
  | { type: "providerRuntimeHeaders.request"; request: LuanProviderRuntimeHeadersRequestParams }
  | { type: "snapshot"; snapshot: LuanSessionStateSnapshot };

export interface LuanSessionInitializeResult {
  available: boolean;
  workspaceKey: string;
  protocolName?: string;
  protocolVersion?: number;
  transportKind?: "stdio" | "websocket";
  reason?: string;
  reasonCode?: "provider_not_ready";
}

export interface LuanSessionWorkspaceRuntimeIdentity {
  generation: number;
  identity: string;
  processId?: number;
  workspaceKey: string;
}

export interface ILuanSessionService {
  initializeWorkspace(params: LuanSessionWorkspaceTarget): Promise<LuanSessionInitializeResult>;
  getWorkspaceRuntimeIdentity(
    params: LuanSessionWorkspaceTarget,
  ): Promise<LuanSessionWorkspaceRuntimeIdentity>;
  readWorkspacePresentation(
    params: LuanSessionReadWorkspacePresentationParams,
  ): Promise<LuanWorkspacePresentation>;
  createSession(params: LuanSessionCreateParams): Promise<LuanSessionStateSnapshot>;
  resumeSession(params: LuanSessionResumeParams): Promise<LuanSessionStateSnapshot>;
  listSessions(params: LuanSessionListParams): Promise<LuanSessionInfo[]>;
  readSession(params: LuanSessionReadParams): Promise<LuanSessionStateSnapshot>;
  readSessionMessages(params: LuanSessionMessagesParams): Promise<LuanMessageWithParts[]>;
  readSessionEvents(params: LuanSessionEventsParams): Promise<LuanSessionEvent[]>;
  promoteDeferredDraftSession(params: LuanTaskTarget): Promise<void>;
  closeSession(params: LuanTaskTarget): Promise<void>;
  closeDeferredDraftSession(params: LuanTaskTarget): Promise<boolean>;
  setModel(params: LuanSessionSetModelParams): Promise<LuanSessionStateSnapshot>;
  setThoughtLevel(params: LuanSessionSetThoughtLevelParams): Promise<LuanSessionStateSnapshot>;
  setMode(params: LuanSessionSetModeParams): Promise<LuanSessionStateSnapshot>;
  respondProviderRuntimeHeaders(
    params: LuanSessionRespondProviderRuntimeHeadersParams,
  ): Promise<void>;
  // M5 删波次 2：onDynamicSessionEvent（旧 session/subscribe 词表的 renderer 订阅面）
  // 已删除——v4 UI 走 agentService 的 conversation/sessions-index 帧通道，
  // 该方法在 renderer 侧已无任何调用者（grep packages/ui packages/desktop 为零）。
}

export const ILuanSessionService = createServiceDescriptor<ILuanSessionService>(
  ServiceChannels.LuanSession,
);
