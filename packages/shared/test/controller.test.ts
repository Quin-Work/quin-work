import assert from "node:assert/strict";
import test from "node:test";
import {
  CONTROLLER_TASKS_INDEX_TOPIC,
  CONTROLLER_WORKSPACES_TOPIC,
  controllerResyncParamsSchema,
  controllerSubscribeParamsSchema,
  controllerUnsubscribeParamsSchema,
  isWindowHostControllerFrameGap,
  matchesTaskListMembershipKind,
  type TaskListMembershipKind,
  type WindowHostControllerTaskRow,
  windowHostControllerTaskFrameSchema,
  windowHostControllerTaskRowSchema,
  windowHostControllerTopicSchema,
  windowHostControllerWorkspaceFactSchema,
  windowHostControllerWorkspaceFrameSchema,
  windowHostTaskAddressSchema,
} from "../src/quin-protocol-v4/controller.js";

/**
 * window-scoped Local Host 的 controller 投影（`quin-protocol-v4/controller.ts`）。
 *
 * 这个模块决定了「渲染端相信哪份任务列表」：Host 发快照 + 增量帧，渲染端按
 * `isWindowHostControllerFrameGap` 判断有没有断流。校验器放得松一点，表现的就不是报错而是
 * 静默错位——两个 workspace 的同名 taskId 合并成一行、跨日志代际的 delta 被接上、
 * 离线来源被画成在线的绿灯。所以这里钉的是四类**可观察契约**：
 *
 * 1. **身份**：`address` 与 `meta` 的 taskId / workspacePath / workspaceIdentity 必须逐字段相等，
 *    远程身份缺一不可（`remoteSessionId` 必须配 `workspaceIdentity`）；
 * 2. **帧的序号语义**：快照帧恒从 seq 0 起、帧与快照同一 `logEpoch`、`toSeq >= fromSeq`；
 * 3. **封闭边界**：行、membership、activity、delta 一律 `.strict()`（多一个字段就拒），
 *    但 `meta` 是开放形状（未知字段被丢弃而非报错）——两种策略在同一个 schema 里并存；
 * 4. **两个纯函数**：membership kind 判定与帧连续性判定，它们的行为不看字段名看取值。
 *
 * 每条负例前都先跑一条同结构的合法样本，避免「因为别的原因失败」的假通过。
 */

type ParseOutcome = { success: boolean; error?: unknown };

function issuesOf(outcome: ParseOutcome): string {
  const issues =
    (outcome.error as { issues?: { path: PropertyKey[]; message: string }[] } | undefined)
      ?.issues ?? [];
  if (issues.length === 0) return "（无 issue 详情）";
  return issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join(" | ");
}

function issuePathsOf(outcome: ParseOutcome): string[] {
  const issues =
    (outcome.error as { issues?: { path: PropertyKey[] }[] } | undefined)?.issues ?? [];
  return issues.map((issue) => issue.path.join("."));
}

function assertValid(outcome: ParseOutcome, label: string): void {
  assert.equal(outcome.success, true, `${label} 必须通过校验；实际 issues：${issuesOf(outcome)}`);
}

function assertRejected(outcome: ParseOutcome, label: string): void {
  assert.equal(outcome.success, false, `${label} 必须被拒绝；实际通过了校验`);
}

type Json = Record<string, unknown>;

function taskMeta(overrides: Json = {}): Json {
  return {
    taskId: "t1",
    traceId: "trace-1",
    title: "实现登录页",
    workspacePath: "/repo/app",
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_001_000,
    mode: "yolo",
    ...overrides,
  };
}

function taskAddress(overrides: Json = {}): Json {
  return { workspacePath: "/repo/app", taskId: "t1", ...overrides };
}

function taskRow(overrides: Json = {}): Json {
  return {
    address: taskAddress(),
    meta: taskMeta(),
    membership: { pinned: false, archived: false, active: true },
    sourceAvailability: "online",
    liveStatus: "idle",
    ...overrides,
  };
}

function workspaceFact(overrides: Json = {}): Json {
  return {
    workspacePath: "/repo/app",
    sourceAvailability: "online",
    connectionState: "online",
    ...overrides,
  };
}

