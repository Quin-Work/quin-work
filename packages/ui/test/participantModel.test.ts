import assert from "node:assert/strict";
import test from "node:test";

import {
  IMPLICIT_PHASE_ID,
  collapseStatuses,
  handoffsAround,
  handoffsWithin,
  hasPhaseVocabulary,
  instanceCardId,
  liveParticipantView,
  participantAlsoIn,
  participantById,
  participantCounts,
  participantRepeats,
  participantStatus,
  participantsOfPhase,
  withImplicitPhase,
} from "../src/components/workflow-graph/participant-model.js";
import type {
  StepStatusTable,
  WorkflowCausalityGraphData,
  WorkflowParticipantData,
} from "../src/components/workflow-graph/types.js";

/**
 * 参与者层的纯选择器（卡片分桶、状态折叠、计数，以及「合成隐式阶段」与「运行中按实例拆卡」
 * 这两件 UI 自己的事）。
 *
 * 断言集中在三处最容易悄悄跑偏的地方：
 *   - 拆与不拆的判定：静态基数与运行时基数谁说了算，成员卡的索引落在哪张表上；
 *   - 状态的来源：按实例收窄的覆盖值 > step 折叠，而「没有条目」是 undefined 不是 pending；
 *   - 阶段归属是一次划分而不是一次广播：出生在别阶段的实例不该被这张卡认领。
 */

type RunState = NonNullable<Parameters<typeof liveParticipantView>[1]>;

function runOf(actors: RunState["actors"], nodes: RunState["nodes"]): RunState {
  return {
    runId: "run#1",
    status: "running",
    usage: { spentTokens: 0, nodesUsed: 0 },
    actors,
    nodes,
    lastEventSequence: 1,
  };
}

/** 无标记脚本的载荷：没有 phases / phaseEdges / exits，卡上写的是分析器的占位 `unphased`。 */
const UNPHASED_GRAPH: WorkflowCausalityGraphData = {
  steps: [
    { id: "ask#1", kind: "ask", label: "研究员", lane: "agent#1", phase: "unphased" },
    {
      id: "ask#2",
      kind: "ask",
      label: "复核",
      lane: "agent#1",
      phase: "unphased",
      repeat: "serial",
    },
    { id: "world#1", kind: "world-read", label: "读文件", lane: "workspace", phase: "unphased" },
    { id: "ask#3", kind: "ask", label: "扇出", lane: "agent#2", phase: "unphased" },
    { id: "ask#4", kind: "ask", label: "成员", lane: "agent#2", phase: "unphased" },
  ],
  lanes: [{ id: "agent#1", name: "评审" }, { id: "workspace" }, { id: "agent#2" }],
  participants: [
    { id: "p#1", phase: "unphased", lane: "agent#1", steps: ["ask#1", "ask#2"] },
    { id: "p#2", phase: "unphased", lane: "workspace", steps: ["world#1"] },
    { id: "p#3", phase: "unphased", lane: "agent#2", steps: ["ask#3"], many: true },
    {
      id: "p#4",
      phase: "unphased",
      lane: "agent#2",
      steps: ["ask#4"],
      member: { index: 1, of: 2 },
    },
  ],
  handoffs: [
    { from: "p#1", to: "p#2", types: ["notes"] },
    { from: "p#3", to: "p#4", types: ["draft"] },
  ],
  sink: ["p#2"],
};

/** 有阶段词汇表的图：一张 many 卡在具名阶段，一张单卡在无名的 `unphased`，共用一条车道。 */
function phasedGraph(phaseName: string): WorkflowCausalityGraphData {
  return {
    steps: [
      { id: "ask#1", kind: "ask", label: "调研", lane: "agent#1", phase: "review" },
      { id: "ask#2", kind: "ask", label: "前置", lane: "agent#1", phase: "unphased" },
    ],
    lanes: [{ id: "agent#1", name: "researcher" }],
    participants: [
      { id: "card#review", phase: "review", lane: "agent#1", steps: ["ask#1"], many: true },
      { id: "card#unphased", phase: "unphased", lane: "agent#1", steps: ["ask#2"] },
    ],
    handoffs: [{ from: "card#unphased", to: "card#review" }],
    phases: [{ id: "unphased" }, { id: "review", name: phaseName }],
    phaseEdges: [],
    exits: ["review"],
    sink: ["card#review"],
  };
}

