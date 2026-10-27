import { ChannelServer, MessagePortProtocol, ProxyChannel, createQueuePair } from "@quin/rpc";
import { ISystemService } from "@quin/services";
import { describe, expect, it } from "vitest";
import {
  connectViaProtocol,
  createMessagePortServiceConnection,
  type MessagePortServiceConnection,
} from "./contract.js";
import { exampleMessagePortConnection } from "./contract.example.js";

const systemInfo = { platform: "test", arch: "x64" };

/** 宿主侧最小服务：只要频道名对上，远端拿到的就是同类型代理。 */
function registerSystemService(server: ChannelServer): void {
  server.registerChannel(
    ISystemService.channelName,
    ProxyChannel.fromService({ info: async () => systemInfo }),
  );
}

/**
 * client 契约：消息端口协议与 dispose 语义。
 * 断言走真实 MessageChannel / 内存队列，不 mock ChannelClient——否则等于没测接线。
 */

describe("client contract", () => {
  it("proxies host services over a MessagePort and keeps the same shape", async () => {
    const { port1, port2 } = new MessageChannel();
    const server = new ChannelServer(new MessagePortProtocol(port2), "renderer");
    registerSystemService(server);
    const connection: MessagePortServiceConnection = exampleMessagePortConnection(port1);
    try {
      await expect(connection.services.systemService.info()).resolves.toMatchObject(systemInfo);
    } finally {
      connection.dispose();
      server.dispose();
    }
  });

  it("disposes the connection idempotently and rejects calls afterwards", async () => {
    const { port1, port2 } = new MessageChannel();
    const server = new ChannelServer(new MessagePortProtocol(port2), "renderer");
    registerSystemService(server);
    const connection = createMessagePortServiceConnection(port1);
    try {
      await expect(connection.services.systemService.info()).resolves.toMatchObject(systemInfo);
      connection.dispose();
      // 重复 dispose 不抛错：scoped session 换代与页面卸载可能各调一次。
      expect(() => connection.dispose()).not.toThrow();
      await expect(connection.services.systemService.info()).rejects.toThrow(
        "ChannelClient is disposed",
      );
    } finally {
      server.dispose();
    }
  });

  it("accepts any message-passing protocol, not just MessagePort", async () => {
    const [serverProtocol, clientProtocol] = createQueuePair();
    const server = new ChannelServer(serverProtocol, "renderer");
    registerSystemService(server);
    try {
      await expect(connectViaProtocol(clientProtocol).systemService.info()).resolves.toMatchObject(
        systemInfo,
      );
    } finally {
      server.dispose();
    }
  });
});
