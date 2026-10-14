import assert from "node:assert/strict";
import test from "node:test";
import { BoardStore, type BoardRecord } from "../src/board/engine/store.js";
import {
  applyStyleToSelection,
  hitToleranceForZoom,
  isToolId,
  mergedStylesOf,
  selectionAfterToolChange,
  STYLE_TARGETS,
} from "../src/board/engine/editor/tools.js";
import {
  allSelectableIds,
  bringSelectionToFront,
  deleteSelectionRecords,
  duplicateSelectionRecords,
  hitTestAt,
  sendSelectionToBack,
  selectionBounds,
  shapesSortedForRender,
} from "../src/board/engine/editor/selection.js";

/**
 * 工具/样式与选择层的测试。规则移植自 Quickdraw v0.2.0 `editor.js` 对应段。
 */

const geo = (id: string, x = 0, y = 0): BoardRecord =>
  ({
    id,
    typeName: "shape",
    type: "geo",
    x,
    y,
    rot: 0,
    z: 1,
    props: { geo: "rectangle", w: 100, h: 50, color: "black", size: "m", dash: "solid", fill: "none", font: "draw" },
  }) as unknown as BoardRecord;

const highlight = (id: string, z = 1): BoardRecord =>
  ({
    id,
    typeName: "shape",
    type: "highlight",
    x: 0,
    y: 0,
    rot: 0,
    z,
    props: { pts: [0, 0, 0.5, 30, 30, 0.5], size: "m", color: "yellow" },
  }) as unknown as BoardRecord;

function createStore(): BoardStore {
  const store = new BoardStore();
  store.transact(() => {
    store.put(geo("g1", 0, 0));
    store.put(geo("g2", 200, 100));
    store.put(highlight("h1", 2));
  });
  return store;
}

test("工具：id 表完整，切到非 select 清空选择", () => {
  for (const tool of ["select", "hand", "draw", "highlight", "eraser", "laser", "arrow", "line", "geo", "text", "note"]) {
    assert.equal(isToolId(tool), true);
  }
  assert.equal(isToolId("magic"), false);
  assert.deepEqual(selectionAfterToolChange("draw", ["g1"]), []);
  assert.deepEqual(selectionAfterToolChange("select", ["g1"]), ["g1"]);
});

test("样式表：fill 只作用于 geo，dash 不作用于 text/note", () => {
  assert.deepEqual(STYLE_TARGETS.fill, ["geo"]);
  assert.equal(STYLE_TARGETS.dash.includes("text"), false);
  assert.equal(STYLE_TARGETS.dash.includes("note"), false);
});

test("应用样式：一个事务内只改适用的形状", () => {
  const store = createStore();
  const events: BoardRecord[] = [];
  store.listen((diff) => {
    for (const record of Object.values(diff.updated)) events.push(record[1]);
  });

  applyStyleToSelection(store, ["g1", "h1"], "fill", "solid");
  assert.equal(events.length, 1, "fill 只该命中 geo（highlight 不适用）");
  const updatedProps = events[0]?.props as { fill: string } | undefined;
  assert.equal(updatedProps?.fill, "solid");
});

test("共享样式：选中项一致则取值，不一致则 null（混合）", () => {
  const store = createStore();
  assert.equal(mergedStylesOf([], { color: "blue" }).color, "blue", "无选中时回笔样式");

  const both = [
    store.get("g1"),
    store.get("g2"),
  ].map((record) => record as { type: string; props: Record<string, unknown> });
  assert.equal(mergedStylesOf(both, { color: "blue" }).color, "black");
  assert.equal(mergedStylesOf(both, { color: "blue" }).fill, "none");
});

test("共享样式：同一键在不同形状上值不同 → null", () => {
  const store = createStore();
  store.transact(() => {
    store.update("g2", { props: { color: "red" } });
  });
  const both = [store.get("g1"), store.get("g2")].map(
    (record) => record as { type: string; props: Record<string, unknown> },
  );
  assert.equal(mergedStylesOf(both, { color: "blue" }).color, null, "颜色混合");
  assert.equal(mergedStylesOf(both, { color: "blue" }).size, "m", "尺寸仍一致");
});

