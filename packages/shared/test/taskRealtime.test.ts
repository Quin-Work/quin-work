import assert from "node:assert/strict";
import test from "node:test";

import type { LuanTaskMeta } from "../src/luan-task-types-core.js";
import * as legacyRealtimeModule from "../src/task-realtime.js";
import type {
  TaskOwnerCommandRequest,
  TaskRealtimeDeliveredEvent,
  TaskRunLeaseAcquireRequest,
  TaskSnapshotInvalidatedEvent,
  TaskStreamMirrorBatchEvent,
  TaskStreamMirrorPublishOp,
  WorkspaceTaskListInvalidatedEvent,
} from "../src/task-realtime.js";
import {
  resolveWorkspaceKey,
  taskOwnerCommandRequestSchema,
  taskOwnerCommandResultSchema,
  taskRealtimeDeliveredEventSchema,
  taskRealtimeDeliveryPurposeSchema,
  taskRealtimeEventSchema,
  taskRealtimeHostDeliveryKindSchema,
  taskRealtimeReasonSchema,
  taskRunLeaseAcquireRequestSchema,
  taskRunLeaseResultSchema,
  taskStreamMirrorOpSchema,
  taskStreamMirrorPublishOpSchema,
} from "../src/task-realtime-core.js";

/**
 * 旧协议兼容面 `packages/shared/src/task-realtime.ts` 的可观察契约。
 *
 * 这个文件是纯类型声明：18 个导出（realtime 事件 / lease / owner-command 接口）编译后
 * 不留任何值，`node --test` 直接跑起来什么都观察不到。所以证据分三层，缺一层就会漏掉
 * 一半契约：
 *
 * 1. **模块运行时面**：命名空间必须为空 —— 运行时 zod schema 与 `resolveWorkspaceKey`
 *    已迁到 `task-realtime-core.ts`，本文件多出半个值就说明迁移回滚了；
 * 2. **运行时闸门**：`task-realtime-core.ts` 的 schema 是这些接口唯一的运行时校验口
 *    （`validation.ts` 的外部 relay payload 校验走它），合法样本必须过、越界取值必须
 *    被拒 —— 只钉一侧就会出现「接口放宽了但 schema 没跟上」的静默漂移；
 * 3. **身份 key 回退规则**：`workspaceKey` 字段语义按仓库约定
 *    `workspaceIdentity?.trim() || workspacePath`，用闸门与 `resolveWorkspaceKey` 交叉验证。
 *
 * 每条负例前面都有同结构的合法基准样本，避免「因为别的原因失败」的假通过。断言只落在
 * 运行时观测到的形状与判定上，不描述 schema 的内部实现。
 *
 * 注：测试目录不在 `pnpm typecheck` 的 project 里（`packages/shared/tsconfig.json` 只
 * include `src`），下面的接口标注只表明样本与接口同形，真正的验证全部是运行时断言。
 */

const TRACE_ID = "trace-1";
const WORKSPACE_PATH = "/workspace/demo";
const CREATED_AT = 1_700_000_000_000;

/** 快照失效事件基准样本：workspaceKey 按回退规则取 workspacePath。 */
const snapshotInvalidatedBaseline = {
  eventId: "evt-1",
  workspacePath: WORKSPACE_PATH,
  workspaceKey: WORKSPACE_PATH,
  traceId: TRACE_ID,
  createdAt: CREATED_AT,
  type: "task_snapshot_invalidated",
  reason: "task_created",
  taskId: "task-1",
} satisfies TaskSnapshotInvalidatedEvent;

/** 列表失效事件基准样本：taskId 与 taskMeta 都是可选字段，这里都不带。 */
const workspaceTaskListInvalidatedBaseline = {
  eventId: "evt-2",
  workspacePath: WORKSPACE_PATH,
  workspaceKey: WORKSPACE_PATH,
  traceId: TRACE_ID,
  createdAt: CREATED_AT,
  type: "workspace_task_list_invalidated",
  reason: "task_meta_changed",
} satisfies WorkspaceTaskListInvalidatedEvent;

