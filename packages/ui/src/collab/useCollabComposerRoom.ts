import { useEffect, useMemo } from "react";
import type { UserInfo } from "@quin/shared";
import { isCollabEnabledForUser } from "@/collab/collabAccessGate.js";
import { useQuinStore } from "@/store/StoreProvider.js";
import type { CollabSocketFactory } from "@quin/collab";
import { resolveCollabRoomId } from "@/collab/resolveCollabRoomId.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useCollabSessionStore, type CollabTransport } from "@/collab/collabSessionStore.js";

/**
 * 把某个 UI 位置接进协作房间（PRD-Quin-Work.md FR-5.5 / FR-5.10 的接线）。
 *
 * 挂载即进入房间、卸载即离开：协作是"人在这个界面上"的属性，不是一个需要用户显式开关的模式。
 * 端点的可用性由平台决定（`IPlatformService.resolveCollabEndpoint`）：
 * 本地桌面暂时没有端点时进入 `unavailable`，界面明确显示"协作未启用"，而不是假装在连。
 *
 * 房间 id 由 `buildCollabRoomId` 构造（workspace 段会被转义，理由见 `protocol.ts`）：
 * - workspace 用**身份**而不是路径（`AGENTS.md` 的 workspace identity 约定：路径用于文件操作，
 *   身份用于隔离；同一目录通过不同路径挂载时不该被当成两个房间）；
 * - `resourceId` 对草稿用 `draft`、对有会话用 sessionId —— 草稿与会话是两段不同内容，
 *   合成一个房间会让"新任务的输入框"与"已有会话的输入框"互相串内容。
 */
export function useCollabComposerRoom(input: {
  /** 工作区身份（优先）或路径；缺失时不进房间。 */
  workspaceIdentity?: string | null;
  workspacePath?: string | null;
  /** 会话 id；草稿态为 null。 */
  sessionId?: string | null;
}): void {
  const platform = usePlatform();
  // 协作准入（用户裁决）：登录了账号才进房间；未登录 = 本地模式，连 socket 都不建。
  const collabEnabled = isCollabEnabledForUser(useQuinStore((state) => state.user));
  // 宿主二选一：能开进程内 socket 的（桌面）优先，否则用 URL（Web）。
  //
  // **必须 memo**：这个对象是下面那个 effect 的依赖，而它每次 render 都是新身份 ——
  // 那会让 effect 每渲染一次就重跑一遍 `open()`（teardown + 新 Y.Doc + set 状态），
  // 状态变化又触发渲染，形成无限循环。2026-09-22 实机事故的根因就是这一处：
  // composer 整块进入 "Maximum update depth exceeded"，而错误卡片点名的是当时
  // 恰好最深的那个 Radix 子组件（受害者每次不同）。
  const transport: CollabTransport | null = useMemo(() => {
    const createSocket = platform.createCollabSocket;
    if (createSocket) {
      const socketFactory: CollabSocketFactory = (_url, handlers) => createSocket(handlers);
      return { socketFactory };
    }
    const endpoint = platform.resolveCollabEndpoint?.() ?? null;
    return endpoint ? { endpoint } : null;
  }, [platform]);
  const workspace = input.workspaceIdentity?.trim() || input.workspacePath?.trim() || "";
  const resourceId = input.sessionId?.trim() || "draft";
  // 房间 id 只经唯一入口构造：转义、自证与"失败即降级"都在那里（见 resolveCollabRoomId.ts）。
  const roomId = resolveCollabRoomId({ kind: "composer", resourceId, workspace });

  useEffect(() => {
    // 未登录：不加入，且把已打开的房间关掉（登出发生在会话进行中时也要退干净）。
    if (!collabEnabled) {
      useCollabSessionStore.getState().close();
      return;
    }
    if (!roomId) return;
    useCollabSessionStore.getState().open({
      roomId,
      transport,
      self: { id: platform.getDeviceId() },
    });
    return () => {
      // 卸载即离开房间：把 socket 与 Y.Doc 一起释放，避免切换界面后还在后台维持连接。
      useCollabSessionStore.getState().close();
    };
  }, [collabEnabled, platform, roomId, transport]);
}
