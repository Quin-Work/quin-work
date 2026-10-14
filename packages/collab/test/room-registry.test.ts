import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { WebSocket, WebSocketServer } from "ws";
import * as Y from "yjs";
import {
  CollabRoom,
  CollabRoomRegistry,
  awarenessFrame,
  buildCollabRoomId,
  emptyStateVector,
  encodeCollabFrame,
  parseCollabFrame,
  parseCollabRoomId,
  syncRequestFrame,
  updateFrame,
  type CollabFrame,
  type CollabPersistenceWriter,
} from "../src/index.js";

/**
 * 房间服务（PRD-Luan-Work.md FR-4.17）。
 *
 * 两段验证：
 * 1. **注册表语义**（无传输）：路由、增量、广播不回发、上限、空闲回收、落盘挂钩；
 * 2. **真 WebSocket 闭环**：起一个 127.0.0.1 的 ws 服务把帧交给注册表，两个客户端各自编辑，
 *    断言"真的收敛"。这一条是"两个人在同一个房间里"的最小可信证据——不靠内存直连假装。
 */

const ROOM = buildCollabRoomId({ kind: "file", resourceId: "src/app.ts", workspace: "local" });

function connectionOf(id: string, userId = id) {
  return { id, userId };
}

test("注册表：加入即拿到服务端现状，sync-request 只回增量", async () => {
  const registry = new CollabRoomRegistry();
  const joined = await registry.join(ROOM, connectionOf("c1"));
  assert.equal(joined.ok, true);
  if (!joined.ok) return;

  // 服务端先有一份内容。
  const doc = registry.getRoomDoc(ROOM);
  assert.ok(doc);
  doc.getText("content").insert(0, "hello");

  // 客户端声明"我什么都没有" → 拿到整份。
  const request = syncRequestFrame(ROOM, emptyStateVector());
  const outcome = registry.handleFrame(ROOM, request, "c1");
  assert.equal(outcome.kind, "handled");
  if (outcome.kind !== "handled" || !outcome.response) return;
  const applied = new Y.Doc();
  Y.applyUpdate(applied, Buffer.from((outcome.response as { update: string }).update, "base64"));
  assert.equal(applied.getText("content").toString(), "hello");

  await registry.close();
});

test("注册表：更新广播给他人但不回发自己；awareness 同样不回发", async () => {
  const registry = new CollabRoomRegistry();
  await registry.join(ROOM, connectionOf("c1"));
  await registry.join(ROOM, connectionOf("c2"));

  const scratch = new Y.Doc();
  scratch.getText("content").insert(0, "x");
  const frame = updateFrame(ROOM, Y.encodeStateAsUpdate(scratch));
  const outcome = registry.handleFrame(ROOM, frame, "c1");
  assert.equal(outcome.kind, "handled");
  assert.equal(outcome.kind === "handled" ? outcome.broadcast?.length : 0, 1);

  const presence = awarenessFrame(ROOM, new Uint8Array([0])); // awareness 帧由 y-protocols 自行容错，服务端只转发
  const presenceOutcome = registry.handleFrame(ROOM, presence, "c2");
  assert.equal(
    presenceOutcome.kind === "handled" ? presenceOutcome.broadcast?.[0]?.type : "",
    "awareness",
  );

  await registry.close();
});

test("注册表：并发 join 同一房间只创建一个房间（先加入者的连接不能被丢在废弃房间里）", async () => {
  const registry = new CollabRoomRegistry();
  const [first, second] = await Promise.all([
    registry.join(ROOM, connectionOf("c1")),
    registry.join(ROOM, connectionOf("c2")),
  ]);
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.equal(registry.stats().rooms, 1);
  assert.equal(registry.stats().connections, 2);

  // 两个连接都必须能在同一房间发帧——这是"被丢进废弃房间"的直接症状检查。
  const scratch = new Y.Doc();
  scratch.getText("content").insert(0, "x");
  const frame = updateFrame(ROOM, Y.encodeStateAsUpdate(scratch));
  assert.equal(registry.handleFrame(ROOM, frame, "c1").kind, "handled");
  assert.equal(registry.handleFrame(ROOM, frame, "c2").kind, "handled");
  await registry.close();
});

test("注册表：越权与非法输入被拒绝（连接不在房间、房间不一致）", async () => {
  const registry = new CollabRoomRegistry();
  await registry.join(ROOM, connectionOf("c1"));
  assert.deepEqual(registry.handleFrame(ROOM, updateFrame(ROOM, new Uint8Array()), "stranger"), {
    kind: "rejected",
    reason: "连接不在该房间内",
  });
  const other = buildCollabRoomId({ kind: "file", resourceId: "b.ts", workspace: "local" });
  assert.equal(
    registry.handleFrame(ROOM, updateFrame(other, new Uint8Array()), "c1").kind,
    "rejected",
  );
  assert.equal((await registry.join("not-a-room", connectionOf("c9"))).ok, false);
  await registry.close();
});

