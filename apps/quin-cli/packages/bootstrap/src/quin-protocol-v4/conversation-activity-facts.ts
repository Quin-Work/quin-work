import type {
  PermissionDeniedPayload,
  PermissionRequestedPayload,
  PermissionResolvedPayload,
  SessionEvent,
  ToolCallErrorPayload,
  ToolCallProgressPayload,
  ToolCallResultPayload,
  ToolCallScheduledPayload,
  ToolCallStartedPayload,
  TurnCompletePayload,
} from "@quin/contracts";
import { isSandboxRuleId, SessionEventType } from "@quin/contracts";
import {
  conversationActivityFactSchema,
  type ConversationActivityFact,
} from "@quin/shared/quin-protocol-v4";

const MAX_TRACKED_LIFECYCLE_KEYS = 2_000;

class BoundedValueMap<T> {
  private readonly values = new Map<string, T>();

  get(key: string): T | undefined {
    return this.values.get(key);
  }

  set(key: string, value: T): void {
    this.values.delete(key);
    this.values.set(key, value);
    if (this.values.size > MAX_TRACKED_LIFECYCLE_KEYS) {
      const oldest = this.values.keys().next().value;
      if (typeof oldest === "string") this.values.delete(oldest);
    }
  }

  delete(key: string): void {
    this.values.delete(key);
  }

