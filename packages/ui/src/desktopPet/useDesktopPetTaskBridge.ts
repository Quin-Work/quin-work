import { useEffect } from "react";
import type {
  ConversationSnapshot,
  SessionSummary,
} from "@quin/shared/quin-protocol-v4";
import {
  PET_TASK_ID_MAX_CHARS,
  PET_TASK_TITLE_MAX_CHARS,
  type PetInteraction,
  type PetTask,
} from "@quin/shared";
import { acquireWorkspaceConnection } from "@/v4/workspaceConnectionRegistry.js";
import { createCommandEnvelope } from "@/v4/commandFactory.js";
import {
  acquireSessionsIndex,
  releaseSessionsIndex,
  type SessionsIndexScope,
} from "@/v4/sessionsIndexRegistry.js";
import type { SessionLease } from "@/v4/sessionDataLayer.js";
import { useServices } from "@/hooks/useServices.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { logger } from "@/logger.js";

/** 最多同时订阅多少个阻塞交互会话的完整快照：只为拿到弹窗 payload，避免无界连接。 */
const MAX_ATTENTION_SUBSCRIPTIONS = 8;

/** 已完成任务最多只展示 1 条：sessions 已按 lastActivity 降序，取最新即可。 */
const MAX_VISIBLE_COMPLETED_TASKS = 1;

/** 已完成任务只在最近 10 分钟内才算新鲜，避免主窗口最小化时弹出历史任务。 */
const COMPLETED_FRESH_WINDOW_MS = 10 * 60 * 1000;

/** 任务快照上行节流窗口：会话索引高频变化时避免每帧都过 IPC。 */
const TASK_SNAPSHOT_THROTTLE_MS = 250;

/** sessions-index 只提供计数，气泡需要的具体交互内容从这里取。 */
type InteractionSummary = { permissionCount: number; userInputCount: number };

type SessionLike = Pick<SessionSummary, "sessionId" | "title" | "phase"> & {
  pendingInteractionSummary?: InteractionSummary;
  /** 会话最后活动时间：number 视为毫秒时间戳，string 按 Date.parse 解析。 */
  lastActivityAt?: number | string;
};

type SnapshotLike = Pick<ConversationSnapshot, "pendingInteractions">;

/** resolveInteraction 接受的答案形状（与 v4 协议保持一致）。 */
type InteractionAnswer = {
  optionId?: string;
  freeText?: string;
  action?: "accept" | "decline" | "cancel";
  content?: Record<string, unknown>;
};

/** 气泡回传的动作；Kind 决定气泡渲染的是权限卡还是问答卡。 */
interface ParsedTaskAction {
  requestId: string;
  threadId: string;
  interactionId: string;
  kind: "permission" | "userInput";
  answer: InteractionAnswer;
}

function attentionCountOf(session: SessionLike): number {
  const summary = session.pendingInteractionSummary;
  return summary ? summary.permissionCount + summary.userInputCount : 0;
}

function statusOf(session: SessionLike): PetTask["status"] {
  if (attentionCountOf(session) > 0) return "attention";
  if (session.phase === "error" || session.phase === "completedInterrupted") return "error";
  if (session.phase === "completedSuccess") return "completed";
  return "running";
}

