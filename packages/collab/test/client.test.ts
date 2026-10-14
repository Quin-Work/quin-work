import assert from "node:assert/strict";
import test, { after } from "node:test";
import * as Y from "yjs";
import {
  CollabClient,
  CollabRoom,
  buildCollabRoomId,
  encodeCollabFrame,
  parseCollabFrame,
  syncResponseFrame,
  type CollabSocketHandlers,
  type CollabSocketLike,
  type CollabClientStatus,
} from "../src/index.js";

/**
 * 协同客户端（PRD-Quin-Work.md FR-5.17）。
 *
 * 全部用**假 socket + 注入定时器**驱动：断线重连与节流这类行为如果依赖真实时间，
 * 测试要么慢要么随机失败，最后没人愿意跑。
 */

const ROOM_ID = buildCollabRoomId({ kind: "composer", resourceId: "draft", workspace: "local" });

/**
 * 房间必须在测试结束时销毁：它内部的 awareness 会起一个定时器，
 * 不销毁会让测试进程一直活着（表现为整份测试文件超时）。
 */
const createdRooms: CollabRoom[] = [];
after(() => {
  for (const room of createdRooms) room.destroy();
});

interface FakeSocket extends CollabSocketLike {
  closed?: { code?: number; reason?: string };
  sent: string[];
}

function createHarness() {
  const sockets: FakeSocket[] = [];
  let handlers: CollabSocketHandlers | null = null;
  const timers: { delayMs: number; run: () => void }[] = [];
  const room = new CollabRoom({ clientId: 1, roomId: ROOM_ID, user: { id: "me" } });
  createdRooms.push(room);

  const client = new CollabClient({
    room,
    socketFactory: (_url, nextHandlers) => {
      handlers = nextHandlers;
      const socket: FakeSocket = {
        close(code, reason) {
          socket.closed = { code, reason };
        },
        send(payload) {
          socket.sent.push(payload);
        },
        sent: [],
      };
      sockets.push(socket);
      return socket;
    },
    setTimeoutFn: (run, delayMs) => {
      const timer = { delayMs, run };
      timers.push(timer);
      return timer;
    },
    clearTimeoutFn: (handle) => {
      const index = timers.indexOf(handle as { delayMs: number; run: () => void });
      if (index >= 0) timers.splice(index, 1);
    },
  });

  const lastSocket = () => sockets.at(-1)!;
  const framesOf = (socket: FakeSocket) =>
    socket.sent
      .map((payload) => parseCollabFrame(JSON.parse(payload) as unknown))
      .flatMap((parsed) => (parsed.ok ? [parsed.frame] : []));

  return {
    client,
    framesOf,
    lastSocket,
    open() {
      handlers?.onOpen();
    },
    receive(frame: unknown) {
      handlers?.onMessage(encodeCollabFrame(frame as never));
    },
    receiveRaw(payload: string) {
      handlers?.onMessage(payload);
    },
    remoteClose(event?: { code?: number; reason?: string }) {
      handlers?.onClose(event);
    },
    room,
    runTimers() {
      const pending = timers.splice(0, timers.length);
      for (const timer of pending) timer.run();
      return pending.map((timer) => timer.delayMs);
    },
    sockets,
    timers,
  };
}

test("连接成功后立刻双向对齐：sync-request + 把自己已有的整份发上去 + awareness", () => {
  const harness = createHarness();
  harness.room.doc.getText("content").insert(0, "offline text");
  harness.client.start();
  harness.open();

  const frames = harness.framesOf(harness.lastSocket());
  assert.equal(frames[0]?.type, "sync-request");
  assert.equal(frames[1]?.type, "update");
  assert.equal(frames[2]?.type, "awareness");
  assert.equal(harness.client.currentStatus(), "connected");

  // 离线期间写的内容确实在被发出去的那一帧里。
  const applied = new Y.Doc();
  const update = frames[1];
  assert.equal(update?.type, "update");
  if (update?.type === "update") {
    Y.applyUpdate(applied, Buffer.from(update.update, "base64"));
    assert.equal(applied.getText("content").toString(), "offline text");
  }
});

test("远端增量被应用；服务端的错误帧不改变本地文档", () => {
  const harness = createHarness();
  harness.client.start();
  harness.open();

  const remote = new Y.Doc();
  remote.getText("content").insert(0, "from server");
  harness.receive(syncResponseFrame(ROOM_ID, Y.encodeStateAsUpdate(remote)));
  assert.equal(harness.room.doc.getText("content").toString(), "from server");

  const before = harness.room.snapshot();
  harness.receiveRaw(JSON.stringify({ error: "房间数已达上限", type: "error" }));
  assert.deepEqual([...harness.room.snapshot()], [...before]);
});

