import assert from "node:assert/strict";
import test from "node:test";

import {
  ARC_BASE,
  ARC_LANE,
  arcEnds,
  arcTerminalOffsets,
  bandAt,
  bandForkX,
  bandMergeX,
  CAPTION_X,
  FORK_BACK,
  lampX,
  MARK_X,
  MERGE_BACK,
  PILL_GAP,
  PILL_HEIGHT,
  PLATFORM_ROW,
  RAIL_ROW,
  STATION_GAP,
  STATION_PITCH,
  STATION_WIDTH,
  stationX,
  STUB,
  TAIL,
  TERMINAL_PITCH,
  timelineLayout,
  timelineWidth,
} from "../src/components/workflow-timeline/timeline-geometry.js";
import type {
  TimelineArc,
  TimelineBand,
  TimelineStation,
} from "../src/components/workflow-timeline/timeline-model.js";

/**
 * 横向时间线的几何（PRD-Luan-Work.md FR-5.11）。
 *
 * 这里是整条时间线的坐标源：渲染层只往上贴 className 与墨迹，svg 的每一个 x / y 都出自这几个
 * 纯函数。所以本文件断言的数字是**契约**而不是实现细节——站宽 168、站距 24、灯心在站左缘 +17
 * 与设计画布逐字相同，改动它们等于改设计稿。
 *
 * 三处最容易悄悄坏掉的地方，也正是这里盯得最紧的：
 *   · 站台的横坐标是等差数列，`inset` 只做整体平移，不该改变站与站的关系；
 *   · 弧道加在**各自轨道的上方**，最高一道的顶线恒定落在 y = 8；
 *   · 灯上的弧端各占一个槽（同站不重号），而把带当节点的弧端不占槽——否则同一枚灯上出去
 *     与进来的两条竖段会叠成一条线，箭头卡在半腰。
 */

const onTrack = (track: number): Pick<TimelineStation, "track"> => ({ track });

const band = (from: number, to: number, tracks: number[][]): TimelineBand => ({
  from,
  to,
  tracks: tracks.map((stations) => ({ entry: "faint", exit: "faint", stations })),
});

const arc = (from: number, to: number, air = 0, lane = 0): TimelineArc => ({
  air,
  from,
  ink: "faint",
  lane,
  to,
});

test("画布常量：站宽 168、站距 24、灯心 17——这些数字改了就等于改设计稿", () => {
  assert.deepEqual(
    {
      ARC_BASE,
      ARC_LANE,
      CAPTION_X,
      FORK_BACK,
      MARK_X,
      MERGE_BACK,
      PILL_GAP,
      PILL_HEIGHT,
      PLATFORM_ROW,
      RAIL_ROW,
      STATION_GAP,
      STATION_WIDTH,
      STUB,
      TAIL,
      TERMINAL_PITCH,
    },
    {
      ARC_BASE: 26,
      ARC_LANE: 14,
      CAPTION_X: 12,
      FORK_BACK: 16,
      MARK_X: 17,
      MERGE_BACK: 10,
      PILL_GAP: 6,
      PILL_HEIGHT: 32,
      PLATFORM_ROW: 24,
      RAIL_ROW: 24,
      STATION_GAP: 24,
      STATION_WIDTH: 168,
      STUB: 6,
      TAIL: 4,
      TERMINAL_PITCH: 10,
    },
  );
  assert.equal(STATION_PITCH, STATION_WIDTH + STATION_GAP);
  assert.equal(STATION_PITCH, 192);
  // 灯心 = 药丸头像列的外边距 12 + 半径 5，于是灯、名字、药丸连成一条竖脊。
  assert.equal(MARK_X, 12 + 5);
});

test("站的横向排布：等差 192，灯心恒在站左缘 +17，inset 只做整体平移", () => {
  assert.equal(stationX(0), 0);
  assert.equal(stationX(1), 192);
  assert.equal(stationX(4), 768);
  assert.equal(stationX(3) - stationX(2), STATION_PITCH);
  assert.equal(stationX(2, CAPTION_X) - stationX(2), CAPTION_X);
  assert.equal(lampX(0), MARK_X);
  assert.equal(lampX(2) - stationX(2), MARK_X);
  assert.equal(lampX(2, CAPTION_X), 413);
});