/** 解析 lastActivityAt：number 直接使用，string 走 Date.parse；无效值返回 null。 */
function lastActivityMsOf(session: SessionLike): number | null {
  const value = session.lastActivityAt;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

/** completed 任务是否在展示窗口内；缺少/无效时间视为不新鲜。 */
function isFreshCompleted(session: SessionLike, now: number): boolean {
  const lastActivityMs = lastActivityMsOf(session);
  return lastActivityMs !== null && now - lastActivityMs <= COMPLETED_FRESH_WINDOW_MS;
}

function projectInteraction(snapshot: SnapshotLike | undefined): PetInteraction | null {
  const pending = snapshot?.pendingInteractions.find(
    (item) => item.payload.kind === "permission" || item.payload.kind === "userInput",
  );
  if (!pending) return null;
  if (pending.payload.kind === "permission") {
    return {
      kind: "permission",
      interactionId: pending.interactionId,
      summary: pending.payload.summary,
      freeText: pending.payload.freeText ?? false,
      options: [
        ...pending.payload.options.map((option) => ({
          optionId: option.optionId,
          label: option.label,
          variant:
            option.kind === "deny"
              ? ("deny" as const)
              : option.kind === "allowOnce" || option.kind === "allowAlways"
                ? ("allow" as const)
                : ("neutral" as const),
        })),
        // fullAccessOption 是协议里的独立授权入口（custom），旧快照缺省时不出现。
        ...(pending.payload.fullAccessOption
          ? [
              {
                optionId: pending.payload.fullAccessOption.optionId,
                label: pending.payload.fullAccessOption.label,
                variant: "neutral" as const,
              },
            ]
          : []),
      ],
    };
  }
  // find 的谓词不会收窄 payload 联合；workspaceHookReview 不属于桌宠可作答交互。
  if (pending.payload.kind !== "userInput") return null;
  return {
    kind: "userInput",
    interactionId: pending.interactionId,
    prompt: pending.payload.prompt,
    freeText: pending.payload.freeText,
    questions: (pending.payload.questions ?? []).map((question) => ({
      question: question.question,
      header: question.header,
      multiSelect: question.multiSelect ?? false,
      options: question.options.map((option) => ({
        value: option.value,
        label: option.label,
        ...(option.description !== undefined ? { description: option.description } : {}),
      })),
    })),
  };
}

/**
 * 把 sessions-index 摘要投影为桌宠任务。
 *
 * 排序即气泡展示顺序：需要用户处理的阻塞任务最前，其次失败、运行中，已完成的排最后。
 * 只有 attention 任务才带交互卡；快照缺失时仍保留任务，只是点击后无法直接作答。
 */
export function projectPetTasks(
  sessions: readonly SessionLike[],
  snapshots: ReadonlyMap<string, SnapshotLike>,
): PetTask[] {
  const rank: Record<PetTask["status"], number> = {
    attention: 0,
    error: 1,
    running: 2,
    completed: 3,
  };
  const now = Date.now();
  const projected = sessions
    // draft 是尚未提交的纯内存会话，不是用户眼中的任务；prewarming/running 仍算运行中。
    .filter((session) => session.phase !== "draft")
    .map((session) => {
      const status = statusOf(session);
      const task = {
        threadId: session.sessionId.slice(0, PET_TASK_ID_MAX_CHARS),
        title: (session.title || "未命名任务").slice(0, PET_TASK_TITLE_MAX_CHARS),
        status,
        ...(status === "attention"
          ? { attentionCount: Math.min(999, attentionCountOf(session)) }
          : {}),
        ...(status === "attention" ? { interaction: projectInteraction(snapshots.get(session.sessionId)) } : {}),
      } satisfies PetTask;
      return { session, task };
    });
  // 输入已按 lastActivity 降序：completed 只保留最近 10 分钟内的一条，其余状态全量保留。
  const visibleCompleted = projected
    .filter(({ session, task }) => task.status === "completed" && isFreshCompleted(session, now))
    .slice(0, MAX_VISIBLE_COMPLETED_TASKS);
  return [
    ...projected.filter(({ task }) => task.status !== "completed"),
    ...visibleCompleted,
  ]
    .map(({ task }) => task)
    .sort((left, right) => rank[left.status] - rank[right.status]);
}

/** 校验气泡回传的交互答案；未知字段直接丢弃，不让任意结构穿过 IPC。 */
function parseAnswer(value: unknown): InteractionAnswer | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const answer: InteractionAnswer = {};
  if (raw.optionId !== undefined) {
    if (typeof raw.optionId !== "string") return null;
    answer.optionId = raw.optionId;
  }
  if (raw.freeText !== undefined) {
    if (typeof raw.freeText !== "string") return null;
    answer.freeText = raw.freeText;
  }
  if (raw.action !== undefined) {
    if (raw.action !== "accept" && raw.action !== "decline" && raw.action !== "cancel") {
      return null;
    }
    answer.action = raw.action;
  }
  if (raw.content !== undefined) {
    if (!raw.content || typeof raw.content !== "object" || Array.isArray(raw.content)) {
      return null;
    }
    answer.content = raw.content as Record<string, unknown>;
  }
  return answer;
}

