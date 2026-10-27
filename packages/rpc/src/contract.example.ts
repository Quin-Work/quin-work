/**
 * rpc 标准调用示例：传输层只做三件事——二进制序列化、消息通道、服务代理。
 *
 * 调用方拿到的东西永远只有 `contract.ts` 里的符号：换传输（MessagePort / Socket / 内存队列）
 * 不需要改上层代码，这正是这里要示范的部分。
 */
import {
  BufferReader,
  BufferWriter,
  ChannelClient,
  ChannelServer,
  ProxyChannel,
  createQueuePair,
  deserialize,
  serialize,
  type IMessagePassingProtocol,
} from "./contract.js";

/** 任意 RPC 参数都能在二进制边界上往返；嵌套的 Uint8Array 仍是二进制而非 `{0:...}`。 */
export function exampleRpcRoundTrip(value: unknown): unknown {
  const writer = new BufferWriter();
  serialize(writer, value);
  return deserialize(new BufferReader(writer.buffer));
}

/** 服务端一行包装成通道，客户端一行拿到同类型代理。 */
export async function exampleRpcProxy(counter: {
  increment(step: number): Promise<number>;
}): Promise<number> {
  const [serverProtocol, clientProtocol]: [IMessagePassingProtocol, IMessagePassingProtocol] =
    createQueuePair();
  const server = new ChannelServer(serverProtocol, "example");
  const client = new ChannelClient(clientProtocol);
  server.registerChannel("counter", ProxyChannel.fromService(counter));
  try {
    const proxy = ProxyChannel.toService<{ increment(step: number): Promise<number> }>(
      client.getChannel("counter"),
    );
    await proxy.increment(1);
    return await proxy.increment(2);
  } finally {
    client.dispose();
    server.dispose();
  }
}
