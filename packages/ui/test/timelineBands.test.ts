import assert from "node:assert/strict";
import test from "node:test";

import {
  arcLaneCount,
  assignAirLanes,
  assignArcLanes,
  bandOf,
  foldPhaseBands,
  foldPhaseEdges,
  type PhaseBand,
  trackOf,
} from "../src/components/workflow-timeline/timeline-bands.js";

/**
 * 带与轨道：把分析器报的「节点事实」折成画面上的带、轨道段与弧。
 *
 * 分析器只知道「进入这一阶段时，哪些并行的阶段还在跑」，`alongside` 里没有任何画面信息。
 * 本文件钉的是这层折叠的**契约**：带的闭区间、每条轨道上的成员、以及一条边最后变成平轨、
 * 分叉、汇合还是弧。时间线模型与侧栏的迷你运行线共用这套折叠，改一处两边一起动，所以这些
 * 形状不该随实现改名而改变。
 *
 * 三处最容易悄悄坏掉的地方：
 *   · `alongside` 只有后来者才报得出，忘掉对称化会把「并行」画成「单向」；
 *   · 弧的端点是否重挂到带的两端——带是一个节点，跨带的边要重挂，带内同轨的边不能重挂；
 *   · 分道是「按空各算各的」，不同空的弧各自从第 0 道开始，`arcLaneCount` 必须先按 air 筛。
 */

/** 一条带的轨道并集（升序）：不变式用它检查成员恰好铺满区间一次。 */
const flatMembers = (band: PhaseBand): number[] =>
  band.tracks.flat().sort((left, right) => left - right);

const lanes = (arcs: readonly { lane: number }[]): number[] => arcs.map((arc) => arc.lane);

test("折带把并行的站并成一条带，区间内的空档站归第 0 道", () => {
  // 站 0 与站 2 并行；站 1 与谁都不并行，仍落在区间里，归主线。
  assert.deepEqual(foldPhaseBands(5, [[2], [], [0], [], []]), [
    { from: 0, to: 2, tracks: [[0, 1], [2]] },
  ]);
});

test("只在一侧声明的并行关系会被对称化，缺行当空但靠对方补齐", () => {
  // 第 0 行声明了站 1，站 1 那一行整行缺席——不做对称化就折不出这条带。
  assert.deepEqual(foldPhaseBands(3, [[1]]), [{ from: 0, to: 1, tracks: [[0], [1]] }]);
});

test("与同一站并行的两站互不排斥，可以落在同一条轨道上", () => {
  // 站 1 同时与站 0、站 2 并行，但 0 与 2 之间不并行，于是它们共用轨道 0、把站 1 顶到轨道 1。
  assert.deepEqual(foldPhaseBands(3, [[1], [0, 2], [1]]), [
    { from: 0, to: 2, tracks: [[0, 2], [1]] },
  ]);
});

test("自指的下标不产生带，同结构的合法并行才产生", () => {
  // 基准：同样的站数、同样的数组形状，合法下标折出带。
  assert.deepEqual(foldPhaseBands(2, [[1], [0]]), [{ from: 0, to: 1, tracks: [[0], [1]] }]);
  // 负例：唯一的下标指向自己，等于什么都没说。
  assert.deepEqual(foldPhaseBands(1, [[0]]), []);
  assert.deepEqual(foldPhaseBands(2, [[0], []]), []);
});

test("越界、负数与非整数的下标一律忽略", () => {
  assert.deepEqual(foldPhaseBands(2, [[1, -1, 2], [0]]), [{ from: 0, to: 1, tracks: [[0], [1]] }]);
  // 同形状、只把下标换成非整数：不产生带。
  assert.deepEqual(foldPhaseBands(2, [[1], []]), [{ from: 0, to: 1, tracks: [[0], [1]] }]);
  assert.deepEqual(foldPhaseBands(2, [[1.5], []]), []);
  assert.deepEqual(foldPhaseBands(3, [[1, 3], [0], []]), [{ from: 0, to: 1, tracks: [[0], [1]] }]);
});

test("相交的区间并成一条带，区间内的成员按声明序贪心着色", () => {
  // 0~2 与 1~3 相交，并成 [0, 3]；投影后 0 与 2 相邻、1 与 3 相邻，各占一条轨道。
  assert.deepEqual(foldPhaseBands(4, [[2], [3], [0], [1]]), [
    {
      from: 0,
      to: 3,
      tracks: [
        [0, 1],
        [2, 3],
      ],
    },
  ]);
});