test("无标记脚本合成一个隐式阶段：阶段表只有 workflow，step 与卡全部归入它", () => {
  const graph = withImplicitPhase(UNPHASED_GRAPH);

  assert.equal(IMPLICIT_PHASE_ID, "workflow");
  assert.deepEqual(graph.phases, [{ id: "workflow" }]);
  // 隐式模块内部没有阶段间的控制流。
  assert.deepEqual(graph.phaseEdges, []);
  // 有返回物 ⇒ 控制流可在其后正常完成 ⇒ 这个阶段有出口。
  assert.deepEqual(graph.exits, ["workflow"]);
  assert.deepEqual(
    graph.participants.map((participant) => participant.phase),
    ["workflow", "workflow", "workflow", "workflow"],
  );
  assert.deepEqual(
    graph.steps.map((step) => step.phase),
    ["workflow", "workflow", "workflow", "workflow", "workflow"],
  );
  // 只换阶段坐标，其余字段照搬：卡 id、基数标记、车道、交接、返回物都不动。
  assert.deepEqual(
    graph.participants.map((participant) => participant.id),
    ["p#1", "p#2", "p#3", "p#4"],
  );
  assert.equal(graph.participants[3]?.member?.of, 2);
  assert.deepEqual(graph.lanes, UNPHASED_GRAPH.lanes);
  assert.deepEqual(graph.handoffs, UNPHASED_GRAPH.handoffs);
  assert.deepEqual(graph.sink, ["p#2"]);
});

test("隐式阶段的出口跟着返回物走，空数组与缺席一样按没有算", () => {
  assert.equal(hasPhaseVocabulary(UNPHASED_GRAPH), false);
  assert.equal(hasPhaseVocabulary({ ...UNPHASED_GRAPH, phases: [] }), false);

  assert.deepEqual(withImplicitPhase({ ...UNPHASED_GRAPH, sink: [] }).exits, []);
  const { sink: _sink, ...withoutSink } = UNPHASED_GRAPH;
  assert.deepEqual(withImplicitPhase(withoutSink).exits, []);
});

test("已经有阶段词汇表的图原样返回：合成是引用相等的无操作，memo 友好", () => {
  const graph: WorkflowCausalityGraphData = {
    ...UNPHASED_GRAPH,
    phases: [{ id: "unphased" }],
    phaseEdges: [],
    exits: [],
  };

  assert.equal(hasPhaseVocabulary(graph), true);
  assert.equal(withImplicitPhase(graph), graph);
});

test("卡片计数按 step 种类分桶，两个数之和恒等于卡名下的 step 数", () => {
  const [p1, p2, p3] = UNPHASED_GRAPH.participants;

  assert.deepEqual(participantCounts(UNPHASED_GRAPH, p1!), { asks: 2, reads: 0 });
  assert.deepEqual(participantCounts(UNPHASED_GRAPH, p2!), { asks: 0, reads: 1 });
  assert.deepEqual(participantCounts(UNPHASED_GRAPH, p3!), { asks: 1, reads: 0 });
  for (const participant of UNPHASED_GRAPH.participants) {
    const counts = participantCounts(UNPHASED_GRAPH, participant);
    assert.equal(counts.asks + counts.reads, participant.steps.length);
  }

  // 图里查不到的 step id 也不能凭空消失：计数是次行的事实，宁可归到 ask。
  const dangling: WorkflowParticipantData = {
    id: "p#9",
    phase: "unphased",
    lane: "workspace",
    steps: ["nope#9"],
  };
  assert.deepEqual(participantCounts(UNPHASED_GRAPH, dangling), { asks: 1, reads: 0 });
});

test("卡名下任一 step 带 repeat 就显示重复图元", () => {
  const [p1, p2] = UNPHASED_GRAPH.participants;

  assert.equal(participantRepeats(UNPHASED_GRAPH, p1!), true);
  assert.equal(participantRepeats(UNPHASED_GRAPH, p2!), false);
});