test("时间线宽度：n 站 = (n−1)×站距 + 站宽；空时间线宽 0（不是负宽度）", () => {
  assert.equal(timelineWidth(0), 0);
  assert.equal(timelineWidth(0, CAPTION_X), 0, "整体右移不该让空时间线变宽");
  assert.equal(timelineWidth(1), STATION_WIDTH);
  assert.equal(timelineWidth(3), 552);
  assert.equal(timelineWidth(3, CAPTION_X), 564);
  for (const count of [1, 2, 5]) {
    assert.equal(stationX(count - 1) + STATION_WIDTH, timelineWidth(count), "末站右缘就是宽度");
  }
  // 单调：每多一站正好多一个站距。
  for (let count = 1; count < 5; count += 1) {
    assert.equal(timelineWidth(count + 1) - timelineWidth(count), STATION_PITCH);
  }
});

test("分叉点：从站 0 起落在 4，否则在带首站左缘再左 16", () => {
  assert.equal(bandForkX({ from: 1 }), 192 - FORK_BACK);
  assert.equal(bandForkX({ from: 3 }), 560);
  assert.equal(bandForkX({ from: 3 }, CAPTION_X), 572);
  // 带从站 0 起时没有左边的余地：固定落在 4，不再叠加 inset（那 12 的右移正是给它留的）。
  assert.equal(bandForkX({ from: 0 }), TAIL);
  assert.equal(bandForkX({ from: 0 }, CAPTION_X), TAIL);
});

test("汇合点：有汇合站在它左缘再左 10；没有汇合站时落在末站槽尾之后 6", () => {
  assert.equal(bandMergeX({ join: 3, to: 5 }), 576 - MERGE_BACK);
  assert.equal(bandMergeX({ join: 3, to: 5 }, CAPTION_X), 578);
  assert.equal(bandMergeX({ to: 2 }), 384 + STATION_WIDTH + STUB);
  assert.equal(bandMergeX({ to: 2 }, CAPTION_X), 570);
  assert.equal(bandMergeX({ to: 0 }), STATION_WIDTH + STUB);
});

test("没有带时只有一条主线，站台行退化成主线行（站头仍留在轨道行上）", () => {
  const layout = timelineLayout([], []);
  assert.equal(layout.banded, false);
  assert.equal(layout.inset, 0);
  assert.deepEqual(layout.rowY, [18]);
  assert.equal(layout.rowY[0]!, 6 + RAIL_ROW / 2, "没有弧时最上面一层留 6px 呼吸");
  assert.equal(layout.capY, layout.rowY[0]!, "没有站台行时站台中线就是主线中线");
  assert.equal(layout.pillsTop, layout.capY + RAIL_ROW / 2 + 8);
});

test("有带时轨道数取最宽的一条带且至少 2，主线在最下面、分支叠在上面", () => {
  const two = timelineLayout([], [band(1, 2, [[1], [2]])]);
  assert.equal(two.banded, true);
  assert.deepEqual(two.rowY, [42, 18]);
  const three = timelineLayout([], [band(1, 3, [[1], [2], [3]])]);
  assert.deepEqual(three.rowY, [66, 42, 18]);
  // 轨道数是全局的：两条带里较宽的那条说了算。
  assert.deepEqual(
    timelineLayout([], [band(2, 3, [[2], [3]]), band(0, 1, [[0], [1]])]).rowY,
    [42, 18],
  );
  assert.deepEqual(
    timelineLayout([], [band(0, 1, [[0], [1]]), band(2, 4, [[2], [3], [4]])]).rowY,
    [66, 42, 18],
  );
  for (const layout of [two, three]) {
    for (let t = 0; t < layout.rowY.length - 1; t += 1) {
      assert.equal(layout.rowY[t]! - layout.rowY[t + 1]!, RAIL_ROW, "弧道加在轨道上方，不改行距");
    }
  }
});

test("站台行与药丸列跟在主线下方：有带时主线到站台中线正好 24", () => {
  const banded = timelineLayout([], [band(1, 2, [[1], [2]])]);
  assert.equal(banded.capY, 66);
  assert.equal(banded.capY - banded.rowY[0]!, RAIL_ROW / 2 + PLATFORM_ROW / 2);
  assert.equal(banded.pillsTop, banded.capY + PLATFORM_ROW / 2 + 8);
  assert.equal(banded.pillsTop, 86);
});

