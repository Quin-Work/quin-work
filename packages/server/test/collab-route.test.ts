import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { WebSocket } from "ws";
import * as Y from "yjs";
import {
  CollabClient,
  CollabRoom,
  buildCollabRoomId,
  encodeCollabFrame,
  parseCollabFrame,
  syncRequestFrame,
  updateFrame,
  type CollabFrame,
  type CollabRouteHandle,
} from "@quin/collab";
import { createHttpServer } from "../src/http.js";

/**
 * `/ws/collab` 服务端路由（PRD-Quin-Work.md FR-4.17 / FR-5）。
 *
 * 这是**整条协同链路的端到端验证**：真 HTTP 服务 + 真 WebSocket + 真磁盘文件。
 * 断言三件事：
 *   1. 两个客户端并发编辑同一文档 → 服务端与两端一致（收敛）；
 *   2. 房间空闲后被回收，**回收前落盘**（FR-5.13 的单一写者）；
 *   3. 之后新建连接进同一房间能读回持久化内容（冷启动恢复）。
 */

type ServerWithCollab = Server & { collab?: CollabRouteHandle };

async function startServer(options: {
  authRequired: boolean;
  authToken?: string;
  storageDir?: string;
  idleTtlMs?: number;
}) {
  const server = createHttpServer({} as never, 0, {
    authRequired: options.authRequired,
    ...(options.authToken ? { authToken: options.authToken } : {}),
    collab: {
      ...(options.storageDir ? { storageDir: options.storageDir } : {}),
      idleTtlMs: options.idleTtlMs ?? 60,
      sweepIntervalMs: 30,
    },
  } as never) as ServerWithCollab;
  if (!server.listening) await once(server, "listening");
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return {
    handle: server.collab,
    port,
    /** 关停前显式落盘：`server.on("close")` 里的 restop 是 fire-and-forget，测试需要确定性。 */
    async stopCollab() {
      await server.collab?.stop();
    },
    async close() {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

const ROOM = buildCollabRoomId({ kind: "composer", resourceId: "draft-1", workspace: "local" });

/** 最小协同客户端：把本地更新发出去，把服务端帧应用到本地房间。 */
function createCollabClient(input: {
  port: number;
  roomId: string;
  clientId: number;
  token?: string;
}) {
  const room = new CollabRoom({
    clientId: input.clientId,
    roomId: input.roomId,
    user: { id: `u${input.clientId}` },
  });
  const url = new URL(`ws://127.0.0.1:${input.port}/ws/collab`);
  if (input.token) url.searchParams.set("token", input.token);
  const socket = new WebSocket(url);
  const errors: string[] = [];
  let open = false;
  const outbox: string[] = [];

  const send = (frame: CollabFrame) => {
    const payload = encodeCollabFrame(frame);
    if (open) socket.send(payload);
    else outbox.push(payload);
  };

  room.onDocumentChange((change) => {
    if (change.origin !== "local") return;
    send(updateFrame(input.roomId, change.update));
  });
  socket.on("message", (data) => {
    const raw = JSON.parse(data.toString()) as unknown;
    const parsed = parseCollabFrame(raw);
    if (!parsed.ok) {
      const error = (raw as { error?: unknown }).error;
      errors.push(typeof error === "string" ? error : parsed.error);
      return;
    }
    room.applyFrame(parsed.frame);
  });
  socket.on("open", () => {
    open = true;
    for (const payload of outbox.splice(0)) socket.send(payload);
    // 第一帧即声明房间，并带上"我有什么"让服务端只回增量。
    send(syncRequestFrame(input.roomId, room.stateVector()));
  });

  return {
    errors,
    room,
    socket,
    async waitForOpen() {
      if (open) return;
      await Promise.race([
        new Promise<void>((resolve, reject) => {
          socket.once("open", () => resolve());
          // 握手被拒（例如鉴权 401）必须立刻失败：等超时会把"没权限"报成"网络慢"。
          socket.once("error", (error) => reject(new Error(`连接未打开：${error.message}`)));
          socket.once("unexpected-response", (_request, response) =>
            reject(new Error(`连接未打开：HTTP ${response.statusCode}`)),
          );
        }),
        delay(2_000).then(() => {
          throw new Error("连接未打开：超时");
        }),
      ]);
    },
    close() {
      socket.close();
      room.destroy();
    },
  };
}

/** 等快照文件出现（回收与落盘都是异步的，轮询比固定 sleep 稳）。 */
async function waitForSnapshotFiles(storageDir: string, timeoutMs = 3_000): Promise<string[]> {
  const started = Date.now();
  let files: string[] = [];
  while (Date.now() - started < timeoutMs) {
    files = await readdir(storageDir).catch(() => [] as string[]);
    if (files.length > 0) return files;
    await delay(30);
  }
  return files;
}

/** 等所有客户端文本一致（收敛），再单独断言内容——不要拿"调用时刻的文本"当期望值。 */
async function waitForConsistency(
  clients: { errors?: string[]; room: CollabRoom }[],
  timeoutMs = 3_000,
): Promise<string> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const texts = clients.map((client) => client.room.doc.getText("content").toString());
    if (texts.length > 0 && texts.every((text) => text === texts[0])) return texts[0]!;
    await delay(20);
  }
  const texts = clients.map((client) => client.room.doc.getText("content").toString());
  const errors = clients.flatMap((client) => client.errors ?? []);
  throw new Error(`未收敛：${JSON.stringify(texts)}错误帧：${JSON.stringify(errors)}`);
}

/** 等某个客户端读到指定内容（冷启动恢复用）。 */
async function waitForText(
  clients: { errors?: string[]; room: CollabRoom }[],
  expected: string,
  timeoutMs = 3_000,
): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (clients.every((client) => client.room.doc.getText("content").toString() === expected))
      return;
    await delay(20);
  }
  const texts = clients.map((client) => client.room.doc.getText("content").toString());
  const errors = clients.flatMap((client) => client.errors ?? []);
  throw new Error(
    `未读到期望内容：${JSON.stringify(texts)}（期望 ${expected}）错误帧：${JSON.stringify(errors)}`,
  );
}

