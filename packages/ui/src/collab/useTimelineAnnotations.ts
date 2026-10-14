import { useEffect, useMemo, useState } from "react";

import {
  CollabClient,
  type CollabClientStatus,
  type CollabSocketFactory,
} from "@quin/collab/client";
import { resolveCollabRoomId } from "@/collab/resolveCollabRoomId.js";
import { CollabRoom } from "@quin/collab/room";

import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useOptionalQuinStore } from "@/store/StoreProvider.js";
import { isCollabEnabledForUser } from "@/collab/collabAccessGate.js";
import { logger } from "@/logger.js";
import {
  createTimelineAnnotationsSync,
  type TimelineAnnotationsSync,
} from "@/collab/timelineAnnotations.js";
import type { TimelineAnnotation } from "@quin/shared";

/**
 * 时间线批注的房间与订阅（PRD-Quin-Work.md FR-5.11）。
 *
 * 这里**没有复用** composer 那个会话 store：它是"一个窗口一个房间"的形状（`room` 单例），
 * 而批注要的是"同一窗口里另开一个 `timeline` 房间"。硬塞进去会把已验证的 store 改成多房间，
 * 风险与收益不成比例；所以这里按 sessionId 自己维护一份**带引用计数的单例**：
 * 多个消息行同时用（每行都要显示角标），但整段会话只开**一条**连接。
 *
 * 没有协作传输时（Web 未配 endpoint / 桌面没给 socket 工厂）**如实返回 unavailable**，
 * 界面据此隐藏入口——不做"本地假同步"那种骗人的兜底。
 */

interface TimelineRoomEntry {
  client: CollabClient;
  room: CollabRoom;
  sync: TimelineAnnotationsSync;
  refs: number;
  status: CollabClientStatus | "unavailable";
  listeners: Set<() => void>;
}

const entries = new Map<string, TimelineRoomEntry>();

/** 测试/登出用：清掉全部房间单例（必须连房间一起销毁，否则 awareness 的定时器会让进程不退出）。 */
export function resetTimelineAnnotationRoomsForTests(): void {
  for (const [, entry] of entries) {
    entry.sync.destroy();
    entry.client.close();
    entry.room.destroy();
  }
  entries.clear();
}

function resolveTransport(
  platform: NonNullable<ReturnType<typeof useOptionalPlatform>>,
): { socketFactory: CollabSocketFactory } | { endpoint: string } | null {
  const createSocket = platform.createCollabSocket;
  if (createSocket) {
    return { socketFactory: (_url, handlers) => createSocket(handlers) };
  }
  const endpoint = platform?.resolveCollabEndpoint?.() ?? null;
  return endpoint ? { endpoint } : null;
}

export interface TimelineAnnotationParticipant {
  clientId: number;
  isSelf: boolean;
  name: string;
}

export interface TimelineAnnotationsState {
  annotations: TimelineAnnotation[];
  /** 自己的协作身份（角标判断"这条是派给我的"要用）。 */
  selfId: string;
  /** 同一时间线房间里的其他人（含自己），指派时从这里选。 */
  participants: TimelineAnnotationParticipant[];
  /** `unavailable` = 这个环境没有协作传输，界面应当隐藏入口。 */
  status: CollabClientStatus | "unavailable";
  add(targetId: string, text: string): void;
  assign(targetId: string, assignee: { id: string; name: string }): void;
  mark(targetId: string, label: string): void;
  remove(id: string): void;
  setResolved(id: string, resolved: boolean): void;
  unassign(targetId: string): void;
  unmark(targetId: string): void;
}

