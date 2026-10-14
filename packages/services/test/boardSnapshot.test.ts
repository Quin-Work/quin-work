import assert from "node:assert/strict";
import test from "node:test";
import {
  BOARD_SNAPSHOT_MAX_FIELDS_PER_RECORD,
  BOARD_SNAPSHOT_MAX_RECORDS,
  boardSnapshotSchema,
} from "../src/canvas/boardSnapshot.js";
import { BOARD_SNAPSHOT_VERSION, fromBoardSnapshot, toBoardSnapshot } from "@quin/shared";
import { canvasDocumentUiSchema } from "../src/canvas/canvas.js";

/**
 * 画板快照在画布文档里的落点（SPEC.md 第四节）。
 * 钉住两件事：引擎快照 ↔ 文档一节的往返无损，以及"宽松但受限"的两条边界。
 */

const record = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  typeName: "shape",
  type: "draw",
  x: 0,
  y: 0,
  rot: 0,
  z: 1,
  props: { pts: [0, 0, 0.5, 10, 10, 0.5], size: "m", color: "blue", done: true },
  ...over,
});

test("往返：引擎快照 → 文档一节 → 引擎快照（记录逐字段相同）", () => {
  const engine = {
    document: {
      store: {
        "shape:1": record("shape:1"),
        "artifact:task-1:img.png": record("artifact:task-1:img.png", {
          typeName: "artifact",
          w: 320,
          h: 240,
          title: "结果图",
        }),
      },
    },
  };
  const section = toBoardSnapshot(engine);
  assert.equal(section.version, BOARD_SNAPSHOT_VERSION);
  assert.deepEqual(fromBoardSnapshot(section), engine);
});

test("文档一节：必须有 version 与 records，多余字段不接受", () => {
  assert.equal(boardSnapshotSchema.safeParse({ version: 1, records: {} }).success, true);
  assert.equal(boardSnapshotSchema.safeParse({ records: {} }).success, false);
  assert.equal(boardSnapshotSchema.safeParse({ version: 2, records: {} }).success, false);
  assert.equal(
    boardSnapshotSchema.safeParse({ version: 1, records: {}, extra: 1 }).success,
    false,
  );
});

test("记录校验：id / typeName / z 缺一不可，字段数有上限", () => {
  assert.equal(boardSnapshotSchema.safeParse({ version: 1, records: { a: record("a") } }).success, true);
  assert.equal(
    boardSnapshotSchema.safeParse({ version: 1, records: { a: record("a", { id: "" }) } }).success,
    false,
  );
  assert.equal(
    boardSnapshotSchema.safeParse({ version: 1, records: { a: record("a", { z: "1" }) } }).success,
    false,
  );
  const fat: Record<string, unknown> = record("fat");
  for (let index = 0; index < BOARD_SNAPSHOT_MAX_FIELDS_PER_RECORD + 5; index += 1) {
    fat[`extra${index}`] = index;
  }
  assert.equal(boardSnapshotSchema.safeParse({ version: 1, records: { fat } }).success, false);
});

test("记录数上限：跑飞的客户端写不出一张几百 MB 的画布", () => {
  const records: Record<string, unknown> = {};
  for (let index = 0; index < BOARD_SNAPSHOT_MAX_RECORDS + 1; index += 1) {
    records[`s${index}`] = record(`s${index}`);
  }
  assert.equal(boardSnapshotSchema.safeParse({ version: 1, records }).success, false);
});

test("画布文档：ui 一节接受 board，且 old 文档（没有 board）照旧通过", () => {
  const base = { copies: {}, hidden: [] };
  assert.equal(canvasDocumentUiSchema.safeParse(base).success, true);
  assert.equal(
    canvasDocumentUiSchema.safeParse({ ...base, board: { version: 1, records: { a: record("a") } } })
      .success,
    true,
  );
  // 旧文档的 ui 节里没有 board：读出来是 undefined（"没用画板画过"），不是报错。
  const parsed = canvasDocumentUiSchema.parse(base);
  assert.equal(parsed.board, undefined);
});