test("命中容差：屏幕 8px 按缩放折算", () => {
  assert.ok(Math.abs(hitToleranceForZoom({ z: 2 }) - 4) < 1e-9);
  assert.ok(Math.abs(hitToleranceForZoom({ z: 1 }) - 8) < 1e-9);
});

test("复制：新 id、平移 offset、z 抬到最上层，选择跟随副本", () => {
  const store = createStore();
  store.transact(() => {
    store.update("g2", { z: 9 });
  });
  const copies = duplicateSelectionRecords(store, ["g1", "g2"], 16);

  assert.equal(copies.length, 2);
  const copyA = store.get(copies[0] as string);
  assert.equal(copyA?.x, 16);
  assert.equal(copyA?.z, 10, "复制体 z 从 maxZ 之后递增");
  assert.equal(store.get(copies[1] as string)?.z, 11);
});

test("删除：清掉选中项", () => {
  const store = createStore();
  deleteSelectionRecords(store, ["g1"]);
  assert.equal(store.has("g1"), false);
  assert.equal(store.has("g2"), true);
});

test("置顶/置底：相对顺序保持，z 越过全体", () => {
  const store = createStore();
  store.transact(() => {
    store.update("g1", { z: 5 });
    store.update("g2", { z: 7 });
    store.update("h1", { z: 6 });
  });

  bringSelectionToFront(store, ["g1", "g2"]);
  assert.ok(store.get("g1")?.z > store.get("h1")?.z);
  assert.ok(store.get("g2")?.z > store.get("g1")?.z, "相对顺序保持");

  sendSelectionToBack(store, ["g1", "g2"]);
  assert.ok(store.get("g2")?.z < store.get("h1")?.z);
  assert.ok(store.get("g1")?.z < store.get("g2")?.z, "相对顺序保持");
});

test("渲染顺序：荧光笔永远压在墨迹下面，其余按 z，z 同比 id", () => {
  const store = createStore();
  const order = shapesSortedForRender(store).map((shape) => shape.id);
  assert.equal(order.indexOf("h1"), 0, "荧光笔在最下");

  const store2 = new BoardStore();
  store2.transact(() => {
    store2.put(geo("b", 0, 0));
    store2.put(geo("a", 10, 10));
  });
  assert.deepEqual(shapesSortedForRender(store2).map((shape) => shape.id), ["a", "b"], "z 相同比 id");
});

test("命中：从最上层往下找，未填充几何只在边缘命中", () => {
  const store = createStore();
  store.transact(() => {
    store.update("g2", { z: 9 });
  });
  // g2 在 (200,100)，100×50：未填充，角点（边缘容差内）命中、中心不命中
  assert.equal(hitTestAt(store, { z: 1 }, 200, 100)?.id, "g2");
  assert.equal(hitTestAt(store, { z: 1 }, 250, 125), null);
  // h1（荧光笔）盖在 (0,0)-(30,30)：该处只有它命中（g1 未填充且点不在边缘容差内）
  assert.equal(hitTestAt(store, { z: 1 }, 15, 15)?.id, "h1");
  assert.equal(hitTestAt(store, { z: 1 }, 500, 500), null);
});

test("选择包围盒：并集（页面坐标）", () => {
  const store = createStore();
  const bounds = selectionBounds(store, ["g1", "g2"]);
  assert.deepEqual(bounds, { x: 0, y: 0, w: 300, h: 150 });
  assert.equal(selectionBounds(store, []), null);
});

test("全选：列出画板上的形状（不含资产）", () => {
  const store = createStore();
  store.put({ id: "as", typeName: "asset", src: "data:x", w: 1, h: 1 } as unknown as BoardRecord);
  assert.deepEqual(allSelectableIds(store), ["g1", "g2", "h1"]);
});