test("注册表：房间数与连接数都有硬上限（不允许无限增长）", async () => {
  const registry = new CollabRoomRegistry({ maxConnectionsPerRoom: 2, maxRooms: 1 });
  await registry.join(ROOM, connectionOf("c1"));
  await registry.join(ROOM, connectionOf("c2"));
  const third = await registry.join(ROOM, connectionOf("c3"));
  assert.equal(third.ok, false);

  const other = buildCollabRoomId({ kind: "file", resourceId: "b.ts", workspace: "local" });
  assert.equal((await registry.join(other, connectionOf("c4"))).ok, false, "房间数上限必须生效");
  await registry.close();
});

test("注册表：空闲房间被回收（含落盘），活跃房间不被误杀", async () => {
  let now = 1_000;
  const writes: Uint8Array[] = [];
  const writer: CollabPersistenceWriter = {
    load: async () => null,
    write: async (snapshot) => {
      writes.push(snapshot);
    },
  };
  const registry = new CollabRoomRegistry({
    now: () => now,
    persistenceFactory: () => writer,
    roomIdleTtlMs: 1_000,
  });
  const active = buildCollabRoomId({ kind: "file", resourceId: "active.ts", workspace: "local" });
  const idle = buildCollabRoomId({ kind: "file", resourceId: "idle.ts", workspace: "local" });
  await registry.join(active, connectionOf("a1"));
  await registry.join(idle, connectionOf("i1"));
  const idleDoc = registry.getRoomDoc(idle);
  idleDoc?.getText("content").insert(0, "last edit");
  registry.leave(idle, "i1");

  now += 1_500;
  const evicted = await registry.sweep();
  assert.deepEqual(evicted, [idle]);
  assert.equal(registry.getRoomDoc(idle), null);
  assert.ok(registry.getRoomDoc(active), "有连接的房间不得被回收");
  assert.equal(writes.length, 1, "回收前必须做最后一次落盘");

  await registry.close();
});

test("注册表：keepAlive 的房间不被回收（例如有待落盘内容）", async () => {
  let now = 5_000;
  const registry = new CollabRoomRegistry({
    keepAlive: (roomId) => roomId === ROOM,
    now: () => now,
    roomIdleTtlMs: 100,
  });
  await registry.join(ROOM, connectionOf("c1"));
  registry.leave(ROOM, "c1");
  now += 10_000;
  assert.deepEqual(await registry.sweep(), []);
  await registry.close();
});