/** task meta 基准样本：与持久层落库的普通任务同形。 */
const legalTaskMeta = {
  taskId: "task-1",
  traceId: TRACE_ID,
  title: "把登录改成 OAuth",
  workspacePath: WORKSPACE_PATH,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT + 1_000,
  mode: "auto",
} satisfies LuanTaskMeta;

/** 用户消息 op 的发布态形状：不带 seq。 */
const publishUserMessageOp = {
  kind: "user_message",
  messageId: "m-1",
  content: "把登录改成 OAuth",
  timestamp: CREATED_AT,
} satisfies TaskStreamMirrorPublishOp;

/** 传输态用户消息 op：发布态加上正整数 seq。 */
const transportUserMessageOp = { ...publishUserMessageOp, seq: 1 };

/** 流镜像批次基准样本：runId 与 traceId 一致（闸门硬约束）。 */
const streamMirrorBatchBaseline = {
  eventId: "evt-3",
  workspacePath: WORKSPACE_PATH,
  workspaceKey: WORKSPACE_PATH,
  traceId: TRACE_ID,
  createdAt: CREATED_AT,
  type: "task_stream_mirror_batch",
  taskId: "task-1",
  runId: TRACE_ID,
  batchSeq: 3,
  fromSeq: 1,
  toSeq: 1,
  ops: [transportUserMessageOp],
  terminal: true,
} satisfies TaskStreamMirrorBatchEvent;

/** 租约请求基准样本：沿用镜像目标字段，再补 leaseRequestId。 */
const leaseAcquireBaseline = {
  workspacePath: WORKSPACE_PATH,
  workspaceKey: WORKSPACE_PATH,
  taskId: "task-1",
  runId: TRACE_ID,
  traceId: TRACE_ID,
  leaseRequestId: "lease-1",
} satisfies TaskRunLeaseAcquireRequest;

/** 投递事件基准样本：信封加投递方 host id。 */
const deliveredBaseline = {
  ...snapshotInvalidatedBaseline,
  originHostId: "host-1",
} satisfies TaskRealtimeDeliveredEvent;

/** owner 命令的公共字段；各判别式在用例里补齐自己的必填项。 */
const ownerCommandBase = {
  commandRequestId: "cmd-1",
  workspacePath: WORKSPACE_PATH,
  workspaceKey: WORKSPACE_PATH,
  taskId: "task-1",
  runId: TRACE_ID,
};

/** stop_generation 命令基准样本。 */
const stopGenerationCommandBaseline = {
  ...ownerCommandBase,
  type: "stop_generation",
} satisfies TaskOwnerCommandRequest;

/** 队列里等待派发的 send_prompt 命令基准样本。 */
const sendPromptCommand = {
  commandId: "queue-1",
  taskId: "task-1",
  traceId: TRACE_ID,
  workspacePath: WORKSPACE_PATH,
  workspaceKey: WORKSPACE_PATH,
  status: "accepted",
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  type: "send_prompt",
  content: "继续",
};

/** agent 正文流事件基准样本：流镜像里最常见的事件体。 */
const agentMessageChunk = {
  type: "agent_message_chunk",
  taskId: "task-1",
  traceId: TRACE_ID,
  content: "先看登录入口",
};

/** 断言样本被闸门接受，并按 schema 输出类型返回解析结果。 */
function accepted<T>(result: { success: boolean; data?: T }): T {
  assert.equal(result.success, true, "基准：同结构的合法输入必须先能通过");
  return result.data as T;
}

/** 拒绝点的可读路径；根级未知字段的 path 是空数组。 */
function issuePath(path: readonly PropertyKey[]): string {
  return path.length === 0 ? "<root>" : path.join(".");
}

/** 先断言判别式再收窄事件联合，避免对联合成员直接取字段读到别的分支。 */
function narrowEventType<T extends { type: string }, K extends T["type"]>(
  event: T,
  type: K,
): Extract<T, { type: K }> {
  assert.equal(event.type, type, "收窄前先确认判别式，取错分支说明闸门放行了意料外的事件");
  return event as Extract<T, { type: K }>;
}