test("不相交的分量各自成带，中间的空档不并进来", () => {
  assert.deepEqual(foldPhaseBands(4, [[1], [0], [3], [2]]), [
    { from: 0, to: 1, tracks: [[0], [1]] },
    { from: 2, to: 3, tracks: [[2], [3]] },
  ]);
});

test("完全图并行时每个站各占一条轨道", () => {
  // 三个站两两并行：谁都不能和谁同轨，轨道数等于分量大小。
  assert.deepEqual(
    foldPhaseBands(3, [
      [1, 2],
      [0, 2],
      [0, 1],
    ]),
    [{ from: 0, to: 2, tracks: [[0], [1], [2]] }],
  );
});

test("不变式：轨道恰好铺满带的区间一次，起点总在第 0 道，且没有空轨道", () => {
  // 每个样本的行数就是站数，样本里的下标也都落在范围内，所以站数取行数即可。
  const alongsides: readonly (readonly (readonly number[])[])[] = [
    [[2], [], [0], [], []],
    [[1], [0, 2], [1]],
    [[2], [3], [0], [1]],
    [
      [1, 2],
      [0, 2],
      [0, 1],
    ],
    [[], [3], [5], [1], [], [2]],
  ];
  for (const alongside of alongsides) {
    const bands = foldPhaseBands(alongsides.length, alongside);
    assert.ok(bands.length > 0);
    for (const band of bands) {
      assert.deepEqual(
        flatMembers(band),
        Array.from({ length: band.to - band.from + 1 }, (_, step) => band.from + step),
      );
      // 第一个成员总在轨道 0 上，所以区间起点一定出现在主线里。
      assert.equal(band.tracks[0]?.includes(band.from), true);
      for (const track of band.tracks) assert.ok(track.length > 0);
    }
  }
});

test("空输入、无并行与负数站数都折成空数组", () => {
  assert.deepEqual(foldPhaseBands(0, []), []);
  assert.deepEqual(foldPhaseBands(3, []), []);
  assert.deepEqual(foldPhaseBands(3, [[], [], []]), []);
  assert.deepEqual(foldPhaseBands(-2, [[0]]), []);
});

test("bandOf 命中闭区间内的站并回同一个带对象，带外给 undefined", () => {
  const bands = foldPhaseBands(5, [[2], [], [0], [], []]);
  assert.equal(bandOf(bands, 0), bands[0]);
  assert.equal(bandOf(bands, 1), bands[0]);
  assert.equal(bandOf(bands, 2), bands[0]);
  assert.equal(bandOf(bands, 3), undefined);
  assert.equal(bandOf(bands, -1), undefined);
  assert.equal(bandOf([], 0), undefined);
});

test("bandOf 遇到重叠的带取第一个命中的", () => {
  const first = { from: 0, to: 3, tracks: [[0]] };
  const second = { from: 2, to: 5, tracks: [[2]] };
  assert.equal(bandOf([first, second], 2), first);
  assert.equal(bandOf([first, second], 4), second);
});

test("trackOf 给出站所在的轨道，带外与带内空档一律回主线 0", () => {
  const bands = foldPhaseBands(5, [[2], [], [0], [], []]);
  assert.equal(trackOf(bands, 0), 0);
  assert.equal(trackOf(bands, 1), 0);
  assert.equal(trackOf(bands, 2), 1);
  assert.equal(trackOf(bands, 3), 0);
  assert.equal(trackOf(bands, -1), 0);
  assert.equal(trackOf([], 2), 0);
  // 区间内却没被任何轨道收下的站（折叠不会产出，但读取方要稳）：也回主线。
  assert.equal(trackOf([{ from: 0, to: 3, tracks: [[0], [2]] }], 1), 0);
});

test("出带的紧邻边被汇合吸收成轨道段，不再另外画弧", () => {
  const folded = foldPhaseBands(5, [[2], [], [0], [], []]);
  const fold = foldPhaseEdges(5, folded, [
    { from: 2, to: 3 },
    { from: 3, to: 4 },
  ]);
  assert.deepEqual(fold, {
    arcs: [],
    bands: [{ from: 0, to: 2, tracks: [[0, 1], [2]], join: 3 }],
    rails: [
      { from: 0, to: 1 },
      { from: 1, kind: "twin", to: 2 },
      { from: 1, to: 3 },
      { from: 2, kind: "merge", to: 3 },
      { from: 3, to: 4 },
    ],
  });
  for (const rail of fold.rails) assert.ok(rail.from < rail.to);
});

