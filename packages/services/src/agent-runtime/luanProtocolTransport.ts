import type { Event, IDisposable } from "@luan/rpc";
import type { LuanProtocolMessage } from "@luan/shared";

export type LuanProtocolTransportKind = "stdio" | "websocket" | "memory";

export interface LuanProtocolTransportClosedEvent {
  code?: number | null;
  signal?: NodeJS.Signals | null;
  reason?: string;
}

export interface LuanProtocolTransport extends IDisposable {
  readonly kind: LuanProtocolTransportKind;
  readonly onMessage: Event<LuanProtocolMessage>;
  readonly onClose: Event<LuanProtocolTransportClosedEvent>;
  send(message: LuanProtocolMessage): Promise<void>;
  disposeAndWait?(): Promise<void>;
}