/** 先断言 kind 再收窄镜像 op 联合（user_message 带 attachments，stream_event 带 event）。 */
function narrowOpKind<T extends { kind: string }, K extends T["kind"]>(
  op: T,
  kind: K,
): Extract<T, { kind: K }> {
  assert.equal(op.kind, kind, "收窄前先确认 kind，取错分支说明闸门放行了意料外的 op");
  return op as Extract<T, { kind: K }>;
}

/** 断言样本被拒且拒绝点落在指定字段上，避免「因为别的原因失败」。 */
function assertRejectedAt(
  result: {
    success: boolean;
    error?: { issues: readonly { code: string; path: readonly PropertyKey[] }[] };
  },
  expectedPath: string,
  expectedCode?: string,
): void {
  assert.equal(result.success, false, "负例样本必须被拒绝");
  const issues = result.error?.issues ?? [];
  assert.notEqual(issues.length, 0, "拒绝必须给出 issue，空失败无法定位");

  const hit = issues.find((issue) => issuePath(issue.path) === expectedPath);
  assert.ok(
    hit !== undefined,
    `拒绝点应落在「${expectedPath}」，实际是「${issues.map((issue) => issuePath(issue.path)).join("、")}」`,
  );
  if (expectedCode !== undefined) {
    assert.equal(hit.code, expectedCode, `「${expectedPath}」的拒绝码`);
  }
}

test("运行时面：本模块是纯类型声明，命名空间不导出任何值", () => {
  assert.deepEqual(
    Object.keys(legacyRealtimeModule),
    [],
    "兼容面只留接口类型；运行时 schema 已迁到 task-realtime-core.ts，本文件多出值就是迁移回滚",
  );

  // 文件头声明的 18 个导出逐个点名：任何一个被改成运行时值，上一条 deepEqual 与本循环会同时报错。
  for (const typeOnlyName of [
    "TaskRealtimeEnvelope",
    "TaskRealtimeInvalidationBaseEvent",
    "TaskSnapshotInvalidatedEvent",
    "WorkspaceTaskListInvalidatedEvent",
    "TaskStreamMirrorTarget",
    "TaskStreamMirrorPublishOp",
    "TaskStreamMirrorBatchEvent",
    "TaskRealtimeDeliveryPurpose",
    "TaskRealtimeHostDeliveryKind",
    "TaskRunLeaseTarget",
    "TaskRunLeaseAcquireRequest",
    "TaskRunLeaseResult",
    "TaskOwnerCommandRequest",
    "TaskOwnerCommandDelivery",
    "TaskOwnerCommandErrorCode",
    "TaskOwnerCommandResult",
    "TaskRealtimeEvent",
    "TaskRealtimeDeliveredEvent",
  ]) {
    assert.equal(
      Object.hasOwn(legacyRealtimeModule, typeOnlyName),
      false,
      `「${typeOnlyName}」是纯类型导出，消费者只能用 import type 引入`,
    );
  }

  assert.equal(
    typeof taskRealtimeEventSchema.safeParse,
    "function",
    "闸门仍在兄弟模块上可用，迁移没有把校验口一起删掉",
  );
});

test("枚举面：reason 与投递用途的取值集合和接口联合类型一一对应", () => {
  assert.deepEqual(
    taskRealtimeReasonSchema.options,
    [
      "task_created",
      "user_message_saved",
      "assistant_message_saved",
      "task_status_changed",
      "task_meta_changed",
      "task_model_changed",
      "task_title_changed",
      "task_pinned",
      "task_unpinned",
      "task_archived",
      "task_unarchived",
      "task_deleted",
      "stream_mirror_gap",
      "stream_mirror_owner_lost",
    ],
    "TaskRealtimeReason 的这 14 个取值就是闸门放行的全部 reason",
  );
  assert.deepEqual(
    taskRealtimeDeliveryPurposeSchema.options,
    ["observer", "relay_owner"],
    "TaskRealtimeDeliveryPurpose 只区分观察者与中继 owner",
  );
  assert.deepEqual(
    taskRealtimeHostDeliveryKindSchema.options,
    ["desktop_window", "relay_bridge"],
    "TaskRealtimeHostDeliveryKind 对应桌面窗口与 relay bridge 两条投递路径",
  );
});

