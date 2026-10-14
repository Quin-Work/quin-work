import assert from "node:assert/strict";
import test from "node:test";

import {
  LEDGE_FADE,
  LEDGE_MAX_LAMPS,
  LEDGE_PAD,
  LEDGE_PITCH,
  flightAfterScroll,
  foldStations,
  ledgeLamps,
  ledgeStubWidth,
  ledgeWidth,
  railKey,
  scrollbarThumb,
  stationCameraLeft,
  timelineMaskStyle,
} from "../src/components/workflow-timeline/timeline-ledge.js";

/**
 * 边檐的纯几何（`src/components/workflow-timeline/timeline-ledge.ts`）。
 *
 * 无 React、无 DOM，全部是「输入 → 输出」的确定性映射，所以这里钉住的是数字与不变量：折叠的
 * 不动点、檐宽的阶梯、遮罩那两条横带、拇指的夹取、飞行班次的结束条件。
 *
 * 坐标一律是视口坐标：`x = 灯心 − scrollLeft`。站距 192（站宽 168 + 缝 24），灯心在站左缘 + 17
 * （`timeline-geometry.ts`），第 i 站的灯心因此是 `i × 192 + 17`。
 */

/** 第 0 站的灯心。 */
const LAMP_0 = 17;
/** 站距。 */
const PITCH = 192;

test("檐宽阶梯：一枚灯 26，每多一枚加一个站距，三枚封顶，第四枚起只加计数角标", () => {
  // 26 = 8（内边距）+ 10（灯）+ 8（内边距）；84 = 26 + 16 + 16 + 26（+n 角标）
  assert.equal(ledgeWidth(0), 0, "0 枚灯 = 没有边檐");
  assert.equal(ledgeWidth(-3), 0, "负数也当没有");
  assert.equal(ledgeWidth(1), 26);
  assert.equal(ledgeWidth(2), 42);
  assert.equal(ledgeWidth(3), 58);
  assert.equal(ledgeWidth(4), 84, "第 4 枚不再加灯，只加 +n");
  assert.equal(ledgeWidth(9), 84);
  assert.equal(ledgeWidth(100), 84, "再多也只多一个角标");
  assert.equal(ledgeWidth(2) - ledgeWidth(1), LEDGE_PITCH, "多一枚灯 = 多一个灯距");
  assert.equal(ledgeWidth(3) - ledgeWidth(2), LEDGE_PITCH);
  assert.ok(ledgeWidth(LEDGE_MAX_LAMPS) < ledgeWidth(LEDGE_MAX_LAMPS + 1));
});

test("折叠主路径：滚到最左时只有右檐收站，左檐空", () => {
  assert.deepEqual(foldStations(10, 0, 800), { left: [], right: [4, 5, 6, 7, 8, 9] });
  // 收站看的不是视口边缘，而是「边檐 + 渐隐」这条线：6 枚灯 ⇒ 檐宽封顶 84，线在 800 − 124 = 676。
  const line = 800 - (ledgeWidth(6) + LEDGE_FADE);
  assert.equal(line, 676);
  assert.ok(LAMP_0 + 3 * PITCH < line, "第 3 站的灯 593 在这条线外，留下来");
  assert.ok(LAMP_0 + 4 * PITCH < 800, "第 4 站的灯 785 其实还在视口里");
  assert.ok(LAMP_0 + 4 * PITCH > line, "但它落在檐下，所以折进来");
});

test("折叠两侧同时收：反复算到不再变化（左四枚、右三枚）", () => {
  const fold = foldStations(10, 600, 800);
  assert.deepEqual(fold, { left: [0, 1, 2, 3], right: [7, 8, 9] });

  // 不动点自洽：收下来的枚数决定檐宽，檐宽决定判据线，判据线又只能收回这么多站。
  // 左檐 4 枚 → 判据线 84 + 40 = 124：第 3 站的灯 −7 在里、第 4 站的灯 185 在外。
  const leftLine = ledgeWidth(4) + LEDGE_FADE;
  assert.ok(LAMP_0 + 3 * PITCH - 600 < leftLine);
  assert.ok(LAMP_0 + 4 * PITCH - 600 > leftLine);
  // 右檐 3 枚 → 判据线 800 − (58 + 40) = 702：第 6 站的灯 569 在里、第 7 站的灯 761 在外。
  const rightLine = 800 - (ledgeWidth(3) + LEDGE_FADE);
  assert.ok(LAMP_0 + 6 * PITCH - 600 < rightLine);
  assert.ok(LAMP_0 + 7 * PITCH - 600 > rightLine);
});

