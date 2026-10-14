/**
 * 飞书长连接的 socket 边界（PRD-Luan-Work.md FR-16）。
 *
 * 单独成文件的两个理由：连接实现已经不短，且"怎么发二进制帧"和"什么时候重连"
 * 是两件可以分别理解的事——测试里注入假 socket 时只看这个接口。
 */

export interface FeishuSocketHandlers {
  onClose(event?: { code?: number; reason?: string }): void;
  onError(error: unknown): void;
  onMessage(data: ArrayBuffer | Uint8Array): void;
  onOpen(): void;
}

export interface FeishuSocketLike {
  close(code?: number, reason?: string): void;
  send(payload: Uint8Array): void;
}

export type FeishuSocketFactory = (url: string, handlers: FeishuSocketHandlers) => FeishuSocketLike;

/** 默认 socket：用运行环境的全局 `WebSocket`（Node 22+ / 浏览器），二进制帧。 */
export const defaultFeishuSocketFactory: FeishuSocketFactory = (url, handlers) => {
  const Ctor = (globalThis as { WebSocket?: new (url: string) => unknown }).WebSocket;
  if (!Ctor) throw new Error("当前环境没有 WebSocket；请注入 socketFactory");
  const socket = new Ctor(url) as {
    binaryType?: string;
    close(code?: number, reason?: string): void;
    send(payload: Uint8Array): void;
    addEventListener?(type: string, listener: (event: unknown) => void): void;
    on?(type: string, listener: (event: unknown) => void): void;
  };
  socket.binaryType = "arraybuffer";
  // 两种事件 API 都兼容：Node/浏览器是 addEventListener，`ws` 包是 on(...)。
  const listen = (type: string, listener: (event: unknown) => void): void => {
    if (socket.addEventListener) socket.addEventListener(type, listener);
    else socket.on?.(type, listener);
  };
  listen("open", () => handlers.onOpen());
  listen("error", (event) => handlers.onError(event));
  listen("close", (event) => handlers.onClose(event as { code?: number; reason?: string }));
  listen("message", (event) => {
    const data = (event as { data?: ArrayBuffer | Uint8Array }).data;
    if (data) handlers.onMessage(data);
  });
  return {
    close: (code, reason) => socket.close(code, reason),
    send: (payload) => socket.send(payload),
  };
};