test("快照失效事件：合法样本原样通过，未知字段与越界时间戳被拒", () => {
  const baseline = snapshotInvalidatedBaseline;
  assert.deepEqual(
    accepted(taskRealtimeEventSchema.safeParse(baseline)),
    { ...baseline },
    "合法样本不得被闸门改写、补字段或丢字段",
  );

  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, extra: 1 }),
    "<root>",
    "unrecognized_keys",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, reason: "task_renamed" }),
    "reason",
    "invalid_value",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, createdAt: -1 }),
    "createdAt",
    "too_small",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, createdAt: CREATED_AT + 0.5 }),
    "createdAt",
    "invalid_type",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, eventId: "   " }),
    "eventId",
    "too_small",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, taskMeta: legalTaskMeta }),
    "<root>",
    "unrecognized_keys",
  );
});

test("快照失效事件边界：信封字段先 trim 再比较，水印 opSeq 允许 0 但不允许负数", () => {
  const baseline = snapshotInvalidatedBaseline;
  const padded = accepted(
    taskRealtimeEventSchema.safeParse({
      ...baseline,
      eventId: `  ${baseline.eventId}  `,
      workspacePath: `  ${WORKSPACE_PATH}  `,
    }),
  );
  assert.equal(padded.eventId, baseline.eventId, "信封字段走 trim 归一的非空字符串");
  assert.equal(
    padded.workspacePath,
    WORKSPACE_PATH,
    "比较 workspaceKey 前先 trim，带空白的路径不会被误判成不匹配",
  );

  const withWatermark = narrowEventType(
    accepted(
      taskRealtimeEventSchema.safeParse({
        ...baseline,
        streamWatermark: { runId: TRACE_ID, opSeq: 0 },
      }),
    ),
    "task_snapshot_invalidated",
  );
  assert.deepEqual(
    withWatermark.streamWatermark,
    { runId: TRACE_ID, opSeq: 0 },
    "opSeq 是非负整数，首条 op 的 0 必须放行",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({
      ...baseline,
      streamWatermark: { runId: TRACE_ID, opSeq: -1 },
    }),
    "streamWatermark.opSeq",
    "too_small",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({
      ...baseline,
      streamWatermark: { runId: TRACE_ID, opSeq: 1, extra: 1 },
    }),
    "streamWatermark",
    "unrecognized_keys",
  );
});

test("列表失效事件：缺失可选字段不进输出，taskMeta 的未知键被剥离而不是拒绝", () => {
  const baseline = workspaceTaskListInvalidatedBaseline;
  const bare = accepted(taskRealtimeEventSchema.safeParse(baseline));
  assert.deepEqual(bare, { ...baseline });
  assert.equal(
    Object.hasOwn(bare, "taskId"),
    false,
    "taskId 与 taskMeta 可缺省，缺省时不在输出里留 undefined 键",
  );
  assert.equal(Object.hasOwn(bare, "taskMeta"), false);

  assert.deepEqual(
    accepted(taskRealtimeEventSchema.safeParse({ ...baseline, taskMeta: legalTaskMeta })),
    { ...baseline, taskMeta: legalTaskMeta },
  );

  const strippedMeta = narrowEventType(
    accepted(
      taskRealtimeEventSchema.safeParse({
        ...baseline,
        taskMeta: { ...legalTaskMeta, bogus: "x" },
      }),
    ),
    "workspace_task_list_invalidated",
  );
  assert.equal(
    Object.hasOwn(strippedMeta.taskMeta ?? {}, "bogus"),
    false,
    "taskMeta 是 strip 语义：未知键被丢掉而不是报错，与信封的 strict 不对称",
  );

  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, taskId: "" }),
    "taskId",
    "too_small",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({
      ...baseline,
      taskMeta: { ...legalTaskMeta, mode: "turbo" },
    }),
    "taskMeta.mode",
    "invalid_value",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, taskMeta: { ...legalTaskMeta, taskId: "" } }),
    "taskMeta.taskId",
    "too_small",
  );
});