test("边界：灯心正好压在视口边缘不算折（判据是严格不等号）", () => {
  assert.deepEqual(
    foldStations(2, LAMP_0, 1000),
    { left: [], right: [] },
    "灯在 x = 0，还没滚过去",
  );
  assert.deepEqual(
    foldStations(2, LAMP_0 + 1, 1000),
    { left: [0], right: [] },
    "再多滚 1px 就收下",
  );
  assert.deepEqual(foldStations(3, 0, 401), { left: [], right: [] }, "灯在 x = clientWidth");
  assert.deepEqual(foldStations(3, 0, 400), { left: [], right: [2] }, "视口再窄 1px 就收下");
});

test("不折：没有站，或视口还没量到宽（含负宽、负站数）", () => {
  assert.deepEqual(foldStations(0, 400, 800), { left: [], right: [] });
  assert.deepEqual(foldStations(-3, 0, 800), { left: [], right: [] });
  assert.deepEqual(foldStations(5, 0, 0), { left: [], right: [] }, "宽 0 = 还没量到");
  assert.deepEqual(foldStations(5, 0, -10), { left: [], right: [] });
});

test("keep：镜头正飞向的站两侧都不收（檐上闪一枚灯是误报）", () => {
  const base = foldStations(10, 600, 800);
  assert.deepEqual(foldStations(10, 600, 800, 0), { left: [1, 2, 3], right: base.right });
  assert.deepEqual(foldStations(10, 600, 800, 8), { left: base.left, right: [7, 9] });
  assert.deepEqual(foldStations(10, 600, 800, 99), base, "越界的 keep 等于没给");
});

test("不变量：两侧不重叠、各自升序，来回滚只让站从右檐搬到左檐", () => {
  const ascending = (list: readonly number[]): boolean =>
    list.every((value, at) => at === 0 || (list[at - 1] ?? -1) < value);
  const scrolls = [0, 100, 300, 600, 900, 1200, 1800, 2600];
  const folds = scrolls.map((scrollLeft) => foldStations(14, scrollLeft, 700));
  folds.forEach((fold, at) => {
    const tag = `scrollLeft ${scrolls[at]}`;
    assert.ok(ascending(fold.left), `左檐升序（${tag}）`);
    assert.ok(ascending(fold.right), `右檐升序（${tag}）`);
    assert.ok(
      [...fold.left, ...fold.right].every(
        (index) => Number.isInteger(index) && index >= 0 && index < 14,
      ),
      `下标都落在 [0, 14)（${tag}）`,
    );
    assert.ok(
      fold.left.every((index) => !fold.right.includes(index)),
      `同一次折叠里两侧不重叠（${tag}）`,
    );
    const previous = folds[at - 1];
    if (previous !== undefined) {
      assert.ok(
        previous.left.every((index) => fold.left.includes(index)),
        `左檐只增（${tag}）`,
      );
      assert.ok(
        fold.right.every((index) => previous.right.includes(index)),
        `右檐只减（${tag}）`,
      );
    }
  });
  assert.deepEqual(folds[0]?.left, [], "还没滚过，左边没有站");
  assert.deepEqual(
    folds[0]?.right,
    [...Array(14).keys()].slice(3),
    "还没滚过，右边收下带外的那一串",
  );
  const last = folds[folds.length - 1];
  assert.deepEqual(last?.left, [...Array(14).keys()], "滚到最后所有站都在左檐");
  assert.deepEqual(last?.right, []);
});

test("檐上的灯：靠内容的一端优先留三枚，其余进计数", () => {
  assert.deepEqual(
    ledgeLamps([0, 1, 2, 3, 4], "left"),
    { shown: [2, 3, 4], more: 2 },
    "左檐留靠右的三枚",
  );
  assert.deepEqual(
    ledgeLamps([0, 1, 2, 3, 4], "right"),
    { shown: [0, 1, 2], more: 2 },
    "右檐留靠左的三枚",
  );
  assert.deepEqual(ledgeLamps([7, 8], "left"), { shown: [7, 8], more: 0 }, "不超三枚就全画");
  assert.deepEqual(ledgeLamps([], "right"), { shown: [], more: 0 }, "空檐没有灯");
  assert.equal(LEDGE_MAX_LAMPS, 3, "檐上一次只露三枚");
  for (const indexes of [[0], [0, 1, 2, 3], [4, 5, 6, 7, 8, 9]]) {
    for (const side of ["left", "right"] as const) {
      const { shown, more } = ledgeLamps(indexes, side);
      assert.equal(shown.length + more, indexes.length, `${side}：露出的 + 计数的 = 折进来的`);
      assert.ok(
        shown.every((index) => indexes.includes(index)),
        `${side}：露出的都在折进来的里面`,
      );
      assert.ok(shown.length <= LEDGE_MAX_LAMPS, `${side}：最多三枚`);
    }
  }
});