test("状态折叠：没有条目的 step 不参与，一个条目都没有就是 undefined 而不是 pending", () => {
  // 基准：同一条卡、同一张表，有条目时确实折得出值。
  assert.equal(collapseStatuses(["ask#1", "ask#2"], { "ask#1": "running" }), "running");

  assert.equal(collapseStatuses(["ask#1"], undefined), undefined);
  assert.equal(collapseStatuses(["ask#1"], {}), undefined);
  // 表里有别的 step：控制流没走的站点不是「排队中的节点」。
  assert.equal(collapseStatuses(["ask#1"], { "ask#2": "done" }), undefined);
  assert.equal(collapseStatuses([], { "ask#1": "done" }), undefined);
});

test("折叠的格：running 压过一切，开始了没结束读成 running，全结算才分对错", () => {
  assert.equal(collapseStatuses(["ask#1"], { "ask#1": "pending" }), "pending");
  assert.equal(
    collapseStatuses(["ask#1", "ask#2"], { "ask#1": "done", "ask#2": "pending" }),
    "running",
  );
  assert.equal(collapseStatuses(["ask#1", "ask#2"], { "ask#1": "done", "ask#2": "done" }), "done");
  assert.equal(
    collapseStatuses(["ask#1", "ask#2"], { "ask#1": "done", "ask#2": "failed" }),
    "failed",
  );
  // 「还在动吗」比「哪一次失败了」要紧。
  assert.equal(
    collapseStatuses(["ask#1", "ask#2"], { "ask#1": "failed", "ask#2": "running" }),
    "running",
  );
});

test("卡状态：实时视图按实例收窄的覆盖值优先，缺席才回落到 step 折叠", () => {
  const card = UNPHASED_GRAPH.participants[0]!;
  const steps: StepStatusTable = { "ask#1": "done", "ask#2": "done" };

  assert.equal(participantStatus(card, steps), "done");
  // 覆盖值是这张卡自己的实例读数，与它名下的 step 折叠无关。
  assert.equal(participantStatus(card, steps, { "p#1": "running" }), "running");
  assert.equal(participantStatus(card, steps, { "p#2": "running" }), "done");
  assert.equal(participantStatus(card, {}, {}), undefined);
});

test("同车道的其他阶段按阶段表顺序列出，同一阶段里的同名车道不算", () => {
  const graph: WorkflowCausalityGraphData = {
    steps: [
      { id: "s#a", kind: "ask", label: "甲", lane: "shared", phase: "ph.a" },
      { id: "s#b", kind: "ask", label: "乙", lane: "shared", phase: "ph.b" },
      { id: "s#c", kind: "ask", label: "丙", lane: "shared", phase: "ph.c" },
      { id: "s#solo", kind: "ask", label: "独", lane: "solo", phase: "ph.a" },
    ],
    lanes: [{ id: "shared" }, { id: "solo" }],
    participants: [
      { id: "card#a", phase: "ph.a", lane: "shared", steps: ["s#a"] },
      { id: "card#c", phase: "ph.c", lane: "shared", steps: ["s#c"] },
      { id: "card#b", phase: "ph.b", lane: "shared", steps: ["s#b"] },
      { id: "card#a2", phase: "ph.a", lane: "shared", steps: ["s#a"] },
      { id: "card#solo", phase: "ph.a", lane: "solo", steps: ["s#solo"] },
    ],
    handoffs: [],
    phases: [
      { id: "ph.a", name: "甲" },
      { id: "ph.b", name: "乙" },
      { id: "ph.c", name: "丙" },
    ],
    phaseEdges: [],
    exits: [],
  };

  // 结果顺序跟阶段表，不跟参与者数组（载荷里 c 在 b 前面），并且去重。
  assert.deepEqual(
    participantAlsoIn(graph, graph.participants[0]!).map((phase) => phase.id),
    ["ph.b", "ph.c"],
  );
  // 同阶段同车道不算「还出现在」。
  assert.deepEqual(
    participantAlsoIn(graph, graph.participants[3]!).map((phase) => phase.id),
    ["ph.b", "ph.c"],
  );
  assert.deepEqual(participantAlsoIn(graph, graph.participants[4]!), []);
});

