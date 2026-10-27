import { describe, expect, it } from "vitest";
import { ChannelClient, ChannelServer, ProxyChannel, createQueuePair } from "./contract.js";
import { exampleRpcProxy, exampleRpcRoundTrip } from "./contract.example.js";

/**
 * rpc 契约：这里是 services / client / desktop 共用的传输底座，
 * 断言只钉三件"换实现也不能变"的事：二进制边界、服务代理、错误透传。
 */

describe("rpc contract", () => {
  it("keeps nested binary payloads binary across the JSON fallback", () => {
    const bytes = new Uint8Array([0, 1, 2, 255]);
    const decoded = exampleRpcRoundTrip({ bytes, nested: [{ bytes }] }) as {
      bytes: Uint8Array;
      nested: { bytes: Uint8Array }[];
    };

    // 嵌套 Uint8Array 若退化成 {"0":0,...}，skill sync 这类归档会直接传坏。
    expect(decoded.bytes).toBeInstanceOf(Uint8Array);
    expect([...decoded.bytes]).toEqual([0, 1, 2, 255]);
    expect(decoded.nested[0]?.bytes).toBeInstanceOf(Uint8Array);
    expect([...(decoded.nested[0]?.bytes ?? [])]).toEqual([0, 1, 2, 255]);
  });

  it("refuses unserializable arguments at the sender instead of crashing the peer", () => {
    // 回调本身整体不可序列化；JSON.stringify 返回 undefined 时对端 JSON.parse("") 会崩进程。
    expect(() => exampleRpcRoundTrip(() => undefined)).toThrow(/不可序列化/);
  });

  it("routes proxy calls through the channel pair", async () => {
    await expect(exampleRpcProxy({ increment: async (step) => step * 10 })).resolves.toBe(20);
  });

  it("propagates a channel error with its name and passthrough fields", async () => {
    const [serverProtocol, clientProtocol] = createQueuePair();
    const server = new ChannelServer(serverProtocol, "test");
    const client = new ChannelClient(clientProtocol);
    server.registerChannel(
      "service",
      ProxyChannel.fromService({
        fail(): never {
          throw Object.assign(new Error("boom"), { code: "E_BOOM" });
        },
      }),
    );
    try {
      const proxy = ProxyChannel.toService<{ fail(): Promise<never> }>(
        client.getChannel("service"),
      );
      await expect(proxy.fail()).rejects.toMatchObject({ message: "boom", code: "E_BOOM" });
    } finally {
      client.dispose();
      server.dispose();
    }
  });

  it("rejects new calls after the client is disposed", async () => {
    const [serverProtocol, clientProtocol] = createQueuePair();
    const server = new ChannelServer(serverProtocol, "test");
    const client = new ChannelClient(clientProtocol);
    client.dispose();
    try {
      await expect(client.getChannel("service").call("ping")).rejects.toThrow(
        "ChannelClient is disposed",
      );
    } finally {
      server.dispose();
    }
  });
});
