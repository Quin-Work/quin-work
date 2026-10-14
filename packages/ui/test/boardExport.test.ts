import assert from "node:assert/strict";
import test from "node:test";
import {
  BOARD_EXPORT_DEFAULT_SCALE,
  BOARD_EXPORT_MARGIN,
  boardExportPlan,
  boardExportRegion,
} from "../src/board/boardExport.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 导出图片的纯决策用例（FR-20.26）：导出哪块区域、拍成多大。
 *
 * 真正画出来的像素由引擎与宿主负责（那两处都需要 canvas，测不到），
 * 但"区域"与"尺寸"这两件事是可以钉死的——它们决定了图里有没有内容、会不会把内存吃光。
 */

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({ id: "artifact:a", typeName: "artifact", h: 100, w: 200, x: 0, y: 0, z: 1 });
  store.put({ id: "artifact:b", typeName: "artifact", h: 50, w: 50, x: 500, y: 400, z: 2 });
  return store;
}

test("空画布不导出（返回 null，调用方置灰按钮）", () => {
  assert.equal(boardExportRegion(new BoardStore(), []), null);
});

test("整张导出：区域 = 全部内容的并集 + 外扩边距", () => {
  const region = boardExportRegion(storeWith(), []);
  assert.deepEqual(region, {
    h: 450 + BOARD_EXPORT_MARGIN * 2,
    w: 550 + BOARD_EXPORT_MARGIN * 2,
    x: -BOARD_EXPORT_MARGIN,
    y: -BOARD_EXPORT_MARGIN,
  });
});

test("选中导出：区域只包住选中的那些", () => {
  const region = boardExportRegion(storeWith(), ["artifact:a"]);
  assert.deepEqual(region, {
    h: 100 + BOARD_EXPORT_MARGIN * 2,
    w: 200 + BOARD_EXPORT_MARGIN * 2,
    x: -BOARD_EXPORT_MARGIN,
    y: -BOARD_EXPORT_MARGIN,
  });
});

test("选中项都被删掉时不导出（选区里没有可导的东西）", () => {
  assert.equal(boardExportRegion(storeWith(), ["artifact:gone"]), null);
});

test("光栅计划：默认 2×，最长边封顶", () => {
  const region = { h: 500, w: 1000, x: 0, y: 0 };
  const plan = boardExportPlan(region);
  assert.equal(plan.scale, BOARD_EXPORT_DEFAULT_SCALE);
  assert.equal(plan.pixelWidth, 2000);
  assert.equal(plan.pixelHeight, 1000);

  const capped = boardExportPlan({ h: 5000, w: 10000, x: 0, y: 0 });
  assert.equal(capped.pixelWidth, 4096);
  assert.ok(capped.scale < BOARD_EXPORT_DEFAULT_SCALE);
  assert.equal(capped.pixelHeight, Math.round(5000 * capped.scale));
});

test("光栅计划：再小的区域也至少 1 像素（不产生零尺寸画布）", () => {
  const plan = boardExportPlan({ h: 0.2, w: 0.2, x: 0, y: 0 }, { scale: 1 });
  assert.equal(plan.pixelWidth, 1);
  assert.equal(plan.pixelHeight, 1);
});