test("小选择器：按 id、按阶段分桶，交接边取集合内与围绕一张卡的", () => {
  assert.equal(participantById(UNPHASED_GRAPH, "p#2")?.id, "p#2");
  assert.equal(participantById(UNPHASED_GRAPH, "没有这张卡"), undefined);
  assert.deepEqual(
    participantsOfPhase(UNPHASED_GRAPH, "unphased").map((participant) => participant.id),
    ["p#1", "p#2", "p#3", "p#4"],
  );
  assert.deepEqual(participantsOfPhase(UNPHASED_GRAPH, "没有这个阶段"), []);

  const ids = new Set(["p#1", "p#2"]);
  assert.deepEqual(handoffsWithin(UNPHASED_GRAPH, ids), [UNPHASED_GRAPH.handoffs[0]]);
  assert.deepEqual(handoffsAround(UNPHASED_GRAPH, "p#2"), {
    incoming: [UNPHASED_GRAPH.handoffs[0]],
    outgoing: [],
  });

  assert.equal(instanceCardId("p#1", 0), "p#1@0");
  assert.equal(instanceCardId("p#1", 12), "p#1@12");
});

test("没有 run 时原图原样返回（引用相等），不造任何状态", () => {
  const view = liveParticipantView(UNPHASED_GRAPH, undefined);

  assert.equal(view.graph, UNPHASED_GRAPH);
  assert.deepEqual(view.instances, {});
  assert.deepEqual(view.participantStatuses, {});
});

test("空 run 时没有卡需要拆：图引用不变，成员卡是 pending 而 many 卡没有条目", () => {
  const view = liveParticipantView(UNPHASED_GRAPH, runOf([], []));

  assert.equal(view.graph, UNPHASED_GRAPH);
  // 成员卡的位置上没有实例 ⇒ 它一定有一个答案：pending。
  assert.deepEqual(view.participantStatuses, { "p#4": "pending" });
  assert.deepEqual(view.instances, {});
});

test("车道上恰有一个实例的单卡绑定它：卡 id 不变，状态仍由 step 折叠", () => {
  const run = runOf(
    [{ siteId: "agent#1", ordinal: 0, name: "研究员1", status: "running" }],
    [
      {
        siteId: "ask#1",
        ordinal: 0,
        kind: "ask",
        phase: "executing",
        actorSiteId: "agent#1",
        actorOrdinal: 0,
      },
    ],
  );
  const view = liveParticipantView(UNPHASED_GRAPH, run);

  // 没有卡被拆，图不必重写。
  assert.equal(view.graph, UNPHASED_GRAPH);
  assert.deepEqual(view.instances["p#1"], {
    bound: true,
    ordinal: 0,
    participant: "p#1",
    name: "研究员1",
  });
  // 绑定不搬状态：单卡的收入口仍然是它自己名下的 step（票里没有条目）。
  assert.equal(view.participantStatuses["p#1"], undefined);
});

test("车道上两个实例时运行时基数胜过静态基数：单卡也按实例拆开", () => {
  const run = runOf(
    [
      { siteId: "agent#1", ordinal: 0, name: "研究员1", status: "completed" },
      { siteId: "agent#1", ordinal: 1, name: "研究员2", status: "running" },
    ],
    [
      {
        siteId: "ask#1",
        ordinal: 0,
        kind: "ask",
        phase: "settled",
        outcome: "ok",
        actorSiteId: "agent#1",
        actorOrdinal: 0,
      },
      {
        siteId: "ask#2",
        ordinal: 0,
        kind: "ask",
        phase: "settled",
        outcome: "failed",
        actorSiteId: "agent#1",
        actorOrdinal: 0,
      },
      {
        siteId: "ask#1",
        ordinal: 1,
        kind: "ask",
        phase: "executing",
        actorSiteId: "agent#1",
        actorOrdinal: 1,
      },
    ],
  );
  const view = liveParticipantView(UNPHASED_GRAPH, run);

  assert.notEqual(view.graph, UNPHASED_GRAPH);
  assert.deepEqual(
    view.graph.participants.map((participant) => participant.id),
    ["p#1@0", "p#1@1", "p#2", "p#3", "p#4"],
  );
  assert.equal(
    view.graph.participants.some((participant) => participant.id === "p#1"),
    false,
  );

  const [card0] = view.graph.participants;
  // 拆出来的实例卡不再是 many，其余字段（站点、阶段、车道）照搬。
  assert.equal(card0?.many, undefined);
  assert.deepEqual(card0?.steps, ["ask#1", "ask#2"]);
  assert.equal(card0?.lane, "agent#1");
  assert.equal(card0?.phase, "unphased");
  assert.deepEqual(view.instances["p#1@0"], { ordinal: 0, participant: "p#1", name: "研究员1" });
  assert.equal(view.instances["p#1@0"]?.bound, undefined);

  // 状态按实例收窄：ordinal 0 的两次 ask 一次成功一次失败 ⇒ failed；ordinal 1 只有 executing ⇒ running。
  assert.equal(view.participantStatuses["p#1@0"], "failed");
  assert.equal(view.participantStatuses["p#1@1"], "running");
});

