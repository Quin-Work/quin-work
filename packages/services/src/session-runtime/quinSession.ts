import { ServiceChannels } from "@quin/shared";
import type {
  TraceId,
  QuinAgentMcpServer,
  QuinDeliveryKind,
  QuinMessageWithParts,
  ModelSelection,
  QuinPermissionRequestParams,
  QuinProviderRuntimeHeadersRequestParams,
  QuinUserInputRequestParams,
  QuinUserInputResponse,
  QuinSessionInfo,
  QuinSessionImportHistory,
  QuinSessionEvent,
  QuinSessionMode,
  QuinSessionPersistence,
  QuinSessionStateSnapshot,
  QuinStateUpdatedNotification,
  QuinWorkspacePresentation,
} from "@quin/shared";
import { createServiceDescriptor } from "#src/descriptors.js";
import type { ProviderRuntimeHeadersUiResponse } from "#src/agent-runtime/quinAgent.js";

export interface QuinSessionWorkspaceTarget {
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
}

export type QuinSessionReadWorkspacePresentationParams = QuinSessionWorkspaceTarget;

export interface QuinTaskTarget extends QuinSessionWorkspaceTarget {
  sessionId: string;
}

export interface QuinSessionCreateParams extends QuinSessionWorkspaceTarget {
  /** 仅导入事务使用的预分配 ID；普通新会话继续由 Agent 分配。 */
  sessionId?: string;
  sessionTraceId?: TraceId;
  parentSessionId?: string;
  mode?: QuinSessionMode;
  model?: ModelSelection;
  persistence?: QuinSessionPersistence;
  thoughtLevel?: string;
  mcpServers?: QuinAgentMcpServer[];
  importedHistory?: QuinSessionImportHistory;
}

export interface QuinSessionResumeParams extends QuinTaskTarget {
  model?: ModelSelection;
  thoughtLevel?: string;
  mcpServers?: QuinAgentMcpServer[];
  /**
   * 默认广播 resume 得到的历史快照，并让 shadow 订阅请求初始 snapshot。
   * 续聊发送前的 runtime 预恢复会关闭它，避免旧终态快照覆盖本地已开始的新输入运行态。
   */
  broadcastSnapshot?: boolean;
}

export interface QuinSessionListParams extends QuinSessionWorkspaceTarget {
  includeArchived?: boolean;
  limit?: number;
}

export interface QuinSessionReadParams extends QuinTaskTarget {
  deliveryKind?: QuinDeliveryKind;
  messageLimit?: number;
  afterSeq?: number;
}

export interface QuinSessionMessagesParams extends QuinTaskTarget {
  afterMessageId?: string;
  limit?: number;
}

export interface QuinSessionEventsParams extends QuinTaskTarget {
  afterSeq?: number;
  limit?: number;
}

export interface QuinSessionSetModelParams extends QuinTaskTarget {
  model: ModelSelection;
  expectedRevision?: number;
  persistAsWorkspaceLastUsed?: boolean;
}

export interface QuinSessionSetThoughtLevelParams extends QuinTaskTarget {
  thoughtLevel?: string;
  expectedRevision?: number;
  persistAsWorkspaceLastUsed?: boolean;
}

export interface QuinSessionSetModeParams extends QuinTaskTarget {
  mode: QuinSessionMode;
  expectedRevision?: number;
}

export interface QuinSessionRespondProviderRuntimeHeadersParams extends QuinTaskTarget {
  requestId: string;
  response: ProviderRuntimeHeadersUiResponse;
}

export interface QuinSessionSubscribeParams extends QuinTaskTarget {
  deliveryKind: QuinDeliveryKind;
  afterSeq?: number;
  includeSnapshot?: boolean;
  eventCoalescing?: {
    mode: "background-summary";
    intervalMs?: number;
  };
}

export type QuinSessionServiceEvent =
  | { type: "session.event"; event: QuinSessionEvent }
  | { type: "state.updated"; notification: QuinStateUpdatedNotification }
  | { type: "permission.request"; request: QuinPermissionRequestParams }
  | { type: "userInput.request"; request: QuinUserInputRequestParams }
  | {
      type: "userInput.response";
      requestId: string;
      response: QuinUserInputResponse;
    }
  | { type: "providerRuntimeHeaders.request"; request: QuinProviderRuntimeHeadersRequestParams }
  | { type: "snapshot"; snapshot: QuinSessionStateSnapshot };

export interface QuinSessionInitializeResult {
  available: boolean;
  workspaceKey: string;
  protocolName?: string;
  protocolVersion?: number;
  transportKind?: "stdio" | "websocket";
  reason?: string;
  reasonCode?: "provider_not_ready";
}

export interface QuinSessionWorkspaceRuntimeIdentity {
  generation: number;
  identity: string;
  processId?: number;
  workspaceKey: string;
}

export interface IQuinSessionService {
  initializeWorkspace(params: QuinSessionWorkspaceTarget): Promise<QuinSessionInitializeResult>;
  getWorkspaceRuntimeIdentity(
    params: QuinSessionWorkspaceTarget,
  ): Promise<QuinSessionWorkspaceRuntimeIdentity>;
  readWorkspacePresentation(
    params: QuinSessionReadWorkspacePresentationParams,
  ): Promise<QuinWorkspacePresentation>;
  createSession(params: QuinSessionCreateParams): Promise<QuinSessionStateSnapshot>;
  resumeSession(params: QuinSessionResumeParams): Promise<QuinSessionStateSnapshot>;
  listSessions(params: QuinSessionListParams): Promise<QuinSessionInfo[]>;
  readSession(params: QuinSessionReadParams): Promise<QuinSessionStateSnapshot>;
  readSessionMessages(params: QuinSessionMessagesParams): Promise<QuinMessageWithParts[]>;
  readSessionEvents(params: QuinSessionEventsParams): Promise<QuinSessionEvent[]>;
  promoteDeferredDraftSession(params: QuinTaskTarget): Promise<void>;
  closeSession(params: QuinTaskTarget): Promise<void>;
  closeDeferredDraftSession(params: QuinTaskTarget): Promise<boolean>;
  setModel(params: QuinSessionSetModelParams): Promise<QuinSessionStateSnapshot>;
  setThoughtLevel(params: QuinSessionSetThoughtLevelParams): Promise<QuinSessionStateSnapshot>;
  setMode(params: QuinSessionSetModeParams): Promise<QuinSessionStateSnapshot>;
  respondProviderRuntimeHeaders(
    params: QuinSessionRespondProviderRuntimeHeadersParams,
  ): Promise<void>;
  // M5 删波次 2：onDynamicSessionEvent（旧 session/subscribe 词表的 renderer 订阅面）
  // 已删除——v4 UI 走 agentService 的 conversation/sessions-index 帧通道，
  // 该方法在 renderer 侧已无任何调用者（grep packages/ui packages/desktop 为零）。
}

export const IQuinSessionService = createServiceDescriptor<IQuinSessionService>(
  ServiceChannels.QuinSession,
);