test("端到端：两个客户端经真实 /ws/collab 并发编辑，服务端与两端一致", async () => {
  const storageDir = await mkdtemp(join(tmpdir(), "quin-collab-"));
  const server = await startServer({ authRequired: false, storageDir });
  const alice = createCollabClient({ clientId: 1, port: server.port, roomId: ROOM });
  const bob = createCollabClient({ clientId: 2, port: server.port, roomId: ROOM });

  try {
    await alice.waitForOpen();
    await bob.waitForOpen();
    await delay(50);
    assert.deepEqual(alice.errors, []);

    alice.room.doc.getText("content").insert(0, "hello ");
    bob.room.doc.getText("content").insert(0, "world");
    const converged = await waitForConsistency([alice, bob]);
    assert.match(converged, /hello /u);
    assert.match(converged, /world/u);
    const textAfterEdits = converged;

    // 房间空闲后被回收：回收前必须把快照写下来。
    alice.close();
    bob.close();
    const files = await waitForSnapshotFiles(storageDir);
    assert.equal(files.length, 1, `期望恰好一份快照，实际 ${files.length}`);
    const snapshot = await readFile(join(storageDir, files[0]!));
    const restored = new Y.Doc();
    Y.applyUpdate(restored, new Uint8Array(snapshot));
    assert.equal(restored.getText("content").toString(), textAfterEdits);
  } finally {
    alice.close();
    bob.close();
    await server.close();
  }
});

test("端到端：房间回收后新建连接能读回持久化内容（冷启动恢复）", async () => {
  const storageDir = await mkdtemp(join(tmpdir(), "quin-collab-"));
  const first = await startServer({ authRequired: false, storageDir });
  const writer = createCollabClient({ clientId: 11, port: first.port, roomId: ROOM });
  try {
    await writer.waitForOpen();
    await delay(60);
    writer.room.doc.getText("content").insert(0, "before restart");
    // 等到服务端真的收到（否则可能刚 insert 就 close，快照里什么都没有）
    await delay(200);
    assert.deepEqual(writer.errors, []);
  } finally {
    writer.close();
    await first.stopCollab();
    await first.close();
  }

  const second = await startServer({ authRequired: false, storageDir });
  const reader = createCollabClient({ clientId: 12, port: second.port, roomId: ROOM });
  try {
    await reader.waitForOpen();
    await waitForText([reader], "before restart");
  } finally {
    reader.close();
    await second.close();
  }
});