test("many 卡按车道上每个已出现的实例各出一张：出现一个也拆，没出现则保留原卡", () => {
  const idle = liveParticipantView(UNPHASED_GRAPH, runOf([], []));
  assert.equal(
    idle.graph.participants.some((participant) => participant.id === "p#3"),
    true,
  );
  assert.equal(idle.participantStatuses["p#3"], undefined);

  const one = liveParticipantView(
    UNPHASED_GRAPH,
    runOf([{ siteId: "agent#2", ordinal: 0, name: "扇出1", status: "running" }], []),
  );
  // 运行时基数才是事实：静态那张 many 卡换成实例卡，即使只有一个。
  assert.deepEqual(
    one.graph.participants.map((participant) => participant.id),
    ["p#1", "p#2", "p#3@0", "p#4"],
  );
  assert.deepEqual(one.instances["p#3@0"], { ordinal: 0, participant: "p#3", name: "扇出1" });
  // 实例在场、站点上一个节点都没有 ⇒ pending（折叠自己只说 undefined）。
  assert.equal(one.participantStatuses["p#3@0"], "pending");
});

test("成员卡：第 i 个成员绑定卡自己那串实例里的第 i 个，of 之外的实例不出卡", () => {
  const run = runOf(
    [
      { siteId: "agent#2", ordinal: 0, name: "成员1", status: "completed" },
      { siteId: "agent#2", ordinal: 1, name: "成员2", status: "running" },
      { siteId: "agent#2", ordinal: 2, name: "多出来的", status: "running" },
    ],
    [
      {
        siteId: "ask#4",
        ordinal: 0,
        kind: "ask",
        phase: "settled",
        outcome: "ok",
        actorSiteId: "agent#2",
        actorOrdinal: 0,
      },
      {
        siteId: "ask#4",
        ordinal: 1,
        kind: "ask",
        phase: "settled",
        outcome: "failed",
        actorSiteId: "agent#2",
        actorOrdinal: 1,
      },
    ],
  );
  const view = liveParticipantView(UNPHASED_GRAPH, run);

  // index 1 ⇒ 第二张实例（ordinal 1），状态只认它自己的节点。
  assert.deepEqual(view.instances["p#4"], {
    bound: true,
    ordinal: 1,
    participant: "p#4",
    name: "成员2",
  });
  assert.equal(view.participantStatuses["p#4"], "failed");
  // 第三张实例不出成员卡（of 是 2），它只被 many 卡看到。
  assert.deepEqual(
    view.graph.participants.map((participant) => participant.id),
    ["p#1", "p#2", "p#3@0", "p#3@1", "p#3@2", "p#4"],
  );
});