/** 校验桌宠气泡动作；非法动作直接忽略，不向 host 发送命令。 */
function parseTaskAction(action: unknown): ParsedTaskAction | null {
  if (!action || typeof action !== "object" || Array.isArray(action)) return null;
  const raw = action as Record<string, unknown>;
  if (typeof raw.requestId !== "string" || raw.requestId.length === 0) return null;
  if (typeof raw.threadId !== "string" || raw.threadId.length === 0) return null;
  if (typeof raw.interactionId !== "string" || raw.interactionId.length === 0) return null;
  if (raw.kind !== "permission" && raw.kind !== "userInput") return null;
  const answer = parseAnswer(raw.answer);
  if (!answer) return null;
  return {
    requestId: raw.requestId,
    threadId: raw.threadId,
    interactionId: raw.interactionId,
    kind: raw.kind,
    answer,
  };
}

/**
 * 主窗口 → 主进程任务桥。
 *
 * 只做两件事：把当前 workspace 的会话摘要投影成 PetTask 快照上报；接收气泡回传的
 * 交互动作并调用 v4 resolveInteraction。任务执行语义本身不在这里改变。
 */
export function useDesktopPetTaskBridge(options: {
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string | null;
  rpcReady: boolean;
  enabled: boolean;
}): void {
  const { quinAgentService } = useServices();
  const platform = usePlatform();

  // 气泡/菜单是独立窗口，无法直接读主窗口的 localStorage 主题；
  // 这里监听 <html> 的皮肤 class 变化，把完整皮肤名（而非二值深浅色）同步给主进程。
  useEffect(() => {
    const desktopPet = platform.desktopPet;
    if (!desktopPet?.syncTheme) return;
    const sync = () => {
      const classes = document.documentElement.classList;
      // 皮肤 class 优先；两者都缺失时回落到 .dark 判断，兼容旧主题实现。
      const theme = classes.contains("theme-zai-light")
        ? "zai-light"
        : classes.contains("theme-zai-dark")
          ? "zai-dark"
          : classes.contains("dark")
            ? "dark"
            : "light";
      desktopPet.syncTheme?.(theme);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [platform]);

  useEffect(() => {
    if (!options.enabled || !options.rpcReady) return;
    const desktopPet = platform.desktopPet;
    if (!desktopPet) return;

    const workspaceKey = options.workspaceIdentity ?? options.workspacePath;
    const indexScope: SessionsIndexScope = {
      workspaceKey,
      workspacePath: options.workspacePath,
      ...(options.workspaceIdentity ? { workspaceIdentity: options.workspaceIdentity } : {}),
      ...(options.remoteSessionId ? { endpointKey: options.remoteSessionId } : {}),
    };
    const index = acquireSessionsIndex(indexScope, quinAgentService);
    // 远程 workspace 的连接 scope 用 remoteSessionId；本地始终为 __base__。
    const lease = acquireWorkspaceConnection(
      {
        workspacePath: options.workspacePath,
        ...(options.workspaceIdentity ? { workspaceIdentity: options.workspaceIdentity } : {}),
        ...(options.remoteSessionId ? { remoteSessionId: options.remoteSessionId } : {}),
      },
      quinAgentService,
    );
    // acquire 只捕获候选远端 service；effect 已在 commit 阶段，可安全激活换代。
    lease.activateRemoteService();
    const acquired = new Map<string, SessionLease>();
    const unsubscribes = new Map<string, () => void>();
    const snapshots = new Map<string, SnapshotLike>();
    let disposed = false;

    // 250ms 节流：窗口内多次变化只保留最新快照，由首个计时器统一发送。
    const pendingRef = {
      tasks: [] as PetTask[],
      timer: null as ReturnType<typeof setTimeout> | null,
    };
    const publish = () => {
      if (disposed) return;
      pendingRef.tasks = projectPetTasks(index.getSessions(), snapshots);
      if (pendingRef.timer) return;
      pendingRef.timer = setTimeout(() => {
        pendingRef.timer = null;
        if (disposed) return;
        desktopPet.sendTaskSnapshot(pendingRef.tasks);
      }, TASK_SNAPSHOT_THROTTLE_MS);
    };

    /** 释放单个 attention 会话的完整快照订阅。 */
    const releaseSession = (sessionId: string) => {
      unsubscribes.get(sessionId)?.();
      unsubscribes.delete(sessionId);
      acquired.get(sessionId)?.release();
      acquired.delete(sessionId);
      snapshots.delete(sessionId);
    };

    const sync = () => {
      const sessions = index.getSessions();
      const attentionSessions = sessions
        .filter((session) => attentionCountOf(session) > 0)
        .slice(0, MAX_ATTENTION_SUBSCRIPTIONS);
      const attentionIds = new Set(attentionSessions.map((session) => session.sessionId));

      // 已不再阻塞的会话立即放弃快照订阅，避免残留旧交互卡。
      for (const sessionId of acquired.keys()) {
        if (!attentionIds.has(sessionId)) releaseSession(sessionId);
      }

      for (const session of attentionSessions) {
        if (acquired.has(session.sessionId)) continue;
        const sessionLease = lease.layer.acquire(session.sessionId);
        acquired.set(session.sessionId, sessionLease);
        const update = () => {
          const snapshot = sessionLease.store.getState().snapshot;
          if (snapshot) snapshots.set(session.sessionId, snapshot);
          else snapshots.delete(session.sessionId);
          publish();
        };
        unsubscribes.set(session.sessionId, sessionLease.store.subscribe(update));
        update();
      }
      publish();
    };

    const offIndex = index.subscribe(sync);
    sync();

    // 气泡动作经主进程转发回来；只在当前 workspace 的桥存活期间响应。
    const offAction = desktopPet.onTaskAction?.((action) => {
      const parsed = parseTaskAction(action);
      if (!parsed) return;
      void (async () => {
        try {
          const envelope = createCommandEnvelope({
            type: "resolveInteraction",
            sessionId: parsed.threadId,
            payload: { interactionId: parsed.interactionId, answer: parsed.answer },
          });
          const ack = await lease.transport.sendCommand(envelope);
          const success =
            ack.status === "accepted" || ack.status === "duplicate" || ack.status === "noop";
          desktopPet.sendTaskActionResult({
            requestId: parsed.requestId,
            status: success ? "success" : "failed",
            ...(success ? {} : { message: "操作未被接受" }),
          });
        } catch (error) {
          logger.warn("[desktop-pet] resolve interaction failed", { error });
          desktopPet.sendTaskActionResult({
            requestId: parsed.requestId,
            status: "failed",
            message: "处理失败，请打开主窗口重试",
          });
        }
      })();
    });

    return () => {
      disposed = true;
      // 先取消在途节流，避免清理后又被旧快照覆盖成本窗口的任务。
      if (pendingRef.timer) {
        clearTimeout(pendingRef.timer);
        pendingRef.timer = null;
      }
      offIndex();
      offAction?.();
      for (const sessionId of acquired.keys()) releaseSession(sessionId);
      releaseSessionsIndex(indexScope, index);
      lease.release();
      // 主进程按 sender 合并快照：显式空快照可清掉本窗口遗留的任务与动画。
      desktopPet.sendTaskSnapshot([]);
    };
  }, [
    options.enabled,
    options.remoteSessionId,
    options.rpcReady,
    options.workspaceIdentity,
    options.workspacePath,
    platform,
    quinAgentService,
  ]);
}
