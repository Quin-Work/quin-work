import type { Event, IDisposable } from "@quin/rpc";
import type { QuinProtocolMessage } from "@quin/shared";

export type QuinProtocolTransportKind = "stdio" | "websocket" | "memory";

export interface QuinProtocolTransportClosedEvent {
  code?: number | null;
  signal?: NodeJS.Signals | null;
  reason?: string;
}

export interface QuinProtocolTransport extends IDisposable {
  readonly kind: QuinProtocolTransportKind;
  readonly onMessage: Event<QuinProtocolMessage>;
  readonly onClose: Event<QuinProtocolTransportClosedEvent>;
  send(message: QuinProtocolMessage): Promise<void>;
  /** `deadlineAtMs` 为绝对时间戳，让首次回收与其重试共用同一关闭预算。 */
  disposeAndWait?(options?: { deadlineAtMs?: number }): Promise<void>;
}