test("短轨道段：左檐量到那站的灯前 6px、右檐量到槽尾，inset 让两边等量反向", () => {
  const fold = foldStations(10, 600, 800);
  assert.equal(ledgeStubWidth(fold, "left", 600, 800), 103);
  assert.equal(ledgeStubWidth(fold, "right", 600, 800), 30);
  assert.equal(ledgeStubWidth(fold, "left", 600, 800, 12), 103 + 12, "整根轨道右移，左段跟着长");
  assert.equal(ledgeStubWidth(fold, "right", 600, 800, 12), 30 - 12, "右段跟着短");
});

test("短轨道段：浏览器会给小数 scrollLeft，结果四舍五入取整", () => {
  const fold = foldStations(10, 600, 800);
  assert.equal(ledgeStubWidth(fold, "right", 600, 800), 30);
  assert.equal(ledgeStubWidth(fold, "right", 600.5, 800), 31, "30.5 进到 31");
  assert.equal(ledgeStubWidth(fold, "left", 600, 800), ledgeStubWidth(fold, "left", 600.5, 800));
});

test("短轨道段：那一侧没有折的站就没有段", () => {
  assert.equal(ledgeStubWidth({ left: [], right: [1, 2] }, "left", 0, 800), 0);
  assert.equal(ledgeStubWidth({ left: [0, 1], right: [] }, "right", 0, 800), 0);
});

test("短轨道段：短于 6px 不画（镜头要飞的站正好压在檐下就是这种情形）", () => {
  const guarded = foldStations(10, 900, 800, 5);
  assert.deepEqual(guarded.left, [0, 1, 2, 3, 4]);
  assert.equal(ledgeStubWidth(guarded, "left", 900, 800), 0, "第 5 站在檐下，这段只剩负值");
  const back = foldStations(10, 850, 800, 5);
  assert.deepEqual(back.left, guarded.left, "折的站没变");
  assert.equal(ledgeStubWidth(back, "left", 850, 800), 45, "同样五枚灯，滚回去 50px 段就画得出来");
});

test("遮罩：两侧都不溢出就没有遮罩，有檐也一样", () => {
  assert.equal(
    timelineMaskStyle(foldStations(10, 600, 800), 24, { left: false, right: false }),
    undefined,
  );
  assert.equal(
    timelineMaskStyle({ left: [], right: [] }, 24, { left: false, right: false }),
    undefined,
  );
});

test("遮罩：轨道带按檐宽让开，药丸带只在视口边界渐隐", () => {
  const style = timelineMaskStyle(foldStations(10, 600, 800), 24, { left: true, right: true });
  assert.ok(style !== undefined);
  assert.equal(ledgeWidth(4) + LEDGE_PAD, 92, "左檐的内缘");
  assert.equal(ledgeWidth(3) + LEDGE_PAD, 66, "右檐的内缘");
  const rail =
    "linear-gradient(90deg, transparent 92px, #000 132px, #000 calc(100% - 106px), transparent calc(100% - 66px))";
  const pill =
    "linear-gradient(90deg, transparent 0px, #000 40px, #000 calc(100% - 40px), transparent 100%)";
  assert.equal(style.maskImage, `${rail}, ${pill}`, "檐下全透、再 40px 渐到不透；药丸只渐隐边缘");
  assert.equal(style.maskSize, "100% 24px, 100% calc(100% - 24px)", "两条带按 railBand 切开");
  assert.equal(style.maskPosition, "0 0, 0 24px");
  assert.equal(style.maskRepeat, "no-repeat, no-repeat");
  assert.equal(style.WebkitMaskImage, style.maskImage, "带前缀的那份要一模一样");
  assert.equal(style.WebkitMaskSize, style.maskSize);
  assert.equal(style.WebkitMaskPosition, style.maskPosition);
  assert.equal(style.WebkitMaskRepeat, style.maskRepeat);
});

test("遮罩：只有一侧溢出、又没有檐时，两条带都用同一段边界渐变", () => {
  const leftEdge = "linear-gradient(90deg, transparent 0px, #000 40px, #000 100%)";
  const leftOnly = timelineMaskStyle({ left: [], right: [] }, 24, { left: true, right: false });
  assert.ok(leftOnly !== undefined);
  assert.equal(leftOnly.maskImage, `${leftEdge}, ${leftEdge}`, "轨道带退回边界渐变，不再多留白");

  const rightEdge = "linear-gradient(90deg, #000 0px, #000 calc(100% - 40px), transparent 100%)";
  const rightOnly = timelineMaskStyle({ left: [], right: [] }, 24, { left: false, right: true });
  assert.ok(rightOnly !== undefined);
  assert.equal(rightOnly.maskImage, `${rightEdge}, ${rightEdge}`);
});

