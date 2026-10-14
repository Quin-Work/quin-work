import { create } from "zustand";
import { CollabClient, type CollabClientStatus } from "@quin/collab/client";
import type { CollabSocketFactory } from "@quin/collab/client";
import { CollabRoom, type CollabPeerState } from "@quin/collab/room";
import { logger } from "@/logger.js";

/**
 * 协作会话（PRD-Quin-Work.md FR-5.5 / FR-5.10 的产品侧入口）。
 *
 * 这是 UI 与 `@quin/collab` 的唯一交汇点，职责刻意收得很窄：
 * - **持有**一份 `CollabRoom`（Y.Doc + awareness）与一个 `CollabClient`；
 * - 把客户端状态与在线者投影成 React 可订阅的状态（Zustand）；
 * - 生命周期跟着"进入/离开工作区/会话"走，离开即断开。
 *
 * 三条不变量（与 `AGENTS.md` 现有约束一致）：
 * - **Y.Doc 不进 store**：store 里只有"状态投影"（status / participants / roomId），
 *   文档本体留着给编辑器绑定用——把 Y.Doc 塞进 React 状态就是"把 UI 局部状态当服务端事实"；
 * - **端点缺失就说不可用**：宿主没给端点（例如本地桌面还没起服务端）时不重试、不转圈，
 *   直接进入 `unavailable`；
 * - **单例**：同一时刻只维持一份会话（多人协同是"同一个房间"，不是多个房间并行）。
 */

export type CollabSessionStatus = CollabClientStatus | "unavailable";

/**
 * 传输方式二选一：
 * - `endpoint`：有 URL 的宿主（Web 端连服务端 `/ws/collab`）；
 * - `socketFactory`：没有 URL 的宿主（桌面端由主进程当房间服务，帧走 IPC）。
 * 两者都不给就是"这个宿主现在不能协作"，界面据此显示"协作未启用"。
 */
export type CollabTransport = { endpoint: string } | { socketFactory: CollabSocketFactory };

export interface CollabParticipant {
  clientId: number;
  isSelf: boolean;
  name?: string;
  userId: string;
  viewing?: string;
}

export interface CollabSessionState {
  /** 供编辑器绑定用的房间；未开启时为 null。 */
  room: CollabRoom | null;
  roomId: string | null;
  status: CollabSessionStatus;
  participants: CollabParticipant[];
  /** 最近一次失败原因（端点不可用除外）。 */
  lastError: string | null;
  close: () => void;
  /**
   * 进入协作房间。`endpoint` 为 null 时进入 `unavailable`（不建立任何连接）。
   * 重复调用同一房号是幂等的（不会重建 socket）。
   */
  open: (input: {
    transport: CollabTransport | null;
    roomId: string;
    self: { id: string; name?: string };
    socketFactory?: CollabSocketFactory;
    clientId?: number;
  }) => void;
}

const transportKeyByRoomId = new Map<string, string>();
let activeClient: CollabClient | null = null;
let unsubscribeStatus: (() => void) | null = null;
let unsubscribePeers: (() => void) | null = null;

function toParticipants(room: CollabRoom, selfClientId: number): CollabParticipant[] {
  return room.peers().map((peer: CollabPeerState) => ({
    clientId: peer.clientId,
    isSelf: peer.clientId === selfClientId,
    ...(peer.name ? { name: peer.name } : {}),
    userId: peer.userId,
    ...(peer.viewing ? { viewing: peer.viewing } : {}),
  }));
}

/** 传输的结构标识：调用方即使传了新的对象字面量，只要语义相同就不该重建房间。 */
function transportKey(transport: CollabTransport | null): string {
  if (!transport) return "none";
  return "endpoint" in transport ? `endpoint:${transport.endpoint}` : "socketFactory";
}

function teardown(): void {
  unsubscribeStatus?.();
  unsubscribeStatus = null;
  unsubscribePeers?.();
  unsubscribePeers = null;
  activeClient?.close();
  activeClient = null;
}

export const useCollabSessionStore = create<CollabSessionState>()((set, get) => ({
  lastError: null,
  participants: [],
  room: null,
  roomId: null,
  status: "idle",

  close: () => {
    teardown();
    const room = get().room;
    room?.destroy();
    set({ lastError: null, participants: [], room: null, roomId: null, status: "closed" });
  },

  open: ({ clientId, roomId, self, transport }) => {
    // 已经在这个房间且传输方式没变：不重建连接（重建会丢掉正在编辑的文档与在线状态）。
    // **传输也纳入判据是必需的**：只比房号的话，调用方每渲染一次传一个新的 transport 对象
    // 就会反复 teardown/建房间——2026-09-22 composer 无限渲染就是这个形态。
    if (
      get().roomId === roomId &&
      get().room !== null &&
      transportKeyByRoomId.get(roomId) === transportKey(transport)
    ) {
      return;
    }

    teardown();
    get().room?.destroy();
    transportKeyByRoomId.set(roomId, transportKey(transport));

    if (!transport) {
      set({
        lastError: null,
        participants: [],
        room: null,
        roomId,
        status: "unavailable",
      });
      return;
    }

    const room = new CollabRoom({
      roomId,
      user: self,
      ...(clientId !== undefined ? { clientId } : {}),
    });
    const client = new CollabClient({
      room,
      ...("socketFactory" in transport ? { socketFactory: transport.socketFactory } : {}),
      url: "endpoint" in transport ? transport.endpoint : "",
      logger: {
        info: (...args) => logger.info("[collab]", ...args),
        warn: (...args) => logger.warn("[collab]", ...args),
      },
    });
    activeClient = client;
    unsubscribeStatus = client.onStatusChange((status) => {
      set({ status });
    });
    unsubscribePeers = room.onPeersChange((peers) => {
      set({
        participants: peers.map((peer) => ({
          ...peer,
          isSelf: peer.clientId === room.doc.clientID,
        })),
      });
    });
    set({
      lastError: null,
      participants: toParticipants(room, room.doc.clientID),
      room,
      roomId,
      status: "connecting",
    });
    client.start();
  },
}));

/**
 * 测试/登出用：清掉模块级单例，避免跨用例串状态。
 *
 * 必须连房间一起销毁：`CollabRoom` 内部的 awareness 会起定时器，只断开 socket 不销毁房间，
 * 测试进程会一直活着（表现为整份测试文件超时）。
 */
export function resetCollabSessionForTests(): void {
  teardown();
  useCollabSessionStore.getState().room?.destroy();
  useCollabSessionStore.setState({
    lastError: null,
    participants: [],
    room: null,
    roomId: null,
    status: "idle",
  });
}
