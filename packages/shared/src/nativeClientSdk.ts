import { isWindowHostControllerFrameGap } from "./luan-protocol-v4/controller.js";
import type { ConversationDelta } from "./luan-protocol-v4/delta.js";

/**
 * 原生客户端 SDK 的**参考实现**（PRD-Luan-Work.md FR-8.24）。
 *
 * 三端（iOS / Android / HarmonyOS）要共用同一套会话客户端语义：订阅、snapshot/delta 恢复、
 * 重连、命令提交、审批回传。三个工程各自"照着感觉实现一遍"必然会分叉——
 * 分叉的表现是"某一端断网重连后偶尔少一行"这类没人能复现的问题（R27 把三端漂移列为高风险）。
 *
 * 所以这里把**状态机写成可以被测的参考实现**，并生成跨语言一致性向量（`native/sdk/vectors.json`）：
 * 三端照着端口，用同一批向量验收。语义对齐既有链路（`web-remote-replayable`）：
 * 游标用 `{subscriptionId, logEpoch, seq}`，断档判据直接用协议层已有的
 * {@link isWindowHostControllerFrameGap}——**不另发明一套**。
 *
 * 三条刻意的边界：
 * - **只做可验证的骨架**：行只保留 `rowId` 与流式文本（`row.delta` 的目标），其余字段按透传保存；
 *   字段级的形状由协议 codegen（FR-8.20）保证，两者不重复。
 * - **断档即重同步，不做"尽力拼接"**：漏一帧就请求快照。拼接漏帧的流是"看起来对、内容缺一块"，
 *   比重来一次糟糕得多。
 * - **命令与审批都要幂等**：重连后重发同一条命令/审批不得产生第二次副作用——
 *   所以两者都带客户端生成的 id，重复的 id 直接复用同一个挂起项。
 */

export type ReplayableLinkPhase = "idle" | "live" | "resyncing" | "closed";

export interface ReplayableCursor {
  readonly logEpoch: string;
  readonly seq: number;
  readonly subscriptionId: string;
}

/** 帧信封（与协议层的 `fromSeq`/`toSeq` 同义，只带 SDK 需要的那几项）。 */
export interface ReplayableFrame {
  readonly deltas: readonly ConversationDelta[];
  readonly fromSeq: number;
  readonly logEpoch: string;
  readonly subscriptionId: string;
  readonly toSeq: number;
}

export interface SdkRow {
  readonly rowId: number;
  /** 流式文本（`row.delta` 只往里追加）。 */
  readonly text: string;
}

export interface PendingCommand {
  readonly commandId: string;
  readonly body: unknown;
  /** 重复提交时被复用的次数（>0 说明幂等生效了）。 */
  readonly deduplicated: number;
}

export interface PendingApproval {
  readonly decision: string;
  readonly requestId: string;
}

export interface ReplayableSessionSnapshotState {
  readonly cursor: ReplayableCursor | null;
  readonly needsResync: boolean;
  readonly phase: ReplayableLinkPhase;
  readonly rows: readonly SdkRow[];
}

/**
 * 参考状态机。
 *
 * 顺序上的三条不变量（都能被向量钉住）：
 * 1. **快照是唯一的重置点**：`applySnapshot` 之后游标必须是快照自己的 `seq`，
 *    并且**丢掉**所有早于它的 delta（重连后重放旧帧很常见，不丢就会重复追加文本）；
 * 2. **断档只降级不静默**：`isWindowHostControllerFrameGap` 判为断档时进入 `resyncing`，
 *    并把 `needsResync` 置起——界面据此显示"正在恢复"，而不是拿半截流继续画；
 * 3. **命令与审批按 id 幂等**：同 id 重发只是复用挂起项并 +1 去重计数，不会出现两条。
 */
