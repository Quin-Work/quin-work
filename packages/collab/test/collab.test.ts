import assert from "node:assert/strict";
import test from "node:test";
import * as Y from "yjs";
import { applyAwarenessUpdate, encodeAwarenessUpdate } from "y-protocols/awareness";
import {
  CollabDiskSerializer,
  CollabRoom,
  PEER_STALE_AFTER_MS,
  awarenessFrame,
  buildCollabRoomId,
  fromBase64,
  parseCollabFrame,
  parseCollabRoomId,
  syncRequestFrame,
  syncResponseFrame,
  updateFrame,
  type CollabPersistenceWriter,
  type CollabFrame,
} from "../src/index.js";

/**
 * CRDT 协同（PRD-Quin-Work.md FR-5）。
 *
 * 这些断言是**协同语义的可执行规格**：收敛、离线合并、非法帧隔离、在线状态过期、单一写者。
 * 用一个 `Y.Text` 当"共享文档"，两个房间当两个人——所有交互都通过帧（base64）走，
 * 与真实传输同一条路径，避免"只测了内存直连"。
 */

const ROOM = buildCollabRoomId({ kind: "file", resourceId: "src/app.ts", workspace: "local" });

function withText(room: CollabRoom, initial: string): Y.Text {
  const text = room.doc.getText("content");
  if (initial.length > 0 && text.length === 0) {
    room.applyLocal(Y.encodeStateAsUpdate(room.doc));
    text.insert(0, initial);
  }
  return text;
}

/** 把 a 的本地更新推给 b（模拟一次网络往返）。 */
function push(room: CollabRoom, frame: CollabFrame): void {
  room.applyFrame(JSON.parse(JSON.stringify(frame)) as unknown);
}

test("协议：房间 id 解析与构造自洽，非法 id 一律拒绝", () => {
  assert.deepEqual(parseCollabRoomId(ROOM), {
    kind: "file",
    resourceId: "src/app.ts",
    workspace: "local",
  });
  for (const bad of [
    "",
    "local",
    "local:file",
    "local:file:",
    ":file:x",
    "local::x",
    "local:other:x",
  ]) {
    assert.equal(parseCollabRoomId(bad), null, bad);
  }
  assert.throws(() => buildCollabRoomId({ kind: "file", resourceId: "", workspace: "local" }));
});

test("协议：非法帧被拒绝且带原因（不抛异常、不进房间）", () => {
  const cases: unknown[] = [
    null,
    { roomId: ROOM, type: "update" },
    { roomId: ROOM, type: "update", update: "not base64!!" },
    { roomId: ROOM, type: "unknown", update: "AAAA" },
    { roomId: "bad", type: "update", update: "AAAA" },
    { extra: true, roomId: ROOM, type: "update", update: "AAAA" },
  ];
  for (const raw of cases) {
    const parsed = parseCollabFrame(raw);
    assert.equal(parsed.ok, false, JSON.stringify(raw));
    if (!parsed.ok) assert.ok(parsed.error.length > 0, "必须给出原因");
  }
  const frame = updateFrame(ROOM, new Uint8Array([1, 2, 3]));
  assert.equal(parseCollabFrame(frame).ok, true);
  assert.deepEqual(
    fromBase64(frame.type === "update" ? frame.update : ""),
    new Uint8Array([1, 2, 3]),
  );
});

test("收敛：两人各自编辑后互换增量，最终文本一致（且等于期望结果）", () => {
  const a = new CollabRoom({ clientId: 1, roomId: ROOM, user: { id: "a" } });
  const b = new CollabRoom({ clientId: 2, roomId: ROOM, user: { id: "b" } });
  const textA = a.doc.getText("content");
  const textB = b.doc.getText("content");

  textA.insert(0, "hello");
  push(b, updateFrame(ROOM, Y.encodeStateAsUpdate(a.doc)));
  textB.insert(5, " world");
  textA.insert(0, ">> ");
  push(a, updateFrame(ROOM, Y.encodeStateAsUpdate(b.doc)));
  push(b, updateFrame(ROOM, Y.encodeStateAsUpdate(a.doc)));

  assert.equal(textA.toString(), textB.toString());
  assert.equal(textA.toString(), ">> hello world");

  a.destroy();
  b.destroy();
});