test("成员卡的索引落在卡自己拥有的实例表上，不是车道的 ordinal 上", () => {
  const run = runOf(
    [
      { siteId: "agent#2", ordinal: 1, name: "成员1", status: "running" },
      { siteId: "agent#2", ordinal: 2, name: "成员2", status: "running" },
    ],
    [
      {
        siteId: "ask#4",
        ordinal: 2,
        kind: "ask",
        phase: "settled",
        outcome: "ok",
        actorSiteId: "agent#2",
        actorOrdinal: 2,
      },
    ],
  );
  const view = liveParticipantView(UNPHASED_GRAPH, run);

  // 车道从 ordinal 1 起：index 1 是 ordinal 2，不是 ordinal 1。
  assert.equal(view.instances["p#4"]?.ordinal, 2);
  assert.equal(view.participantStatuses["p#4"], "done");
});

test("成员卡对应位置没有实例时是 pending 且不绑定，不是乐观占位", () => {
  // 基准：同一张卡、同样的结构，实例在场时确实绑定并给状态。
  const twoUp = liveParticipantView(
    UNPHASED_GRAPH,
    runOf(
      [
        { siteId: "agent#2", ordinal: 0, name: "成员1", status: "running" },
        { siteId: "agent#2", ordinal: 1, name: "成员2", status: "running" },
      ],
      [],
    ),
  );
  assert.equal(twoUp.instances["p#4"]?.ordinal, 1);
  assert.equal(twoUp.participantStatuses["p#4"], "pending");

  // 只有一张实例：index 1 的位置空着 ⇒ 给不出身份，但状态必须有一个答案。
  const oneUp = liveParticipantView(
    UNPHASED_GRAPH,
    runOf([{ siteId: "agent#2", ordinal: 0, name: "成员1", status: "running" }], []),
  );
  assert.equal(oneUp.instances["p#4"], undefined);
  assert.equal(oneUp.participantStatuses["p#4"], "pending");
  // 卡还在，只是没绑定。
  assert.equal(
    oneUp.graph.participants.some((participant) => participant.id === "p#4"),
    true,
  );
});

test("交接边按实例复制成笛卡尔积，自环也一样复制", () => {
  const graph: WorkflowCausalityGraphData = {
    steps: [
      { id: "s#a", kind: "ask", label: "甲", lane: "lane#a", phase: "unphased" },
      { id: "s#b", kind: "ask", label: "乙", lane: "lane#b", phase: "unphased" },
    ],
    lanes: [{ id: "lane#a" }, { id: "lane#b" }],
    participants: [
      { id: "fan#a", phase: "unphased", lane: "lane#a", steps: ["s#a"], many: true },
      { id: "fan#b", phase: "unphased", lane: "lane#b", steps: ["s#b"], many: true },
    ],
    handoffs: [
      { from: "fan#a", to: "fan#b", types: ["draft"] },
      { from: "fan#b", to: "fan#b" },
    ],
    sink: ["fan#b"],
  };
  const run = runOf(
    [
      { siteId: "lane#a", ordinal: 0, status: "completed" },
      { siteId: "lane#a", ordinal: 1, status: "waiting" },
      { siteId: "lane#b", ordinal: 0, status: "waiting" },
      { siteId: "lane#b", ordinal: 1, status: "waiting" },
    ],
    [
      {
        siteId: "s#a",
        ordinal: 0,
        kind: "ask",
        phase: "settled",
        outcome: "ok",
        actorSiteId: "lane#a",
        actorOrdinal: 0,
      },
    ],
  );
  const view = liveParticipantView(graph, run);

  assert.deepEqual(
    view.graph.participants.map((participant) => participant.id),
    ["fan#a@0", "fan#a@1", "fan#b@0", "fan#b@1"],
  );
  assert.deepEqual(
    view.graph.handoffs.map((edge) => `${edge.from}->${edge.to}`),
    [
      "fan#a@0->fan#b@0",
      "fan#a@0->fan#b@1",
      "fan#a@1->fan#b@0",
      "fan#a@1->fan#b@1",
      "fan#b@0->fan#b@0",
      "fan#b@0->fan#b@1",
      "fan#b@1->fan#b@0",
      "fan#b@1->fan#b@1",
    ],
  );
  // 边上的产物类型跟着复制，箭头不会丢掉信息。
  assert.deepEqual(view.graph.handoffs[3]?.types, ["draft"]);
  // 非交接字段照旧。
  assert.deepEqual(view.graph.lanes, graph.lanes);
  assert.deepEqual(view.graph.sink, ["fan#b"]);
});