export function createReplayableSession() {
  let phase: ReplayableLinkPhase = "idle";
  let cursor: ReplayableCursor | null = null;
  let needsResync = false;
  const rows = new Map<number, SdkRow>();
  const pendingCommands = new Map<string, PendingCommand>();
  const pendingApprovals = new Map<string, PendingApproval>();

  const requireMatch = (frame: ReplayableFrame): boolean => {
    if (cursor === null) return false;
    return !isWindowHostControllerFrameGap(cursor, {
      fromSeq: frame.fromSeq,
      logEpoch: frame.logEpoch,
      subscriptionId: frame.subscriptionId,
    });
  };

  const applyDelta = (delta: ConversationDelta): void => {
    switch (delta.op) {
      case "row.appended":
      case "row.upserted": {
        const row = delta.row as { rowId: number; text?: string } | undefined;
        if (row === undefined || typeof row.rowId !== "number") return;
        rows.set(row.rowId, { rowId: row.rowId, text: row.text ?? "" });
        return;
      }
      case "row.removed": {
        // 删除"该行及之后所有"（edit/retry 分支）：先收集再删，避免边遍历边改集合。
        const doomed: number[] = [];
        for (const rowId of rows.keys()) {
          if (rowId >= delta.fromRowId) doomed.push(rowId);
        }
        for (const rowId of doomed) rows.delete(rowId);
        return;
      }
      case "row.delta": {
        const existing = rows.get(delta.rowId);
        if (existing === undefined) {
          // 流式追加落在未知行上：这是断档的典型征兆，交给调用方重同步（不猜一行出来）。
          needsResync = true;
          return;
        }
        rows.set(delta.rowId, { rowId: delta.rowId, text: existing.text + delta.append });
        return;
      }
      case "state.updated":
        return;
    }
  };

  return {
    /** 收到快照：重置行集与游标，并退出"待重同步"。 */
    applySnapshot(input: {
      readonly logEpoch: string;
      readonly rows?: readonly SdkRow[] | undefined;
      readonly seq: number;
      readonly subscriptionId: string;
    }) {
      cursor = { logEpoch: input.logEpoch, seq: input.seq, subscriptionId: input.subscriptionId };
      needsResync = false;
      phase = "live";
      rows.clear();
      for (const row of input.rows ?? []) rows.set(row.rowId, { ...row });
    },

    /** 收到实时帧：断档则进入 `resyncing`（不应用），否则按序应用并推进游标。 */
    applyFrame(frame: ReplayableFrame): { readonly applied: boolean; readonly gap: boolean } {
      if (cursor === null) {
        // 还没有快照：任何实时帧都不能应用（否则就是在猜初始状态）。
        needsResync = true;
        return { applied: false, gap: true };
      }
      if (!requireMatch(frame)) {
        needsResync = true;
        phase = "resyncing";
        return { applied: false, gap: true };
      }
      for (const delta of frame.deltas) applyDelta(delta);
      cursor = { ...cursor, seq: frame.toSeq };
      phase = "live";
      return { applied: true, gap: false };
    },

    /** 断线：进入 `resyncing`，游标保留（重连后要拿它判断断档）。 */
    markDisconnected() {
      phase = "resyncing";
      needsResync = true;
    },

    submitCommand(input: { readonly body: unknown; readonly commandId: string }): PendingCommand {
      const existing = pendingCommands.get(input.commandId);
      if (existing !== undefined) {
        const next: PendingCommand = { ...existing, deduplicated: existing.deduplicated + 1 };
        pendingCommands.set(input.commandId, next);
        return next;
      }
      const created: PendingCommand = {
        body: input.body,
        commandId: input.commandId,
        deduplicated: 0,
      };
      pendingCommands.set(input.commandId, created);
      return created;
    },

    /** 命令回执：按 id 结算；未知 id（重复回执）当作已处理。 */
    settleCommand(commandId: string): boolean {
      return pendingCommands.delete(commandId);
    },

    respondApproval(input: {
      readonly decision: string;
      readonly requestId: string;
    }): PendingApproval {
      const existing = pendingApprovals.get(input.requestId);
      if (existing !== undefined) return existing;
      const created: PendingApproval = { decision: input.decision, requestId: input.requestId };
      pendingApprovals.set(input.requestId, created);
      return created;
    },

    settleApproval(requestId: string): boolean {
      return pendingApprovals.delete(requestId);
    },

    close() {
      phase = "closed";
    },

    getState(): ReplayableSessionSnapshotState {
      return {
        cursor,
        needsResync,
        phase,
        rows: [...rows.values()].sort((left, right) => left.rowId - right.rowId),
      };
    },

    getPendingCommand(commandId: string): PendingCommand | undefined {
      return pendingCommands.get(commandId);
    },

    getPendingApproval(requestId: string): PendingApproval | undefined {
      return pendingApprovals.get(requestId);
    },
  };
}

export type ReplayableSession = ReturnType<typeof createReplayableSession>;