test("离线合并（FR-5.17）：断网各自编辑，重连用 state vector 只换增量", () => {
  const server = new CollabRoom({ clientId: 10, roomId: ROOM, user: { id: "server" } });
  withText(server, "base\n");

  const offline = new CollabRoom({ clientId: 11, roomId: ROOM, user: { id: "offline" } });
  push(offline, syncResponseFrame(ROOM, server.encodeUpdateSince(offline.stateVector())));

  // 离线期间双方各自改。
  offline.doc.getText("content").insert(offline.doc.getText("content").length, "offline-line\n");
  server.doc.getText("content").insert(0, "server-line\n");

  // 重连：离线端发出"我有什么"，服务端只回它缺的那部分。
  const request = syncRequestFrame(ROOM, offline.stateVector());
  assert.equal(parseCollabFrame(request).ok, true);
  push(offline, syncResponseFrame(ROOM, server.encodeUpdateSince(offline.stateVector())));
  push(server, updateFrame(ROOM, Y.encodeStateAsUpdate(offline.doc)));

  assert.equal(server.doc.getText("content").toString(), offline.doc.getText("content").toString());
  assert.match(server.doc.getText("content").toString(), /offline-line/u);
  assert.match(server.doc.getText("content").toString(), /server-line/u);

  server.destroy();
  offline.destroy();
});

test("乱序到达也收敛：先收到的后发更新，不改变最终结果", () => {
  const a = new CollabRoom({ clientId: 20, roomId: ROOM, user: { id: "a" } });
  const b = new CollabRoom({ clientId: 21, roomId: ROOM, user: { id: "b" } });
  const textA = a.doc.getText("content");
  textA.insert(0, "X");
  const first = Y.encodeStateAsUpdate(a.doc);
  // 关键：state vector 必须在第二次编辑**之前**取，否则算出来的增量为空（那就不是"乱序"了）。
  const baseVector = Y.encodeStateVector(a.doc);
  textA.insert(1, "Y");
  const delta = Y.encodeStateAsUpdate(a.doc, baseVector);

  // 后生成的增量先到（此时它还缺依赖，Yjs 会挂起等待），先生成的整份后到。
  push(b, updateFrame(ROOM, delta));
  push(b, updateFrame(ROOM, first));

  assert.equal(b.doc.getText("content").toString(), "XY");
  a.destroy();
  b.destroy();
});

test("房间隔离：别的房间的帧不生效", () => {
  const room = new CollabRoom({ clientId: 30, roomId: ROOM, user: { id: "a" } });
  const other = buildCollabRoomId({ kind: "file", resourceId: "other.ts", workspace: "local" });
  const encoded = Y.encodeStateAsUpdate(new Y.Doc());
  assert.equal(room.applyFrame(updateFrame(other, encoded)), false);
  assert.equal(room.applyFrame({ roomId: room.roomId, type: "update", update: "AAAA" }), true);
  room.destroy();
});

test("在线状态：能互相看见、带 viewing、过期后自动消失", () => {
  const a = new CollabRoom({ clientId: 40, roomId: ROOM, user: { id: "a", name: "Alice" } });
  const b = new CollabRoom({ clientId: 41, roomId: ROOM, user: { id: "b", name: "Bob" } });

  a.updateLocalPresence({ viewing: "src/app.ts" });
  b.applyFrame(awarenessFrame(ROOM, encodeAwarenessUpdate(a.awareness, [a.doc.clientID])));

  const now = Date.now();
  const peers = b.peers(now);
  // peers 含自己：UI 要用它渲染"我这边的光标/我在看什么"，排除自己由调用方决定。
  assert.equal(peers.length, 2);
  const alice = peers.find((peer) => peer.userId === "a");
  assert.equal(alice?.name, "Alice");
  assert.equal(alice?.viewing, "src/app.ts");
  assert.deepEqual(peers.map((peer) => peer.userId).sort(), ["a", "b"]);

  // 超过 TTL：仍留在 awareness 状态表里，但都不再算"在线"。
  assert.equal(b.peers(now + PEER_STALE_AFTER_MS + 1).length, 0);
  a.destroy();
  b.destroy();
});

test("awareness 不进文档：在线状态不会污染共享内容", () => {
  const a = new CollabRoom({ clientId: 50, roomId: ROOM, user: { id: "a" } });
  const b = new CollabRoom({ clientId: 51, roomId: ROOM, user: { id: "b" } });
  a.applyLocal(
    (() => {
      const text = a.doc.getText("content");
      text.insert(0, "content");
      return Y.encodeStateAsUpdate(a.doc);
    })(),
  );

  const before = Y.encodeStateAsUpdate(b.doc);
  b.applyFrame(awarenessFrame(ROOM, encodeAwarenessUpdate(a.awareness, [a.doc.clientID])));
  const after = Y.encodeStateAsUpdate(b.doc);
  assert.deepEqual([...after], [...before], "awareness 不应改变文档字节");
  a.destroy();
  b.destroy();
});