function taskSnapshotFrame(overrides: Json = {}): Json {
  return {
    topic: CONTROLLER_TASKS_INDEX_TOPIC,
    subscriptionId: "sub-1",
    logEpoch: "epoch-1",
    fromSeq: 0,
    toSeq: 0,
    sentAt: 1_700_000_002_000,
    payload: {
      kind: "snapshot",
      snapshot: { protocolVersion: 1, logEpoch: "epoch-1", tasks: [taskRow()] },
    },
    ...overrides,
  };
}

function taskDeltaFrame(deltas: unknown[], overrides: Json = {}): Json {
  return {
    topic: CONTROLLER_TASKS_INDEX_TOPIC,
    subscriptionId: "sub-1",
    logEpoch: "epoch-1",
    fromSeq: 5,
    toSeq: 6,
    sentAt: 1_700_000_002_000,
    payload: { kind: "deltas", deltas },
    ...overrides,
  };
}

function workspaceSnapshotFrame(overrides: Json = {}): Json {
  return {
    topic: CONTROLLER_WORKSPACES_TOPIC,
    subscriptionId: "sub-1",
    logEpoch: "epoch-1",
    fromSeq: 0,
    toSeq: 0,
    sentAt: 1_700_000_002_000,
    payload: {
      kind: "snapshot",
      snapshot: { protocolVersion: 1, logEpoch: "epoch-1", workspaces: [workspaceFact()] },
    },
    ...overrides,
  };
}

test("主路径：带 activity 的任务行与载它的 tasks-index 快照帧都能通过校验", () => {
  const row = taskRow({
    liveStatus: "running",
    activity: {
      phase: "running",
      lastActivityAt: 1_700_000_002_000,
      hasBackgroundWork: true,
      pendingInteractions: { permissionCount: 1, userInputCount: 2 },
      workflowActivity: {
        runs: [{ runId: "run-1", status: "running", phases: [], agentsWorking: 2 }],
      },
    },
    searchSnippets: ["登录页"],
  });

  const rowResult = windowHostControllerTaskRowSchema.safeParse(row);
  assertValid(rowResult, "完整任务行");
  assert.ok(rowResult.success);
  assert.equal(rowResult.data.liveStatus, "running");
  assert.equal(rowResult.data.meta.taskId, "t1");
  assert.equal(rowResult.data.activity?.pendingInteractions?.userInputCount, 2);
  assert.deepEqual(rowResult.data.searchSnippets, ["登录页"]);

  const frameResult = windowHostControllerTaskFrameSchema.safeParse(taskSnapshotFrame());
  assertValid(frameResult, "装载任务行的快照帧");
  assert.ok(frameResult.success);
  const payload = frameResult.data.payload;
  if (payload.kind !== "snapshot") assert.fail(`期望快照帧，实际是 ${payload.kind}`);
  assert.equal(payload.snapshot.tasks.length, 1);
  assert.equal(payload.snapshot.logEpoch, frameResult.data.logEpoch);
  assert.equal(frameResult.data.fromSeq, 0);
});

test("topic 只有两个固定值，两块 frame schema 各自绑定自己的 topic 与载荷形状", () => {
  assert.equal(CONTROLLER_WORKSPACES_TOPIC, "controller/workspaces");
  assert.equal(CONTROLLER_TASKS_INDEX_TOPIC, "controller/tasks-index");
  assert.deepEqual(
    windowHostControllerTopicSchema.options,
    ["controller/workspaces", "controller/tasks-index"],
    "topic 是线协议上的字符串本身，多一个值就等于多一条无人消费的订阅",
  );

  assertValid(windowHostControllerTopicSchema.safeParse(CONTROLLER_WORKSPACES_TOPIC), "已知 topic");
  assertRejected(windowHostControllerTopicSchema.safeParse("sessions-index/w1"), "别的 topic");

  assertValid(
    windowHostControllerWorkspaceFrameSchema.safeParse(workspaceSnapshotFrame()),
    "工作区快照帧",
  );
  // 交叉：各自的 schema 只认自己那一个 topic，串了就是装配错误而不是数据错误。
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse({
      ...taskSnapshotFrame(),
      topic: CONTROLLER_WORKSPACES_TOPIC,
    }),
    "tasks 帧挂 workspaces topic",
  );
  assertRejected(
    windowHostControllerWorkspaceFrameSchema.safeParse({
      ...workspaceSnapshotFrame(),
      topic: CONTROLLER_TASKS_INDEX_TOPIC,
    }),
    "workspaces 帧挂 tasks topic",
  );
  // 载荷形状也跟着 topic 绑定：tasks 帧里塞 workspaces 快照过不去（reverse 同理）。
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse(
      workspaceSnapshotFrame({ topic: CONTROLLER_TASKS_INDEX_TOPIC }),
    ),
    "tasks 帧装工作区快照载荷",
  );
});

