/* oxlint-disable eslint(max-lines) -- 项目行把"行本身 + 展开的任务列表 + 三类菜单动作"收在同一次渲染里；拆文件会让菜单与行的 memo 边界断开。worktree 入口已抽到 ProjectWorktreesEntry。 */
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { SidebarNativeTooltip } from "@/project-sidebar/SidebarTooltip.js";
import { memo, useMemo, useRef } from "react";
import { RemoteProjectRowDetails, remoteProjectDetailsScope } from "@/project-sidebar/RemoteProjectRowDetails.js";
import { ProjectIdentityHoverCard } from "@/project-sidebar/ProjectIdentityHoverCard.js";
import type { useSortable } from "@dnd-kit/sortable";
import {
  Ellipsis,
  FolderMinus,
  ListTree,
  Pin,
  PinOff,
  Pencil,
  Settings,
  Trash2,
  MessageCirclePlus,
} from "lucide-react";
import { sourceServerConnectionStateSchema } from "@quin/shared";
import { ProjectFolderIcon } from "@/project-sidebar/ProjectFolderIcon.js";
import { resolveRemoteConnectionPresentation } from "@/lib/remoteConnectionPresentation.js";
import { RemoteConnectionStateIcon } from "@/remote-connection/RemoteConnectionStateIcon.js";
import { ProjectTaskRows } from "@/project-sidebar/ProjectTaskRows.js";
import { ManagedWorktreeCreatingRows } from "@/managed-worktrees/index.js";
import { useProjectWorktreesEntry } from "@/project-sidebar/ProjectWorktreesEntry.js";
import type {
  ProjectTask,
  VirtualProject,
  ProjectSidebarProps,
  ProjectAvailability,
  ProjectRowAction,
  RemoteProjectHost,
} from "@/project-sidebar/contract.js";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible.js";
import { TaskRowActionButton } from "@/workspace-grouped-tasks/task-row-action-button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

// 修复原因：memo 内容的内联默认对象/数组会在每次渲染时新建引用，触发引用稳定性门禁。
const DEFAULT_AVAILABILITY: ProjectAvailability = { online: true };
const EMPTY_ADDITIONAL_ACTIONS: ProjectRowAction[] = [];

export type ProjectNodeProps = {
  project: VirtualProject;
  remoteHost?: RemoteProjectHost;
  deviceLabel?: string;
  diagnostics?: { error?: string };
  expanded: boolean;
  onExpandedChange(value: boolean): void;
  tasks: ProjectTask[];
  hasUnread?: boolean;
  additionalActions?: ProjectRowAction[];
  onCreate(): void;
  onViewFiles?(rootPath: string): void;
  /** 任务行「查看文件」：由侧栏的文件树能力解析目标，远端任务先过连接门。 */
  onOpenTaskFiles?(task: ProjectTask): void;
  onEdit(): void;
  onDelete(): void;
  onPin(): void;
  onMove(task: { workspacePath: string; workspaceIdentity?: string; taskId: string }): void;
  onSelect: ProjectSidebarProps["onSelectTask"];
  refresh(): Promise<void>;
  availability?: ProjectAvailability;
  onRemoveEntry?(): void;
  /** 仅桌面端远程项目提供：从菜单或待处理详情跳到“设置 › 远程设备”。 */
  onOpenDeviceSettings?(): void;
  /** Root 侧在途重连集合：详情浮层据此显示「连接中」，重连入口也共用这一个 owner。 */
  reconnectingRemoteWorkspaceKeys?: readonly string[];
  onReconnectRemoteWorkspace?(workspaceKey: string): Promise<void>;
};