test("没有带时相邻边成平轨、跨站边成第 0 道空里的弧，重复边只留一条", () => {
  assert.deepEqual(
    foldPhaseEdges(
      3,
      [],
      [
        { from: 0, to: 1 },
        { from: 0, to: 1 },
        { from: 0, to: 2 },
      ],
    ),
    { arcs: [{ air: 0, from: 0, to: 2 }], bands: [], rails: [{ from: 0, to: 1 }] },
  );
});

test("带内同轨的回边保留原端点、画在本轨道的空里", () => {
  const folded = foldPhaseBands(6, [[], [3], [5], [1], [], [2]]);
  assert.deepEqual(folded, [
    {
      from: 1,
      to: 5,
      tracks: [
        [1, 2, 4],
        [3, 5],
      ],
    },
  ]);
  const fold = foldPhaseEdges(6, folded, [
    { from: 3, to: 5 },
    { from: 5, to: 3 },
  ]);
  // 3 → 5 是同轨道的下一站，strand 本来就在那儿；5 → 3 是回边，端点不重挂。
  assert.deepEqual(fold.arcs, [{ air: 1, from: 5, to: 3 }]);
  // 同轨但跨站的向前边照画，且用本轨道的空。
  assert.deepEqual(foldPhaseEdges(6, folded, [{ from: 1, to: 4 }]).arcs, [
    { air: 0, from: 1, to: 4 },
  ]);
});

test("分叉与汇合逐轨道各长一条：主线是普通段，分支轨道的进出各带 kind", () => {
  const folded = foldPhaseBands(6, [[], [3], [5], [1], [], [2]]);
  const fold = foldPhaseEdges(7, folded, [
    { from: 0, to: 1 },
    { from: 1, to: 6 },
  ]);
  // 带前后各紧邻一站：0 进带落在轨道 1 的站 3 上，站 1 出带到 6。
  assert.deepEqual(fold.bands, [
    {
      from: 1,
      to: 5,
      tracks: [
        [1, 2, 4],
        [3, 5],
      ],
      join: 6,
      pred: 0,
    },
  ]);
  // 进带 / 出带的紧邻边被分叉与汇合吸收，不再成弧。
  assert.deepEqual(fold.arcs, []);
  assert.deepEqual(
    fold.rails.filter((rail) => rail.kind !== undefined && rail.kind !== "twin"),
    [
      { from: 0, kind: "fork", to: 3 },
      { from: 5, kind: "merge", to: 6 },
    ],
  );
  // 主线那两条是普通段（没有 kind），分叉与汇合只长在分支轨道上。
  assert.deepEqual(
    fold.rails.filter((rail) => rail.kind === undefined),
    [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 4 },
      { from: 3, to: 5 },
      { from: 4, to: 6 },
    ],
  );
});

test("跨带的弧重挂到带的两端，并画在最高那条轨道的空里", () => {
  const folded = foldPhaseBands(8, [[1], [0], [], [], [5], [4], [], []]);
  assert.deepEqual(folded, [
    { from: 0, to: 1, tracks: [[0], [1]] },
    { from: 4, to: 5, tracks: [[4], [5]] },
  ]);
  const fold = foldPhaseEdges(8, folded, [{ from: 0, to: 5 }]);
  // 带是一个节点：弧从第一条带的末端 1 出发，落到第二条带的起点 4；两条带各有 2 条轨道，最高一道是 1。
  assert.deepEqual(fold.arcs, [{ air: 1, from: 1, to: 4 }]);
  assert.deepEqual(fold.rails, [
    { from: 0, kind: "twin", to: 1 },
    { from: 4, kind: "twin", to: 5 },
  ]);
});

test("最高轨道的层数由最宽的那条带决定", () => {
  const folded = foldPhaseBands(3, [
    [1, 2],
    [0, 2],
    [0, 1],
  ]);
  // 三站两两并行 → 三条轨道，任何落在带上的弧都只能上到 air = 2。
  assert.deepEqual(foldPhaseEdges(4, folded, [{ from: 3, to: 0 }]).arcs, [
    { air: 2, from: 3, to: 0 },
  ]);
});

test("相邻两带之间是一段平轨，跨过去也不额外画弧", () => {
  const folded = foldPhaseBands(8, [[1], [0], [4], [5], [2], [3], [], []]);
  const fold = foldPhaseEdges(8, folded, [{ from: 1, to: 4 }]);
  assert.deepEqual(fold.arcs, []);
  assert.ok(fold.rails.some((rail) => rail.from === 1 && rail.to === 2));
});

