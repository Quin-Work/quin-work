import assert from "node:assert/strict";
import test, { after } from "node:test";
import { CollabRoom, awarenessFrame, encodeCollabFrame } from "@quin/collab";
import { encodeAwarenessUpdate } from "y-protocols/awareness";
import {
  resetCollabSessionForTests,
  useCollabSessionStore,
} from "../src/collab/collabSessionStore.js";

/**
 * 协作会话的 UI 接线（PRD-Quin-Work.md FR-5.5 / FR-5.10）。
 *
 * 断言的是**产品语义**而不是实现细节：端点缺失要说"不可用"、同一房间不重建连接、
 * 在线者名单来自 awareness、离开要断开。socket 全部是假的，所以这些断言不依赖网络与时间。
 */

const ROOM_ID = "local:composer:draft";

interface FakeSocket {
  closed?: { code?: number };
  sent: string[];
}

function createSocketHarness() {
  const sockets: FakeSocket[] = [];
  let handlers: {
    onClose(event?: { code?: number }): void;
    onMessage(payload: string): void;
    onOpen(): void;
  } | null = null;
  return {
    handlers: () => handlers!,
    socketFactory: (_url: string, nextHandlers: never) => {
      handlers = nextHandlers as typeof handlers;
      const socket: FakeSocket = {
        close(code) {
          socket.closed = { code };
        },
        send(payload) {
          socket.sent.push(payload);
        },
        sent: [],
      };
      sockets.push(socket);
      return socket;
    },
    sockets,
  };
}

after(() => {
  resetCollabSessionForTests();
});

test("有 URL 的宿主用 endpoint 传输（Web 端形态）", () => {
  resetCollabSessionForTests();
  useCollabSessionStore.getState().open({
    clientId: 3,
    roomId: ROOM_ID,
    self: { id: "me" },
    transport: { endpoint: "ws://127.0.0.1:1/ws/collab" },
  });
  // endpoint 分支用默认 socket 工厂（真 WebSocket），所以这里只断言"房间建起来、进入连接中"，
  // 不假装握手成功——那是 socketFactory 分支（上面几条）覆盖的事。
  assert.equal(useCollabSessionStore.getState().status, "connecting");
  assert.ok(useCollabSessionStore.getState().room);
  assert.equal(useCollabSessionStore.getState().roomId, ROOM_ID);
  useCollabSessionStore.getState().close();
});

test("端点缺失时如实进入 unavailable：不建房间、不连 socket", () => {
  resetCollabSessionForTests();
  const harness = createSocketHarness();
  useCollabSessionStore
    .getState()
    .open({ clientId: 1, roomId: ROOM_ID, self: { id: "me" }, transport: null });

  const state = useCollabSessionStore.getState();
  assert.equal(state.status, "unavailable");
  assert.equal(state.room, null);
  assert.equal(harness.sockets.length, 0);
});

test("有端点时建房间并连接：状态随 socket 生命周期变化，自己出现在参与者里", () => {
  resetCollabSessionForTests();
  const harness = createSocketHarness();
  useCollabSessionStore.getState().open({
    clientId: 7,
    roomId: ROOM_ID,
    self: { id: "me", name: "Me" },
    transport: { socketFactory: harness.socketFactory },
  });

  assert.equal(useCollabSessionStore.getState().status, "connecting");
  harness.handlers().onOpen();
  assert.equal(useCollabSessionStore.getState().status, "connected");

  const participants = useCollabSessionStore.getState().participants;
  assert.equal(participants.length, 1);
  assert.equal(participants[0]?.isSelf, true);
  assert.equal(participants[0]?.userId, "me");
});

test("同一房间重复 open 不重建连接（否则会丢掉正在编辑的文档）", () => {
  resetCollabSessionForTests();
  const harness = createSocketHarness();
  const open = () =>
    useCollabSessionStore.getState().open({
      clientId: 7,
      roomId: ROOM_ID,
      self: { id: "me" },
      transport: { socketFactory: harness.socketFactory },
    });
  open();
  const firstRoom = useCollabSessionStore.getState().room;
  open();
  assert.equal(harness.sockets.length, 1, "不得重建 socket");
  assert.equal(useCollabSessionStore.getState().room, firstRoom, "不得重建房间");
});