// 原因：useSortable 的激活/测量/落点更新曾让 41 个项目的菜单和 Tooltip 连续重渲染。
// 外壳只把稳定的激活器属性传入 memo 内容，位移和蓝线变化不穿透到整棵内容树。
export const ProjectNodeContent = memo(function ProjectNodeContent({
  project,
  remoteHost,
  deviceLabel,
  diagnostics,
  tasks,
  hasUnread = false,
  onCreate,
  onViewFiles,
  onOpenTaskFiles: _onOpenTaskFiles,
  onEdit,
  onDelete,
  onPin,
  onSelect,
  refresh,
  availability = DEFAULT_AVAILABILITY,
  onRemoveEntry,
  onOpenDeviceSettings,
  reconnectingRemoteWorkspaceKeys,
  onReconnectRemoteWorkspace,
  additionalActions = EMPTY_ADDITIONAL_ACTIONS,
  editable,
  isOpen,
  attributes,
  listeners,
  setActivatorNodeRef,
  dragEnabled,
}: ProjectNodeProps &
  Pick<ReturnType<typeof useSortable>, "attributes" | "listeners" | "setActivatorNodeRef"> & {
    dragEnabled: boolean;
    editable: boolean;
    canOpen: boolean;
    isOpen: boolean;
  }) {
  const { intl } = useQuinIntl();
  const msg = (id: string) => intl.formatMessage({ id: `project.${id}` });
  // 管理弹窗只在打开时向 Host 读取列表，关闭不保留任何投影。
  const worktrees = useProjectWorktreesEntry({
    projectId: project.id,
    projectName: project.name,
    label: msg("worktrees"),
    onSelectTask: (task) =>
      onSelect(task.workspacePath, task.taskId, task.workspaceIdentity),
  });
  // 修复原因：新项目行曾无条件显示本地文件夹；远程图标只读 Host 现有投影，复用统一五态。
  const remotePresentation = remoteHost
    ? resolveRemoteConnectionPresentation({
        state:
          sourceServerConnectionStateSchema.safeParse(remoteHost.lastConnectionStatus).data ??
          remoteHost.connectionStatus,
        attached: availability.online,
        projectError: diagnostics?.error ?? remoteHost.lastConnectionError,
      })
    : undefined;
  // 详情浮层锚定整行：用真实行元素才能订阅侧栏滚动与布局变化。
  const rowRef = useRef<HTMLDivElement>(null);
  // 重连判定与导航门共用同一 key 口径；不在途时保持 false，不额外建状态。
  const remoteWorkspaceKey = useMemo(
    () => (remoteHost ? remoteProjectDetailsScope(project, remoteHost).workspaceIdentity : undefined),
    [project, remoteHost],
  );
  const reconnectingRemote = Boolean(
    remoteWorkspaceKey && reconnectingRemoteWorkspaceKeys?.includes(remoteWorkspaceKey),
  );
  const primaryRootDisabledReason =
    project.primaryRootStatus === "missing"
      ? msg("primaryRootMissing")
      : project.primaryRootStatus === "unavailable"
        ? msg("primaryRootUnavailable")
        : undefined;
  const showFiles = intl.formatMessage({ id: "workspaceSidebar.showFileTree" });
  const more = intl.formatMessage({ id: "common.more" });
  // 原因：右键是快捷入口的补充；与更多菜单共用操作定义，避免再次删掉 hover 功能。
  const management: ProjectRowAction[] = [
    ...additionalActions,
    ...(onOpenDeviceSettings
      ? [
          {
            id: "device-settings",
            label: msg("deviceSettings"),
            icon: Settings,
            run: onOpenDeviceSettings,
          },
        ]
      : []),
    ...(editable
      ? [
          { id: "edit", label: msg("edit"), icon: Pencil, run: onEdit },
          {
            id: "pin",
            label: project.pinned ? msg("unpin") : msg("pin"),
            icon: project.pinned ? PinOff : Pin,
            run: onPin,
          },
          { id: "delete", label: msg("delete"), icon: Trash2, run: onDelete, destructive: true },
        ]
      : []),
    // 可编辑的远程项目菜单与本地项目一致；从本机移除只在不能删除项目时（离线、legacy 单 root）兜底。
    ...(!editable && availability.entryId && onRemoveEntry
      ? [{ id: "remove-entry", label: msg("removeEntry"), icon: FolderMinus, run: onRemoveEntry }]
      : []),
    ...(worktrees.menuAction ? [worktrees.menuAction] : []),
  ];
  const files: ProjectRowAction[] = project.roots.map((root, index) => ({
    id: `files-${index}`,
    // 单目录分支曾省略路径；统一展示完整 rootPath，让右键菜单始终明确文件目标。
    label: `${showFiles} · ${root.rootPath}`,
    icon: ListTree,
    run: () => onViewFiles?.(root.rootPath),
    disabled: Boolean(primaryRootDisabledReason) || !onViewFiles,
  }));
  const contextActions = [
    ...(availability.online
      ? [
          {
            id: "create-task",
            label: msg("createTask"),
            icon: MessageCirclePlus,
            run: onCreate,
            disabled: Boolean(primaryRootDisabledReason),
          },
          ...files,
        ]
      : []),
    ...management,
  ];
  return (
    <>
      <ContextMenu modal={false}>
        {/* 标题区域不含行尾按钮，作为锚点时浮层会遮住操作；以整行边界定位，保留更多/新建入口可点击。 */}
        <ProjectIdentityHoverCard
          host={remoteHost}
          title={project.name}
          deviceName={deviceLabel}
          paths={project.roots.map((root) => root.rootPath)}
          connectionError={diagnostics?.error}
          onOpenDeviceSettings={onOpenDeviceSettings}
        >
          <ContextMenuTrigger asChild>
            <div
              ref={rowRef}
              data-testid="virtual-project-row"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
                  event.preventDefault();
                  const rect = event.currentTarget.getBoundingClientRect();
                  event.currentTarget.dispatchEvent(
                    new MouseEvent("contextmenu", {
                      bubbles: true,
                      clientX: rect.left + 24,
                      clientY: rect.bottom,
                    }),
                  );
                }
              }}
              className="group/project-row ml-2 flex h-8 min-w-0 items-center gap-1 rounded-lg pr-1 hover:bg-surface-hover"
            >
              {/* 标题仍可展开历史；失效提示仅绑定禁用的操作按钮，避免悬停整行也弹出。 */}
              <span className="flex min-w-0 flex-1 shrink-0">
                <CollapsibleTrigger asChild>
                  <Button
                    ref={setActivatorNodeRef}
                    {...(dragEnabled ? attributes : {})}
                    {...(dragEnabled ? listeners : {})}
                    variant="ghost"
                    className={cn(
                      dragEnabled ? "touch-none" : "touch-pan-y",
                      "flex h-8 min-w-0 flex-1 justify-start gap-2 rounded-lg pl-2.5 pr-1 text-left text-foreground hover:bg-transparent hover:text-foreground aria-expanded:bg-transparent aria-expanded:text-foreground",
                      primaryRootDisabledReason && "opacity-50",
                    )}
                    data-testid="virtual-project-toggle"
                    // dnd-kit 的 attributes 按可排序性给出 aria-disabled，不能覆盖标题本身的不可用状态。
                    aria-disabled={false}
                  >
                    {/* 置顶提示复用左侧固定槽位；仅悬停时替换图标，避免名称右侧常驻钉子占位。 */}
                    <span
                      className="flex size-4 shrink-0 items-center justify-center"
                      aria-hidden="true"
                    >
                      <span
                        className={cn(
                          "inline-flex",
                          project.pinned && "group-hover/project-row:hidden",
                        )}
                      >
                        {remotePresentation ? (
                          <RemoteConnectionStateIcon presentation={remotePresentation} project />
                        ) : (
                          <ProjectFolderIcon
                            rootCount={project.roots.length}
                            open={isOpen}
                            className="size-4 shrink-0 text-foreground-subtle"
                          />
                        )}
                      </span>
                      {project.pinned ? (
                        <Pin className="hidden size-4 text-foreground-subtle group-hover/project-row:block" />
                      ) : null}
                    </span>
                    {/* 不同字号按框居中会让设备名基线上浮；文字单独对齐基线，外层图标仍居中。 */}
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="truncate text-ui-base text-foreground-subtle">
                        {project.name}
                      </span>
                      {remoteHost ? (
                        <span
                          data-testid="project-device"
                          className="max-w-24 truncate text-ui-sm text-remote-foreground-muted"
                        >
                          {deviceLabel}
                        </span>
                      ) : null}
                    </span>
                    {!isOpen && availability.online && hasUnread ? (
                      <span
                        data-testid="virtual-project-unread"
                        data-workspace-unread-indicator="true"
                        role="img"
                        aria-label={intl.formatMessage({ id: "project.hasUnread" })}
                        className="size-1.5 shrink-0 rounded-full bg-icon-blue"
                      />
                    ) : null}
                    {project.legacySingleRoot ? (
                      <SidebarNativeTooltip>
                        <span
                          className="shrink-0 text-ui-sm text-foreground-subtle"
                          title={msg("legacyUpgradeRequired")}
                        >
                          {msg("legacySingleRoot")}
                        </span>
                      </SidebarNativeTooltip>
                    ) : null}
                    {/* 修复原因：待处理设备曾统一显示“离线”，与普通离线无法区分；改为展示模型短状态。
                        连接中/失败同样曾落入“离线”分支，出现图标在转、文字写离线的矛盾；只有普通离线显示“离线”。 */}
                    {!availability.online ? (
                      <span
                        data-testid="project-status-label"
                        className={cn(
                          "text-ui-sm",
                          remotePresentation?.status === "pending" && !availability.unresolved
                            ? remotePresentation.foreground
                            : "text-foreground-subtle",
                        )}
                      >
                        {availability.unresolved
                          ? msg("unresolved")
                          : remotePresentation && remotePresentation.status !== "offline"
                            ? intl.formatMessage({ id: remotePresentation.shortMessageId })
                            : msg("offline")}
                      </span>
                    ) : null}
                  </Button>
                </CollapsibleTrigger>
              </span>
              <div
                data-testid="virtual-project-actions"
                className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover/project-row:opacity-100 group-focus-within/project-row:opacity-100 [&:has([data-state=open])]:opacity-100 [@media(hover:none)]:opacity-100"
              >
                {/* 远端项目行：连接详情浮层挂在操作簇里，锚定整行；本地项目不渲染这个入口。 */}
                {remoteHost && remoteWorkspaceKey ? (
                  <RemoteProjectRowDetails
                    project={project}
                    remoteHost={remoteHost}
                    deviceLabel={deviceLabel}
                    diagnostics={diagnostics}
                    reconnecting={reconnectingRemote}
                    anchorRef={rowRef}
                    onReconnect={onReconnectRemoteWorkspace}
                  />
                ) : null}
                <DropdownMenu modal={false}>
                  <ControlHintTooltip title={more}>
                    <DropdownMenuTrigger asChild>
                      <Button
                        data-testid="virtual-project-menu"
                        variant="ghost"
                        size="icon-sm"
                        disabled={!management.length}
                        aria-label={more}
                        className="text-foreground-subtle hover:text-foreground"
                      >
                        <Ellipsis className="size-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                  </ControlHintTooltip>
                  <DropdownMenuContent
                    align="end"
                    className="max-w-(--radix-dropdown-menu-content-available-width)"
                  >
                    <ProjectMenuItems actions={management} />
                  </DropdownMenuContent>
                </DropdownMenu>
                {availability.online ? (
                  <>
                    {/* 主目录失效时多 root 也复用禁用按钮，避免菜单仍能打开附加目录。 */}
                    {files.length > 1 && !primaryRootDisabledReason ? (
                      <DropdownMenu modal={false}>
                        <ControlHintTooltip title={showFiles}>
                          <DropdownMenuTrigger asChild>
                            <Button
                              data-testid="virtual-project-files"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={showFiles}
                              className="text-foreground-subtle hover:text-foreground"
                            >
                              <ListTree className="size-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                        </ControlHintTooltip>
                        <DropdownMenuContent align="end">
                          <ProjectMenuItems actions={files} />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <TaskRowActionButton
                        testId="virtual-project-files"
                        label={showFiles}
                        showTooltip
                        disabledReason={
                          primaryRootDisabledReason ??
                          (!files.length || !onViewFiles ? msg("noFolders") : undefined)
                        }
                        className="text-foreground-subtle hover:text-foreground"
                        onClick={() => files[0]?.run()}
                      >
                        <ListTree className="size-3.5" />
                      </TaskRowActionButton>
                    )}
                    <TaskRowActionButton
                      testId="virtual-project-create-task"
                      label={msg("createTask")}
                      showTooltip
                      disabledReason={primaryRootDisabledReason}
                      className="text-foreground-subtle hover:text-foreground"
                      onClick={onCreate}
                    >
                      <MessageCirclePlus className="size-3.5" />
                    </TaskRowActionButton>
                  </>
                ) : null}
              </div>
            </div>
          </ContextMenuTrigger>
        </ProjectIdentityHoverCard>
        {/* 非模态菜单只负责导航，避免退出动画与编辑弹窗交错后残留指针锁。 */}
        {/* 完整路径可能比窄屏更宽；按浮层可用宽度收口，再由文件项换行，避免裁掉目标目录。 */}
        <ContextMenuContent className="max-w-(--radix-context-menu-content-available-width)">
          <ProjectMenuItems actions={contextActions} context />
        </ContextMenuContent>
      </ContextMenu>
      {/* 直接条件卸载曾跳过收起动画；复用旧侧栏的受控高度/透明度生命周期。 */}
      <CollapsibleContent data-testid="virtual-project-tasks">
        {/* 原因：旧任务文字的 34px 缩进外只需 8px 留白，空态与项目名称保持对齐。 */}
        <div className="pl-2 pt-1">
          {/* 正在新 worktree 中启动的任务排在真实任务前面（docs/git/worktree.md §3.3）。 */}
          <ManagedWorktreeCreatingRows projectId={project.id} />
          <ProjectTaskRows tasks={tasks} onSelect={onSelect} refresh={refresh} />
        </div>
      </CollapsibleContent>
      {worktrees.dialog}
    </>
  );
});

function ProjectMenuItems({
  actions,
  context = false,
}: {
  actions: ProjectRowAction[];
  context?: boolean;
}) {
  const Item = context ? ContextMenuItem : DropdownMenuItem;
  const Separator = context ? ContextMenuSeparator : DropdownMenuSeparator;
  return actions.map((action, index) => [
    action.separatorBefore && index > 0 ? <Separator key={`${action.id}-separator`} /> : null,
    <Item
      key={action.id}
      disabled={action.disabled}
      data-testid={`virtual-project-${context && (action.id.startsWith("files-") || action.id === "create-task") ? "context-" : ""}${action.id}`}
      className={cn(
        action.destructive && "text-destructive",
        action.id.startsWith("files-") && "break-all",
      )}
      onSelect={action.run}
    >
      {action.icon ? <action.icon className="size-4 shrink-0" aria-hidden="true" /> : null}
      {action.label}
    </Item>,
  ]);
}
