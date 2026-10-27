import { describe, expect, it } from "vitest";
import {
  CollabRoomRegistry,
  broadcastTargets,
  encodeCollabFrame,
  parseCollabFrame,
  parseCollabRoomId,
  updateFrame,
} from "./contract.js";
import { exampleCollabRoomId, exampleJoinAndSync, exampleParseRoomId } from "./contract.example.js";

const connection = { id: "c1", userId: "alice" };

/**
 * collab 契约：房间标识、线协议帧、房间生命周期。
 * 这里不建真实 socket——注册表就是服务端语义本身，传输层只是它的搬运工。
 */

describe("collab contract", () => {
  it("round-trips a room id whose workspace contains a colon", () => {
    const parsed = exampleParseRoomId(exampleCollabRoomId);
    expect(parsed).toEqual({
      kind: "file",
      resourceId: "src/app.ts",
      workspace: "D:\\projects\\Quin",
    });
    // 首段被转义，因此第一个冒号一定是分隔符。
    expect(exampleCollabRoomId.startsWith("D%3A%5Cprojects%5CQuin:file:")).toBe(true);
    expect(parseCollabRoomId("local:file:")).toBeNull();
    expect(parseCollabRoomId("not-a-room-id")).toBeNull();
  });

  it("encodes frames the parser accepts and rejects malformed payloads", () => {
    const frame = updateFrame(exampleCollabRoomId, new Uint8Array([1, 2, 3]));
    expect(parseCollabFrame(JSON.parse(encodeCollabFrame(frame)))).toEqual({ ok: true, frame });
    expect(parseCollabFrame({ ...frame, update: "not base64!" })).toMatchObject({ ok: false });
    expect(parseCollabFrame({ ...frame, roomId: "bad" })).toMatchObject({ ok: false });
  });

  it("answers a sync request with the room's current state", async () => {
    const registry = new CollabRoomRegistry();
    try {
      const response = await exampleJoinAndSync(registry, connection);
      expect(response).toMatchObject({ roomId: exampleCollabRoomId, type: "sync-response" });
      expect(registry.stats()).toEqual({ connections: 1, rooms: 1 });
    } finally {
      await registry.close();
    }
  });

  it("rejects frames from a connection that never joined the room", async () => {
    const registry = new CollabRoomRegistry();
    try {
      const joined = await registry.join(exampleCollabRoomId, connection);
      expect(joined.ok).toBe(true);
      expect(
        registry.handleFrame(
          exampleCollabRoomId,
          updateFrame(exampleCollabRoomId, new Uint8Array()),
          "intruder",
        ),
      ).toEqual({
        kind: "rejected",
        reason: "连接不在该房间内",
      });
      expect(broadcastTargets(new Map([[connection.id, connection]]), connection.id)).toEqual([]);
    } finally {
      await registry.close();
    }
  });

  it("evicts an empty room after the idle TTL", async () => {
    let now = 1_000;
    const registry = new CollabRoomRegistry({ now: () => now, roomIdleTtlMs: 50 });
    try {
      await registry.join(exampleCollabRoomId, connection);
      registry.leave(exampleCollabRoomId, connection.id);
      now += 100;
      expect(await registry.sweep()).toEqual([exampleCollabRoomId]);
      expect(registry.stats()).toEqual({ connections: 0, rooms: 0 });
      expect(registry.getRoomDoc(exampleCollabRoomId)).toBeNull();
    } finally {
      await registry.close();
    }
  });

  it("rejects joining an unparsable room id", async () => {
    const registry = new CollabRoomRegistry();
    try {
      await expect(registry.join("bad", connection)).resolves.toEqual({
        ok: false,
        error: "房间 id 不合法",
      });
    } finally {
      await registry.close();
    }
  });
});