/** 起一个真实的 ws 服务，把帧转交给注册表；返回端口与关停函数。 */
async function startCollabServer(registry: CollabRoomRegistry) {
  const server = createServer();
  const wss = new WebSocketServer({ server });
  const sockets = new Map<string, WebSocket>();
  let nextId = 0;

  wss.on("connection", (socket) => {
    const connectionId = `sock-${(nextId += 1)}`;
    let joinedRoomId: string | null = null;
    socket.on("message", async (data) => {
      const parsed = parseCollabFrame(JSON.parse(data.toString()) as unknown);
      if (!parsed.ok) {
        // 非法帧：明确回错，不静默丢弃（否则客户端会一直等）。
        socket.send(JSON.stringify({ error: parsed.error, type: "error" }));
        return;
      }
      const frame = parsed.frame;
      if (joinedRoomId === null) {
        const joined = await registry.join(frame.roomId, connectionOf(connectionId, "user-1"));
        if (!joined.ok) {
          socket.send(JSON.stringify({ error: joined.error, type: "error" }));
          return;
        }
        joinedRoomId = frame.roomId;
        sockets.set(connectionId, socket);
        socket.send(encodeCollabFrame(joined.response));
      }
      const outcome = registry.handleFrame(frame.roomId, frame, connectionId);
      if (outcome.kind === "rejected") {
        socket.send(JSON.stringify({ error: outcome.reason, type: "error" }));
        return;
      }
      if (outcome.response) socket.send(encodeCollabFrame(outcome.response));
      for (const target of outcome.broadcast ?? []) {
        for (const [id, peerSocket] of sockets) {
          if (id === connectionId) continue;
          peerSocket.send(encodeCollabFrame(target));
        }
      }
    });
    socket.on("close", () => {
      if (joinedRoomId) registry.leave(joinedRoomId, connectionId);
      sockets.delete(connectionId);
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return {
    port,
    async stop() {
      for (const socket of sockets.values()) socket.close();
      await new Promise<void>((resolve) => wss.close(() => resolve()));
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

/** 一个最小协同客户端：把本地帧发给服务端，把服务端帧交给本地房间。 */
function createClient(port: number, clientId: number, userId: string) {
  const room = new CollabRoom({ clientId, roomId: ROOM, user: { id: userId } });
  const socket = new WebSocket(`ws://127.0.0.1:${port}`);
  const received: CollabFrame[] = [];
  let open = false;
  const outbox: string[] = [];

  room.onDocumentChange((change) => {
    if (change.origin !== "local") return;
    const payload = encodeCollabFrame(updateFrame(ROOM, change.update));
    if (open) socket.send(payload);
    else outbox.push(payload);
  });
  socket.on("message", (data) => {
    const parsed = parseCollabFrame(JSON.parse(data.toString()) as unknown);
    if (!parsed.ok) return;
    received.push(parsed.frame);
    room.applyFrame(parsed.frame);
  });
  socket.on("open", () => {
    open = true;
    for (const payload of outbox.splice(0)) socket.send(payload);
    socket.send(encodeCollabFrame(syncRequestFrame(ROOM, room.stateVector())));
  });

  return {
    received,
    room,
    async waitForOpen() {
      if (open) return;
      await new Promise<void>((resolve) => socket.once("open", () => resolve()));
    },
    close() {
      socket.close();
      room.destroy();
    },
  };
}

function waitFor(predicate: () => boolean, timeoutMs = 2_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (predicate()) {
        clearInterval(timer);
        resolve();
        return;
      }
      if (Date.now() - started > timeoutMs) {
        clearInterval(timer);
        reject(new Error("等待超时"));
      }
    }, 10);
  });
}

test("真 WebSocket 闭环：两个客户端并发编辑同一文档，最终收敛", async () => {
  const registry = new CollabRoomRegistry();
  const server = await startCollabServer(registry);
  const alice = createClient(server.port, 101, "alice");
  const bob = createClient(server.port, 102, "bob");

  try {
    await alice.waitForOpen();
    await bob.waitForOpen();

    alice.room.doc.getText("content").insert(0, "hello");
    bob.room.doc.getText("content").insert(0, "world ");

    await waitFor(
      () =>
        alice.room.doc.getText("content").toString() ===
          bob.room.doc.getText("content").toString() &&
        alice.room.doc.getText("content").length === "hello".length + "world ".length,
    );

    const serverDoc = registry.getRoomDoc(ROOM);
    assert.equal(
      serverDoc?.getText("content").toString(),
      alice.room.doc.getText("content").toString(),
    );
    assert.match(alice.room.doc.getText("content").toString(), /hello/u);
    assert.match(alice.room.doc.getText("content").toString(), /world /u);
  } finally {
    alice.close();
    bob.close();
    await server.stop();
    await registry.close();
  }
});

test("真 WebSocket 闭环：在线状态能互相看见，且不写进文档", async () => {
  const registry = new CollabRoomRegistry();
  const server = await startCollabServer(registry);
  const alice = createClient(server.port, 201, "alice");
  const bob = createClient(server.port, 202, "bob");

  try {
    await alice.waitForOpen();
    await bob.waitForOpen();
    const beforeBytes = Y.encodeStateAsUpdate(bob.room.doc);
    bob.room.updateLocalPresence({ viewing: "src/app.ts" });
    const wire = encodeCollabFrame(awarenessFrame(ROOM, bob.room.encodeLocalAwareness()));
    await new Promise<void>((resolve) => {
      // 直接走服务端连接：这里复用客户端已有的 socket 语义（presence 不属于文档变更，不会被 onDocumentChange 带走）。
      const socket = new WebSocket(`ws://127.0.0.1:${server.port}`);
      socket.on("open", () => {
        socket.send(encodeCollabFrame(syncRequestFrame(ROOM, new Uint8Array(0))));
        socket.send(wire);
        setTimeout(() => {
          socket.close();
          resolve();
        }, 200);
      });
    });

    await waitFor(() => alice.room.peers().some((peer) => peer.userId === "bob"));
    const bobPeer = alice.room.peers().find((peer) => peer.userId === "bob");
    assert.equal(bobPeer?.viewing, "src/app.ts");
    assert.deepEqual(
      [...Y.encodeStateAsUpdate(bob.room.doc)],
      [...beforeBytes],
      "awareness 不得改变文档",
    );
  } finally {
    alice.close();
    bob.close();
    await server.stop();
    await registry.close();
  }
});

test("房间 id：资源 id 允许含冒号（Windows 盘符路径必须能工作）", () => {
  assert.ok(parseCollabRoomId(ROOM));
  // 只按前两个冒号切分：Windows 盘符路径（`C:` + 反斜杠）里的冒号不能被当作分隔符。
  assert.deepEqual(parseCollabRoomId(`${ROOM}:extra`), {
    kind: "file",
    resourceId: "src/app.ts:extra",
    workspace: "local",
  });
  const windowsPath = "C:" + String.fromCharCode(92) + "repo" + String.fromCharCode(92) + "a.ts";
  const windowsRoom = buildCollabRoomId({
    kind: "file",
    resourceId: windowsPath,
    workspace: "local",
  });
  assert.equal(parseCollabRoomId(windowsRoom)?.resourceId, windowsPath);
});