test("任务行身份一致：address 与 meta 的 taskId / workspacePath / workspaceIdentity 必须逐字段相等", () => {
  assertValid(
    windowHostControllerTaskRowSchema.safeParse(taskRow()),
    "address 与 meta 一致的基准行",
  );

  const cases: [string, Json][] = [
    ["taskId 不一致", taskRow({ address: taskAddress({ taskId: "t2" }) })],
    ["workspacePath 不一致", taskRow({ address: taskAddress({ workspacePath: "/repo/other" }) })],
    [
      "address 带 identity 而 meta 没有",
      taskRow({ address: taskAddress({ workspaceIdentity: "ws-1" }) }),
    ],
    [
      "meta 带 identity 而 address 没有",
      taskRow({ meta: taskMeta({ workspaceIdentity: "ws-1" }) }),
    ],
    [
      "两边 identity 不同",
      taskRow({
        address: taskAddress({ workspaceIdentity: "ws-1" }),
        meta: taskMeta({ workspaceIdentity: "ws-2" }),
      }),
    ],
  ];
  for (const [label, row] of cases) {
    const outcome = windowHostControllerTaskRowSchema.safeParse(row);
    assertRejected(outcome, label);
    // 归属落在 meta 上：渲染端要能指着这一处说「行自相矛盾」。
    assert.deepEqual(issuePathsOf(outcome), ["meta"], `${label} 的 issue 路径`);
  }

  // 两边都带且相等 → 通过；identity 的比较发生在 trim 之后（identity key 的既有语义）。
  assertValid(
    windowHostControllerTaskRowSchema.safeParse(
      taskRow({
        address: taskAddress({ workspaceIdentity: "ws-1" }),
        meta: taskMeta({ workspaceIdentity: "ws-1" }),
      }),
    ),
    "两边 identity 相等",
  );
  assertValid(
    windowHostControllerTaskRowSchema.safeParse(
      taskRow({
        address: taskAddress({ workspaceIdentity: "  ws-1  " }),
        meta: taskMeta({ workspaceIdentity: "ws-1" }),
      }),
    ),
    "address 的 identity 带空白、meta 不带",
  );
});

test("远程地址：给了 remoteSessionId 就必须同时给 workspaceIdentity，空白串不算给", () => {
  assertValid(
    windowHostTaskAddressSchema.safeParse(
      taskAddress({ remoteSessionId: "remote-1", workspaceIdentity: "ws-1" }),
    ),
    "远程地址带 identity",
  );
  assertValid(windowHostTaskAddressSchema.safeParse(taskAddress()), "纯本地地址");
  assertValid(
    windowHostTaskAddressSchema.safeParse(taskAddress({ workspaceIdentity: "ws-1" })),
    "只带 identity",
  );

  const missingIdentity = windowHostTaskAddressSchema.safeParse(
    taskAddress({ remoteSessionId: "remote-1" }),
  );
  assertRejected(missingIdentity, "远程地址缺 workspaceIdentity");
  assert.deepEqual(issuePathsOf(missingIdentity), ["workspaceIdentity"]);

  // trim().min(1)：空白串不是「没给」，而是非法值——否则身份会退化成空串去参与匹配。
  assertRejected(
    windowHostTaskAddressSchema.safeParse(
      taskAddress({ remoteSessionId: "   ", workspaceIdentity: "ws-1" }),
    ),
    "remoteSessionId 只有空白",
  );
  assertRejected(
    windowHostTaskAddressSchema.safeParse(
      taskAddress({ remoteSessionId: "remote-1", workspaceIdentity: "   " }),
    ),
    "workspaceIdentity 只有空白",
  );
  assertRejected(
    windowHostTaskAddressSchema.safeParse(taskAddress({ taskId: "   " })),
    "taskId 只有空白",
  );

  // 地址是定长结构：多一个字段就不认（拼错的键不会被静默忽略成默认值）。
  assertRejected(
    windowHostTaskAddressSchema.safeParse({ ...taskAddress(), taskID: "t1" }),
    "地址带未知字段",
  );
  assertRejected(
    windowHostTaskAddressSchema.safeParse({ workspacePath: "/repo/app" }),
    "地址缺 taskId",
  );

  // trim 是变换：解析结果里存的是去掉空白后的值。
  const trimmed = windowHostTaskAddressSchema.safeParse({
    workspacePath: "  /repo/app  ",
    taskId: "  t1  ",
  });
  assert.ok(trimmed.success);
  assert.deepEqual(trimmed.data, { workspacePath: "/repo/app", taskId: "t1" });
});

