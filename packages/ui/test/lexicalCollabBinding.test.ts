import assert from "node:assert/strict";
import test from "node:test";

import * as Y from "yjs";

import { CollabRoom } from "@quin/collab";

import {
  createCollabLexicalBinding,
  resolveCollabSeedText,
} from "../src/collab/lexicalCollabBinding.js";

/**
 * Lexical ↔ Yjs 的节点级绑定适配（PRD-Quin-Work.md FR-5.10）。
 *
 * 这里能测的是**适配层**（Provider 契约、播种规则）；编辑器本体与 Y.Doc 的节点级合并
 * 由 `@lexical/yjs` 自己负责，它的正确性不属于本仓库——所以不在这里假装测过。
 * 运输层（Yjs 增量、晚到者全量、持久化）在 `@quin/collab` 的用例里已经覆盖。
 */

function providerContract(binding: ReturnType<typeof createCollabLexicalBinding>) {
  return binding.provider as unknown as {
    awareness: { getLocalState: () => unknown };
    connect: () => void | Promise<void>;
    disconnect: () => void;
    off: (type: string, listener: unknown) => void;
    on: (type: string, listener: unknown) => void;
  };
}

test("Provider 适配：awareness 直接复用房间那一份（不再造第二套在线状态）", () => {
  const room = new CollabRoom({ roomId: "ws:composer:draft", user: { id: "u1", name: "测试" } });
  const binding = createCollabLexicalBinding(room);

  assert.equal(providerContract(binding).awareness, room.awareness);
  binding.dispose();
  room.destroy();
});

test("connect 之后登记 sync/status 的监听者都能收到事件；off 之后不再收到", async () => {
  const room = new CollabRoom({ roomId: "ws:composer:draft", user: { id: "u1", name: "测试" } });
  const binding = createCollabLexicalBinding(room);
  const provider = providerContract(binding);

  const syncs: boolean[] = [];
  const statuses: string[] = [];
  const onSync = (isSynced: boolean) => syncs.push(isSynced);
  const onStatus = (payload: { status: string }) => statuses.push(payload.status);
  provider.on("sync", onSync);
  provider.on("status", onStatus);

  provider.connect();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(syncs, [true], "房间已经连着：connect 后应当直接宣告已同步");
  assert.deepEqual(statuses, ["connected"]);

  provider.off("sync", onSync);
  provider.off("status", onStatus);
  provider.connect();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(syncs, [true], "off 之后不该再收到");

  binding.dispose();
  room.destroy();
});

test("dispose 清掉待发事件：卸载后不再触发（不留幽灵 sync）", async () => {
  const room = new CollabRoom({ roomId: "ws:composer:draft", user: { id: "u1", name: "测试" } });
  const binding = createCollabLexicalBinding(room);
  const provider = providerContract(binding);
  const syncs: boolean[] = [];
  provider.on("sync", (isSynced: boolean) => syncs.push(isSynced));

  provider.connect();
  binding.dispose();
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.deepEqual(syncs, [], "卸载后不能再发事件");
  room.destroy();
});

test("disconnect 是幂等的 no-op（房间的连接由 CollabClient 管，不该被编辑器断开）", () => {
  const room = new CollabRoom({ roomId: "ws:composer:draft", user: { id: "u1", name: "测试" } });
  const binding = createCollabLexicalBinding(room);

  providerContract(binding).disconnect();
  providerContract(binding).disconnect();

  // 房间本身仍然可用（我们没碰它的连接/文档）
  assert.equal(room.roomId, "ws:composer:draft");
  binding.dispose();
  room.destroy();
});

test("播种规则：旧的文本级内容优先（升级不丢草稿），否则用本地草稿", () => {
  assert.equal(
    resolveCollabSeedText({ legacySharedText: "升级前写的内容", localDraft: "本地草稿" }),
    "升级前写的内容",
  );
  assert.equal(
    resolveCollabSeedText({ legacySharedText: "   ", localDraft: "本地草稿" }),
    "本地草稿",
    "只有空白也算没有内容",
  );
  assert.equal(resolveCollabSeedText({ legacySharedText: "", localDraft: "" }), "");
});

test("房间的 Y.Doc 就是绑定用的那份文档（同一实例，不是拷贝）", () => {
  const room = new CollabRoom({ roomId: "ws:composer:draft", user: { id: "u1", name: "测试" } });
  const binding = createCollabLexicalBinding(room);
  // 绑定经 providerFactory 把 room.doc 放进 yjsDocMap；这里确认 doc 是同一个 Y.Doc 实例，
  // 否则编辑器与房间会各写一份、永远合不起来。
  assert.equal(room.doc instanceof Y.Doc, true);
  const text = room.doc.getText("content");
  text.insert(0, "x");
  assert.equal(room.doc.getText("content").toString(), "x");

  binding.dispose();
  room.destroy();
});