test("弧道：按各自那层空的弧道数撑高轨道上方，最高一道的顶线恒在 y = 8", () => {
  const flat = timelineLayout([arc(0, 3)], []);
  assert.deepEqual(flat.rowY, [34]);
  assert.equal(flat.rowY[0]! - ARC_BASE, 8);
  const two = [band(1, 2, [[1], [2]])];
  const lanes1 = timelineLayout([arc(0, 3, 1)], two);
  assert.deepEqual(lanes1.rowY, [58, 34], "air = 1 的弧撑高的是轨道 1，不是主线");
  assert.equal(lanes1.rowY[1]! - ARC_BASE, 8);
  const lanes3 = timelineLayout([arc(0, 3, 1, 0), arc(1, 4, 1, 1), arc(2, 5, 1, 2)], two);
  assert.deepEqual(lanes3.rowY, [86, 62]);
  // 车道每多一条，顶线不动，轨道中线抬高一个 ARC_LANE。
  assert.equal(lanes3.rowY[1]! - ARC_BASE - ARC_LANE * 2, 8);
  assert.equal(lanes3.rowY[1]! - lanes1.rowY[1]!, 2 * ARC_LANE);
  assert.deepEqual(timelineLayout([arc(0, 3, 0)], two).rowY, [64, 18], "air = 0 撑高的是主线");
});

test("整体右移：只有带从站 0 起才右移 12（分叉要有落脚的地方）", () => {
  assert.equal(timelineLayout([], []).inset, 0);
  assert.equal(timelineLayout([], [band(1, 2, [[1], [2]])]).inset, 0);
  assert.equal(timelineLayout([], [band(0, 1, [[0], [1]])]).inset, CAPTION_X);
  assert.equal(
    timelineLayout([], [band(2, 3, [[2], [3]]), band(0, 1, [[0], [1]])]).inset,
    CAPTION_X,
    "两条带里有一条从站 0 起就要右移",
  );
});

test("bandAt 认闭区间：两端都算在带里，带外是 undefined", () => {
  const bands = [band(1, 3, [[1, 3], [2]])];
  // 基准：闭区间内的下标确实查得到带，下面的负例才有意义。
  assert.equal(bandAt(bands, 1), bands[0]);
  assert.equal(bandAt(bands, 2), bands[0]);
  assert.equal(bandAt(bands, 3), bands[0]);
  assert.equal(bandAt(bands, 0), undefined);
  assert.equal(bandAt(bands, 4), undefined);
  assert.equal(bandAt([], 0), undefined, "没有带的时间线里任何下标都不在带里");
});

test("arcEnds：带内同一条轨道的弧两端都是灯（inTrack）", () => {
  const bands = [band(1, 3, [[1, 3], [2]])];
  const stations = [onTrack(0), onTrack(0), onTrack(1), onTrack(0)];
  // 站 1 与站 3 同在轨道 0，弧的 air 也是 0：两端都留在灯上。
  assert.deepEqual(arcEnds(arc(1, 3, 0), bands, stations), {
    fromBand: false,
    inTrack: true,
    toBand: false,
  });
});

test("arcEnds：跨轨道或 air 不符的弧把整条带当一个节点", () => {
  const bands = [band(1, 3, [[1, 3], [2]])];
  const stations = [onTrack(0), onTrack(0), onTrack(1), onTrack(0)];
  // 站 2 在轨道 1、站 1 在轨道 0：两端不同轨，弧的远端改成带的两端。
  assert.deepEqual(arcEnds(arc(2, 1, 1), bands, stations), {
    fromBand: true,
    inTrack: false,
    toBand: true,
  });
  // 两端同轨但 air 不是这条轨道：仍不算 inTrack。
  assert.deepEqual(arcEnds(arc(1, 3, 1), bands, stations), {
    fromBand: true,
    inTrack: false,
    toBand: true,
  });
});

test("arcEnds 的负例：两端都不落在任何带里时三个标志全为 false", () => {
  const bands = [band(1, 3, [[1, 3], [2]])];
  const stations = [onTrack(0), onTrack(0), onTrack(1), onTrack(0), onTrack(0)];
  // 基准：一端在带里时对应的标志会亮，所以下面的全 false 是「真的都不在带里」。
  assert.deepEqual(arcEnds(arc(1, 4, 0), bands, stations), {
    fromBand: true,
    inTrack: false,
    toBand: false,
  });
  assert.deepEqual(arcEnds(arc(4, 3, 0), bands, stations), {
    fromBand: false,
    inTrack: false,
    toBand: true,
  });
  assert.deepEqual(arcEnds(arc(4, 0, 0), bands, stations), {
    fromBand: false,
    inTrack: false,
    toBand: false,
  });
  assert.deepEqual(arcEnds(arc(4, 0, 0), [], stations), {
    fromBand: false,
    inTrack: false,
    toBand: false,
  });
});

