import assert from "node:assert/strict";
import test from "node:test";
import * as Y from "yjs";
import {
  CollabHub,
  CollabRoom,
  buildCollabRoomId,
  syncRequestFrame,
  updateFrame,
  type CollabFrame,
} from "../src/index.js";

/**
 * 进程内协作 hub（PRD-Luan-Work.md FR-5，桌面端多窗口）。
 *
 * 与 WebSocket 版共用同一个房间注册表，所以这里只需要钉住"进程内特有"的行为：
 * 首帧声明房间、不回发发送者、订阅退订即离开房间、上限与回收仍然生效。
 */

const ROOM = buildCollabRoomId({ kind: "composer", resourceId: "draft", workspace: "local" });

function createSubscriber(hub: CollabHub, id: string) {
  const received: CollabFrame[] = [];
  const errors: string[] = [];
  const session = hub.subscribe({
    id,
    userId: id,
    onFrame: (frame) => received.push(frame),
  });
  return { errors, received, session };
}

test("首帧声明房间：订阅后立刻拿到服务端现状", async () => {
  const hub = new CollabHub();
  const alice = createSubscriber(hub, "alice");
  assert.equal(
    await alice.session.send(syncRequestFrame(ROOM, Y.encodeStateVector(new Y.Doc()))),
    true,
  );
  assert.equal(alice.received.length, 1);
  assert.equal(alice.received[0]?.type, "sync-response");
  void hub.dispose();
});

test("广播：更新发给他人的同时不回发自己；两个订阅者收敛", async () => {
  const hub = new CollabHub();
  const alice = createSubscriber(hub, "alice");
  const bob = createSubscriber(hub, "bob");
  await alice.session.send(syncRequestFrame(ROOM, Y.encodeStateVector(new Y.Doc())));
  await bob.session.send(syncRequestFrame(ROOM, Y.encodeStateVector(new Y.Doc())));

  const doc = new Y.Doc();
  doc.getText("content").insert(0, "hi");
  const before = alice.received.length;
  await alice.session.send(updateFrame(ROOM, Y.encodeStateAsUpdate(doc)));

  assert.equal(alice.received.length, before, "不得回发发送者");
  assert.equal(bob.received.at(-1)?.type, "update");

  // bob 收到的增量能真正应用（与真实链路一致）。
  const applied = new Y.Doc();
  const frame = bob.received.at(-1);
  if (frame?.type === "update") {
    Y.applyUpdate(applied, Buffer.from(frame.update, "base64"));
  }
  assert.equal(applied.getText("content").toString(), "hi");
  void hub.dispose();
});

test("订阅退订后离开房间；不得中途切换房间", async () => {
  const hub = new CollabHub();
  const alice = createSubscriber(hub, "alice");
  const bob = createSubscriber(hub, "bob");
  await alice.session.send(syncRequestFrame(ROOM, Y.encodeStateVector(new Y.Doc())));
  await bob.session.send(syncRequestFrame(ROOM, Y.encodeStateVector(new Y.Doc())));
  assert.equal(hub.stats().connections, 2);

  const other = buildCollabRoomId({ kind: "composer", resourceId: "other", workspace: "local" });
  assert.equal(
    await bob.session.send(syncRequestFrame(other, Y.encodeStateVector(new Y.Doc()))),
    false,
  );

  bob.session.close();
  assert.equal(hub.stats().connections, 1);
  void hub.dispose();
});

test("上限与回收仍然生效（hub 不绕过房间注册表的约束）", async () => {
  let now = 1_000;
  const hub = new CollabHub({ now: () => now, roomIdleTtlMs: 100 });
  const alice = createSubscriber(hub, "alice");
  await alice.session.send(syncRequestFrame(ROOM, Y.encodeStateVector(new Y.Doc())));
  alice.session.close();

  now += 1_000;
  assert.deepEqual(await hub.sweep(), [ROOM]);
  assert.equal(hub.stats().rooms, 0);
  await hub.dispose();
});

test("房间里的两个人真的收敛（两个 Y.Doc 经 hub 往返）", async () => {
  const hub = new CollabHub();
  const aliceRoom = new CollabRoom({ clientId: 1, roomId: ROOM, user: { id: "alice" } });
  const bobRoom = new CollabRoom({ clientId: 2, roomId: ROOM, user: { id: "bob" } });
  const alice = createSubscriber(hub, "alice");
  const bob = createSubscriber(hub, "bob");

  await alice.session.send(syncRequestFrame(ROOM, aliceRoom.stateVector()));
  await bob.session.send(syncRequestFrame(ROOM, bobRoom.stateVector()));
  // 把各自收到的帧应用到本地房间（等价于真实客户端做的事）。
  for (const frame of alice.received) aliceRoom.applyFrame(frame);
  for (const frame of bob.received) bobRoom.applyFrame(frame);

  // 用整份状态：这里是进程内测试，省体积没意义；而"增量算空"是很容易犯的错（state vector 取的时机）。
  aliceRoom.doc.getText("content").insert(0, "hello ");
  await alice.session.send(updateFrame(ROOM, Y.encodeStateAsUpdate(aliceRoom.doc)));
  bobRoom.doc.getText("content").insert(0, "world");
  await bob.session.send(updateFrame(ROOM, Y.encodeStateAsUpdate(bobRoom.doc)));

  for (const frame of alice.received) aliceRoom.applyFrame(frame);
  for (const frame of bob.received) bobRoom.applyFrame(frame);

  assert.equal(
    aliceRoom.doc.getText("content").toString(),
    bobRoom.doc.getText("content").toString(),
  );
  assert.match(aliceRoom.doc.getText("content").toString(), /hello |world/u);

  alice.session.close();
  bob.session.close();
  aliceRoom.destroy();
  bobRoom.destroy();
  void hub.dispose();
});