/** 内存 writer：记录每次落盘的字节，可注入一次失败。 */
function createWriter(options: { failOnce?: boolean } = {}) {
  const writes: Uint8Array[] = [];
  let failNext = options.failOnce === true;
  let loaded: Uint8Array | null = null;
  const writer: CollabPersistenceWriter = {
    load: async () => loaded,
    write: async (snapshot) => {
      if (failNext) {
        failNext = false;
        throw new Error("磁盘写失败");
      }
      writes.push(snapshot);
      loaded = snapshot;
    },
  };
  return { writer, writes };
}

test("单一序列化器（FR-5.13）：连续编辑合并成一次写，且写的是完整快照", async () => {
  const room = new CollabRoom({ clientId: 60, roomId: ROOM, user: { id: "a" } });
  const { writer, writes } = createWriter();
  const scheduled: (() => void)[] = [];
  const serializer = new CollabDiskSerializer({
    debounceMs: 50,
    room,
    schedule: (run) => {
      scheduled.push(run);
      return () => {
        const index = scheduled.indexOf(run);
        if (index >= 0) scheduled.splice(index, 1);
      };
    },
    writer,
  });
  await serializer.start(false);

  const text = room.doc.getText("content");
  text.insert(0, "a");
  text.insert(1, "b");
  text.insert(2, "c");
  assert.equal(serializer.stats().pendingWrite, true);
  assert.equal(writes.length, 0, "合并窗口内不应落盘");

  const pendingRuns = scheduled.splice(0, scheduled.length);
  for (const run of pendingRuns) run();
  await serializer.flush();

  assert.equal(writes.length, 1, "三次编辑应合并为一次写");
  const restored = new Y.Doc();
  Y.applyUpdate(restored, writes[0]!);
  assert.equal(restored.getText("content").toString(), "abc");
  assert.equal(serializer.stats().writeCount, 1);

  await serializer.stop();
  room.destroy();
});

test("单一序列化器：写失败保留待写标记并重试，错误向上抛", async () => {
  const room = new CollabRoom({ clientId: 61, roomId: ROOM, user: { id: "a" } });
  const { writer, writes } = createWriter({ failOnce: true });
  const serializer = new CollabDiskSerializer({ debounceMs: 10, room, writer });
  await serializer.start(false);

  room.doc.getText("content").insert(0, "x");
  await assert.rejects(() => serializer.flush(), /磁盘写失败/u);
  assert.equal(serializer.stats().pendingWrite, true, "失败后必须保留待写标记");

  await serializer.flush();
  assert.equal(writes.length, 1);
  assert.equal(serializer.stats().pendingWrite, false);

  await serializer.stop();
  room.destroy();
});

test("单一序列化器：冷启动从快照恢复；stop 会做最后一次落盘", async () => {
  const first = new CollabRoom({ clientId: 70, roomId: ROOM, user: { id: "a" } });
  const { writer } = createWriter();
  const serializerA = new CollabDiskSerializer({ debounceMs: 10, room: first, writer });
  await serializerA.start(false);
  first.doc.getText("content").insert(0, "persisted");
  await serializerA.stop();
  first.destroy();

  const second = new CollabRoom({ clientId: 71, roomId: ROOM, user: { id: "b" } });
  const serializerB = new CollabDiskSerializer({ debounceMs: 10, room: second, writer });
  await serializerB.start();
  assert.equal(second.doc.getText("content").toString(), "persisted");
  await serializerB.stop();
  second.destroy();
});

test("awareness 帧可被序列化器忽略：它不改变文档，因此不产生落盘", async () => {
  const room = new CollabRoom({ clientId: 80, roomId: ROOM, user: { id: "a" } });
  const { writer, writes } = createWriter();
  const serializer = new CollabDiskSerializer({ debounceMs: 10, room, writer });
  await serializer.start(false);

  room.applyFrame(awarenessFrame(ROOM, encodeAwarenessUpdate(room.awareness, [room.doc.clientID])));
  await serializer.flush();
  assert.equal(writes.length, 0, "只有在线状态变化时不该写盘");

  room.doc.getText("content").insert(0, "content");
  await serializer.flush();
  assert.equal(writes.length, 1);

  await serializer.stop();
  room.destroy();
});

