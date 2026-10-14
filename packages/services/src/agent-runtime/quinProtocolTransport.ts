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
  disposeAndWait?(): Promise<void>;
}