test("弧端槽位：单独一个弧端用灯心（偏移 0），同一站的两个弧端各让 5", () => {
  const alone = arcTerminalOffsets([arc(0, 3)], [], []);
  assert.deepEqual(alone.takeoff, [0]);
  assert.deepEqual(alone.landing, [0]);
  // 同站、同侧的端按车道排；远端在左的端排在左边一列，在右的排在右边一列。
  const shared = arcTerminalOffsets([arc(0, 3, 0, 0), arc(0, 3, 0, 1)], [], []);
  assert.deepEqual(shared.takeoff, [5, -5]);
  assert.deepEqual(shared.landing, [-5, 5]);
});

test("弧端槽位：一个站的 n 个弧端以灯心为中均匀铺开（3 端到 ±10，4 端到 ±15）", () => {
  const three = arcTerminalOffsets([arc(0, 2, 0, 0), arc(1, 2, 0, 1), arc(3, 2, 0, 2)], [], []);
  assert.deepEqual(three.landing, [-10, 0, 10]);
  assert.deepEqual(three.takeoff, [0, 0, 0]);
  const four = arcTerminalOffsets(
    [arc(0, 3, 0, 0), arc(1, 3, 0, 1), arc(4, 3, 0, 2), arc(5, 3, 0, 3)],
    [],
    [],
  );
  // 远端在左的两个（−15、−5）在左，在右的两个（15、5）在右。
  assert.deepEqual(four.landing, [-15, -5, 15, 5]);
  assert.deepEqual(four.takeoff, [0, 0, 0, 0]);
});

test("弧端槽位：带端不占槽，带内同一条轨道的灯端仍占槽", () => {
  const bands = [band(1, 3, [[1, 3], [2]])];
  const stations = [
    onTrack(0),
    onTrack(0),
    onTrack(1),
    onTrack(0),
    onTrack(0),
    onTrack(0),
    onTrack(0),
  ];
  // 基准：两条 inTrack 弧都落在站 1 的灯上，于是各占一个槽。
  const lamps = arcTerminalOffsets([arc(3, 1, 0, 0), arc(3, 1, 0, 1)], bands, stations);
  assert.deepEqual(lamps.landing, [5, -5]);
  assert.deepEqual(lamps.takeoff, [-5, 5]);
  // 站 1 在带里：从它出发、把带当节点的弧不占槽——否则上面那个 0 会被挤成 −5。
  const suppressed = arcTerminalOffsets([arc(3, 1, 0, 0), arc(1, 6, 1, 1)], bands, stations);
  assert.deepEqual(suppressed.landing, [0, 0]);
  assert.deepEqual(suppressed.takeoff, [0, 0]);
  // 对照：同一个形状落在带外的站 5，两个落点照常分槽。
  const outside = arcTerminalOffsets([arc(3, 5, 0, 0), arc(1, 5, 1, 1)], bands, stations);
  assert.deepEqual(outside.landing, [-5, 5]);
  assert.deepEqual(outside.takeoff, [0, 0]);
});

test("弧端槽位的不变量：与入参等长、同站不重号且和为零、都落在半个槽距的栅格上", () => {
  const arcs = [
    arc(0, 9, 0, 0),
    arc(1, 9, 0, 1),
    arc(2, 9, 0, 2),
    arc(3, 5, 1, 0),
    arc(5, 7, 1, 1),
  ];
  const { landing, takeoff } = arcTerminalOffsets(arcs, [], []);
  assert.equal(takeoff.length, arcs.length);
  assert.equal(landing.length, arcs.length);
  const byStation = new Map<number, number[]>();
  const put = (station: number, offset: number): void => {
    byStation.set(station, [...(byStation.get(station) ?? []), offset]);
  };
  // 没有带时每个弧端都落在灯上，站与弧端一一对得上。
  arcs.forEach((item, j) => {
    put(item.from, takeoff[j]!);
    put(item.to, landing[j]!);
  });
  for (const [station, offsets] of byStation) {
    assert.equal(
      offsets.reduce((sum, offset) => sum + offset, 0),
      0,
      `站 ${station} 的弧端该以灯心为中`,
    );
    assert.equal(new Set(offsets).size, offsets.length, `站 ${station} 的弧端不该重号`);
    for (const offset of offsets) {
      // 取绝对值：负数的取余在 JS 里是 −0，它不等于 0。
      assert.equal(Math.abs(offset % (TERMINAL_PITCH / 2)), 0);
    }
  }
  assert.deepEqual(takeoff, [0, 0, 0, 0, 5]);
  assert.deepEqual(landing, [-10, 0, 10, -5, 0]);
});