test("离线来源只能是 disconnected 或 failed；在线一侧不受这条规则约束", () => {
  assertValid(
    windowHostControllerWorkspaceFactSchema.safeParse(workspaceFact()),
    "在线来源且连接在线",
  );
  for (const connectionState of ["disconnected", "failed"]) {
    assertValid(
      windowHostControllerWorkspaceFactSchema.safeParse(
        workspaceFact({ sourceAvailability: "offline", connectionState }),
      ),
      `离线来源 + ${connectionState}`,
    );
  }
  for (const connectionState of ["connecting", "online", "closing", "reconnecting"]) {
    const outcome = windowHostControllerWorkspaceFactSchema.safeParse(
      workspaceFact({ sourceAvailability: "offline", connectionState }),
    );
    assertRejected(outcome, `离线来源 + ${connectionState}`);
    assert.deepEqual(
      issuePathsOf(outcome),
      ["connectionState"],
      `离线来源 + ${connectionState} 的 issue 路径`,
    );
  }
  // 规则只约束 offline 一侧：在线来源仍可以正处在 connecting / reconnecting / failed。
  for (const connectionState of ["connecting", "closing", "reconnecting", "failed"]) {
    assertValid(
      windowHostControllerWorkspaceFactSchema.safeParse(
        workspaceFact({ sourceAvailability: "online", connectionState }),
      ),
      `在线来源 + ${connectionState}`,
    );
  }

  assertRejected(
    windowHostControllerWorkspaceFactSchema.safeParse(
      workspaceFact({
        remoteSessionId: "remote-1",
        sourceAvailability: "online",
        connectionState: "online",
      }),
    ),
    "远程工作区缺 workspaceIdentity",
  );
  assertValid(
    windowHostControllerWorkspaceFactSchema.safeParse(
      workspaceFact({
        remoteSessionId: "remote-1",
        workspaceIdentity: "ws-1",
        sourceAvailability: "offline",
        connectionState: "disconnected",
      }),
    ),
    "远程工作区带 identity",
  );
});

test("任务行顶层封闭、meta 开放：未知字段在行上被拒，在 meta 里被丢弃", () => {
  const baseline = windowHostControllerTaskRowSchema.safeParse(taskRow());
  assertValid(baseline, "基准行");

  // meta 用的是非 strict 形状：多出来的键被**丢弃**，行照旧通过。
  const withUnknownMetaKey = windowHostControllerTaskRowSchema.safeParse({
    ...taskRow(),
    meta: taskMeta({ somethingNew: 1 }),
  });
  assertValid(withUnknownMetaKey, "meta 带未知字段");
  assert.ok(withUnknownMetaKey.success);
  assert.equal("somethingNew" in withUnknownMetaKey.data.meta, false, "meta 的未知字段应被丢弃");

  for (const [label, row] of [
    ["行顶层带未知字段", { ...taskRow(), extra: 1 }],
    [
      "membership 带未知字段",
      taskRow({ membership: { pinned: false, archived: false, active: true, extra: 1 } }),
    ],
    [
      "activity 带未知字段",
      taskRow({
        activity: { phase: "running", lastActivityAt: 1, hasBackgroundWork: false, extra: 1 },
      }),
    ],
  ] as [string, Json][]) {
    assertRejected(windowHostControllerTaskRowSchema.safeParse(row), label);
  }

  // optional 不等于 nullable：缺席可以，显式 null 不行。
  assertRejected(
    windowHostControllerTaskRowSchema.safeParse(taskRow({ activity: null })),
    "activity 为 null",
  );
  assertRejected(
    windowHostControllerTaskRowSchema.safeParse(taskRow({ searchSnippets: [1] })),
    "searchSnippets 非字符串",
  );
  assertRejected(
    windowHostControllerTaskRowSchema.safeParse({
      ...taskRow(),
      membership: { pinned: false, archived: false },
    }),
    "membership 缺 active",
  );
});

