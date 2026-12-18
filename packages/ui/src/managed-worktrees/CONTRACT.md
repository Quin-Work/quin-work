# managed-worktree-ui

受管 worktree 的 renderer 组件与 hook，规格见 `docs/git/worktree.md` §3。本地项目与远程项目走同一条代码路径：
创建相关界面固定从 base services 读取 worktree router，设置页按设备 Scope 读取所选设备的 inventory 服务。

- `WorktreeToggle` / `WorktreeBranchPicker`：新建任务 composer 头部的 worktree 复选框与分支选择。状态存放在 session store 的草稿字段（`draftWorktree`），每次新建草稿重置为关闭；分支选择只记录起点，不切换主目录。分支候选带 workspace identity 经 router 读所在设备。
- `useManagedWorktreeCreations` / `useManagedWorktreeSettlements`：固定从 base services 镜像 router 推送的创建记录与结束事件（本机与各在线远端设备合并），不随远程 workspace 切换服务。记录只在所在设备的 Host 内存中，是创建阶段的唯一数据源；base 未提供 worktree 能力时不订阅。
- `ManagedWorktreeCreationView`：发送后、会话创建前的用户消息与进度卡片，以及失败时的重试 / 不使用 worktree / 放弃。操作经 base router 按记录所属设备转发；`unborn-head` 时重试按钮变为「创建空提交并继续」。创建成功后由 session store 的 `worktreeHandoff` 盖在会话上，直到会话时间线出现内容或订阅出错。
- `WorktreeCreatedMarker`：会话历史中的"已创建 worktree"项（CLI 写入的 timeline 标记）。
- `ForkDestinationMenu` + `ForkDestinationContext`：assistant 行分叉的两项菜单；父任务在 worktree 中时第一项为"在当前 worktree 中分叉"。`SessionPane` 提供 memo 后的 context 值。
- `useTaskWorktreePlacement`：会话的 cwd、worktree 根与可用性，只读 Host tasks-index 任务元数据（`@/hooks/useIndexedTaskMeta.js`，与会话头部同一数据源），不读 renderer 任务列表缓存。远程任务读所在设备 Core 的 tasks-index，可用性经 router 问所在设备。
- `resolveTaskWorktreeReadOnly`（`taskReadOnlyReason.ts`）：把上面这份 placement 折算成"任务只读"，Shell 与测试共用同一条判定。
- `ManagedWorktreeCreatingRows`：侧栏项目下"正在创建"的任务行，行集合同样只来自 Host 创建记录。
- `WorktreesSettingsSection`（`WorktreesSettingsSection.tsx`）：设置 › Worktrees 分区（§3.10、§3.11）。设备选择复用 `settings-scope`（与记忆页同源，只选设备）；列表与删除状态只读 inventory 服务，占用空间逐个请求，列表变化事件触发重新读取。远端设备的 inventory 返回 `MANAGED_WORKTREE_UNSUPPORTED_DEVICE_ERROR` 时显示"该设备的版本不支持"。
- `WorktreeInventoryRow` / `useWorktreeInventory`：一行 worktree 的标题、状态徽标、任务入口、占用空间与删除确认，以及设置页的数据 hook；删除是后台执行，UI 只等 Host 的删除记录。
- 对服务层的类型依赖只经 `contract.ts`。

## 接线落点

- composer（`app-shell/WorkspaceShellLayout.tsx`）：头部 `WorktreeToggle` / `WorktreeBranchPicker`；`useManagedWorktreeCreations` + `useManagedWorktreeSettlements` 驱动创建记录与结束事件，`ManagedWorktreeCreationView` 盖在主区；`draftWorktree` 草稿态与 `worktreeHandoff` 覆盖层同在 session store。
- 会话（`v4/SessionPane.tsx`）：`useTaskWorktreePlacement` 定 cwd 与只读，`useWorktreeSupport` 定"在新 worktree 中分叉"的可见与可用，memo 后的 `ForkDestinationContext` 值由它提供。
- 消息行（`v4/ConversationRowView.tsx`）：`ForkDestinationMenu` 与 `WorktreeCreatedMarker`。
- 侧栏（`project-sidebar/ProjectNodeContent.tsx`）：`ManagedWorktreeCreatingRows`；`TaskListItem` 用 `formatWorktreeLabel` 显示 `<仓库名> · <bucket>`。**管理入口不在侧栏**，统一在设置 › Worktrees（§3.10）。
- 设置页（`SettingsPage.tsx`）：`activeSection === "worktrees"` 时渲染 `WorktreesSettingsSection`，落点（预选设备与项目）来自 `settingsNavigation.ts` 的一次性意图。
- `architecture-policy.yaml` 的 `managed-worktree-ui` 条目已启用；两个超长组件（设置页与行）各有一条 `max-file-lines` + `disable-count` 例外。

## 与上游 v4.0.0 的本地差异（同步上游时保留）

- `useWorktreeSupport` / `useTaskWorktreePlacement` 取可选服务：没有 ServiceProvider 的壳（手机、预览、旧宿主）里入口不可见，而不是让整棵树抛错。
- `useIndexedTaskMeta` 在 Quin 已抽到 `@/hooks/useIndexedTaskMeta.js`，不再从 `useWorkspaceActiveTaskState.js` 取。
- `useRelativeTime` 在 Quin 位于 `@/project-sidebar/ProjectManagementRow.js`，不在 `i18n/IntlProvider.js`。
- 设置页的设备选择用普通 `Select` 实现（每个设备只有「用户」一个 Scope），**不用**上游改版后的 `PluginScopeMenu`（Quin 的该组件仍是 v4.0.0 接口，等上游那轮 settings-scope 改版另行迁移）。
- 额外导出 `WorktreeOutputBlock` 与 `resolveTaskWorktreeReadOnly`；`index.ts`、`module.ts` 的 `provides` / `requires` 因此比上游多一项 `worktree-creation-view`、少一项 `conversation-user-input-presentation`（Quin 无该模块，`ConversationUserInputBubble` 由 `ui` 模块提供）。