test("列表失效事件不变量：lastError 的 error attribution 必须原样透传", () => {
  const attribution = {
    source: "provider",
    reason: "stream aborted",
    errorPhase: "stream",
    exceptionKind: "transport",
  };
  const withError = narrowEventType(
    accepted(
      taskRealtimeEventSchema.safeParse({
        ...workspaceTaskListInvalidatedBaseline,
        taskMeta: {
          ...legalTaskMeta,
          status: "error",
          lastError: { code: "PROVIDER_STREAM_ABORTED", message: "provider exploded", attribution },
        },
      }),
    ),
    "workspace_task_list_invalidated",
  );

  assert.deepEqual(
    withError.taskMeta?.lastError?.attribution,
    attribution,
    "attribution 被静默剥离会让手机回放链路的归因与桌面快照不一致",
  );
});

test("流镜像批次：runId 必须等于 traceId，序号为正整数，空批次合法", () => {
  const baseline = streamMirrorBatchBaseline;
  assert.deepEqual(accepted(taskRealtimeEventSchema.safeParse(baseline)), { ...baseline });

  const emptyBatch = narrowEventType(
    accepted(taskRealtimeEventSchema.safeParse({ ...baseline, ops: [], terminal: false })),
    "task_stream_mirror_batch",
  );
  assert.deepEqual(emptyBatch.ops, [], "收口批次允许空 ops，终态由 terminal 单独表达");
  assert.equal(emptyBatch.terminal, false);

  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, runId: "trace-9" }),
    "runId",
    "custom",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, batchSeq: 0 }),
    "batchSeq",
    "too_small",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, toSeq: 2.5 }),
    "toSeq",
    "invalid_type",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({ ...baseline, terminal: "true" }),
    "terminal",
    "invalid_type",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({
      ...baseline,
      ops: [{ ...transportUserMessageOp, seq: 0 }],
    }),
    "ops.0.seq",
    "too_small",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({
      ...baseline,
      ops: [publishUserMessageOp],
    }),
    "ops.0.seq",
    "invalid_type",
  );
});

test("workspaceKey 回退规则：identity 优先并 trim，空白 identity 被闸门拒绝", () => {
  const identityBound = accepted(
    taskRealtimeEventSchema.safeParse({
      ...snapshotInvalidatedBaseline,
      workspaceIdentity: "  remote-a  ",
      workspaceKey: "remote-a",
    }),
  );
  assert.equal(
    identityBound.workspaceIdentity,
    "remote-a",
    "identity 先 trim 归一，再参与比较与落库",
  );
  assert.equal(identityBound.workspaceKey, "remote-a");

  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({
      ...snapshotInvalidatedBaseline,
      workspaceIdentity: "remote-a",
    }),
    "workspaceKey",
    "custom",
  );
  assertRejectedAt(
    taskRealtimeEventSchema.safeParse({
      ...snapshotInvalidatedBaseline,
      workspaceIdentity: "   ",
    }),
    "workspaceIdentity",
    "too_small",
  );

  assert.equal(
    resolveWorkspaceKey({ workspacePath: WORKSPACE_PATH, workspaceIdentity: "   " }),
    WORKSPACE_PATH,
    "回退规则本身把纯空白 identity 当缺省处理，闸门却直接拒绝这类信封，两者的严格度不同",
  );
  assert.equal(
    resolveWorkspaceKey({ workspacePath: WORKSPACE_PATH, workspaceIdentity: " remote-a " }),
    "remote-a",
  );
  assert.equal(resolveWorkspaceKey({ workspacePath: WORKSPACE_PATH }), WORKSPACE_PATH);
});