test("零长的边不画弧，同结构的合法跨度边照画", () => {
  // 基准：同样的站数、同样的输入形状，非零跨度成弧。
  assert.deepEqual(foldPhaseEdges(3, [], [{ from: 1, to: 0 }]).arcs, [{ air: 0, from: 1, to: 0 }]);
  assert.deepEqual(foldPhaseEdges(3, [], [{ from: 1, to: 1 }]).arcs, []);
  assert.deepEqual(
    foldPhaseEdges(
      3,
      [],
      [
        { from: 1, to: 1 },
        { from: 1, to: 0 },
      ],
    ).arcs,
    [{ air: 0, from: 1, to: 0 }],
  );
});

test("站数为 0 或输入全空时什么都不画", () => {
  assert.deepEqual(foldPhaseEdges(0, [], []), { arcs: [], bands: [], rails: [] });
  assert.deepEqual(foldPhaseEdges(4, [], []), { arcs: [], bands: [], rails: [] });
});

test("弧道数是最高车道加一，空集与负车道都回 0", () => {
  assert.equal(arcLaneCount([]), 0);
  assert.equal(arcLaneCount([{ lane: 0 }]), 1);
  assert.equal(arcLaneCount([{ lane: 0 }, { lane: 2 }, { lane: 1 }]), 3);
  // 只看最高的那条：中间的空道不补高度。
  assert.equal(arcLaneCount([{ lane: 4 }]), 5);
  assert.equal(arcLaneCount([{ lane: -1 }]), 0);
});

test("互不相交的弧同落最低道，共用一个端点的两条也算相交", () => {
  assert.deepEqual(
    assignArcLanes([
      { from: 0, to: 1 },
      { from: 3, to: 4 },
    ]),
    [
      { from: 0, lane: 0, to: 1 },
      { from: 3, lane: 0, to: 4 },
    ],
  );
  // 闭区间：共用端点 2 的两条弧在同一站有竖段，不能同高。
  assert.deepEqual(
    lanes(
      assignArcLanes([
        { from: 0, to: 2 },
        { from: 2, to: 4 },
      ]),
    ),
    [0, 1],
  );
});

test("分道严格按载荷序贪心，函数自己不按跨度重排", () => {
  assert.deepEqual(
    lanes(
      assignArcLanes([
        { from: 0, to: 4 },
        { from: 0, to: 4 },
      ]),
    ),
    [0, 1],
  );
  // 嵌套的两条：谁在载荷前面谁落第 0 道——调用方要先按跨度排序，才会有「内低外高」。
  assert.deepEqual(
    lanes(
      assignArcLanes([
        { from: 0, to: 10 },
        { from: 2, to: 4 },
      ]),
    ),
    [0, 1],
  );
  assert.deepEqual(
    assignArcLanes([
      { from: 2, to: 4 },
      { from: 0, to: 10 },
    ]),
    [
      { from: 2, lane: 0, to: 4 },
      { from: 0, lane: 1, to: 10 },
    ],
  );
});

test("回边的两端先归一成区间再参与相交判断，方向原样保留", () => {
  assert.deepEqual(
    assignArcLanes([
      { from: 5, to: 2 },
      { from: 4, to: 1 },
      { from: 9, to: 1 },
    ]),
    [
      { from: 5, lane: 0, to: 2 },
      { from: 4, lane: 1, to: 1 },
      { from: 9, lane: 2, to: 1 },
    ],
  );
});

test("分空着色：返回与入参一一对应，不同空的弧各自从第 0 道开始", () => {
  const arcs = [
    { air: 1, from: 0, to: 2 },
    { air: 0, from: 0, to: 2 },
    { air: 0, from: 1, to: 3 },
  ];
  const assigned = assignAirLanes(arcs);
  assert.equal(assigned.length, arcs.length);
  // 第 1 条独占 air 1 所以仍落 0 道；air 0 里的两条互相相交，被推到 0 与 1。
  assert.deepEqual(assigned, [0, 0, 1]);
  assert.deepEqual(assignAirLanes([]), []);
  assert.deepEqual(
    assignAirLanes([
      { air: 0, from: 0, to: 4 },
      { air: 1, from: 0, to: 4 },
    ]),
    [0, 0],
  );
});
