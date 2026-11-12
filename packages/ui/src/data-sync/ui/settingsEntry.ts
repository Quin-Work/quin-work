import { useCallback, useRef, type ReactNode } from "react";
import type { RemoteTarget } from "@quin/shared";
import type { DataSyncWorkspaceMapping } from "@/data-sync/contract.js";
import { isDataSyncEntryRemoteTarget } from "@/data-sync/domain/entry.js";
import {
  useDataSyncDeviceOnline,
  useDataSyncEntry,
  type DataSyncEntryCategory,
} from "@/data-sync/ui/DataSyncEntry.js";

/**
 * 技能、MCP、插件设置页的「远端上下文」：当前目标是已连接的 SSH / WSL / Docker 远程 workspace 时，
 * 显示「当前远端工作区」提示。同步按钮的显示条件见 `useSettingsDataSyncEntry`。
 */
export function shouldShowRemoteSyncActions(params: {
  remoteSessionId?: string | null;
  remoteTarget?: RemoteTarget | null;
  isWebRemoteControl?: boolean;
}): boolean {
  if (params.isWebRemoteControl) return false;
  return Boolean(
    params.remoteSessionId?.trim() && isDataSyncEntryRemoteTarget(params.remoteTarget),
  );
}

/** 「当前远端工作区：{target}」中的目标描述。 */
export function formatRemoteSyncTargetLabel(
  remoteTarget: RemoteTarget,
  workspacePath: string,
): string {
  const target =
    remoteTarget.kind === "ssh"
      ? `${remoteTarget.username}@${remoteTarget.host}${remoteTarget.port ? `:${remoteTarget.port}` : ""}`
      : remoteTarget.kind === "wsl"
        ? ["WSL", remoteTarget.distro, remoteTarget.user?.trim()].filter(Boolean).join(" · ")
        : remoteTarget.kind === "docker"
          ? `Docker · ${remoteTarget.container}`
          : remoteTarget.kind;
  return workspacePath ? `${target} · ${workspacePath}` : target;
}

/**
 * 技能、MCP、插件设置页的同步按钮：打开数据同步弹窗并定位到该页分类。
 * 显示条件：Scope 菜单选中的是某台在线远端设备的「用户」（调用方此时传入它的 sourceServerId）。
 * `workspace` 可选：设置页按当前 Scope 项目做本地↔远端路径映射（MCP 才会推送项目级配置）。
 * `onPushFinished` 用于刷新本页列表（分类的 afterPush 只刷新该设备上已打开项目的运行态）。
 */
export function useSettingsDataSyncEntry(params: {
  category: DataSyncEntryCategory;
  sourceServerId: string | null | undefined;
  workspace?: DataSyncWorkspaceMapping;
  onPushFinished?(): void | Promise<void>;
}): { visible: boolean; disabled: boolean; open(): void; dialog: ReactNode } {
  const entry = useDataSyncEntry({ onPushFinished: params.onPushFinished });
  const sourceServerId = entry.available ? (params.sourceServerId ?? null) : null;
  const online = useDataSyncDeviceOnline(sourceServerId);
  const { category } = params;
  const { open: openEntry } = entry;
  // 映射按 Scope 每次渲染都可能变，不能进 open 的依赖，否则菜单回调每帧换引用。
  const workspaceRef = useRef(params.workspace);
  workspaceRef.current = params.workspace;
  const open = useCallback(() => {
    const workspace = workspaceRef.current;
    if (sourceServerId) {
      openEntry({
        sourceServerId,
        category,
        ...(workspace ? { workspace } : {}),
      });
    }
  }, [category, openEntry, sourceServerId]);
  return { visible: Boolean(sourceServerId), disabled: !online, open, dialog: entry.dialog };
}