test("镜像 op 两态：发布态不带 seq，传输态必须带正整数 seq", () => {
  assert.deepEqual(accepted(taskStreamMirrorPublishOpSchema.safeParse(publishUserMessageOp)), {
    ...publishUserMessageOp,
  });
  assertRejectedAt(
    taskStreamMirrorPublishOpSchema.safeParse({ ...publishUserMessageOp, seq: 1 }),
    "<root>",
    "unrecognized_keys",
  );
  assert.deepEqual(accepted(taskStreamMirrorOpSchema.safeParse(transportUserMessageOp)), {
    ...transportUserMessageOp,
  });
  assertRejectedAt(taskStreamMirrorOpSchema.safeParse(publishUserMessageOp), "seq", "invalid_type");
  assertRejectedAt(
    taskStreamMirrorOpSchema.safeParse({ ...transportUserMessageOp, seq: 0 }),
    "seq",
    "too_small",
  );
});

test("镜像 op 附件与事件体：video 附件放行，事件体 passthrough 保留未知字段", () => {
  const videoAttachment = {
    kind: "video",
    filename: "demo.mp4",
    mimeType: "video/mp4",
    sizeBytes: 2_048,
  };
  assert.deepEqual(
    narrowOpKind(
      accepted(
        taskStreamMirrorOpSchema.safeParse({
          ...transportUserMessageOp,
          attachments: [videoAttachment],
        }),
      ),
      "user_message",
    ).attachments,
    [videoAttachment],
    "video 附件是合法 kinds 的一员，手机远控不该拒绝",
  );
  assertRejectedAt(
    taskStreamMirrorOpSchema.safeParse({
      ...transportUserMessageOp,
      attachments: [{ kind: "hologram", filename: "a", mimeType: "x", sizeBytes: 1 }],
    }),
    "attachments.0.kind",
    "invalid_union",
  );

  const streamEventOp = {
    kind: "stream_event",
    event: { ...agentMessageChunk, extraFutureField: { deep: true } },
    seq: 2,
  };
  assert.deepEqual(
    narrowOpKind(accepted(taskStreamMirrorOpSchema.safeParse(streamEventOp)), "stream_event").event,
    streamEventOp.event,
    "事件体是 passthrough：新增事件字段不需要同步改闸门",
  );
  assertRejectedAt(
    taskStreamMirrorOpSchema.safeParse({
      kind: "stream_event",
      event: { type: "agent_message_chunk", taskId: "task-1" },
      seq: 1,
    }),
    "event.traceId",
    "invalid_type",
  );
  assertRejectedAt(
    taskStreamMirrorPublishOpSchema.safeParse({ ...publishUserMessageOp, timestamp: Number.NaN }),
    "timestamp",
    "invalid_type",
  );
});

test("租约：获取请求沿用镜像目标约束，结果的判别式绑定 acquired", () => {
  const acquire = leaseAcquireBaseline;
  assert.deepEqual(accepted(taskRunLeaseAcquireRequestSchema.safeParse(acquire)), { ...acquire });
  assertRejectedAt(
    taskRunLeaseAcquireRequestSchema.safeParse({ ...acquire, runId: "trace-9" }),
    "runId",
    "custom",
  );
  assertRejectedAt(
    taskRunLeaseAcquireRequestSchema.safeParse({ ...acquire, workspaceKey: "/other" }),
    "workspaceKey",
    "custom",
  );
  assertRejectedAt(
    taskRunLeaseAcquireRequestSchema.safeParse({ ...acquire, leaseRequestId: "" }),
    "leaseRequestId",
    "too_small",
  );

  const acquired = { leaseRequestId: "lease-1", acquired: true, ownerHostId: "host-1" };
  assert.deepEqual(accepted(taskRunLeaseResultSchema.safeParse(acquired)), { ...acquired });
  const ownedElsewhere = {
    leaseRequestId: "lease-1",
    acquired: false,
    ownerHostId: "host-1",
    reason: "owned_by_other_host",
  };
  assert.deepEqual(accepted(taskRunLeaseResultSchema.safeParse(ownedElsewhere)), {
    ...ownedElsewhere,
  });
  assertRejectedAt(
    taskRunLeaseResultSchema.safeParse({ ...ownedElsewhere, acquired: true }),
    "<root>",
    "unrecognized_keys",
  );
  assertRejectedAt(
    taskRunLeaseResultSchema.safeParse({
      leaseRequestId: "lease-1",
      acquired: false,
      ownerHostId: "host-1",
    }),
    "reason",
    "invalid_value",
  );
});

