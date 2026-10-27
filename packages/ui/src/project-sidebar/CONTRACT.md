# 项目侧栏（Quin 本地版）

自上游 `packages/ui/src/project-sidebar` 移植。**默认关闭**：开关关闭时现有 `WorkspaceSidebar` 的布局、请求与行为零变化。

## 开关

- 设置项 `AppSettings.projectSidebarEnabled`（默认 `false`），见 `packages/shared/src/validationAppSettings.ts`。
- 开发期可用 `VITE_QUIN_PROJECT_SIDEBAR=1` 打开，只影响本地构建。
- 判定入口：`flag.ts` 的 `isProjectSidebarEnabled(settings)`。

## 数据面

- 行的唯一来源是 `ProjectTree`（项目 + 任务事实），与 Host 侧 `packages/services/src/project-storage`
  的仓储投影同一形状（`VirtualProject` / `ProjectTask` / `ProjectTaskRef` 均从 `@quin/services` 取）。
- UI 只读：折叠、视图偏好、拖拽顺序不落项目库；写操作（`saveProject` / `moveTask` / `reorderProjects`）
  必须经 `IProjectService` 端口。
- `ProjectSidebarMount` 在端口未注册时显示「数据面未接通」，**不伪造空项目列表**。

## 与上游的差异

- 删除远端设备/连接/登录分支：`RemoteProjectList`、`RemoteProjectMenu`、`RemoteProjectPicker`、
  `RemoteHostSection`、`RemoteIdentityHoverCard`、`RemoteConversationDisconnected`、
  `RemoteConnectionProgressSection`、`OfflineRemoteProjectRows`、`ChatRemoteFolderSelection`、
  `HomeOnlyWorkspaceRows`、`remote-navigation.ts`、`remote-project-connection.ts`、
  `useRemoteProjectConnectionPresentation.ts`、`useProjectRemoteSync.tsx`、
  `useProjectConnectionDiagnostics.ts`、`ProjectCreation.tsx`、`ProjectEditor.tsx`、
  `ProjectSidebarNavigation.tsx`。
- window controller 驱动的数据层（`useProjectTree`、`useProjectUnreadSignals`、`useTaskGroups`、
  `TaskGroupedView`、`ProjectTaskRows`、`ProjectDirectoryProvider`、`useArchiveManagement` 等）
  依赖被排除的 R3 数据面，本阶段未移植；任务行由 `LocalProjectTaskRows` 直接消费 `ProjectTree.tasks`。
- `SidebarTooltipProvider` / `SidebarNativeTooltip` 从全局 `ControlHintTooltip` 收进模块内，
  避免为了侧栏开关改动所有页面的提示行为。