test("滚动条拇指：长 = 视口² ⁄ 内容，位置按滚动比例", () => {
  assert.deepEqual(scrollbarThumb(0, 800, 2000), { left: 0, width: 320 }, "800² ⁄ 2000 = 320");
  assert.deepEqual(scrollbarThumb(600, 800, 2000), { left: 240, width: 320 }, "一半");
  assert.deepEqual(scrollbarThumb(1200, 800, 2000), { left: 480, width: 320 }, "滚到底：贴在右端");
});

test("滚动条拇指：负的与超出的 scrollLeft 都夹回两端", () => {
  assert.deepEqual(scrollbarThumb(-50, 800, 2000), { left: 0, width: 320 });
  assert.deepEqual(scrollbarThumb(99999, 800, 2000), { left: 480, width: 320 });
});

test("滚动条拇指：不溢出、或视口还没量到，就没有拇指", () => {
  assert.equal(scrollbarThumb(0, 800, 800), undefined, "内容正好一屏");
  assert.equal(scrollbarThumb(0, 800, 700), undefined, "内容比视口还窄");
  assert.equal(scrollbarThumb(0, 0, 2000), undefined, "还没量到视口");
});

test("滚动条拇指：不足 24px 的按 24px 画，位置仍随滚动前进", () => {
  assert.deepEqual(scrollbarThumb(0, 800, 30000), { left: 0, width: 24 });
  assert.deepEqual(scrollbarThumb(7300, 800, 30000), { left: 194, width: 24 }, "四分之一");
  assert.deepEqual(scrollbarThumb(14600, 800, 30000), { left: 388, width: 24 }, "一半");
  assert.deepEqual(scrollbarThumb(29200, 800, 30000), { left: 776, width: 24 }, "滚到底");
});

test("飞行班次：落地（±1px）就结束；位置没动时原样返回同一个对象", () => {
  const flight = { index: 3, target: 500, from: 100 };
  assert.equal(flightAfterScroll(undefined, 400), undefined, "没有在飞");
  assert.equal(flightAfterScroll(flight, 500), undefined, "正好落地");
  assert.equal(flightAfterScroll(flight, 501), undefined, "差 1px 也算落地");
  assert.equal(flightAfterScroll(flight, 499), undefined);
  assert.equal(flightAfterScroll(flight, 100), flight, "这次采样没动过，连对象都不换");
});

test("飞行班次：靠近目标就记下新位置继续飞，比上一次远就判定用户接手", () => {
  const flight = { index: 3, target: 500, from: 100 };
  const moving = flightAfterScroll(flight, 300);
  assert.deepEqual(moving, { index: 3, target: 500, from: 300 }, "只更新 from，飞行目标不动");
  assert.deepEqual(
    flightAfterScroll(flight, 502),
    { index: 3, target: 500, from: 502 },
    "刚过目标 2px 不算偏离（判据是比上一次更远）",
  );
  assert.deepEqual(
    flightAfterScroll(flight, 900),
    { index: 3, target: 500, from: 900 },
    "上次也离 400",
  );
  assert.equal(flightAfterScroll(moving, 900), undefined, "上一次已经到 300，再往 900 就是往回走");
  assert.deepEqual(
    flightAfterScroll(flight, 901),
    { index: 3, target: 500, from: 901 },
    "远 1px 仍在飞",
  );
  assert.equal(flightAfterScroll(flight, 902), undefined, "远 2px 就结束");
  assert.equal(
    flightAfterScroll({ index: 0, target: 0, from: 0 }, 50),
    undefined,
    "目标已在脚下却跑了",
  );
});

test("镜头居中：把一站滚到视口正中，左端不越 0", () => {
  assert.equal(stationCameraLeft(0, 800), 0, "第 0 站居中要滚到负数，夹回 0");
  assert.equal(stationCameraLeft(5, 800), 644, "5 × 192 − (800 − 168) ⁄ 2 = 960 − 316");
  assert.equal(stationCameraLeft(5, 168), 960, "视口只有一站宽时就是站左缘");
  assert.equal(stationCameraLeft(1, 800, 12), 0, "有带时整根轨道右移 12，仍夹回 0");
  assert.ok(stationCameraLeft(4, 800) < stationCameraLeft(5, 800), "越靠后的站滚得越远");
});

test("轨道段的键是一对站，不是起点（带里一站可以长出好几条段）", () => {
  assert.equal(railKey(3, 7), "3>7");
  assert.equal(railKey(0, 0), "0>0", "自环也有键");
  assert.notEqual(railKey(3, 7), railKey(7, 3), "同一条段反着写是两个键");
  assert.notEqual(railKey(3, 7), railKey(3, 8), "同起点的两条段不同键");
});