test("activity 边界：lastActivityAt 必须有限非负，phase 与 pendingInteractions 取值受限", () => {
  const withActivity = (activity: Json) =>
    taskRow({ activity: { phase: "running", hasBackgroundWork: false, ...activity } });

  assertValid(
    windowHostControllerTaskRowSchema.safeParse(withActivity({ lastActivityAt: 0 })),
    "lastActivityAt 为 0",
  );
  for (const phase of [
    "draft",
    "prewarming",
    "running",
    "completedSuccess",
    "completedInterrupted",
    "error",
  ]) {
    assertValid(
      windowHostControllerTaskRowSchema.safeParse(withActivity({ phase, lastActivityAt: 1 })),
      `phase 为 ${phase}`,
    );
  }
  assertRejected(
    windowHostControllerTaskRowSchema.safeParse(withActivity({ phase: "idle", lastActivityAt: 1 })),
    "phase 为 idle",
  );

  for (const lastActivityAt of [-1, -Number.EPSILON, Number.NaN, Number.POSITIVE_INFINITY]) {
    assertRejected(
      windowHostControllerTaskRowSchema.safeParse(withActivity({ lastActivityAt })),
      `lastActivityAt 为 ${String(lastActivityAt)}`,
    );
  }

  assertValid(
    windowHostControllerTaskRowSchema.safeParse(
      withActivity({
        lastActivityAt: 1,
        pendingInteractions: { permissionCount: 0, userInputCount: 0 },
      }),
    ),
    "待处理交互计数为 0",
  );
  assertRejected(
    windowHostControllerTaskRowSchema.safeParse(
      withActivity({
        lastActivityAt: 1,
        pendingInteractions: { permissionCount: -1, userInputCount: 0 },
      }),
    ),
    "permissionCount 为负",
  );
  assertRejected(
    windowHostControllerTaskRowSchema.safeParse(
      withActivity({
        lastActivityAt: 1,
        pendingInteractions: { permissionCount: 0.5, userInputCount: 0 },
      }),
    ),
    "permissionCount 为小数",
  );
});

test("liveStatus 与 mode 的枚举边界", () => {
  for (const liveStatus of ["idle", "running", "waiting", "completed", "error"]) {
    assertValid(
      windowHostControllerTaskRowSchema.safeParse(taskRow({ liveStatus })),
      `liveStatus 为 ${liveStatus}`,
    );
  }
  for (const liveStatus of ["sleeping", "", "RUNNING"]) {
    assertRejected(
      windowHostControllerTaskRowSchema.safeParse(taskRow({ liveStatus })),
      `liveStatus 为 ${liveStatus}`,
    );
  }

  for (const mode of ["yolo", "plan", "edit", "auto", "autoEdit", "build"]) {
    assertValid(
      windowHostControllerTaskRowSchema.safeParse(taskRow({ meta: taskMeta({ mode }) })),
      `mode 为 ${mode}`,
    );
  }
  // 注意不是 agent：task meta 的 mode 词表与「agent 进程」无关。
  for (const mode of ["agent", "YOLO", ""]) {
    assertRejected(
      windowHostControllerTaskRowSchema.safeParse(taskRow({ meta: taskMeta({ mode }) })),
      `mode 为 ${mode}`,
    );
  }
});