test("本地编辑即发；断线期间的编辑不发（重连靠全量 update 补齐）", () => {
  const harness = createHarness();
  harness.client.start();
  harness.open();
  harness.room.doc.getText("content").insert(0, "a");
  const connectedSends = harness.lastSocket().sent.length;
  assert.ok(connectedSends >= 4, "本地编辑应产生一帧 update");

  harness.remoteClose({ code: 1006, reason: "network" });
  const offlineSends = harness.lastSocket().sent.length;
  harness.room.doc.getText("content").insert(1, "b");
  assert.equal(harness.lastSocket().sent.length, offlineSends, "断线时不应尝试发送");

  // 重连：先建新 socket，再 open。
  harness.runTimers();
  const reconnected = harness.lastSocket();
  assert.notEqual(reconnected, harness.sockets[0]);
  harness.open();
  const frames = harness.framesOf(reconnected);
  const fullUpdate = frames.find((frame) => frame.type === "update");
  assert.ok(fullUpdate, "重连后必须把本地已有内容整份补上");
  const applied = new Y.Doc();
  if (fullUpdate?.type === "update") {
    Y.applyUpdate(applied, Buffer.from(fullUpdate.update, "base64"));
    assert.equal(applied.getText("content").toString(), "ab");
  }
});

test("重连退避：指数递增且有封顶，成功后退避计数归零", () => {
  const harness = createHarness();
  harness.client.start();
  harness.open();

  harness.remoteClose({ code: 1006 });
  const delays: number[] = [];
  for (let round = 0; round < 6; round += 1) {
    delays.push(...harness.runTimers());
    // 模拟"刚连上又断"：这样每一轮都会重新排程一次退避。
    harness.remoteClose({ code: 1006 });
  }
  assert.ok(delays[0]! >= 400, `首次退避应接近 base（实际 ${delays[0]}）`);
  assert.ok(delays[1]! > delays[0]!, "退避必须递增");
  assert.ok(Math.max(...delays) <= 15_000, "退避必须封顶");

  // 连上之后计数归零：下一次断线又从最短期开始。
  // 先排干上一轮遗留的重连定时器——实现有意不叠加多个重连定时器，这是对的。
  harness.runTimers();
  harness.open();
  harness.remoteClose({ code: 1006 });
  const afterSuccess = harness.runTimers();
  assert.ok(
    afterSuccess[0]! < Math.min(...delays.slice(1)),
    `成功连接后退避应重新开始：afterSuccess=${JSON.stringify(afterSuccess)} delays=${JSON.stringify(delays)}`,
  );
});

test("状态可订阅；close() 之后不再重连", () => {
  const harness = createHarness();
  const seen: CollabClientStatus[] = [];
  harness.client.onStatusChange((status) => seen.push(status));

  harness.client.start();
  harness.open();
  harness.remoteClose({ code: 1006, reason: "flaky" });
  harness.client.close();

  assert.deepEqual(
    seen,
    ["connecting", "connected", "reconnecting", "closed"],
    `实际 ${JSON.stringify(seen)}`,
  );
  assert.deepEqual(harness.runTimers(), [], "关闭后不应再排程重连");
  const socketsAtClose = harness.sockets.length;
  harness.runTimers();
  assert.equal(harness.sockets.length, socketsAtClose, "关闭后不得再新建连接");
});

test("close()：连接还在时主动关闭 socket 并停止重连", () => {
  const harness = createHarness();
  harness.client.start();
  harness.open();
  harness.client.close();
  assert.deepEqual(harness.lastSocket().closed, { code: 1000, reason: "client closed" });
  assert.equal(harness.client.currentStatus(), "closed");
});

test("awareness 节流：连续更新只发首帧 + 一次尾帧", () => {
  const harness = createHarness();
  harness.client.start();
  harness.open();
  const before = harness.lastSocket().sent.length;

  harness.client.updatePresence({ viewing: "a.ts" });
  harness.client.updatePresence({ viewing: "b.ts" });
  harness.client.updatePresence({ viewing: "c.ts" });
  const afterBurst = harness.lastSocket().sent.length - before;
  assert.equal(afterBurst, 1, `节流窗口内只应发一帧，实际 ${afterBurst}`);

  harness.runTimers();
  const afterTrailing = harness.lastSocket().sent.length - before;
  assert.equal(afterTrailing, 2, `节流窗口结束应补发最后一帧（累计 ${afterTrailing}）`);

  const frames = harness
    .framesOf(harness.lastSocket())
    .slice(before)
    .filter((frame) => frame.type === "awareness");
  assert.equal(frames.length, 2, `窗口内应恰好两帧 awareness，实际 ${frames.length}`);
  assert.equal(harness.room.peers().find((peer) => peer.userId === "me")?.viewing, "c.ts");
});

test("stats 记录收发与重连次数（观测用）", () => {
  const harness = createHarness();
  harness.client.start();
  harness.open();
  harness.remoteClose({ code: 1006 });
  harness.runTimers();
  harness.open();

  const stats = harness.client.stats();
  assert.equal(stats.status, "connected");
  assert.equal(stats.reconnects, 1);
  assert.ok(stats.sent > 0);
});