test("节点按卡名下的站点联接：may-set 拷贝按 source 找站点，图里没有的 siteId 一律忽略", () => {
  const graph: WorkflowCausalityGraphData = {
    steps: [
      { id: "ask#1", kind: "ask", label: "评审", lane: "agent#1", phase: "unphased" },
      {
        id: "ask#1~agent#2",
        kind: "ask",
        label: "评审",
        lane: "agent#2",
        phase: "unphased",
        source: "ask#1",
      },
    ],
    lanes: [{ id: "agent#1" }, { id: "agent#2" }],
    participants: [
      {
        id: "m#0",
        phase: "unphased",
        lane: "agent#2",
        steps: ["ask#1~agent#2"],
        member: { index: 0, of: 2 },
      },
      {
        id: "m#1",
        phase: "unphased",
        lane: "agent#2",
        steps: ["ask#1~agent#2"],
        member: { index: 1, of: 2 },
      },
    ],
    handoffs: [],
    sink: [],
  };
  const actors: RunState["actors"] = [
    { siteId: "agent#2", ordinal: 0, status: "running" },
    { siteId: "agent#2", ordinal: 1, status: "waiting" },
  ];
  const view = liveParticipantView(
    graph,
    runOf(actors, [
      {
        siteId: "ask#1",
        ordinal: 0,
        kind: "ask",
        phase: "executing",
        actorSiteId: "agent#2",
        actorOrdinal: 0,
      },
    ]),
  );

  // 卡名下是拷贝 id（ask#1~agent#2），节点报的是站点 id（ask#1）——联接靠 step.source。
  assert.equal(view.participantStatuses["m#0"], "running");
  // 同一条车道上的第二个实例还没动过 ⇒ 实例在场，pending。
  assert.equal(view.participantStatuses["m#1"], "pending");

  const stray = liveParticipantView(
    graph,
    runOf(actors.slice(0, 1), [
      {
        siteId: "ask#没人听说过",
        ordinal: 0,
        kind: "ask",
        phase: "executing",
        actorSiteId: "agent#2",
        actorOrdinal: 0,
      },
    ]),
  );
  assert.equal(stray.participantStatuses["m#0"], "pending");
});

test("实例按出生阶段划分：落在别阶段的实例不会广播给这张卡", () => {
  // 基准：两个实例都出生在「调研」⇒ 调研卡拥有两个，前置卡一个都不拥有。
  const both = liveParticipantView(
    phasedGraph("调研"),
    runOf(
      [
        { siteId: "agent#1", ordinal: 0, name: "研究员1", phaseName: "调研", status: "running" },
        { siteId: "agent#1", ordinal: 1, name: "研究员2", phaseName: "调研", status: "running" },
      ],
      [
        {
          siteId: "ask#1",
          ordinal: 0,
          kind: "ask",
          phase: "executing",
          actorSiteId: "agent#1",
          actorOrdinal: 0,
          phaseName: "调研",
        },
        {
          siteId: "ask#1",
          ordinal: 1,
          kind: "ask",
          phase: "executing",
          actorSiteId: "agent#1",
          actorOrdinal: 1,
          phaseName: "调研",
        },
      ],
    ),
  );
  assert.deepEqual(
    both.graph.participants.map((participant) => participant.id),
    ["card#review@0", "card#review@1", "card#unphased"],
  );
  assert.equal(both.participantStatuses["card#review@1"], "running");
  assert.equal(both.instances["card#unphased"], undefined);
  assert.equal(both.participantStatuses["card#unphased"], undefined);

  // 例子：第二个实例出生在任何标记之前（无戳），它的节点也无戳 ⇒ 归无名的前置卡，不归调研卡。
  const split = liveParticipantView(
    phasedGraph("调研"),
    runOf(
      [
        { siteId: "agent#1", ordinal: 0, name: "研究员1", phaseName: "调研", status: "running" },
        { siteId: "agent#1", ordinal: 1, name: "研究员2", status: "waiting" },
      ],
      [
        {
          siteId: "ask#1",
          ordinal: 0,
          kind: "ask",
          phase: "executing",
          actorSiteId: "agent#1",
          actorOrdinal: 0,
          phaseName: "调研",
        },
        {
          siteId: "ask#2",
          ordinal: 1,
          kind: "ask",
          phase: "queued",
          actorSiteId: "agent#1",
          actorOrdinal: 1,
        },
      ],
    ),
  );
  assert.deepEqual(
    split.graph.participants.map((participant) => participant.id),
    ["card#review@0", "card#unphased"],
  );
  assert.deepEqual(split.instances["card#review@0"], {
    ordinal: 0,
    participant: "card#review",
    name: "研究员1",
  });
  assert.deepEqual(split.instances["card#unphased"], {
    bound: true,
    ordinal: 1,
    participant: "card#unphased",
    name: "研究员2",
  });
  // 交接边跟着拆出来的实例卡走。
  assert.deepEqual(
    split.graph.handoffs.map((edge) => `${edge.from}->${edge.to}`),
    ["card#unphased->card#review@0"],
  );
});

