import { createServer, type Server, type Socket } from "node:net";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { chmod, mkdir, rm } from "node:fs/promises";
import {
  controlRequestSchema,
  controlResponseSchema,
  type ControlRequest,
  type ControlResponse,
} from "../contracts.js";
import { encodeJsonLine, JsonLineDecoder } from "./framing.js";
import { ControlRequestError } from "./controlError.js";

const CONTROL_CLOSE_TIMEOUT_MS = 2_000;

export interface ControlHandler {
  (request: ControlRequest): Promise<unknown>;
}

export interface ControlServerOptions {
  /**
   * FR-4.12：可选控制令牌。配置后每个请求都必须携带匹配的 token。
   *
   * 为什么这条在 Windows 上尤其重要：unix 那一半靠 `chmod(endpoint, 0o600)` 限制访问，
   * 而**命名管道不支持 chmod**（那次调用会被 `.catch` 吞掉），于是 Windows 上只剩
   * 创建者自身的默认 DACL —— 令牌是唯一一层由我们掌控的鉴权。
   */
  token?: string;
}

function tokensMatch(presented: string | undefined, expected: string): boolean {
  if (presented === undefined) return false;
  // 两边各自 sha256 再定时比较：长度天然相等，且不因长度差异提前返回。
  const a = createHash("sha256").update(presented, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

export async function createControlServer(
  endpoint: string,
  handler: ControlHandler,
  options: ControlServerOptions = {},
): Promise<{ server: Server; close: () => Promise<void> }> {
  await rm(endpoint, { force: true }).catch(() => undefined);
  await mkdir(endpoint.includes("/") ? endpoint.slice(0, endpoint.lastIndexOf("/")) : ".", {
    recursive: true,
  }).catch(() => undefined);
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.once("close", () => sockets.delete(socket));
    handleSocket(socket, handler, options);
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(endpoint, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
  await chmod(endpoint, 0o600).catch(() => undefined);
  // server.close() 只会停止新连接，仍然会等待已有连接自然结束。
  // 控制 socket 属于生命周期收口的一部分，必须主动收集并销毁，避免同 UID 的挂起客户端
  // 永久占住 close 回调，进而让 Supervisor 的 lock 和 lifecycle operation 一直不释放。
  let closePromise: Promise<void> | undefined;
  return {
    server,
    close: async () => {
      if (closePromise) return await closePromise;
      closePromise = (async () => {
        const serverClosed = new Promise<void>((resolve) => {
          server.close(() => resolve());
        });
        for (const socket of sockets) socket.destroy();
        // 只等待 server.close() 的自然回调会让半帧或失联客户端把
        // stop/restart/uninstall 永久 pending。销毁活动连接后仍保留有界兜底，保证 endpoint
        // 和上层 data-root lock 最终可以收口。
        await Promise.race([
          serverClosed,
          new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, CONTROL_CLOSE_TIMEOUT_MS);
            timer.unref();
          }),
        ]);
        await rm(endpoint, { force: true }).catch(() => undefined);
      })();
      return await closePromise;
    },
  };
}

function handleSocket(
  socket: Socket,
  handler: ControlHandler,
  options: ControlServerOptions,
): void {
  const decoder = new JsonLineDecoder();
  // 客户端超时会主动 destroy socket，迟到的 response write 可能异步发出
  // EPIPE/ECONNRESET。socket 的 error 若无人消费会升级成未处理事件并退出 Supervisor；
  // 控制客户端断开属于正常的 best-effort 回写失败，不能影响 Supervisor 生命周期。
  socket.on("error", () => {
    socket.destroy();
  });
  socket.setEncoding("utf8");
  socket.on("data", (chunk: string) => {
    let frames: unknown[];
    try {
      frames = decoder.push(chunk);
    } catch (error) {
      writeResponse(socket, {
        id: randomUUID(),
        ok: false,
        error: errorResponse("invalid-frame", error),
      });
      socket.destroy();
      return;
    }
    for (const frame of frames) {
      void dispatch(socket, frame, handler, options);
    }
  });
  socket.on("end", () => {
    try {
      decoder.finish();
    } catch {
      socket.destroy();
    }
  });
}

async function dispatch(
  socket: Socket,
  raw: unknown,
  handler: ControlHandler,
  options: ControlServerOptions,
): Promise<void> {
  const parsed = controlRequestSchema.safeParse(raw);
  if (!parsed.success) {
    writeResponse(socket, {
      id: randomUUID(),
      ok: false,
      error: { code: "invalid-request", message: "Invalid control request" },
    });
    return;
  }
  // 令牌校验在 schema 之后、handler 之前：请求体形状错误与鉴权失败是两类不同的拒绝，
  // 报错里不区分「没带令牌」与「令牌不对」，避免给探测者额外信息。
  if (options.token !== undefined && !tokensMatch(parsed.data.token, options.token)) {
    writeResponse(socket, {
      id: parsed.data.id,
      ok: false,
      error: { code: "unauthorized", message: "Control token required" },
    });
    return;
  }
  try {
    const result = await handler(parsed.data);
    writeResponse(socket, { id: parsed.data.id, ok: true, result });
  } catch (error: unknown) {
    writeResponse(socket, {
      id: parsed.data.id,
      ok: false,
      error: errorResponse("request-failed", error),
    });
  }
}

function writeResponse(socket: Socket, response: ControlResponse): void {
  const parsed = controlResponseSchema.parse(response);
  if (socket.destroyed || socket.writableEnded) return;
  try {
    socket.write(encodeJsonLine(parsed), (error) => {
      if (error) socket.destroy();
    });
  } catch {
    socket.destroy();
  }
}

function errorResponse(
  code: string,
  error: unknown,
): { code: string; message: string; retryable?: boolean } {
  if (error instanceof ControlRequestError) {
    return { code: error.code, message: error.message.slice(0, 500), retryable: error.retryable };
  }
  return {
    code,
    message: error instanceof Error ? error.message.slice(0, 500) : String(error).slice(0, 500),
  };
}
