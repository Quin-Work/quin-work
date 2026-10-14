import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_PINNED_ARTIFACTS,
  addPinnedArtifact,
  pinnedArtifactsStorageKey,
  readPinnedArtifacts,
  removePinnedArtifact,
} from "../src/app-shell/canvas/canvasPinnedArtifacts.js";
import {
  PIN_ARTIFACT_GEOMETRY,
  findFreePinSlot,
  listPinnedArtifactRecords,
  pinArtifactRecord,
  pinCandidateIds,
  unpinArtifactRecord,
  unpinCandidateIds,
} from "../src/board/boardPinArtifact.js";
import { syncArtifactRecords } from "../src/board/boardArtifactSync.js";
import { BoardStore } from "../src/board/engine/store.js";
import type { CanvasArtifactItem } from "../src/app-shell/canvas/canvasArtifactItem.js";

/**
 * 一键上画布（PRD FR-20.15）。
 *
 * 用例盯的是这一层与"自动吸收"的**区别**——如果没有区别，用户亲手放的产物会被
 * 下一次产物清单变化悄悄扫走，而那正是"我的画布怎么少了东西"的来源：
 *   ① 钉住的记录不随产物清单消失（自动吸收的那批照旧清理）；
 *   ② 同一件重复钉只出一条（幂等）；
 *   ③ 落位不叠在既有记录身上；
 *   ④ 本地清单去重、有上限、坏数据不炸。
 */

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    size: () => map.size,
  };
}

function artifact(id: string, title = id) {
  return { docKind: "image" as const, id, title };
}

function canvasItem(id: string): CanvasArtifactItem {
  return {
    height: 240,
    id,
    render: () => null,
    title: id,
    width: 320,
  };
}

test("钉住的记录不随产物清单消失；没钉住的照旧被清掉", () => {
  const store = new BoardStore();
  syncArtifactRecords(store, [canvasItem("a"), canvasItem("b")]);
  assert.equal(store.all().length, 2, "两条自动吸收的记录");

  // 用户钉住 b（同一件产物：先钉再让清单里没有它）。
  pinArtifactRecord(store, { ...artifact("b"), pinnedAtMs: 1 });
  syncArtifactRecords(store, [canvasItem("a")]);
  const remaining = store.all().map((record) => record.id);
  assert.ok(remaining.includes("artifact:a"), "a 还在清单里，保留");
  assert.equal(
    remaining.includes("artifact:b"),
    false,
    "b 已不在清单里，且它是自动吸收的记录：应被清掉（用户钉的是 pinned:b）",
  );
  assert.deepEqual(
    listPinnedArtifactRecords(store).map((record) => record.id),
    ["pinned:b"],
    "用户钉的那条留下",
  );

  // 再同步一次（清单里彻底没有 b 了）：钉住的仍然在。
  syncArtifactRecords(store, []);
  assert.deepEqual(
    listPinnedArtifactRecords(store).map((record) => record.id),
    ["pinned:b"],
  );
  assert.equal(store.get("artifact:a"), undefined, "自动吸收的记录被清掉");
});

test("重复钉同一件：幂等（返回既有记录，不产生第二条，位置也不动）", () => {
  const store = new BoardStore();
  const first = pinArtifactRecord(store, { ...artifact("x"), pinnedAtMs: 1 });
  const second = pinArtifactRecord(store, { ...artifact("x"), pinnedAtMs: 2 });
  assert.equal(first.id, second.id);
  assert.equal(store.all().length, 1);
  assert.deepEqual({ x: second.x, y: second.y }, { x: first.x, y: first.y });

  assert.equal(unpinArtifactRecord(store, "x"), true);
  assert.equal(unpinArtifactRecord(store, "x"), false, "取消两次只有第一次命中");
  assert.equal(listPinnedArtifactRecords(store).length, 0);
});

test("落位挑空位：已有记录占着的格子不会再被钉进去", () => {
  const store = new BoardStore();
  const first = pinArtifactRecord(store, { ...artifact("1"), pinnedAtMs: 1 });
  const second = pinArtifactRecord(store, { ...artifact("2"), pinnedAtMs: 2 });
  assert.notDeepEqual({ x: second.x, y: second.y }, { x: first.x, y: first.y });
  assert.equal(second.y, first.y, "同一行还有空列时优先补同一行");
  assert.equal(second.x, first.x + PIN_ARTIFACT_GEOMETRY.width + PIN_ARTIFACT_GEOMETRY.gap);

  // 占满第一行后应换行。
  for (const id of ["3", "4"]) pinArtifactRecord(store, { ...artifact(id), pinnedAtMs: 3 });
  const fifth = pinArtifactRecord(store, { ...artifact("5"), pinnedAtMs: 5 });
  assert.equal(fifth.y, first.y + PIN_ARTIFACT_GEOMETRY.height + PIN_ARTIFACT_GEOMETRY.gap);
  assert.equal(findFreePinSlot(store).y >= first.y, true);
});

