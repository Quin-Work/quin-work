/**
 * 原生客户端 SDK 的**一致性向量**（PRD-Quin-Work.md FR-8.24）。
 *
 * 三端要照着 `packages/shared/src/nativeClientSdk.ts` 的参考实现端口，
 * 就得有一批"输入一样、结论必须一样"的场景。场景是**手写**的（人挑边界：
 * 重连丢帧、重复帧、快照前乱序、命令重发、审批重发…），但**期望值是参考实现现场跑出来的**：
 * 手写期望没人保证与实现同步，等于把错误当成标准发给三端。
 *
 * 产物 `native/sdk/vectors.json` 的形状：
 * ```jsonc
 * { "name": "断线重连后重复帧被丢弃", "steps": [ … ], "expect": { "phase": "live", "rows": […], "needsResync": false } }
 * ```
 * 三端各自的测试：按 `steps` 驱动自己的实现，再逐字段比对 `expect`。
 */

import {
  createReplayableSession,
  type ReplayableSession,
} from "../../packages/shared/src/nativeClientSdk.js";
import type { ConversationDelta } from "../../packages/shared/src/quin-protocol-v4/delta.js";

export type SdkStep =
  | {
      readonly kind: "snapshot";
      readonly logEpoch: string;
      readonly rows?: readonly { rowId: number; text: string }[];
      readonly seq: number;
      readonly subscriptionId: string;
    }
  | {
      readonly deltas: readonly ConversationDelta[];
      readonly fromSeq: number;
      readonly kind: "frame";
      readonly logEpoch: string;
      readonly subscriptionId: string;
      readonly toSeq: number;
    }
  | { readonly kind: "disconnect" }
  | { readonly commandId: string; readonly kind: "submit-command" }
  | { readonly commandId: string; readonly kind: "settle-command" }
  | { readonly decision: string; readonly kind: "approval"; readonly requestId: string }
  | { readonly kind: "settle-approval"; readonly requestId: string };

export interface SdkScenario {
  readonly name: string;
  readonly steps: readonly SdkStep[];
}

/** 跑一遍场景：只依赖参考实现，不碰网络。 */
export function runScenario(scenario: SdkScenario): {
  readonly commands: readonly { readonly commandId: string; readonly deduplicated: number }[];
  readonly state: ReturnType<ReplayableSession["getState"]>;
} {
  const session = createReplayableSession();
  for (const step of scenario.steps) {
    switch (step.kind) {
      case "snapshot":
        session.applySnapshot({
          logEpoch: step.logEpoch,
          ...(step.rows === undefined ? {} : { rows: step.rows }),
          seq: step.seq,
          subscriptionId: step.subscriptionId,
        });
        break;
      case "frame":
        session.applyFrame({
          deltas: step.deltas,
          fromSeq: step.fromSeq,
          logEpoch: step.logEpoch,
          subscriptionId: step.subscriptionId,
          toSeq: step.toSeq,
        });
        break;
      case "disconnect":
        session.markDisconnected();
        break;
      case "submit-command":
        session.submitCommand({ body: { kind: "stop" }, commandId: step.commandId });
        break;
      case "settle-command":
        session.settleCommand(step.commandId);
        break;
      case "approval":
        session.respondApproval({ decision: step.decision, requestId: step.requestId });
        break;
      case "settle-approval":
        session.settleApproval(step.requestId);
        break;
    }
  }
  const commands = scenario.steps
    .filter(
      (step): step is Extract<SdkStep, { kind: "submit-command" }> =>
        step.kind === "submit-command",
    )
    .map((step) => ({
      commandId: step.commandId,
      deduplicated: session.getPendingCommand(step.commandId)?.deduplicated ?? -1,
    }));
  return { commands, state: session.getState() };
}

const appended = (rowId: number, text: string): ConversationDelta => ({
  op: "row.appended",
  row: { rowId, text },
});

