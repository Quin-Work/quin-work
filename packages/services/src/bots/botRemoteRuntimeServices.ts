import {
  ChannelClient,
  MessagePortProtocol,
  ProxyChannel,
  type MessagePortLike,
  type MessagePortPayload,
} from "@luan/rpc";
import {
  ILuanTaskService,
  type ILuanTaskService as ILuanTaskServiceShape,
} from "#src/session/luanTaskService.js";
import {
  ILuanAgentService,
  type ILuanAgentService as ILuanAgentServiceShape,
} from "#src/agent-runtime/luanAgent.js";
import {
  ILuanSessionService,
  type ILuanSessionService as ILuanSessionServiceShape,
} from "#src/session-runtime/luanSession.js";
import {
  IModelSelectionService,
  type IModelSelectionService as IModelSelectionServiceShape,
} from "#src/model-provider/providerFacadeServices.js";

interface PortLike {
  on?(event: "message", listener: (event: { data: MessagePortPayload }) => void): void;
  off?(event: "message", listener: (event: { data: MessagePortPayload }) => void): void;
  addEventListener?(
    event: "message",
    listener: (event: { data: MessagePortPayload }) => void,
  ): void;
  removeEventListener?(
    event: "message",
    listener: (event: { data: MessagePortPayload }) => void,
  ): void;
  postMessage(message: MessagePortPayload): void;
  start?(): void;
  close?(): void;
}

function toMessagePortLike(port: PortLike): MessagePortLike {
  return {
    addEventListener(type, listener) {
      if (port.addEventListener) {
        port.addEventListener(type, listener);
        return;
      }
      port.on?.(type, listener);
    },
    removeEventListener(type, listener) {
      if (port.removeEventListener) {
        port.removeEventListener(type, listener);
        return;
      }
      port.off?.(type, listener);
    },
    postMessage(data) {
      port.postMessage(data);
    },
    start() {
      port.start?.();
    },
    close() {
      port.close?.();
    },
  };
}

export interface RemoteBotWorkspaceRuntimeServices {
  luanAgentService: ILuanAgentServiceShape;
  luanTaskService: ILuanTaskServiceShape;
  luanSessionService: ILuanSessionServiceShape;
  modelSelectionService: IModelSelectionServiceShape;
}

export function createRemoteRuntimeServicesFromPort(
  port: unknown,
): RemoteBotWorkspaceRuntimeServices {
  const protocol = new MessagePortProtocol(toMessagePortLike(port as PortLike));
  const client = new ChannelClient(protocol);
  return {
    luanAgentService: ProxyChannel.toService<ILuanAgentServiceShape>(
      client.getChannel(ILuanAgentService.channelName),
    ),
    luanTaskService: ProxyChannel.toService<ILuanTaskServiceShape>(
      client.getChannel(ILuanTaskService.channelName),
    ),
    luanSessionService: ProxyChannel.toService<ILuanSessionServiceShape>(
      client.getChannel(ILuanSessionService.channelName),
    ),
    modelSelectionService: ProxyChannel.toService<IModelSelectionServiceShape>(
      client.getChannel(IModelSelectionService.channelName),
    ),
  };
}
