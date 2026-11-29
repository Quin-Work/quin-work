import { useState } from "react";
import type { WorkspaceServicesResolution } from "@/hooks/useWorkspaceServices.js";

/**
 * 断连期间保留最后一次 ready 的 workspace 解析结果，让已挂载的会话继续渲染。
 *
 * 修复原因：远端设备断连后 session 会从 store 注销，resolver 立刻变成 remote-waiting。
 * 若此时直接卸掉 provider，用户正在看的对话会整块变空白，既看不到最后的内容，也没有
 * 「设备未连接」的位置可提示。这里只保留服务引用、不复制快照：数据层与时间线仍是
 * 原来那个 owner，恢复连接后服务换代再统一切换。
 *
 * retain=false（未声明会话身份的侧面板）不保留，避免其 debounce 查询在断线后继续调用旧服务。
 *
 * 返回值语义：ready 时返回实时解析结果；断连但同 key 有保留时返回保留结果；
 * 否则返回 null（由调用方决定画占位还是卸载）。
 */
export function useRetainedReadyResolution(
  workspaceKey: string,
  resolution: WorkspaceServicesResolution,
  retain: boolean,
): WorkspaceServicesResolution | null {
  const [retained, setRetained] = useState<{
    key: string;
    resolution: WorkspaceServicesResolution;
  } | null>(null);
  if (
    retain &&
    resolution.rpcReady &&
    (retained?.key !== workspaceKey ||
      retained.resolution.services !== resolution.services ||
      retained.resolution.remoteSessionId !== resolution.remoteSessionId)
  ) {
    setRetained({ key: workspaceKey, resolution });
  } else if (retained && (!retain || (!resolution.rpcReady && retained.key !== workspaceKey))) {
    setRetained(null);
  }
  return resolution.rpcReady
    ? resolution
    : retain && retained?.key === workspaceKey
      ? retained.resolution
      : null;
}