test("owner 命令：各类判别式的必填字段与取值枚举", () => {
  const stopGeneration = stopGenerationCommandBaseline;
  assert.deepEqual(accepted(taskOwnerCommandRequestSchema.safeParse(stopGeneration)), {
    ...stopGeneration,
  });

  const respondPermission = {
    ...ownerCommandBase,
    type: "respond_permission",
    permissionRequestId: "perm-1",
    optionId: "allow",
    response: { decision: "allow" },
  };
  assert.deepEqual(accepted(taskOwnerCommandRequestSchema.safeParse(respondPermission)), {
    ...respondPermission,
  });
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({
      ...respondPermission,
      response: { decision: "maybe" },
    }),
    "response.decision",
    "invalid_value",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({ ...respondPermission, optionId: "" }),
    "optionId",
    "too_small",
  );

  const respondElicitation = {
    ...ownerCommandBase,
    type: "respond_elicitation",
    elicitationRequestId: "eli-1",
    action: "decline",
    content: { answer: 42 },
  };
  assert.deepEqual(accepted(taskOwnerCommandRequestSchema.safeParse(respondElicitation)), {
    ...respondElicitation,
  });
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({ ...respondElicitation, action: "retry" }),
    "action",
    "invalid_value",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({ ...respondElicitation, answer: 42 }),
    "<root>",
    "unrecognized_keys",
  );

  const promoteCommand = {
    ...ownerCommandBase,
    type: "promote_task_command",
    commandId: "queue-1",
    clientMode: "web-remote-replayable",
  };
  assert.deepEqual(accepted(taskOwnerCommandRequestSchema.safeParse(promoteCommand)), {
    ...promoteCommand,
  });
  assert.deepEqual(
    accepted(
      taskOwnerCommandRequestSchema.safeParse({
        ...promoteCommand,
        type: "cancel_task_command",
      }),
    ),
    { ...promoteCommand, type: "cancel_task_command" },
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({
      ...promoteCommand,
      clientMode: "desktop-continuous",
    }),
    "clientMode",
    "invalid_value",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({ ...ownerCommandBase, type: "restart_task" }),
    "type",
    "invalid_union",
  );
});

test("owner 入队命令：内嵌 taskCommand 必须是完整 send_prompt，状态受枚举约束", () => {
  const enqueue = {
    ...ownerCommandBase,
    type: "enqueue_task_command",
    taskCommand: sendPromptCommand,
  };
  assert.deepEqual(accepted(taskOwnerCommandRequestSchema.safeParse(enqueue)), { ...enqueue });
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({
      ...enqueue,
      taskCommand: { ...sendPromptCommand, status: "done" },
    }),
    "taskCommand.status",
    "invalid_value",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({
      ...enqueue,
      taskCommand: { ...sendPromptCommand, type: "cancel_task" },
    }),
    "taskCommand.type",
    "invalid_union",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({
      ...enqueue,
      taskCommand: { ...sendPromptCommand, content: undefined },
    }),
    "taskCommand.content",
    "invalid_type",
  );
});