test("applyAwarenessUpdate 从 y-protocols 直接可用（避免自建 presence 协议）", () => {
  const source = new CollabRoom({ clientId: 90, roomId: ROOM, user: { id: "src" } });
  const target = new CollabRoom({ clientId: 91, roomId: ROOM, user: { id: "dst" } });
  applyAwarenessUpdate(
    target.awareness,
    encodeAwarenessUpdate(source.awareness, [source.doc.clientID]),
    "remote",
  );
  assert.ok(target.peers().some((peer) => peer.userId === "src"));
  source.destroy();
  target.destroy();
});

/**
 * 房间 id 的**跨平台**形状（2026-09-22 真机回归）。
 *
 * 旧格式把 workspace 段限制成"无冒号无空白"，而真实环境里它可能是 Windows 盘符路径、
 * 带空格的路径或 `ssh://box` 这类身份串——于是 Windows 上每一个协同房间都构造失败，
 * 构造端抛错 → 批注入口一渲染就整块报错（错误边界接管整块界面）。
 *
 * 现在约定：**workspace 段转义后进首段**（首段永远不含冒号与空白），kind 是 `[a-z-]+`，
 * 余下全是 id（可以含冒号——Windows 文件路径就是这么用的），解析从左切。
 */
test("协议：Windows 盘符、带空格的路径、ssh 身份都能构造并原样解析回来", () => {
  const backslash = String.fromCharCode(92);
  const cases: Array<{ kind: "timeline" | "file"; resourceId: string; workspace: string }> = [
    { kind: "timeline", resourceId: "01J8Z0-session", workspace: `D:${backslash}projects${backslash}Quin` },
    { kind: "file", resourceId: "src/app.ts", workspace: "/Users/x/My Project" },
    { kind: "file", resourceId: "src/app.ts", workspace: "ssh://box" },
    { kind: "timeline", resourceId: "sess-1", workspace: "local" },
  ];
  for (const input of cases) {
    const roomId = buildCollabRoomId(input);
    assert.deepEqual(parseCollabRoomId(roomId), input, roomId);
  }
});

test("协议：id 段可以含冒号（Windows 文件路径就是这么用的），workspace 段被转义", () => {
  const backslash = String.fromCharCode(92);
  const windowsResource = `D:${backslash}repo${backslash}a.ts`;
  // id 含冒号：从左切分保证它原样保留
  const windowsFile = buildCollabRoomId({
    kind: "file",
    resourceId: windowsResource,
    workspace: "local",
  });
  assert.equal(parseCollabRoomId(windowsFile)?.resourceId, windowsResource);

  // workspace 含冒号/空格：转义后才能放进首段；解析时转回来
  const windowsWorkspace = `D:${backslash}projects${backslash}My Project`;
  const roomId = buildCollabRoomId({
    kind: "file",
    resourceId: "a.ts",
    workspace: windowsWorkspace,
  });
  assert.equal(
    roomId.slice(0, roomId.indexOf(":")).includes("D:"),
    false,
    "首段里不该再有裸冒号",
  );
  assert.deepEqual(parseCollabRoomId(roomId), {
    kind: "file",
    resourceId: "a.ts",
    workspace: windowsWorkspace,
  });

  // kind 必须是白名单里的词
  assert.equal(parseCollabRoomId("local:something:x"), null);
});

test("房间构造：Windows 路径的工作区不再是崩溃输入（2026-09-22 真机事故）", () => {
  const backslash = String.fromCharCode(92);
  const workspace = `D:${backslash}projects${backslash}Quin`;
  // 真机上是 composer 房间先炸的：workspace 直接拼进 id → 校验失败 → 渲染期抛错 → 整块界面被错误边界接管。
  const roomId = buildCollabRoomId({ kind: "composer", resourceId: "draft", workspace });
  const room = new CollabRoom({ clientId: 1, roomId, user: { id: "a" } });
  assert.equal(room.roomId, roomId);
  assert.deepEqual(parseCollabRoomId(roomId), {
    kind: "composer",
    resourceId: "draft",
    workspace,
  });

  // 同一个工作区的 timeline 房间也必须是合法输入（批注入口走这条）。
  const timelineRoomId = buildCollabRoomId({ kind: "timeline", resourceId: "sess-1", workspace });
  const timelineRoom = new CollabRoom({ clientId: 2, roomId: timelineRoomId, user: { id: "b" } });
  assert.equal(timelineRoom.roomId, timelineRoomId);
  room.destroy();
  timelineRoom.destroy();
});
