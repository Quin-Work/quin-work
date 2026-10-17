import assert from "node:assert/strict";
import { test } from "vitest";
import {
  IMPLICIT_PHASE_ID,
  SINK_NODE_ID,
  UNKNOWN_LANE_ID,
  UNPHASED_PHASE_ID,
  WORKSPACE_LANE_ID,
  isSyntheticLaneId,
  laneClassOf,
  type LaneClass,
} from "../src/components/workflow-graph/types.js";

/**
 * 工作流板面的 id 词汇表与它的两个分类器。
 *
 * 这一层是整张板子唯一的词表：`files.*` 读固定在 `workspace` 车道，解析不出接收者的 ask 落在
 * `unknown` 车道，两者都是**精确相等**比较的字面量，也是颜色类（`LaneClass`）唯一编码的东西
 * —— 演员身份由卡上的名字承担，不由色调承担。契约三条：
 *
 * 1. **精确**：不 trim、不改大小写、不做前缀或子串匹配；字符串之外的输入不抛错，落默认分支。
 * 2. **同源**：`isSyntheticLaneId` 与 `laneClassOf` 认同一对 id —— 不是 `agent` 类当且仅当 id 是
 *    合成车道。
 * 3. **三个 id 空间不互通**：车道 id、阶段 id（`unphased` / `workflow`）与终端节点 id（`sink`）
 *    互不重合，跨空间传入只落进 `agent` 默认分支。
 */

const laneClassNames: readonly LaneClass[] = ["agent", "workspace", "unresolved"];

/** 一张车道 id → 颜色类的分类表；合成车道以外的 id 一律是演员车道（真实实例）。 */
const classificationCases: ReadonlyArray<readonly [string, LaneClass]> = [
  [WORKSPACE_LANE_ID, "workspace"],
  [UNKNOWN_LANE_ID, "unresolved"],
  ["lead", "agent"],
  ["reviewer:1", "agent"],
  ["writer", "agent"],
  ["agent-1", "agent"],
];

/**
 * 分类语料：合法 id、边界值与近似值混在一起，供两条不变量整体遍历。
 * 顺序固定，两个合成车道 id 排在最前，便于人工核对。
 */
const laneIds: readonly string[] = [
  WORKSPACE_LANE_ID,
  UNKNOWN_LANE_ID,
  "",
  " ",
  "\t",
  "Workspace",
  "WORKSPACE",
  " workspace",
  "workspace ",
  "\uFEFFworkspace",
  "workspaces",
  "workspace-1",
  "workspaces-1",
  "xworkspace",
  "unknowns",
  "unknown_actor",
  "UNKNOWN",
  "Unphased",
  "workflow",
  "workflows",
  "sink",
  "agent",
  "lead",
  "reviewer:1",
  "工作区",
  "w".repeat(4096),
];

test("主路径：workspace 与 unknown 各成一个颜色类，其余车道一律是演员车道", () => {
  // 基准：两个合成车道都命中，且落在各自专属的类上（不是笼统的 agent）
  assert.equal(laneClassOf(WORKSPACE_LANE_ID), "workspace");
  assert.equal(laneClassOf(UNKNOWN_LANE_ID), "unresolved");
  for (const [laneId, expected] of classificationCases) {
    assert.equal(laneClassOf(laneId), expected, laneId);
  }
  // 整张语料里离开 agent 默认分支的只有那两个 id，没有第三个漏网
  const nonAgent = new Set(
    laneIds.map((laneId) => laneClassOf(laneId)).filter((cls) => cls !== "agent"),
  );
  assert.deepEqual([...nonAgent].sort(), ["unresolved", "workspace"]);
});

test("不变量：合成车道判定与颜色分类同源，分类结果总在三个已知类内", () => {
  for (const laneId of laneIds) {
    const cls = laneClassOf(laneId);
    assert.ok(laneClassNames.includes(cls), `${laneId} 的分类 ${cls} 必须落在 LaneClass 内`);
    assert.equal(
      isSyntheticLaneId(laneId),
      cls !== "agent",
      `${laneId}：合成车道判定必须与颜色分类同源`,
    );
  }
  // 语料两侧都被真正走过，避免 const 语料被换成空数组后整段静默通过
  assert.ok(laneIds.includes(WORKSPACE_LANE_ID) && laneIds.includes("lead"));
  assert.equal(laneIds.filter((laneId) => isSyntheticLaneId(laneId)).length, 2);
});

