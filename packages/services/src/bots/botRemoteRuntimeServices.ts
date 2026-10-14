import {
  ChannelClient,
  MessagePortProtocol,
  ProxyChannel,
  type MessagePortLike,
  type MessagePortPayload,
} from "@quin/rpc";
import {
  IQuinTaskService,
  type IQuinTaskService as IQuinTaskServiceShape,
} from "#src/session/quinTaskService.js";
import {
  IQuinAgentService,
  type IQuinAgentService as IQuinAgentServiceShape,
} from "#src/agent-runtime/quinAgent.js";
import {
  IQuinSessionService,
  type IQuinSessionService as IQuinSessionServiceShape,
} from "#src/session-runtime/quinSession.js";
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
  quinAgentService: IQuinAgentServiceShape;
  quinTaskService: IQuinTaskServiceShape;
  quinSessionService: IQuinSessionServiceShape;
  modelSelectionService: IModelSelectionServiceShape;
}

export function createRemoteRuntimeServicesFromPort(
  port: unknown,
): RemoteBotWorkspaceRuntimeServices {
  const protocol = new MessagePortProtocol(toMessagePortLike(port as PortLike));
  const client = new ChannelClient(protocol);
  return {
    quinAgentService: ProxyChannel.toService<IQuinAgentServiceShape>(
      client.getChannel(IQuinAgentService.channelName),
    ),
    quinTaskService: ProxyChannel.toService<IQuinTaskServiceShape>(
      client.getChannel(IQuinTaskService.channelName),
    ),
    quinSessionService: ProxyChannel.toService<IQuinSessionServiceShape>(
      client.getChannel(IQuinSessionService.channelName),
    ),
    modelSelectionService: ProxyChannel.toService<IModelSelectionServiceShape>(
      client.getChannel(IModelSelectionService.channelName),
    ),
  };
}