test("快照帧必须从 seq 零点开始，帧与快照的 logEpoch 必须一致，序号不许倒退", () => {
  assertValid(windowHostControllerTaskFrameSchema.safeParse(taskSnapshotFrame()), "基准快照帧");
  assertValid(
    windowHostControllerTaskFrameSchema.safeParse(taskSnapshotFrame({ toSeq: 12 })),
    "快照帧 toSeq 大于 0",
  );

  const lateStart = windowHostControllerTaskFrameSchema.safeParse(
    taskSnapshotFrame({ fromSeq: 3, toSeq: 3 }),
  );
  assertRejected(lateStart, "快照帧 fromSeq 非 0");
  assert.deepEqual(issuePathsOf(lateStart), ["fromSeq"]);

  const epochMismatch = windowHostControllerTaskFrameSchema.safeParse({
    ...taskSnapshotFrame(),
    logEpoch: "epoch-2",
  });
  assertRejected(epochMismatch, "帧与快照 logEpoch 不一致");
  assert.deepEqual(issuePathsOf(epochMismatch), ["logEpoch"]);

  const reversed = windowHostControllerTaskFrameSchema.safeParse(
    taskDeltaFrame([], { fromSeq: 9, toSeq: 8 }),
  );
  assertRejected(reversed, "toSeq 低于 fromSeq");
  assert.deepEqual(issuePathsOf(reversed), ["toSeq"]);
  // 相等的 toSeq / fromSeq 是合法的（空 delta 帧不推进 seq）。
  assertValid(windowHostControllerTaskFrameSchema.safeParse(taskDeltaFrame([])), "空 delta 帧");

  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse({
      ...taskSnapshotFrame(),
      payload: {
        kind: "snapshot",
        snapshot: { protocolVersion: 2, logEpoch: "epoch-1", tasks: [] },
      },
    }),
    "快照 protocolVersion 非 1",
  );
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse({
      ...taskSnapshotFrame(),
      payload: { kind: "snapshot", snapshot: { protocolVersion: 1, tasks: [] } },
    }),
    "快照缺 logEpoch",
  );
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse({
      ...taskSnapshotFrame(),
      payload: { kind: "batch", deltas: [] },
    }),
    "未知 payload kind",
  );
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse({
      ...taskSnapshotFrame(),
      payload: { kind: "deltas", deltas: [], extra: 1 },
    }),
    "payload 带未知字段",
  );

  // 快照载荷内部的行仍要过同一套行校验，错误路径一路指到具体那一条。
  const badRow = windowHostControllerTaskFrameSchema.safeParse({
    ...taskSnapshotFrame(),
    payload: {
      kind: "snapshot",
      snapshot: {
        protocolVersion: 1,
        logEpoch: "epoch-1",
        tasks: [taskRow({ liveStatus: "sleeping" })],
      },
    },
  });
  assertRejected(badRow, "快照里带非法任务行");
  assert.deepEqual(issuePathsOf(badRow), ["payload.snapshot.tasks.0.liveStatus"]);

  for (const key of ["topic", "subscriptionId", "logEpoch", "fromSeq", "toSeq", "sentAt"]) {
    const frame = taskSnapshotFrame();
    delete frame[key];
    assertRejected(windowHostControllerTaskFrameSchema.safeParse(frame), `快照帧缺 ${key}`);
  }
});

test("delta 帧：任务 delta 与工作区 delta 不能串 topic，未知 op 与带尾巴的 delta 被拒", () => {
  assertValid(
    windowHostControllerTaskFrameSchema.safeParse(
      taskDeltaFrame([
        { op: "task.upserted", task: taskRow() },
        { op: "task.removed", address: taskAddress({ taskId: "t2" }) },
      ]),
    ),
    "任务 delta 批量帧",
  );
  assertValid(
    windowHostControllerWorkspaceFrameSchema.safeParse({
      ...workspaceSnapshotFrame(),
      payload: {
        kind: "deltas",
        deltas: [
          { op: "workspace.upserted", workspace: workspaceFact() },
          { op: "workspace.removed", workspacePath: "/repo/app" },
        ],
      },
    }),
    "工作区 delta 帧",
  );

  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse(
      taskDeltaFrame([{ op: "workspace.removed", workspacePath: "/repo/app" }]),
    ),
    "tasks 帧里塞工作区 op",
  );
  assertRejected(
    windowHostControllerWorkspaceFrameSchema.safeParse({
      ...workspaceSnapshotFrame(),
      payload: { kind: "deltas", deltas: [{ op: "task.removed", address: taskAddress() }] },
    }),
    "workspaces 帧里塞任务 op",
  );
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse(
      taskDeltaFrame([{ op: "task.hidden", task: taskRow() }]),
    ),
    "未知任务 op",
  );
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse(
      taskDeltaFrame([{ op: "task.removed", address: taskAddress(), extra: 1 }]),
    ),
    "delta 带未知字段",
  );
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse(
      taskDeltaFrame([{ op: "task.removed", address: { workspacePath: "/repo/app" } }]),
    ),
    "task.removed 的地址缺 taskId",
  );
  assertRejected(
    windowHostControllerTaskFrameSchema.safeParse({
      ...workspaceSnapshotFrame(),
      payload: {
        kind: "deltas",
        deltas: [
          {
            op: "workspace.upserted",
            workspace: workspaceFact({ sourceAvailability: "offline", connectionState: "online" }),
          },
        ],
      },
    }),
    "工作区 delta 里带自相矛盾的来源事实",
  );
});