test("边界：分类只看精确相等，空串、空白、大小写与前后缀都不算合成车道", () => {
  // 基准：同一批里精确 id 命中，证明下面失败的都不是别的原因
  assert.equal(isSyntheticLaneId(WORKSPACE_LANE_ID), true);
  assert.equal(isSyntheticLaneId(UNKNOWN_LANE_ID), true);
  // 临界值：空串与纯空白落默认分支（空车道 id 也算不上合成车道）
  for (const blank of ["", " ", "\t", "\n"]) {
    assert.equal(isSyntheticLaneId(blank), false, JSON.stringify(blank));
    assert.equal(laneClassOf(blank), "agent", JSON.stringify(blank));
  }
  // 大小写与外侧空白都不归一：近似写法是另一条车道
  for (const nearMiss of [
    "Workspace",
    "WORKSPACE",
    " workspace",
    "workspace ",
    "\uFEFFworkspace",
  ]) {
    assert.equal(isSyntheticLaneId(nearMiss), false, nearMiss);
    assert.equal(laneClassOf(nearMiss), "agent", nearMiss);
  }
  // 多一个字符就不是同一个 id，前缀/子串匹配在这里不存在
  for (const nearMiss of ["workspaces", "workspace-1", "xworkspace", "unknowns", "unknown_actor"]) {
    assert.equal(isSyntheticLaneId(nearMiss), false, nearMiss);
  }
  // 极值：超长 id 同样是演员车道
  const longId = "w".repeat(4096);
  assert.equal(isSyntheticLaneId(longId), false);
  assert.equal(laneClassOf(longId), "agent");
});

test("字符串之外的输入不抛错，一律落默认分支", () => {
  // 基准：同一次比较里合法字符串照常分类
  assert.equal(laneClassOf(WORKSPACE_LANE_ID), "workspace");
  assert.equal(isSyntheticLaneId(WORKSPACE_LANE_ID), true);
  for (const value of [null, undefined, 0, true, {}, []]) {
    const laneId = value as unknown as string;
    assert.equal(laneClassOf(laneId), "agent", String(value));
    assert.equal(isSyntheticLaneId(laneId), false, String(value));
  }
});

test("导出的五个 id 就是载荷里的字面量，两两不重合且已归一", () => {
  assert.deepEqual(
    {
      workspace: WORKSPACE_LANE_ID,
      unknown: UNKNOWN_LANE_ID,
      sink: SINK_NODE_ID,
      unphased: UNPHASED_PHASE_ID,
      implicit: IMPLICIT_PHASE_ID,
    },
    {
      workspace: "workspace",
      unknown: "unknown",
      sink: "sink",
      unphased: "unphased",
      implicit: "workflow",
    },
  );
  const allIds = [
    WORKSPACE_LANE_ID,
    UNKNOWN_LANE_ID,
    SINK_NODE_ID,
    UNPHASED_PHASE_ID,
    IMPLICIT_PHASE_ID,
  ];
  assert.equal(new Set(allIds).size, allIds.length, "任何一个 id 被复制都会让两个命名空间合流");
  // 隐式模块与 unphased 是两件事：前者是整个工作流，后者是首个 phase() 标记之前
  assert.notEqual(IMPLICIT_PHASE_ID, UNPHASED_PHASE_ID);
  for (const id of allIds) {
    assert.ok(id.length > 0, "id 不能为空");
    assert.equal(id, id.trim(), `${id} 已归一：比较方不做 trim`);
    assert.equal(id, id.toLowerCase(), `${id} 已归一：比较方不做大小写折叠`);
  }
});

test("三个 id 空间不互通：阶段 id 与终端节点 id 都落进演员默认分支", () => {
  // 基准：真正的合成车道 id 命中
  assert.equal(isSyntheticLaneId(WORKSPACE_LANE_ID), true);
  assert.equal(isSyntheticLaneId(UNKNOWN_LANE_ID), true);
  // 阶段 id 不是车道 id（phase-name.ts 才认它们）
  for (const phaseId of [UNPHASED_PHASE_ID, IMPLICIT_PHASE_ID]) {
    assert.equal(isSyntheticLaneId(phaseId), false, phaseId);
    assert.equal(laneClassOf(phaseId), "agent", phaseId);
  }
  // sink 是终端节点，不是车道：进不了合成车道集合
  assert.equal(isSyntheticLaneId(SINK_NODE_ID), false);
  assert.equal(laneClassOf(SINK_NODE_ID), "agent");
});
