/**
 * client 标准调用示例：渲染进程把宿主暴露的服务接成可调用对象。
 *
 * 两种连接形态走同一套 `RemoteServiceAccess`：MessagePort（桌面 utilityProcess）
 * 与任意 `IMessagePassingProtocol`（WebSocket / 内存队列）。
 */
import {
  connectViaMessagePort,
  connectViaProtocol,
  createMessagePortServiceConnection,
  type MessagePortServiceConnection,
} from "./contract.js";

/** 带显式生命周期的 MessagePort 连接：换代时必须 dispose，挂起的 RPC 才会收敛。 */
export function exampleMessagePortConnection(port: MessagePort): MessagePortServiceConnection {
  return createMessagePortServiceConnection(port);
}

/** 只要服务代理、由调用方自己管理 port 生命周期时用这个。 */
export function exampleMessagePortServices(
  port: MessagePort,
): ReturnType<typeof connectViaMessagePort> {
  return connectViaMessagePort(port);
}

/** 任意消息通道都能接成同一份服务访问面。 */
export function exampleProtocolServices(
  protocol: Parameters<typeof connectViaProtocol>[0],
): ReturnType<typeof connectViaProtocol> {
  return connectViaProtocol(protocol);
}