test("membership kind 判定：pinned 且 archived 只算 archived，kind active 只看 archived 不看 active 字段", () => {
  const kinds: TaskListMembershipKind[] = ["pinned", "archived", "timeline", "active"];
  const table: Record<string, boolean[]> = {};
  for (const pinned of [false, true]) {
    for (const archived of [false, true]) {
      table[`pinned=${pinned},archived=${archived}`] = kinds.map((kind) =>
        matchesTaskListMembershipKind({ pinned, archived }, kind),
      );
    }
  }
  assert.deepEqual(table, {
    "pinned=false,archived=false": [false, false, true, true],
    // 归档把 pinned 覆盖掉：同一行只出现在 archived 里。
    "pinned=false,archived=true": [false, true, false, false],
    "pinned=true,archived=false": [true, false, false, true],
    "pinned=true,archived=true": [false, true, false, false],
  });

  assert.deepEqual(
    kinds.filter((kind) => matchesTaskListMembershipKind({ pinned: true, archived: true }, kind)),
    ["archived"],
    "既置顶又归档的行不该出现在 pinned / timeline / active 任一列表里",
  );

  // kind active 的判据是「没归档」，与行上那个 active 字段无关：两个样本的 active 取值
  // 都与判定结果相反，命中情况仍然只由 archived 决定。
  const notArchivedButInactive: WindowHostControllerTaskRow["membership"] = {
    pinned: false,
    archived: false,
    active: false,
  };
  assert.equal(matchesTaskListMembershipKind(notArchivedButInactive, "active"), true);
  assert.equal(matchesTaskListMembershipKind(notArchivedButInactive, "timeline"), true);
  assert.equal(matchesTaskListMembershipKind(notArchivedButInactive, "pinned"), false);
  const archivedButActive: WindowHostControllerTaskRow["membership"] = {
    pinned: false,
    archived: true,
    active: true,
  };
  assert.equal(matchesTaskListMembershipKind(archivedButActive, "active"), false);
});

test("帧连续性：订阅号 / 日志代际 / 起始 seq 任一不符即断流，快照帧相对非零游标也算断流", () => {
  const cursor = { subscriptionId: "sub-1", logEpoch: "epoch-1", seq: 5 };

  assert.equal(
    isWindowHostControllerFrameGap(cursor, {
      subscriptionId: "sub-1",
      logEpoch: "epoch-1",
      fromSeq: 5,
    }),
    false,
    "正好从游标处接上：不是断流",
  );
  assert.equal(
    isWindowHostControllerFrameGap(cursor, {
      subscriptionId: "sub-1",
      logEpoch: "epoch-1",
      fromSeq: 4,
    }),
    true,
    "帧重复投递了游标之前的区间：算断流",
  );
  assert.equal(
    isWindowHostControllerFrameGap(cursor, {
      subscriptionId: "sub-2",
      logEpoch: "epoch-1",
      fromSeq: 5,
    }),
    true,
    "换了订阅号（重建订阅）：算断流",
  );
  assert.equal(
    isWindowHostControllerFrameGap(cursor, {
      subscriptionId: "sub-1",
      logEpoch: "epoch-2",
      fromSeq: 5,
    }),
    true,
    "换了日志代际（Host 重启）：算断流",
  );

  // 真实快照帧的 fromSeq 恒为 0，而它的 toSeq 可以是任意值——判定只看 fromSeq。
  const snapshotFrame = windowHostControllerTaskFrameSchema.safeParse(
    taskSnapshotFrame({ toSeq: 5 }),
  );
  assert.ok(snapshotFrame.success);
  assert.equal(
    isWindowHostControllerFrameGap(cursor, snapshotFrame.data),
    true,
    "游标停在 5 时收到 fromSeq 为 0 的快照帧同样算断流，调用方必须先按 payload.kind 短路",
  );
  assert.equal(
    isWindowHostControllerFrameGap({ ...cursor, seq: 0 }, snapshotFrame.data),
    false,
    "游标还在 0 的快照帧是正常开局",
  );
});

