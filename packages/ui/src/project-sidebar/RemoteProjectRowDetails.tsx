import { useCallback, useMemo, type RefObject } from "react";
import type { RemoteConnectionStatus } from "@/lib/remoteConnectionPresentation.js";
import { resolveRemoteConnectionPresentation } from "@/lib/remoteConnectionPresentation.js";
import {
  buildRemoteHostWorkspaceIdentity,
  type RemoteProjectHost,
  type VirtualProject,
} from "@/project-sidebar/contract.js";
import { RemoteProjectDetailsPopover } from "@/WorkspaceSidebar/RemoteProjectDetailsPopover.js";
import type { WorkspaceTabState } from "@/store/tabStore.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";

/**
 * Host 投影到连接状态：Root 在途重连优先（那时 Host 里还是上一次的终态），
 * 其次用设备现态；没有现态时按上一次结果区分「连过」与「失败」。
 */
export function resolveRemoteHostConnectionStatus(
  host: Pick<RemoteProjectHost, "connectionStatus" | "lastConnectionStatus">,
  reconnecting: boolean,
): RemoteConnectionStatus {
  if (reconnecting) return "connecting";
  if (host.connectionStatus) return host.connectionStatus;
  if (host.lastConnectionStatus === "connected") return "online";
  if (host.lastConnectionStatus === "failed") return "failed";
  return "offline";
}

/**
 * 项目行详情的作用域：主目录（缺省取第一个 root）+ 由 Host 与 root 拼出的远端身份。
 * 详情浮层与「是否正在重连」共用这一个口径，避免两处各拼一次 identity 后对不上。
 */
export function remoteProjectDetailsScope(
  project: Pick<VirtualProject, "hostId" | "roots">,
  host: Pick<RemoteProjectHost, "id">,
): { rootPath?: string; workspaceIdentity?: string } {
  const root = project.roots.find((item) => item.isPrimary) ?? project.roots[0];
  if (!root) return {};
  return {
    rootPath: root.rootPath,
    workspaceIdentity: buildRemoteHostWorkspaceIdentity(host.id, root.rootPath),
  };
}

/**
 * 远端项目行的连接详情浮层载体。
 *
 * 详情面板原本只为 workspace 行写过（需要 `WorkspaceTabState`）；项目行没有 tab，
 * 这里按「主目录 + 设备」现算一份只读投影：身份由 Host 与 root 拼出，展示事实全部来自
 * 已注入的连接诊断与 Host 投影，不创建 session、不写 tab。
 * 承载点放在行的操作簇（设备名同排），不改行本身的标题结构。
 */
export function RemoteProjectRowDetails({
  project,
  remoteHost,
  deviceLabel,
  diagnostics,
  reconnecting = false,
  anchorRef,
  onReconnect,
}: {
  project: VirtualProject;
  remoteHost: RemoteProjectHost;
  deviceLabel?: string;
  /** 侧栏连接诊断按 hostId 的投影；只用来解释「为什么连不上」。 */
  diagnostics?: { error?: string };
  reconnecting?: boolean;
  anchorRef: RefObject<HTMLDivElement | null>;
  onReconnect?: (workspaceKey: string) => Promise<void>;
}) {
  const { rootPath, workspaceIdentity } = useMemo(
    () => remoteProjectDetailsScope(project, remoteHost),
    [project, remoteHost],
  );
  const deviceName = deviceLabel?.trim() || remoteHost.label?.trim() || remoteHost.id;
  // 详情面板要的是 tab 形状；项目行只借它的展示字段，id 前缀区分「这不是真实 tab」。
  const tab = useMemo<WorkspaceTabState>(
    () => ({
      id: `project-sidebar-details:${remoteHost.id}:${project.id}`,
      kind: "workspace",
      workspacePath: rootPath ?? "",
      label: project.name,
      ...(workspaceIdentity ? { workspaceIdentity } : {}),
      ...(remoteHost.target ? { remoteTarget: remoteHost.target } : {}),
    }),
    [project.id, project.name, remoteHost.id, remoteHost.target, rootPath, workspaceIdentity],
  );
  const presentation = useMemo(
    () =>
      resolveRemoteConnectionPresentation({
        state: resolveRemoteHostConnectionStatus(remoteHost, reconnecting),
        displayName: deviceName,
        target: remoteHost.target ?? undefined,
        error: diagnostics?.error ?? remoteHost.lastConnectionError,
        ...(diagnostics?.error ? { projectError: diagnostics.error } : {}),
        reconnecting,
      }),
    [deviceName, diagnostics?.error, remoteHost, reconnecting],
  );
  const connect = useCallback(() => {
    if (!onReconnect) return;
    void onReconnect(workspaceIdentity ?? rootPath ?? "").catch((cause: unknown) => {
      logger.error("[project-sidebar] 重连远端项目失败", cause);
      toast(String(cause));
    });
  }, [onReconnect, rootPath, workspaceIdentity]);
  return (
    <RemoteProjectDetailsPopover
      anchorRef={anchorRef}
      tab={tab}
      deviceName={deviceName}
      presentation={presentation}
      error={diagnostics?.error ?? remoteHost.lastConnectionError}
      onConnect={onReconnect ? connect : undefined}
    />
  );
}
