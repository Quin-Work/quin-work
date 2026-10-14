import { buildCollabRoomId, type CollabRoomKind } from "@luan/collab/protocol";
import { logger } from "@/logger.js";

/**
 * 协同房间 id 的**唯一构造入口**（PRD-Luan-Work.md FR-5）。
 *
 * 为什么要单独一个函数，而不是各调用点自己 `buildCollabRoomId`：
 *
 * 1. **转义与自证只有一份**：workspace 可能是 Windows 盘符路径（`D:\projects\Luan`）、
 *    带空格的路径或 `ssh://box` 这类身份串，直接拼进 id 会让分隔符错位（见 `protocol.ts`）。
 * 2. **失败必须降级而不是抛错**：房间 id 构造失败只该让"协作不可用"（入口不渲染），
 *    绝不该把用户所在的那块界面交给错误边界。2026-09-22 的事故正是这条缺失：
 *    一处拼接失败 → 校验抛错发生在渲染/副作用里 → 整个聊天区变成错误卡片。
 * 3. **日志只在这里写一次**：调用点不必各自 try/catch，也不会各写一份措辞不同的告警。
 *
 * 门禁 `scripts/check-collab-room-ids.mjs` 会拒绝绕过本函数的房间 id 拼接。
 */
export function resolveCollabRoomId(input: {
  kind: CollabRoomKind;
  resourceId: string;
  workspace: string | null | undefined;
}): string | null {
  const workspace = input.workspace?.trim() ?? "";
  const resourceId = input.resourceId.trim();
  if (workspace.length === 0 || resourceId.length === 0) {
    return null;
  }
  try {
    return buildCollabRoomId({ kind: input.kind, resourceId, workspace });
  } catch (error) {
    logger.warn("[collab] 房间 id 构造失败，本次按「协作不可用」处理", {
      error: error instanceof Error ? error.message : String(error),
      kind: input.kind,
      resourceId,
      workspace,
    });
    return null;
  }
}