test("订阅 / 重同步 / 退订参数：base 的缺席与 null 语义不同，seq 必须是非负整数", () => {
  // subscribe：base 可以缺席（从零订阅），但不能是 null——null 是 resync 的语义。
  assertValid(
    controllerSubscribeParamsSchema.safeParse({ topic: CONTROLLER_TASKS_INDEX_TOPIC }),
    "订阅不带 base",
  );
  assertValid(
    controllerSubscribeParamsSchema.safeParse({
      topic: CONTROLLER_TASKS_INDEX_TOPIC,
      base: { logEpoch: "epoch-1", seq: 0 },
      visibility: "background",
    }),
    "订阅带 base 与可见性",
  );
  assertRejected(
    controllerSubscribeParamsSchema.safeParse({ topic: CONTROLLER_TASKS_INDEX_TOPIC, base: null }),
    "订阅 base 为 null",
  );
  for (const [label, base] of [
    ["seq 为负", { logEpoch: "epoch-1", seq: -1 }],
    ["seq 为小数", { logEpoch: "epoch-1", seq: 0.5 }],
    ["logEpoch 只有空白", { logEpoch: "   ", seq: 0 }],
    ["缺 logEpoch", { seq: 0 }],
  ] as [string, Json][]) {
    assertRejected(
      controllerSubscribeParamsSchema.safeParse({ topic: CONTROLLER_TASKS_INDEX_TOPIC, base }),
      `订阅 base ${label}`,
    );
  }
  assertRejected(
    controllerSubscribeParamsSchema.safeParse({ topic: "controller/other" }),
    "订阅未知 topic",
  );
  assertRejected(
    controllerSubscribeParamsSchema.safeParse({
      topic: CONTROLLER_TASKS_INDEX_TOPIC,
      visibility: "hidden",
    }),
    "订阅未知可见性",
  );
  assertRejected(
    controllerSubscribeParamsSchema.safeParse({ topic: CONTROLLER_TASKS_INDEX_TOPIC, extra: 1 }),
    "订阅带未知字段",
  );

  // resync：base 键必须出现；null = 丢掉游标换一份快照。
  assertValid(
    controllerResyncParamsSchema.safeParse({ subscriptionId: "sub-1", base: null }),
    "重同步 base 为 null",
  );
  assertValid(
    controllerResyncParamsSchema.safeParse({
      subscriptionId: "sub-1",
      base: { logEpoch: "epoch-1", seq: 5 },
      forceSnapshot: true,
    }),
    "重同步带 base 与强制快照",
  );
  assertRejected(
    controllerResyncParamsSchema.safeParse({ subscriptionId: "sub-1" }),
    "重同步缺 base 键",
  );
  assertRejected(
    controllerResyncParamsSchema.safeParse({
      subscriptionId: "sub-1",
      base: null,
      forceSnapshot: "yes",
    }),
    "forceSnapshot 非布尔",
  );
  assertRejected(
    controllerResyncParamsSchema.safeParse({
      subscriptionId: "sub-1",
      base: { logEpoch: "epoch-1", seq: 0 },
      extra: 1,
    }),
    "重同步带未知字段",
  );

  assertValid(controllerUnsubscribeParamsSchema.safeParse({ subscriptionId: "sub-1" }), "退订");
  assertRejected(
    controllerUnsubscribeParamsSchema.safeParse({ subscriptionId: "   " }),
    "退订 subscriptionId 只有空白",
  );
  assertRejected(
    controllerUnsubscribeParamsSchema.safeParse({ subscriptionId: "sub-1", extra: 1 }),
    "退订带未知字段",
  );
});