test("实例还没在这一站动过时按自己的出生戳归位", () => {
  const view = liveParticipantView(
    phasedGraph("调研"),
    runOf(
      [
        { siteId: "agent#1", ordinal: 0, name: "研究员1", phaseName: "调研", status: "running" },
        { siteId: "agent#1", ordinal: 1, name: "研究员2", status: "waiting" },
      ],
      [
        {
          siteId: "ask#1",
          ordinal: 0,
          kind: "ask",
          phase: "executing",
          actorSiteId: "agent#1",
          actorOrdinal: 0,
          phaseName: "调研",
        },
      ],
    ),
  );

  // 第二个实例在这一站（ask#2）上一个节点都没有 ⇒ 按出生戳（无戳 ⇒ 无名阶段）归位。
  assert.deepEqual(
    view.graph.participants.map((participant) => participant.id),
    ["card#review@0", "card#unphased"],
  );
  assert.equal(view.instances["card#unphased"]?.bound, true);
  assert.equal(view.instances["card#unphased"]?.ordinal, 1);
  assert.equal(view.participantStatuses["card#review@0"], "running");
});

test("戳对不上任何 display 阶段时退回全部阶段：宁可重复显示也不把实例藏起来", () => {
  const view = liveParticipantView(
    phasedGraph("调研"),
    runOf(
      [
        {
          siteId: "agent#1",
          ordinal: 0,
          name: "研究员1",
          phaseName: "别的阶段",
          status: "running",
        },
      ],
      [
        {
          siteId: "ask#1",
          ordinal: 0,
          kind: "ask",
          phase: "executing",
          actorSiteId: "agent#1",
          actorOrdinal: 0,
          phaseName: "别的阶段",
        },
      ],
    ),
  );

  // 调研卡认领它（拆分），前置卡也认领它（绑定）——两处都能看到这张实例。
  assert.deepEqual(
    view.graph.participants.map((participant) => participant.id),
    ["card#review@0", "card#unphased"],
  );
  assert.equal(view.participantStatuses["card#review@0"], "running");
  assert.equal(view.instances["card#unphased"]?.ordinal, 0);
});

test("display 阶段名顶到上界时按前缀关联运行时戳", () => {
  const truncated = "调".repeat(128);
  const view = liveParticipantView(
    phasedGraph(truncated),
    runOf(
      [
        {
          siteId: "agent#1",
          ordinal: 0,
          name: "研究员1",
          phaseName: `${truncated}尾巴`,
          status: "completed",
        },
      ],
      [
        {
          siteId: "ask#1",
          ordinal: 0,
          kind: "ask",
          phase: "settled",
          outcome: "ok",
          actorSiteId: "agent#1",
          actorOrdinal: 0,
          phaseName: `${truncated}尾巴`,
        },
      ],
    ),
  );

  assert.deepEqual(
    view.graph.participants.map((participant) => participant.id),
    ["card#review@0", "card#unphased"],
  );
  assert.equal(view.participantStatuses["card#review@0"], "done");
  // 前缀兜底只归一个阶段，不是两个都认领。
  assert.equal(view.instances["card#unphased"], undefined);
});