test("他人的 awareness 会出现在参与者里（且不标成自己）", () => {
  resetCollabSessionForTests();
  const harness = createSocketHarness();
  useCollabSessionStore.getState().open({
    clientId: 7,
    roomId: ROOM_ID,
    self: { id: "me", name: "Me" },
    transport: { socketFactory: harness.socketFactory },
  });
  harness.handlers().onOpen();

  // 造一个"别人"的房间，用它的 awareness 增量生成一帧，再走**帧通道**注入——
  // 与真实链路一致（客户端只 applyFrame，不碰内部状态）。
  const peer = new CollabRoom({
    clientId: 99,
    roomId: ROOM_ID,
    user: { id: "peer", name: "Peer" },
  });
  try {
    const frame = awarenessFrame(
      ROOM_ID,
      encodeAwarenessUpdate(peer.awareness, [peer.doc.clientID]),
    );
    harness.handlers().onMessage(encodeCollabFrame(frame));

    const participants = useCollabSessionStore.getState().participants;
    assert.equal(participants.length, 2);
    const other = participants.find((participant) => !participant.isSelf);
    assert.equal(other?.userId, "peer");
    assert.equal(other?.name, "Peer");
    assert.equal(participants.filter((participant) => participant.isSelf).length, 1);
  } finally {
    peer.destroy();
  }
});

test("close() 断开连接并清空状态", () => {
  resetCollabSessionForTests();
  const harness = createSocketHarness();
  useCollabSessionStore.getState().open({
    clientId: 7,
    roomId: ROOM_ID,
    self: { id: "me" },
    transport: { socketFactory: harness.socketFactory },
  });
  harness.handlers().onOpen();
  useCollabSessionStore.getState().close();

  const state = useCollabSessionStore.getState();
  assert.equal(state.status, "closed");
  assert.equal(state.room, null);
  assert.equal(state.roomId, null);
  assert.deepEqual(harness.sockets[0]?.closed, { code: 1000 });
});

/**
 * 回归：**同一个房间、等价的传输**不得重建连接（2026-09-22 真机事故）。
 *
 * 事故经过：`useCollabComposerRoom` 每次渲染都新建一个 transport 对象，而它是那个 effect 的依赖
 * ——于是 effect 每渲染一次就重跑 `open()`：teardown + 新 Y.Doc + 写 store → 触发渲染 → 再来一遍。
 * 表现是 composer 整块 "Maximum update depth exceeded"，而错误卡片每次点名不同的 Radix 子组件
 * （它们只是先撞上 React 深度上限的受害者）。
 *
 * 这条用例钉住两层防空：① 传输按**结构**比较，调用方传新对象不重建；② 真的换了传输（endpoint
 * 变了）才重建——否则"切到另一个协作端点"会静默失效。
 */
test("同一房间 + 等价传输：不重建连接（新对象也一样）", () => {
  resetCollabSessionForTests();
  const harness = createSocketHarness();
  useCollabSessionStore.getState().open({
    clientId: 7,
    roomId: ROOM_ID,
    self: { id: "me" },
    transport: { socketFactory: harness.socketFactory as never },
  });
  const firstRoom = useCollabSessionStore.getState().room;
  assert.ok(firstRoom);

  // 语义相同但**身份不同**的 transport 对象：模拟"每次渲染新建一个"的调用方
  useCollabSessionStore.getState().open({
    clientId: 7,
    roomId: ROOM_ID,
    self: { id: "me" },
    transport: { socketFactory: harness.socketFactory as never },
  });
  assert.equal(useCollabSessionStore.getState().room, firstRoom, "等价传输不该换房间");
  assert.equal(harness.sockets.length, 1, "也不该多开一条连接");
  useCollabSessionStore.getState().close();
});

test("换了传输（endpoint 不同）：必须重建，不能把新端点静默忽略", () => {
  resetCollabSessionForTests();
  useCollabSessionStore.getState().open({
    clientId: 8,
    roomId: ROOM_ID,
    self: { id: "me" },
    transport: { endpoint: "ws://127.0.0.1:1/ws/collab" },
  });
  const firstRoom = useCollabSessionStore.getState().room;
  useCollabSessionStore.getState().open({
    clientId: 8,
    roomId: ROOM_ID,
    self: { id: "me" },
    transport: { endpoint: "ws://127.0.0.1:2/ws/collab" },
  });
  assert.notEqual(useCollabSessionStore.getState().room, firstRoom);
  useCollabSessionStore.getState().close();
});