test("Hook 审核回答：摘要必须是 64 位十六进制，远端会话必须带 workspaceIdentity", () => {
  const hookReview = {
    ...ownerCommandBase,
    type: "respond_workspace_hook_review",
    sessionId: "session-1",
    bundleDigest: "a".repeat(64),
    reviewFlowId: "flow-1",
    generation: 2,
    interactionId: "interaction-1",
    decision: { action: "trust_selected", reviewItemIds: ["item-1"] },
  };
  assert.deepEqual(accepted(taskOwnerCommandRequestSchema.safeParse(hookReview)), {
    ...hookReview,
  });

  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({ ...hookReview, bundleDigest: "abc" }),
    "bundleDigest",
    "invalid_format",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({ ...hookReview, generation: 0 }),
    "generation",
    "too_small",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({
      ...hookReview,
      decision: { action: "trust_selected", reviewItemIds: ["item-1", "item-1"] },
    }),
    "decision.reviewItemIds",
    "custom",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({
      ...hookReview,
      decision: { action: "trust_selected", reviewItemIds: [] },
    }),
    "decision.reviewItemIds",
    "too_small",
  );
  assertRejectedAt(
    taskOwnerCommandRequestSchema.safeParse({ ...hookReview, remoteSessionId: "remote-1" }),
    "workspaceIdentity",
    "custom",
  );

  const remoteScopedHookReview = {
    ...hookReview,
    remoteSessionId: "remote-1",
    workspaceIdentity: "remote-a",
    workspaceKey: "remote-a",
  };
  assert.deepEqual(accepted(taskOwnerCommandRequestSchema.safeParse(remoteScopedHookReview)), {
    ...remoteScopedHookReview,
  });
});

test("owner 命令结果：成功与失败分支互斥，失败码受枚举约束", () => {
  const success = { commandRequestId: "cmd-1", success: true };
  assert.deepEqual(accepted(taskOwnerCommandResultSchema.safeParse(success)), { ...success });

  const successWithCommand = { ...success, taskCommand: sendPromptCommand };
  assert.deepEqual(accepted(taskOwnerCommandResultSchema.safeParse(successWithCommand)), {
    ...successWithCommand,
  });
  assertRejectedAt(
    taskOwnerCommandResultSchema.safeParse({ ...success, error: "nope" }),
    "<root>",
    "unrecognized_keys",
  );
  assertRejectedAt(
    taskOwnerCommandResultSchema.safeParse({
      ...success,
      taskCommand: { ...sendPromptCommand, status: "done" },
    }),
    "taskCommand.status",
    "invalid_value",
  );

  const failure = { commandRequestId: "cmd-1", success: false, error: "host 不在线" };
  assert.deepEqual(accepted(taskOwnerCommandResultSchema.safeParse(failure)), { ...failure });

  const failureWithCode = { ...failure, code: "NO_ACTIVE_TASK_OWNER" };
  assert.deepEqual(accepted(taskOwnerCommandResultSchema.safeParse(failureWithCode)), {
    ...failureWithCode,
  });
  assertRejectedAt(
    taskOwnerCommandResultSchema.safeParse({ ...failure, code: "NOT_A_CODE" }),
    "code",
    "invalid_value",
  );
  assertRejectedAt(
    taskOwnerCommandResultSchema.safeParse({ ...failure, taskCommand: sendPromptCommand }),
    "<root>",
    "unrecognized_keys",
  );
});

test("投递事件：originHostId 必填，投递用途只在 observer 与 relay_owner 之间", () => {
  const delivered = deliveredBaseline;
  assert.deepEqual(accepted(taskRealtimeDeliveredEventSchema.safeParse(delivered)), {
    ...delivered,
  });

  const relayOwnedBatch = {
    ...streamMirrorBatchBaseline,
    originHostId: "host-1",
    deliveryPurpose: "relay_owner",
  };
  assert.deepEqual(accepted(taskRealtimeDeliveredEventSchema.safeParse(relayOwnedBatch)), {
    ...relayOwnedBatch,
  });

  assertRejectedAt(
    taskRealtimeDeliveredEventSchema.safeParse(snapshotInvalidatedBaseline),
    "originHostId",
    "invalid_type",
  );
  assertRejectedAt(
    taskRealtimeDeliveredEventSchema.safeParse({
      ...delivered,
      deliveryPurpose: "relay",
    }),
    "deliveryPurpose",
    "invalid_value",
  );
  assertRejectedAt(
    taskRealtimeDeliveredEventSchema.safeParse({ ...relayOwnedBatch, runId: "trace-9" }),
    "runId",
    "custom",
  );
});