export function useTimelineAnnotations(input: {
  self: { id: string; name?: string };
  sessionId?: string | null;
  workspaceIdentity?: string;
  workspacePath?: string;
}): TimelineAnnotationsState {
  // 协作需要平台提供的传输端点；宿主没有平台上下文（测试、内嵌视图）时按「不可用」降级，
  // 而不是抛错——时间线仍能用，只是没有协作。
  const platform = useOptionalPlatform();
  // 协作准入（用户裁决，同 composer 房间）：登录了账号才进房间；未登录 = 本地模式。
  // 没有 StoreProvider 的宿主（上游对话行测试、内嵌视图）里协作直接按未开启处理：
  // 账号态读不到不等于「已登录」，fail-closed 才能保证不误进房间。
  const optionalStore = useOptionalQuinStore();
  const accountSignedIn = isCollabEnabledForUser(
    optionalStore ? optionalStore.getState().user : null,
  );
  const workspace = input.workspaceIdentity?.trim() || input.workspacePath?.trim() || "";
  const sessionId = input.sessionId?.trim() ?? "";
  // 房间 id 只经唯一入口构造：失败即降级为"没有协作"，绝不把时间线交给错误边界。
  const roomId = useMemo(
    () =>
      accountSignedIn
        ? resolveCollabRoomId({ kind: "timeline", resourceId: sessionId, workspace })
        : null,
    [accountSignedIn, sessionId, workspace],
  );

  const [annotations, setAnnotations] = useState<TimelineAnnotation[]>([]);
  const [participants, setParticipants] = useState<TimelineAnnotationParticipant[]>([]);
  const [status, setStatus] = useState<CollabClientStatus | "unavailable">("unavailable");
  const [tick, setTick] = useState(0);
  const selfName = input.self.name ?? input.self.id;
  const selfId = input.self.id;

  useEffect(() => {
    if (!roomId) {
      setAnnotations([]);
      setStatus("unavailable");
      return;
    }
    const existing = entries.get(roomId);
    if (existing) {
      existing.refs += 1;
      setAnnotations(existing.sync ? existing.sync.list() : []);
      setStatus(existing.status);
      return () => release(roomId);
    }

    const transport = platform ? resolveTransport(platform) : null;
    if (!transport) {
      // 环境给不出协作传输：如实标 unavailable，不假装同步。
      entries.set(roomId, {
        client: null as unknown as CollabClient,
        listeners: new Set(),
        refs: 1,
        room: null as unknown as CollabRoom,
        status: "unavailable",
        sync: null as unknown as TimelineAnnotationsSync,
      });
      setStatus("unavailable");
      return () => release(roomId);
    }

    const room = new CollabRoom({ roomId, user: { id: selfId, name: selfName } });
    const client = new CollabClient({
      room,
      ...("socketFactory" in transport ? { socketFactory: transport.socketFactory } : {}),
      url: "endpoint" in transport ? transport.endpoint : "",
      logger: {
        info: (...args) => logger.info("[collab:timeline]", ...args),
        warn: (...args) => logger.warn("[collab:timeline]", ...args),
      },
    });
    const entry: TimelineRoomEntry = {
      client,
      listeners: new Set(),
      refs: 1,
      room,
      status: "connecting",
      sync: createTimelineAnnotationsSync({
        doc: room.doc,
        onChange: (next) => {
          setAnnotations(next);
        },
      }),
    };
    entries.set(roomId, entry);
    client.onStatusChange((next) => {
      entry.status = next;
      setStatus(next);
      for (const listener of entry.listeners) listener();
    });
    room.onPeersChange((peers) => {
      setParticipants(
        peers.map((peer) => ({
          clientId: peer.clientId,
          isSelf: peer.clientId === room.doc.clientID,
          name: peer.name ?? String(peer.clientId),
        })),
      );
    });
    client.start();

    return () => release(roomId);
    // platform 与 self 的身份在同一会话里是稳定的；roomId 变了才需要重开。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, roomId, selfId, selfName]);

  const sync = roomId ? (entries.get(roomId)?.sync ?? null) : null;
  const actions = useMemo(
    () => ({
      assign(targetId: string, assignee: { id: string; name: string }) {
        if (!roomId || !sync || targetId.length === 0) return;
        sync.assign({
          assigneeId: assignee.id,
          authorId: selfId,
          authorName: selfName,
          createdAtMs: Date.now(),
          targetId,
        });
      },
      add(targetId: string, text: string) {
        if (!roomId || !sync || targetId.length === 0) return;
        sync.add({
          authorId: selfId,
          authorName: selfName,
          createdAtMs: Date.now(),
          id: `${selfId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          targetId,
          text,
        });
      },
      mark(targetId: string, label: string) {
        if (!roomId || !sync || targetId.length === 0) return;
        sync.mark({
          authorId: selfId,
          authorName: selfName,
          createdAtMs: Date.now(),
          label,
          targetId,
        });
      },
      remove(id: string) {
        sync?.remove(id);
      },
      unassign(targetId: string) {
        sync?.unassign(targetId);
      },
      unmark(targetId: string) {
        sync?.unmark(targetId);
      },
      setResolved(id: string, resolved: boolean) {
        sync?.setResolved(id, resolved);
      },
    }),
    // sync 是模块级单例上的对象；roomId 变化时它也随之变化。
    [roomId, selfId, selfName, sync, tick],
  );

  // 房间被别人（另一个组件）先建好时，状态要跟上；用一个 tick 触发重算。
  useEffect(() => {
    const entry = roomId ? entries.get(roomId) : undefined;
    if (!entry) return;
    setAnnotations(entry.sync ? entry.sync.list() : []);
    setStatus(entry.status);
    setTick((value) => value + 1);
  }, [roomId]);

  return { annotations, ...actions, participants, selfId, status };
}

function release(roomId: string): void {
  const entry = entries.get(roomId);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs > 0) return;
  entries.delete(roomId);
  // unavailable 的占位条目没有真房间，只删表。
  if (!entry.room) return;
  entry.sync.destroy();
  entry.client.close();
  entry.room.destroy();
}