  deletePrefix(prefix: string): void {
    for (const key of this.values.keys()) {
      if (key.startsWith(prefix)) this.values.delete(key);
    }
  }
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function eventTimestamp(event: SessionEvent): number {
  const value =
    event.timestamp instanceof Date ? event.timestamp.getTime() : Number(event.timestamp);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function terminalStatus(resultType: string): "success" | "interrupted" | "failed" {
  if (resultType === "success") return "success";
  if (resultType === "cancelled") return "interrupted";
  return "failed";
}

/**
 * 把本进程 live SessionEvent 归一成**本机 Host 消费的会话活动事实**：
 *   - `turn.started` / `turn.terminal` → Host 的运行中任务计数；
 *   - `tool.lifecycle`（终态 + `destructive`）→ 破坏性工具审计；
 *   - `permission.lifecycle`（`denied` + `denialSource`）→ 沙箱拒绝审计。
 *
 * 事实不带正文、不带工具入参、不带执行性能：它只在本机两个进程之间流转，
 * 每个消费方读的都是 id、阶段与判定旗标。该类不读 transcript/snapshot，
 * 因而无法在 hydration/recovery 时补造事件。
 */
export class ConversationActivityFactNormalizer {
  private readonly toolNameByCall = new BoundedValueMap<string>();
  /**
   * 这次调用是不是破坏性工具（FR-4.7 的审计靠它）。
   * 只在 ToolCallStarted 上带这个旗标（那时工具元数据刚解析完），
   * 终态事实要复用它，所以按同一个 key 记一份。
   */
  private readonly destructiveByCall = new BoundedValueMap<boolean>();

  normalize(sessionId: string, event: SessionEvent): ConversationActivityFact | null {
    const turnId = event.turnId ? String(event.turnId) : undefined;
    const turnKey = turnId ? `${sessionId}\0${turnId}` : undefined;
    const base = {
      version: 1 as const,
      eventId: String(event.id),
      eventSeq: Math.max(0, Math.floor(event.sequenceNumber)),
      occurredAt: eventTimestamp(event),
      sessionId,
      ...(turnId ? { turnId } : {}),
    };

    switch (event.type) {
      case SessionEventType.TurnStarted: {
        return conversationActivityFactSchema.parse({
          ...base,
          kind: "turn.started",
        });
      }
      case SessionEventType.ToolCallScheduled: {
        const payload = event.payload as ToolCallScheduledPayload;
        const toolCallId = String(payload.toolCallId);
        this.toolNameByCall.set(`${turnKey ?? sessionId}\0${toolCallId}`, payload.toolName);
        return conversationActivityFactSchema.parse({
          ...base,
          kind: "tool.lifecycle",
          phase: "scheduled",
          toolCallId,
          toolName: payload.toolName,
        });
      }
      case SessionEventType.ToolCallStarted:
      case SessionEventType.ToolCallProgress:
      case SessionEventType.ToolCallResult:
      case SessionEventType.ToolCallError: {
        const payload = event.payload as
          | ToolCallStartedPayload
          | ToolCallProgressPayload
          | ToolCallResultPayload
          | ToolCallErrorPayload;
        const toolCallId = String(payload.toolCallId);
        const key = `${turnKey ?? sessionId}\0${toolCallId}`;
        const explicitName = "toolName" in payload ? optionalString(payload.toolName) : undefined;
        const toolName = explicitName ?? this.toolNameByCall.get(key);
        // 破坏性旗标只在 started 上出现；记下来供终态事实使用（不要在每个事实里重复带）。
        const explicitDestructive =
          "destructive" in payload && payload.destructive === true ? true : undefined;
        if (explicitDestructive) this.destructiveByCall.set(key, true);
        const result =
          event.type === SessionEventType.ToolCallResult
            ? (payload as ToolCallResultPayload)
            : null;
        const phase =
          event.type === SessionEventType.ToolCallStarted
            ? "started"
            : event.type === SessionEventType.ToolCallProgress
              ? "progress"
              : event.type === SessionEventType.ToolCallResult
                ? result?.result.success === false
                  ? "failed"
                  : "completed"
                : "failed";
        const destructive =
          phase === "completed" || phase === "failed" ? this.destructiveByCall.get(key) : undefined;
        if (phase === "completed" || phase === "failed") {
          this.toolNameByCall.delete(key);
          this.destructiveByCall.delete(key);
        }
        return conversationActivityFactSchema.parse({
          ...base,
          kind: "tool.lifecycle",
          phase,
          toolCallId,
          ...(toolName ? { toolName } : {}),
          ...(destructive === true ? { destructive: true } : {}),
        });
      }
      case SessionEventType.PermissionRequested:
      case SessionEventType.PermissionResolved:
      case SessionEventType.PermissionDenied: {
        const payload = event.payload as
          | PermissionRequestedPayload
          | PermissionResolvedPayload
          | PermissionDeniedPayload;
        const requested =
          event.type === SessionEventType.PermissionRequested
            ? (payload as PermissionRequestedPayload)
            : null;
        const denied =
          event.type === SessionEventType.PermissionDenied
            ? (payload as PermissionDeniedPayload)
            : null;
        return conversationActivityFactSchema.parse({
          ...base,
          kind: "permission.lifecycle",
          phase: requested ? "requested" : denied ? "denied" : "resolved",
          toolCallId: String(payload.toolCallId),
          ...(requested?.toolName
            ? { toolName: requested.toolName }
            : denied?.toolName
              ? { toolName: denied.toolName }
              : {}),
          ...(denied && optionalString(denied.ruleId)
            ? { ruleId: optionalString(denied.ruleId) }
            : {}),
          // 只在**能分类**时写，且只在拒绝上写：`denialSource` 是给宿主的判定依据，
          // 不是一个泛化的标签。命名空间知识来自 contracts 的同一个常量。
          ...(denied && isSandboxRuleId(optionalString(denied.ruleId))
            ? { denialSource: "sandbox" as const }
            : {}),
        });
      }
      case SessionEventType.TurnComplete: {
        const payload = event.payload as TurnCompletePayload;
        const fact = conversationActivityFactSchema.parse({
          ...base,
          kind: "turn.terminal",
          status: terminalStatus(payload.resultType),
        });
        this.clearTurn(turnKey);
        return fact;
      }
      case SessionEventType.TurnError: {
        const fact = conversationActivityFactSchema.parse({
          ...base,
          kind: "turn.terminal",
          status: "failed",
        });
        this.clearTurn(turnKey);
        return fact;
      }
      default:
        return null;
    }
  }

  private clearTurn(turnKey: string | undefined): void {
    if (!turnKey) return;
    this.toolNameByCall.deletePrefix(`${turnKey}\0`);
    this.destructiveByCall.deletePrefix(`${turnKey}\0`);
  }

  clearSession(sessionId: string): void {
    const prefix = `${sessionId}\0`;
    this.toolNameByCall.deletePrefix(prefix);
    this.destructiveByCall.deletePrefix(prefix);
  }
}