test("本地清单：去重、按新→旧、坏数据不炸、到上限丢最旧并如实回报", () => {
  const storage = memoryStorage();
  const scope = "ws-1";
  assert.deepEqual(readPinnedArtifacts(storage, scope), [], "没钉过就是空");

  const first = addPinnedArtifact({
    artifact: artifact("a"),
    now: () => 100,
    scopeKey: scope,
    storage,
  });
  assert.equal(first.added, true);
  const duplicate = addPinnedArtifact({
    artifact: artifact("a"),
    now: () => 200,
    scopeKey: scope,
    storage,
  });
  assert.equal(duplicate.added, false, "重复钉同一件不算新增");
  assert.equal(duplicate.items.length, 1);

  addPinnedArtifact({ artifact: artifact("b"), now: () => 300, scopeKey: scope, storage });
  assert.deepEqual(
    readPinnedArtifacts(storage, scope).map((item) => item.id),
    ["b", "a"],
    "新的在前",
  );

  // 坏数据：整块 JSON 坏掉 → 当没钉过；单条坏 → 丢那一条。
  storage.setItem(pinnedArtifactsStorageKey(scope), "{ not json");
  assert.deepEqual(readPinnedArtifacts(storage, scope), []);
  storage.setItem(
    pinnedArtifactsStorageKey(scope),
    JSON.stringify([{ id: "" }, { docKind: "nope", id: "ok", pinnedAtMs: 5, title: "t" }]),
  );
  const cleaned = readPinnedArtifacts(storage, scope);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0]?.id, "ok");
  assert.equal(cleaned[0]?.docKind, "file", "认不出的种类落 file");

  // 上限：到顶后丢最旧，并把被挤掉的 id 回报给调用方。
  const big = memoryStorage();
  for (let index = 0; index < MAX_PINNED_ARTIFACTS; index += 1) {
    addPinnedArtifact({
      artifact: artifact(`id-${index}`),
      now: () => 1_000 + index,
      scopeKey: "ws-2",
      storage: big,
    });
  }
  const overflow = addPinnedArtifact({
    artifact: artifact("newest"),
    now: () => 9_999,
    scopeKey: "ws-2",
    storage: big,
  });
  assert.equal(overflow.evictedId, "id-0", "挤掉的是最旧的那件");
  assert.equal(overflow.items.length, MAX_PINNED_ARTIFACTS);
  assert.equal(overflow.items[0]?.id, "newest");

  // 取消钉住：只影响这一条。
  const after = removePinnedArtifact({ id: "newest", scopeKey: "ws-2", storage: big });
  assert.equal(
    after.some((item) => item.id === "newest"),
    false,
  );
  assert.equal(after.length, MAX_PINNED_ARTIFACTS - 1);
});

test("入口判据：只有「自动吸收的产物记录」能钉；已经钉过/普通图形/没来源的不在候选里", () => {
  const store = new BoardStore();
  syncArtifactRecords(store, [canvasItem("a"), canvasItem("b")]);
  pinArtifactRecord(store, { ...artifact("b"), pinnedAtMs: 1 });

  const autoRecords = store.all().filter((record) => record.id === "artifact:a");
  assert.deepEqual(pinCandidateIds(autoRecords), ["a"], "自动吸收的产物可钉");

  const pinnedRecords = listPinnedArtifactRecords(store);
  assert.deepEqual(pinCandidateIds(pinnedRecords), [], "已经钉过的不再是候选");
  assert.deepEqual(unpinCandidateIds(pinnedRecords), ["b"], "钉住的可以取消");

  // 没有 sourceId 的普通记录（形状/文本）：两边都不是候选。
  const plain = {
    h: 100,
    id: "shape:1",
    rot: 0,
    typeName: "shape",
    w: 100,
    x: 0,
    y: 0,
    z: 99,
  } as never;
  assert.deepEqual(pinCandidateIds([plain]), []);
  assert.deepEqual(unpinCandidateIds([plain]), []);
});
