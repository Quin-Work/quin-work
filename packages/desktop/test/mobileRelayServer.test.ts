// 手机远控 Host relay 的行为回归：token 门禁与白名单暴露。
//
// 这条 relay 让手机与桌面共用同一份会话；一旦 token 校验或白名单被放宽，
// 同机任意进程都能借 server 读到桌面会话，因此两条边界都要有断言。
import WebSocket from "ws";
import { describe, expect, it, vi } from "vitest";
import {
  ChannelClient,
  Emitter,
  SocketProtocol,
  VSBuffer,
  type IChannel,
  type ISocket,
} from "@quin/rpc";
import { ISettingService, ServiceCollection } from "@quin/services";
import { startMobileRelayServer } from "../src/host/mobileRelayServer.js";

/** 与 relay 内部同构的客户端适配：ws 消息 ↔ rpc ISocket。 */
function wrapSocket(ws: WebSocket): ISocket {
  const onData = new Emitter<VSBuffer>();
  const onClose = new Emitter<void>();
  const onEnd = new Emitter<void>();
  ws.on("message", (raw: Buffer | ArrayBuffer) => {
    const buffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
    onData.fire(VSBuffer.wrap(new Uint8Array(buffer)));
  });
  ws.on("close", () => {
    onClose.fire();
    onEnd.fire();
  });
  ws.on("error", () => {
    onClose.fire();
    onEnd.fire();
  });
  return {
    onData: onData.event,
    onClose: onClose.event,
    onEnd: onEnd.event,
    write: (buffer) => {
      if (ws.readyState === ws.OPEN) ws.send(buffer.buffer);
    },
    end: () => ws.close(),
    drain: async () => {},
    dispose: () => ws.close(),
  };
}

async function connect(port: number, token: string): Promise<ChannelClient> {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/?token=${encodeURIComponent(token)}`);
  // 必须在 open 之前就挂上协议：Host relay 的 Initialize 帧紧跟握手到达，
  // 等 open 再包装会丢掉它，客户端会一直停在 Uninitialized 并让请求挂起。
  const client = new ChannelClient(new SocketProtocol(wrapSocket(ws)));
  await new Promise<void>((resolve, reject) => {
    ws.once("open", () => resolve());
    ws.once("error", reject);
  });
  return client;
}

function settingsService(): ISettingService {
  return {
    get: vi.fn(async () => ({ locale: "zh-CN" }) as never),
  } as unknown as ISettingService;
}

describe("手机远控 Host relay", () => {
  it("错误 token 在握手后立即断开", async () => {
    const relay = await startMobileRelayServer({
      services: new ServiceCollection().register(ISettingService, settingsService()),
    });
    try {
      const ws = new WebSocket(`ws://127.0.0.1:${relay.port}/?token=wrong-token`);
      const code = await new Promise<number>((resolve) => ws.on("close", (value) => resolve(value)));
      expect(code).toBe(4401);
    } finally {
      await relay.close();
    }
  });

  it("正确 token 可以调用白名单通道，拿到的是 Host 里的服务", async () => {
    const settings = settingsService();
    const relay = await startMobileRelayServer({
      services: new ServiceCollection().register(ISettingService, settings),
    });
    try {
      const client = await connect(relay.port, relay.token);
      const channel = client.getChannel(ISettingService.channelName as never) as unknown as IChannel;
      await expect(channel.call("get")).resolves.toEqual({ locale: "zh-CN" });
      expect(settings.get).toHaveBeenCalledTimes(1);
      client.dispose();
    } finally {
      await relay.close();
    }
  });
});