export const SDK_SCENARIOS: readonly SdkScenario[] = [
  {
    name: "快照之后的连续帧：按序应用并推进游标",
    steps: [
      {
        kind: "snapshot",
        logEpoch: "e1",
        rows: [{ rowId: 1, text: "hello" }],
        seq: 10,
        subscriptionId: "s1",
      },
      {
        deltas: [{ op: "row.delta", append: " world", path: "text", rowId: 1 }],
        fromSeq: 10,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 11,
      },
      {
        deltas: [appended(2, "next")],
        fromSeq: 11,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 12,
      },
    ],
  },
  {
    name: "没有快照就来帧：不猜状态，进入待重同步",
    steps: [
      {
        deltas: [appended(1, "x")],
        fromSeq: 0,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 1,
      },
    ],
  },
  {
    name: "丢帧（fromSeq 跳了）：不应用并请求重同步",
    steps: [
      {
        kind: "snapshot",
        logEpoch: "e1",
        rows: [{ rowId: 1, text: "a" }],
        seq: 5,
        subscriptionId: "s1",
      },
      {
        deltas: [appended(2, "b")],
        fromSeq: 7,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 8,
      },
    ],
  },
  {
    name: "换 epoch（Host 重启）：旧游标失效，必须重新快照",
    steps: [
      {
        kind: "snapshot",
        logEpoch: "e1",
        rows: [{ rowId: 1, text: "a" }],
        seq: 5,
        subscriptionId: "s1",
      },
      {
        deltas: [appended(2, "b")],
        fromSeq: 5,
        kind: "frame",
        logEpoch: "e2",
        subscriptionId: "s1",
        toSeq: 6,
      },
    ],
  },
  {
    name: "断线 → 重连后先收到旧帧（早于快照水位）：必须丢弃，不能重复追加",
    steps: [
      {
        kind: "snapshot",
        logEpoch: "e1",
        rows: [{ rowId: 1, text: "hello" }],
        seq: 10,
        subscriptionId: "s1",
      },
      {
        deltas: [{ op: "row.delta", append: " world", path: "text", rowId: 1 }],
        fromSeq: 10,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 11,
      },
      { kind: "disconnect" },
      {
        kind: "snapshot",
        logEpoch: "e1",
        rows: [{ rowId: 1, text: "hello world" }],
        seq: 11,
        subscriptionId: "s1",
      },
      {
        deltas: [{ op: "row.delta", append: " world", path: "text", rowId: 1 }],
        fromSeq: 10,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 11,
      },
    ],
  },
  {
    name: "流式追加落在未知行上：进入待重同步（不凭空造一行）",
    steps: [
      {
        kind: "snapshot",
        logEpoch: "e1",
        rows: [{ rowId: 1, text: "a" }],
        seq: 1,
        subscriptionId: "s1",
      },
      {
        deltas: [{ op: "row.delta", append: "ghost", path: "text", rowId: 99 }],
        fromSeq: 1,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 2,
      },
    ],
  },
  {
    name: "edit/retry：删除该行及之后所有行",
    steps: [
      {
        kind: "snapshot",
        logEpoch: "e1",
        rows: [
          { rowId: 1, text: "a" },
          { rowId: 2, text: "b" },
          { rowId: 3, text: "c" },
        ],
        seq: 3,
        subscriptionId: "s1",
      },
      {
        deltas: [{ fromRowId: 2, op: "row.removed" }],
        fromSeq: 3,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 4,
      },
    ],
  },
  {
    name: "同一行被 upsert：整行替换（不是追加）",
    steps: [
      {
        kind: "snapshot",
        logEpoch: "e1",
        rows: [{ rowId: 1, text: "old" }],
        seq: 1,
        subscriptionId: "s1",
      },
      {
        deltas: [{ op: "row.upserted", row: { rowId: 1, text: "new" } }],
        fromSeq: 1,
        kind: "frame",
        logEpoch: "e1",
        subscriptionId: "s1",
        toSeq: 2,
      },
    ],
  },
  {
    name: "命令重发（同 id）：幂等，不产生第二条挂起项",
    steps: [
      { kind: "snapshot", logEpoch: "e1", seq: 0, subscriptionId: "s1" },
      { commandId: "c1", kind: "submit-command" },
      { kind: "disconnect" },
      { commandId: "c1", kind: "submit-command" },
    ],
  },
  {
    name: "命令回执后重复提交：视为新命令（前一条已结算）",
    steps: [
      { kind: "snapshot", logEpoch: "e1", seq: 0, subscriptionId: "s1" },
      { commandId: "c1", kind: "submit-command" },
      { commandId: "c1", kind: "settle-command" },
      { commandId: "c1", kind: "submit-command" },
    ],
  },
  {
    name: "审批重发（同 requestId）：只保留一个待回执",
    steps: [
      { kind: "snapshot", logEpoch: "e1", seq: 0, subscriptionId: "s1" },
      { decision: "allow-once", kind: "approval", requestId: "a1" },
      { kind: "disconnect" },
      { decision: "deny", kind: "approval", requestId: "a1" },
    ],
  },
];

export function renderSdkVectorsFile(): string {
  const vectors = SDK_SCENARIOS.map((scenario) => {
    const result = runScenario(scenario);
    return {
      expect: {
        commands: result.commands,
        needsResync: result.state.needsResync,
        phase: result.state.phase,
        rows: result.state.rows,
        seq: result.state.cursor?.seq ?? null,
      },
      name: scenario.name,
      steps: scenario.steps,
    };
  });
  return `${JSON.stringify(
    {
      note: "三端按 steps 驱动自己的实现，再逐字段比对 expect（expect 由参考实现现场跑出，不是手写）。",
      vectors,
    },
    null,
    2,
  )}\n`;
}