/** 用真 WebSocket 的 CollabClient；工厂额外提供 kill()，用来模拟"网线被拔"。 */
function createClientWithKillSwitch(input: { port: number; roomId: string; clientId: number }) {
  const room = new CollabRoom({
    clientId: input.clientId,
    roomId: input.roomId,
    user: { id: `u${input.clientId}` },
  });
  let latest: WebSocket | null = null;
  const client = new CollabClient({
    backoff: { baseMs: 40, capMs: 200, jitter: 0 },
    room,
    socketFactory: (url, handlers) => {
      const socket = new WebSocket(url);
      latest = socket;
      socket.on("open", () => handlers.onOpen());
      socket.on("message", (data) => handlers.onMessage(data.toString()));
      socket.on("close", (code, reason) => handlers.onClose({ code, reason: reason.toString() }));
      socket.on("error", (error) => handlers.onError(error));
      return {
        close: (code, reason) => socket.close(code, reason),
        send: (payload) => socket.send(payload),
      };
    },
    url: `ws://127.0.0.1:${input.port}/ws/collab`,
  });
  return {
    client,
    /** 模拟断线：直接掐掉底层 socket（客户端不知道原因，只会重连）。 */
    kill() {
      latest?.terminate();
    },
    room,
    stop() {
      client.close();
      room.destroy();
    },
    async waitForStatus(status: "connected" | "reconnecting") {
      const started = Date.now();
      while (Date.now() - started < 3_000) {
        if (client.currentStatus() === status) return;
        await delay(20);
      }
      throw new Error(`状态未变为 ${status}（当前 ${client.currentStatus()}）`);
    },
  };
}

test("端到端：走真 CollabClient——断线期间离线编辑，重连后自动合并（FR-5.17）", async () => {
  const storageDir = await mkdtemp(join(tmpdir(), "quin-collab-"));
  const server = await startServer({ authRequired: false, storageDir });
  const alice = createClientWithKillSwitch({ clientId: 41, port: server.port, roomId: ROOM });
  const bob = createClientWithKillSwitch({ clientId: 42, port: server.port, roomId: ROOM });

  try {
    alice.client.start();
    bob.client.start();
    await alice.waitForStatus("connected");
    await bob.waitForStatus("connected");

    alice.room.doc.getText("content").insert(0, "online ");
    await waitForConsistency([alice, bob]);

    // 拔掉 bob 的网线：他的编辑只能留在本地。
    bob.kill();
    await bob.waitForStatus("reconnecting");
    const offlineText = bob.room.doc.getText("content").toString();
    bob.room.doc.getText("content").insert(offlineText.length, "offline-part");

    // 客户端自己会退避重连；重连后必须双向补齐。
    await bob.waitForStatus("connected");
    const converged = await waitForConsistency([alice, bob]);
    assert.match(converged, /online /u);
    assert.match(converged, /offline-part/u);
    assert.equal(
      alice.room.doc.getText("content").toString(),
      bob.room.doc.getText("content").toString(),
    );
  } finally {
    alice.stop();
    bob.stop();
    await server.stopCollab();
    await server.close();
  }
});

test("端到端：非法帧回错误但不断连；同一连接不得切换房间", async () => {
  const server = await startServer({ authRequired: false });
  const client = createCollabClient({ clientId: 21, port: server.port, roomId: ROOM });
  try {
    await client.waitForOpen();
    client.socket.send("not json");
    await delay(60);
    assert.ok(
      client.errors.some((error) => /合法 JSON/u.test(error)),
      `应收到非法帧错误，实际 ${JSON.stringify(client.errors)}`,
    );

    // 连接已经属于 ROOM：再声明别的房间必须被拒。
    const other = buildCollabRoomId({
      kind: "composer",
      resourceId: "draft-2",
      workspace: "local",
    });
    client.socket.send(encodeCollabFrame(syncRequestFrame(other, client.room.stateVector())));
    await delay(60);
    assert.ok(
      client.errors.some((error) => /不得切换房间/u.test(error)),
      `应拒绝切换房间，实际 ${JSON.stringify(client.errors)}`,
    );
  } finally {
    client.close();
    await server.close();
  }
});

test("端到端：开启鉴权时协同端点同样受保护（不走后门）", async () => {
  const server = await startServer({ authRequired: true, authToken: "secret-token" });
  const anonymous = createCollabClient({ clientId: 31, port: server.port, roomId: ROOM });
  try {
    await assert.rejects(() => anonymous.waitForOpen(), /连接未打开/u);
    assert.equal(anonymous.room.doc.getText("content").toString(), "");
  } finally {
    anonymous.close();
    // 带凭据则可用。
    const authorized = createCollabClient({
      clientId: 32,
      port: server.port,
      roomId: ROOM,
      token: "secret-token",
    });
    try {
      await authorized.waitForOpen();
      assert.deepEqual(authorized.errors, []);
    } finally {
      authorized.close();
      await server.close();
    }
  }
});
