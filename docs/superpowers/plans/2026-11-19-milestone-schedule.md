# 里程碑排期：A 批之后的五项（2026-11-19）

> **新会话入口**：先读 `2026-11-19-handoff.md`（当前状态 / 已落批次 / 下一步精确落点 / 踩坑）。
> 本文件是**逐批拆解与完成度台账**，与本文件配套使用。

> 依据 `2026-11-16-handoff.md` 第七节与 `2026-11-15-zcode-v3.18-migration.md` §四。
> 本文件把「待排期」拆成可独立验收的批次，给出依赖、估算与验收口径；批次按顺序推进，
> 每批结束都必须 `typecheck` + `oxlint` + `architecture:check` + 相关包测试全绿。

## 一、当前状态（2026-11-19）

| 项 | 状态 |
|---|---|
| 交接文档两项编辑（移除 2.1 行、第八节改为按第七节顺序） | 已在 `2026-11-16-handoff.md` 中生效，无需再改 |
| 1.1.0（PR-1 / PR-2 / B / PR-4 / PR-5 / PR-6 / 设计 / 浏览器 / A 批） | **已完成**（交接文档第一、四节） |
| 1.2.0 的 2.1 composer 编辑态 | **已完成**（交接文档第三节） |
| **2.2 第一层：协议字段（已完成，2026-11-20）** | `shared/quin-protocol-v4/snapshot.ts` 的 `permissionRequestPayloadSchema` 增三个可选字段：`permissionMode`（当前会话模式）、`committedMode`（已提交则不再让用户挑）、`modeSwitch`（`choose` / `fullAccessOnly`）。三者都可选，旧 snapshot 缺省时弹窗保持原样。**同轮核实的下一层落点**：Quin 的 guarded/yolo 只存在于 core 的 permission service 内部（`context.mode`），**没有进入 permission request 事件**，也没有进入 v4 session snapshot（`projection-state.ts:72` 的 `mode: "build"` 是协作模式不是权限模式）→ 下一层必须在 `core/src/permission/{broker,service}.ts` 的审批请求里透出会话模式，再由投影填进这三个字段 | `packages/shared/src/quin-protocol-v4/snapshot.ts` | `tsc -b packages/shared` EXIT 0 |
| 1.2.0 的 **2.3 Session 管理 Tool** | **未开工**（`packages/session-control` 不存在） |
| **2.5 第一层：活动快照类型（已完成，2026-11-20）** | `core/src/runtime-task/registry.ts` 新增 `SubagentRunningToolActivity` / `SubagentActivitySnapshot`（`lastProgressAt` / `runningTools` / `waitingForPermission` / 审批与工具调用的 ended 幂等集合），并给 `RuntimeTaskSnapshot` 加 `activity?`。**零行为变化**：只加类型与可选字段，无人写入也无人读取 | `apps/quin-cli/packages/core/src/runtime-task/registry.ts` | `tsc -b packages/core` EXIT 0 |
| **2.5 第二层：停滞时钟（已完成，2026-11-20）** | 移植 `core/src/subagent/background-stall.ts`（约 430 行）：`noteSubagentActivity`（8 类事件 → 活动快照归约，含审批挂起/结束幂等集合、工具调用摘要）、`BackgroundSubagentStallClock`（按 `firstAfterMs` 首报、之后倍增到 `maxIntervalMs`，等审批时不提醒，`MAX_TIMER_DELAY_MS` 分段等待）、`formatBackgroundSubagentStallNotification`（XML 转义 + 截断 + 不误导措辞）、`isBackgroundSubagentStallReminderCurrent`（出队前二次校验）；`registry.ts` 另补 `executionId?`（旧执行的迟到事件与旧提醒不能作用到新执行） | `apps/quin-cli/packages/core/src/{subagent/background-stall.ts,runtime-task/registry.ts}` | `tsc -b packages/core` EXIT 0 |
| **2.5 第三层：接线（已完成，2026-11-20）** | `runtime/methods/subagent-stall-reminder.ts`（91 行）：`createSubagentStallReminder` 订阅 registry → `clock.reconcile()`，提醒经 `enqueueBackgroundTaskNotification` 入队（`originMeta.subagentStall` + `taskId` 继承 branchGeneration）；`registry.ts` 补 `subscribe`（接口 + 实现 + register/update/remove 三处 `notifyChange`，监听者异常不影响状态推进）；`AgentRuntimeConfig.subagents` 增 `backgroundStallNotifyMs` / `backgroundStallMaxIntervalMs`；contracts 与 shared 的 `BackgroundResultOriginMeta` 同批加 `subagentStall`；`AgentRuntime` 构造时持钟 | `runtime/{methods/subagent-stall-reminder.ts,registry.ts,types.ts,agent-runtime.ts}`、`contracts/src/events/session.events.ts`、`packages/shared/src/quin-protocol-v4/workflow-row-meta.ts` | core 编译 EXIT 0；core 全量 3996 passed / 1 failed（既有红：`runtime-tool-loop` 的 `editQueueItem` 断言）；lint 0 error。**2.5 三层全部完成** |
| 1.2.0 附加（模型失效准入 / 模型切换原子化 / 内容块顺序） | **未开工** |
| 1.3.0 归档永久删除（D1–D4） | **全部完成** |
| 1.3.0 分享服务端（Q7 上半） | **S1 已完成** |
| 1.3.0 安装器 4A/4B/4C | **未开工**（`installer.nsh` 无 `QuinCleanupSnapshot`；无 `installer-process-helper.cpp`） |
| **I0 施工前置已核实（2026-11-20）** | 核实结论：I0 不是「扩一个枚举」，而是 **8 处按 locale 字面量硬编码**的位置，必须同批改，否则新语言在 UI 里找不到语言包或设置被静默重置。清单见下方 I0 明细行 | — | 核实完成 |
| **I0 语言枚举与回退（已完成，2026-11-20）** | `Locale` 扩为 5 值（+`ja-JP`/`ru-RU`/`ko-KR`）；`localeSchema` 与 `localePreferenceSchema` 同批扩值（记忆里的静默覆盖风险已消除）；`SUPPORTED_LOCALES` 同步；`resolveLocaleFromLanguageTag` 支持 ja/ru/ko 前缀；新增 `resolveBilingualLocale(locale)` 把「只支持中英的外部集成」统一归一（coding-plan webview、provider 模板、营销/奖励/反馈 webview、桌面 About 菜单、分享站路径、移动日志导出、e2e 帮助入口）；所有 `Record<Locale, ...>` 改 `Partial` 并在取值处显式回退（缺包时回退 en-US）；`LocaleSwitcher` 循环加三个语言与单字符标记。**骨架语言包未建**：缺包即回退英文，翻译属 I1/I2 | `packages/shared/src/{protocol,validationAppSettings,locale,conversation-share,desktopMenu,index}.ts`、`packages/ui/src/{i18n/IntlProvider,i18n/LocaleSwitcher,App,lib/builtinSkillI18n,login,settings,rewards,feedback,components/marketing-touch}`、`packages/services/src/conversation-share/conversationShareService.ts`、`packages/web/src/**`、`packages/desktop/src/**` | 根 typecheck 0 error；lint 0 error；shared 1493 passed；UI 9413 passed；架构 0；i18n 8754 键对齐 |
| 1.4.0 Worktree（W1–W5） | **全部完成**（W1 / W2 / W3.1 / W3.2a / W3.2b / W4-1 / W4-2a–e / W5） |
| 1.5.0 Design | **已完成**（交接文档第一节） |
| 1.5.0 i18n A（Q3 上半，含 `SUPPORTED_LOCALES`） | **未开工**（只有 en-US / zh-CN） |
| 1.5.0 分享前端（S2 / S3） | **S2 已完成、S3 服务层与桌面管理页已完成**；Web 管理页未做 |
| **S3 界面施工前置已核实（2026-11-20）** | 服务层方法齐备：`listManagedShares` / `revokeManagedShare` / `restoreManagedShare` / `deleteManagedShare`（`services/src/conversation-share/conversationShare.ts:481-490`）。**Web 端现状**：`web/src/share/` 只有访客视角（落地页 + 预览客户端），没有登录态下的管理能力；认证收敛在 `web/src/auth/webQuinAuth.ts`（登录逻辑在 `webAuthService`）。**桌面端**：`SettingsShareManagement.tsx` 不存在，设置分区里没有 `shares` | — | 核实完成 |
| **S3 桌面管理页（已完成，2026-11-20）** | 新建 `settings/SettingsShareManagement.tsx`：`listManagedShares` 游标分页（加载更多）、撤销/恢复一键切换、永久删除只对已撤销的分享开放（避免误删仍在被访问的链接）、二次确认（撤销/恢复/删除三套文案）、服务端状态为准（操作后重拉，不在本地推算状态机）；接入设置分区：`SettingsSectionId` 加 `shares`、`BASE_SETTINGS_SECTIONS` 加一项（`dataAndStats` 组、`Link2` 图标）、`SettingsPage` 加渲染分支；21 条中英文案；`@quin/services` 根导出两个托管分享类型 | `packages/ui/src/{settings/SettingsShareManagement.tsx,settings/settingsPageConfig.ts,SettingsPage.tsx,lib/settingsNavigation.ts}`、两语言包、`packages/services/src/index.ts` | UI 全量 9413 passed；i18n 8775 键对齐；lint 0 |
| **S3 Web 管理页前置结论（2026-11-20 核实）** | **不是纯 UI**：`web/src/auth/webAuthService.ts` 只暴露 `startLogin` / `handleCallback`，回调产物 `WebAuthCallbackResult` 只有 `userInfo` 与 `appReturnTo`，**没有 access token**——Web 登录走的是 IdP 跳转 + 会话（cookie），不是 Bearer。因此 `/share/manage` 要能调 `/shares/mine` 等端点，前置是：①Web 端 cookie 会话可用的 HTTP 通路（现有 `conversationShareHttpClient` 是 Bearer）；②服务端对分享管理端点接受 cookie 会话并配 CORS `credentials`。这是**服务端 + web 基础设施**工作，不该按 UI 批次排 | `packages/web/src/auth/`、`packages/quin-server-cli/src/server-core/`、`packages/services/src/conversation-share/` | 结论已记录 |
| **剩余项前置层级核实（2026-11-20）** | 逐项核实后确认：**剩下的都不是零碎收尾，而是各自独立的立项**。①2.5 子代理可靠性：Quin 的 `SubagentTaskSnapshot`（`contracts/src/interfaces/subagent.port.ts:96`）**没有** `activity`/`runningTools` 字段，上游的 `SubagentActivitySnapshot` 不存在 → 需先补 contracts 类型 + 注册表活动写入点，再移植 `background-stall.ts`(432) + `subagent-stall-reminder.ts`(91) + 3 处接线；②2.2 权限模式：`modeSwitch` 在 shared/core/bootstrap 三层全空；③2.3 Session 管理 Tool：`packages/session-control` 整包不存在；④安装器：本机无法验证 NSIS 打包；⑤i18n I1–I3：8481 键 × 3 语言，是内容工作、需先定翻译来源；⑥Web 管理页：需服务端 cookie 会话 + CORS credentials；⑦Extension Host：三个包全缺，最大未开工块 | — | 结论已记录，供下一轮排期 |
| 1.6.0 Extension Host P0–P4 + App Control | **未开工**（`extension-host` / `app-control` / `session-control` 均不存在） |
| 1.7.0 收尾（P5、i18n 三语、Windows runtime host、自签 CA、Loader 图标） | **未开工** |

## 二、总排期

| # | 里程碑 | 版本容器 | 批次 | 估算 | 前置依赖 |
|---|---|---|---|---|---|
| 1 | Worktree（Q2） | 1.4.0 | W1–W5 | 20–30 人日 | 无（W1 已完成） |
| 2 | 归档永久删除（Q5） | 1.3.0 | D1–D4 | 15–25 人日 | 无 |
| 3 | 分享有效期 + 管理页（Q7） | 1.3.0 服务端 / 1.5.0 前端 | S1–S3 | 12–18 人日 | 无 |
| 4 | i18n 三语补全（Q3 下半） | 1.5.0 基建 / 1.7.0 翻译 | I0–I3 | 5–10 人日（翻译另计） | I0 必须先于 I1/I2 |
| 5 | Extension Host P5 | 1.7.0 | E0–E5 | 未估（P0–P4 未开工） | E0–E4 + app-control + session-control |

> 里程碑之间无代码依赖，可按「谁的批次先就绪谁先开工」并行；但**同一里程碑内批次必须按序**。

## 三、批次拆解

### 1. Worktree（W1 已完成）

| 批次 | 内容 | 落点 | 验收 |
|---|---|---|---|
| **W1 基础层**（已完成） | 目录布局、Hook Trust identity、Git 端口、任务编排服务、tasks 数据层 | 见第四节 | 编译 / 架构 / 单测 |
| **W2 Host 接线（已完成，2026-11-20）** | agent 服务新增三个内部端口（`supportsWorktreeCwd` / `releaseSessionsUnderDirectory` / `queryCommandResult`）+ `HOST_WORKTREE_COMMAND` 符号标记与 renderer 伪造审计；`node.ts` 装配 `createGitWorktreeRepo` / `createManagedWorktreeService` 并注册 `IManagedWorktreeService`；终端服务共享删除租约（`isCwdBlocked` → `worktree.removing`）；`QuitBlockersChanged` 全链路（services → host → main 的 `hostQuitBlockersMap` → 退出确认文案） | `packages/services/src/{node,accessor,terminal/terminalService}.ts`、`agent-runtime/{quinAgent,quinAgentService,hostWorktreeCommand}.ts`、`packages/shared/src/validation.ts`、`packages/desktop/src/{host/index,main/index,main/desktopHostProcess}.ts` | 5 条新用例（终端删除闸门 1 + Host-only 字段审计 4）；services 全量 3068 全绿；desktop 单测 177 全绿 |
| **W3.1 协议契约**（已完成） | `worktreeCreationRecordSchema`、`forkTargetCwdSchema`、`createSession.cwd/worktreeCreation`、`forkAssistant.targetCwd`、`timelineMarker.worktreeCreated`；分享公开投影显式剔除该标记（含本机路径与 git 输出） | `packages/shared/src/quin-protocol-v4/{command,rows}.ts`、`packages/services/src/conversation-share/conversationSharePublicProjection.ts` | 5 条协议用例（accept/reject 两侧）+ 分享投影 11 条回归 |
| **W3.2a CLI 运行时（已完成，2026-11-19）** | `workspaceRefWithCwd`（只换执行路径、身份不变、远程一律 `guard.worktreeCwdLocalOnly`）；`createSessionRecord.cwd` 与 handler 透传；`worktreeCreation` 缺 `cwd` 直接拒；`session/releaseUnderDirectory`（`readSessionBusyState` + 「任一忙则全部不卸载」）；`runtime/capabilities` 增加 `worktreeCwd` 且**先协商后发布**；legacy 参数/结果 schema 同步 | `bootstrap/src/quin-protocol/{workspace,session-residency,server-operations,server,server-types}.ts`、`quin-protocol-v4/commands/{types,handlers/session-mgmt}.ts`、`shared/src/quin-protocol/index.ts` | 3 条契约用例（key 不变 / 远程拒绝 / guard 码）+ 既有 17 条会话管理用例 |
| **W3.2b-1 fork targetCwd（已完成，2026-11-19）** | core 新增 `StableConversationForkTargetCwd` 并贯穿 `forkStableConversationAtMessage` → `commitAtomicConversationFork` → `buildForkedSessionInput`（child 的 `directory/path/projectID` 换成 cwd，`workspaceID` 仍沿用父会话）；bootstrap 钩子、handler 透传、v4-bridge 映射（`projectIdFromDirectory` + 预分配 childSessionId） | `core/src/runtime/{types,methods/session-fork}.ts`、`bootstrap/src/quin-protocol-v4/commands/{types,handlers/fork-edit-retry}.ts`、`bootstrap/src/quin-protocol/v4-bridge.ts` | 新增 1 条 fork cwd 用例 + 既有 26 条 fork 用例、59 条 fork/v4 用例全绿 |
| W3.2b-2 时间线与会话恢复 | `recordPendingWorktreeCreation` + `worktreeCreated` timeline part 落盘（contracts 的 `WorktreeCreationTimelinePart` / `SessionEventType.WorktreeCreated`）、冷恢复按持久化 cwd 建 runtime | `contracts/src/interfaces/session-store.port.ts`、`core/src/runtime/methods/{timeline-persistence,prompt-turn}.ts` | — |
| **W4-1 模块移植（已完成，2026-11-20）** | `packages/ui/src/managed-worktrees/` 全部组件与 hook（品牌归一）、`useIndexedTaskMeta`（只读 tasks-index，与会话头部同源）、`ConversationRowView` 把 `timelineMarker.worktreeCreated` 渲染成可展开卡片、`@quin/services` 公开 worktree 契约类型、`architecture-policy.yaml` 登记 `managed-worktree-ui`、11 个 test-id、46 条 i18n 键 | `packages/ui/src/managed-worktrees/**`、`packages/ui/src/hooks/useIndexedTaskMeta.ts`、`packages/ui/src/v4/ConversationRowView.tsx`、`packages/shared/src/test-ids.ts`、`packages/services/src/index.ts`、两语言包 | 契约测试 3 条 + 渲染测试 1 条；UI 全量 9401 passed |
| **W4-2a 主链路接线（已完成，2026-11-20）** | ① session store 增 `draftWorktree` / `draftWorktreeCreationId` / `worktreeHandoff` 与四个 action（`startDraft` 重置开关）；② Shell 接 `WorktreeToggle` + `WorktreeBranchPicker`（可见性：本地 Git 项目草稿 ∧ CLI 声明 `worktreeCwd`）；③ `SessionPane` 首发分支改走 `managedWorktreeService.startNewTask`（slash 命令先拒）；④ Shell 主区接 `ManagedWorktreeCreationView`（viewed + handoff 覆盖层）与 settlement 处理（会话启动→交接、放弃→首条消息回填输入框）；⑤ `SessionPane` 在时间线出现行或出错时 `finishWorktreeHandoff`；⑥ `ManagedWorktreeCreatingRows` 进 `project-sidebar` | `packages/ui/src/store/quinSessionStore{Types,WorkspaceSlice}.ts`、`app-shell/WorkspaceShellLayout.tsx`、`v4/SessionPane.tsx`、`project-sidebar/ProjectNodeContent.tsx`、`managed-worktrees/{ManagedWorktreeCreatingRows,useWorktreeSupport,useTaskWorktreePlacement}.ts(x)` | store 用例 4 条；UI 全量 9405 passed |
| **W4-2b fork 到 worktree（已完成，2026-11-20）** | `SessionPane` 用 `useTaskWorktreePlacement` + `useWorktreeSupport` 组装 `ForkDestinationContext`（memo），`forkToWorktree` 构造 `forkAssistant` 信封（带 baseRevision/logEpoch CAS）交给 Host；`ConversationRowView` 有目的地时把单一 fork 按钮升级成两项菜单，缺省时保持原按钮；`useIndexedTaskMeta` 改为可选服务（无 Provider 的壳返回 null，cwd 退回 workspace） | `v4/{SessionPane,ConversationRowView}.tsx`、`hooks/useIndexedTaskMeta.ts`、`managed-worktrees/{useWorktreeSupport,useTaskWorktreePlacement}.ts` | 新增 2 条接线用例（无服务静默隐藏、不支持时禁用第二项）；UI 全量 9405 passed |
| **W4-2c taskCwd 链路（已完成，2026-11-20）** | `AnimatedSidePanePanel` 新增 `taskCwd` prop：Git 面板、code-viewer/文件预览、编辑器 tab 的 `cwd` 依次回落到 `tab.cwd → taskCwd → workspaceAbsPath`；Shell 用 `useTaskWorktreePlacement({ sessionId: activeTaskId })` 提供该值。**W5 的「UI 传 cwd」至此收口**（服务侧不变量见 W5 行） | `app-shell/{AnimatedSidePanePanel,WorkspaceShellLayout}.tsx` | UI 全量 9407 passed；类型层面保证所有消费点都经同一回落链 |
| **W4-2d 管理弹窗（已完成，2026-11-20）** | 自有精简版（未逐行搬上游 601 行）：`useManagedWorktrees`（Host 唯一数据源 + 序号丢弃迟到结果）、`ManagedWorktreesDialog`（按源仓库分组、bucket 徽标、dirty/missing/创建中状态、占用任务数可点跳转、删除确认、失效登记清理、按结构化 code 报错）、`ProjectWorktreesEntry` hook（菜单项 + 弹窗共用开关，无服务时入口不显示）；项目行菜单加 `Worktrees…`；32 条 i18n 键 | `packages/ui/src/project-sidebar/{useManagedWorktrees.ts,ManagedWorktreesDialog.tsx,ProjectWorktreesEntry.tsx,ProjectNodeContent.tsx}`、两语言包 | 新增 1 条用例（分组、创建中无删除入口、占用数可点）；UI 全量 9408 passed |
| W4-2e 只读态（下一步） | worktree 被删（`useTaskWorktreePlacement().worktreeAvailable === false`）后任务转只读：现只算出了该状态，尚未并入 `workspaceReadOnlyReason`；另需 `ProjectNodeContent` 的行数豁免在拆分后再回收 | `App.tsx`（只读原因）、`app-shell/WorkspaceShellLayout.tsx` | 删除 worktree 后该任务不可再输入 |
| **W5 巡检（已完成，2026-11-20）** | 核对结论：执行目录与 workspace 的分离在 W1 已由 `project-storage.resolveDirectories` 保证（`root_path` = cwd，`workspace_path` = 项目根，仅在两者不同时返回 `cwd`）；Git / diff / checkpoint 等服务按调用方传入的 `workspacePath` 执行，与上游同构，**不由服务擅自回落到项目根**；UI 侧由 **W4-2c** 的 `taskCwd` 回落链（`tab.cwd → taskCwd → workspaceAbsPath`）收口 | 新增 1 条不变量用例：`project-storage/contract.test.ts`「worktree 任务的执行目录」 | `resolveSessionDirectories` 对 worktree 任务返回 `cwd`、普通任务不返回；`readTaskDirectories` 按 cwd 上报 |

**W2 已知缺件（已全部补齐，2026-11-20）**：
- **已补**：`terminalService.listTerminalIdsUnderPath`（2026-11-19；只按启动目录判定，shell 内 cd 不追踪）；
- **已补**：`quinAgentService.{releaseSessionsUnderDirectory, supportsWorktreeCwd, queryCommandResult}`；
- **已补**：`QuitBlockersChanged` 发送方（services `quitBlockerReporter` → desktop host → main `hostQuitBlockersMap`）；
- **本批顺带补的安全缺口**：`HOST_WORKTREE_COMMAND` Symbol 标记 + `assertNoHostOnlyWorktreeFields`，
  renderer/手机经 RPC 伪造 `createSession.cwd|worktreeCreation`、`forkAssistant.targetCwd` 一律拒绝。

### 2. 归档永久删除（D1–D4）

| 批次 | 内容 | 落点 | 验收 |
|---|---|---|---|
| **D1 迁移与复活屏障（已完成，2026-11-20）** | 迁移 `0026_session_permanent_deletion`：`session_purge`（删除凭据）+ `session_runtime_presence`（跨进程在场）+ 4 类复活屏障触发器（会话插入/子会话/任务关联/运行时在场）+ 10 张正文表 + 2 张工作流表 + 22 列产物引用的写入拦截；`quin-artifact://` 前缀已归一 | `apps/quin-cli/packages/adapters/src/storage/session-store/migrations/0026-session-permanent-deletion.ts`、`migrations.ts` | 6 条新用例（表/触发器存在、同 ID 复活被拒、父会话挂子被拒、正文写入被拒、迁移可重复执行）+ 既有 46 条 session-store 全绿 |
| **D1 删除编排（已完成，2026-11-20）** | contracts 增 `SessionDeletionSnapshot` / `SessionDeletionReference` 与 6 个端口方法；adapters 新建 `repositories/session-deletion.ts`：`listOwnedSessionTrees`（只沿附属会话展开，fork 不连带）、`purgeSessions`、`inspectSessionDeletion`（fork 谱系 / 13 处产物引用扫描 / 运行时在场 / pending work / revision）、`beginSessionDeletion`（CAS + 两段式）、`completeSessionDeletion`、运行时在场登记；store 接线并用 `runtimeOwnerId` 区分本进程与外部进程 | `contracts/src/interfaces/session-store.port.ts`、`adapters/.../repositories/session-deletion.ts`、`sqlite-session-store.ts` | 5 条编排用例（fork 不连带、revision 过期拒绝、外部进程在场拒绝、正常路径删净且凭据保留、本进程在场识别） |
| **D1 协议契约（已完成，2026-11-20）** | `quin-protocol-v4/session-data/contract.ts` 增 `v4SessionDeletionParams/Preview/ExecuteParams/Result` 四个 schema 与类型（预检含 `revision`、`retainedArtifacts`、`blockedReason`、`incomplete/completed`） | `packages/shared/src/quin-protocol-v4/session-data/contract.ts` | shared 全量 1493 passed；架构 0 violation |
| **D1 会话文件端口（已完成，2026-11-20）** | 新建 managed 模块 `adapters/src/storage/session-data-files/`（contract / example / test / module / CONTRACT.md + Node 实现）：`listSessionFiles` 枚举 `cli/{artifacts,exec,agents,sessions}/<sid>` 与 `{debug,rollout}/model-io-<sid>.jsonl`；`measure*` 用 lstat 不计符号链接；`removeSession` 支持 `retainedArtifactIds`（只留命中附件）；会话 ID 与记忆目录双重越界防护 | `adapters/src/storage/session-data-files/**`、`adapters/tests/session-data-files.test.ts` | 5 条行为用例（清单、整删幂等、按保留清单删、非法 ID、记忆目录越界） |
| **D1 协议接线（已完成，2026-11-20）** | 新建 `bootstrap/src/quin-protocol/session-data/permanent-deletion.ts`（预览：快照+文件清单合并、`revision` 二次哈希、blocked 判定；执行：`begin → release → removeSession(带 retained) → complete → forget`，失败保留 `deleting` 供重试）；`server-types` 加 `sessionDataFiles` 依赖；shared `V4_METHODS` 加 `sessionDeletionPreview/Execute`；`server.ts` 两个 case 注册 | `bootstrap/src/quin-protocol/session-data/permanent-deletion.ts`、`server-types.ts`、`server.ts`、`packages/shared/src/quin-protocol-v4/transport.ts` | CLI 全量编译通过；bootstrap v4 用例 543 passed |
| **D1 收尾（已完成，2026-11-20）** | `quin-protocol-entrypoint.ts` 注入 `createNodeSessionDataFiles({ cliStorageRoot: getCliStorageRoot(...), memoryRoot: resolveProjectMemoryRoot(...) })`；`session-data/` 子目录补齐为完整 managed 模块（contract / example / module / CONTRACT.md / index，契约测试移到 `tests/session-data/` 才真正被执行） | `bootstrap/src/quin-protocol-entrypoint.ts`、`bootstrap/src/quin-protocol/session-data/**`、`bootstrap/tests/session-data/**` | 协议层 5 条用例（预览合并磁盘清单、执行顺序、revision 过期、workspace 身份不符、已完成幂等）；**D1 全部完成** |
| **D2 存储层（已完成，2026-11-20）** | Host 迁移 `0012_task_permanent_deletion`（`task_purge` + 两条守护：pending 不能取消归档 / 已删 ID 不能复活）；空库时 tasks 尚未建表，改用 `ensureTaskPurgeGuards` 每次迁移收尾幂等补建；`ProjectRepository` 增 `listPermanentlyDeletedTaskIds` / `reservePermanentDeletion` / `releasePermanentDeletion` / `completePermanentDeletion`（含契约声明）；`PROJECT_MIGRATION_TABLES` 加 `task_purge` | `packages/services/src/project-storage/{schema,index,project-repository,repository-contract}.ts` | 3 条用例（未归档拒绝占住、pending 期间取消归档被拒、完成后清行留凭据且迟到 ACK 不能复活） |
| **D2 编排（已完成，2026-11-20）** | agent 服务增 `previewSessionDeletion` / `executeSessionDeletion`（走 `V4_METHODS.sessionDeletionPreview/Execute`，params 用 zod 校验）；任务服务增 `previewArchivedTaskDeletion` / `permanentlyDeleteArchivedTask`：预检叠加「未归档 → blockedReason=not-archived」，执行先 `reservePermanentDeletion`（同事务复核归档）→ 调 CLI → `deleted` 时 `completePermanentDeletion` + overlay + `task_deleted` 广播，`blocked` 时释放凭据；`ProjectRepository.isTaskArchived` 补契约 | `agent-runtime/{quinAgent,quinAgentService,quinTaskServiceAdapter}.ts`、`session/quinTaskService.ts`、`project-storage/{project-repository,repository-contract}.ts` | services 全量 3072 passed |
| **D2 收尾（已完成，2026-11-20）** | `IWindowControllerService` 增 `previewArchivedTaskDeletion` / `permanentlyDeleteArchivedTask`；desktop host 实现（按 address 解析 source → 调 taskService → 只有 `deleted` 才 `refreshSource`，刷新失败不改报删除失败） | `packages/services/src/window-controller/windowController.ts`、`desktop/src/host/windowHostControllerService.ts` | services 3072 + desktop 177 全绿；**D2 全部完成** |
| **D3 桥接层（已完成，2026-11-20）** | 新建 `project-sidebar/task-mutation.ts`：`mutateProjectTask`（archive/delete/rename/pin/mark-read/mark-unread，按 Quin 的 `setTaskArchived`、`unreadAt` 语义适配）+ `previewProjectTaskDeletion` / `permanentlyDeleteProjectTask`；UI 侧 `IQuinTaskService` 契约补两个删除方法。**controller 分支暂不接**：Quin 的 `IWindowControllerService` 仍是 `unknown` 占位契约，没有 `mutateTask` 可调（已在文件头注明前置） | `packages/ui/src/project-sidebar/{task-mutation.ts,contract.ts}` | UI 全量 9408 passed；lint/架构 0 |
| **D3 文案（已完成，2026-11-20）** | 从上游移植 50 条 `archives.*` 文案到两语言包（品牌词归一到 `Quin Work`），i18n 8754 键完全对齐 | `packages/ui/src/i18n/locales/{zh-CN,en-US}.ts` | `pnpm i18n:check` 0 问题 |
| **D3 弹窗预检机制（已完成，2026-11-20）** | `confirmDialogStore` 增 `confirmDisabled` / `prepare({signal, update})` / `startPreparation(identity)`（有 prepare 时初始禁用确认；每次请求独立 `AbortController`；StrictMode 双挂载只启动一次；检查中取消始终可用）；`ConfirmDialogHost` 用内容层 ref 触发（外层 effect 早于 Radix Portal 挂载）；`useConfirmChoice()` 新 hook 暴露完整 choice | `packages/ui/src/{store/confirmDialogStore.ts,ConfirmDialog.tsx,hooks/useConfirmDialog.ts}` | 4 条用例（初始禁用→检查后放开、只启动一次、检查中可取消、无 prepare 保持原行为）；UI 全量 9413 passed |
| **D3 依赖落地（已完成，2026-11-20）** | `project-sidebar/remoteHostLabel.ts`：Quin 的 `RemoteProjectHost.target` 是 `unknown`（未接远程目标投影），所以只用 `host.label`、缺省回退 `host.id`，不写四种不可达分支；`resolveRemoteWorkspaceSessionIdForTarget` Quin 已有（`hooks/useResolvedRemoteWorkspaceSessionId.ts`） | `packages/ui/src/project-sidebar/remoteHostLabel.ts` | 编译 / lint / 架构全绿 |
| **D3 状态机与面板（已完成，2026-11-20）** | `useArchiveManagement.ts`：冻结身份集合（确认时按 `archiveTaskKey` 去重且只取 `archived`）、逐项预检并在 `prepare` 里实时刷新三段明细、全程 `AbortController`（卸载即中止）、执行按 `operationId` 幂等、失败逐项归因；`ArchiveManagement.tsx`：搜索 / 排序 / 项目筛选（用 `buildArchiveGroups` + `buildArchiveProjectOptions`）、分组卡片、多选批量取消归档与永久删除、结果摘要。新增 3 条文案（searchPlaceholder / selectedCount / resultSummary），其余复用既有 `archives.*` | `packages/ui/src/project-sidebar/{useArchiveManagement.ts,ArchiveManagement.tsx,task-mutation.ts,remoteHostLabel.ts}` | UI 全量 9413 passed；i18n 8754 键对齐 |
| **D3 入口（已完成，2026-11-20）** | `QuinProjectSidebar` 加「归档管理」切换条：`archiveOpen` 是局部 state，**不新增 `ProjectSidebarView` 取值**（避免牵动视图偏好持久化与既有三视图语义）；归档模式下隐藏项目列表与「添加项目」按钮，内容区渲染 `ArchiveManagement`，`onSelectTask` 适配成侧栏的三参签名 | `packages/ui/src/project-sidebar/QuinProjectSidebar.tsx` | UI 全量 9413 passed；侧栏用例 6 条全绿 |
| D3 UI | `ConfirmDialog` 的 `prepareMountedContent/startPreparation/confirmDisabled`；`useArchiveManagement` 三段明细（将删除 / 将保留 / 不可删除） | `packages/ui/src/` | 预检在弹窗挂载后才启动；六类不可删除原因各有文案 |
| **D4 本地清理（主体已完成，2026-11-20）** | 永久删除成功后立即清理本地残留：`clearBrowserRecentVisitsForTask(workspaceIdentity || workspacePath, taskId)` + `removeTaskState(workspacePath, taskId, workspaceIdentity)`（后者同时清 composer 草稿桶）。**第三处 `forgetWorkspaceConversation` 缺前置**：Quin 的 `SessionDataLayer` 没有 `forget(sessionId)`（上游有），需先补数据层能力再接 | `packages/ui/src/project-sidebar/useArchiveManagement.ts` | UI 全量 9413 passed；lint/架构 0 |
| **D4 收尾（已完成，2026-11-20）** | `SessionDataLayer.forget(sessionId)`：立即丢弃该会话投影与请求态（清 keep-warm 定时器 + 移出 entries + close store），不等 keep-warm 到期；`forgetWorkspaceConversation(scope, sessionId)` 走 registry；删除成功后对本地任务调用（远程任务归远端 registry，本机没有它的 endpoint） | `packages/ui/src/v4/{sessionDataLayer,workspaceConnectionRegistry}.ts`、`packages/ui/src/project-sidebar/useArchiveManagement.ts` | UI 全量 9413 passed。**1.3.0 归档永久删除 D1–D4 全部完成** |

**边界（不可简化）**：保留树外 fork 子会话、被其它未删会话引用的附件、分享链接、外部引用；`operationId` 幂等；整操作持 `AbortController`。

### 3. 分享有效期 + 管理页（S1–S3）

| 批次 | 内容 | 落点 | 验收 |
|---|---|---|---|
| **S1 服务端（已完成，2026-11-19）** | 撤销改「可恢复」（`status=revoked` + `restored`）、`POST /shares/restorations`、`POST /shares/deletions`（永久删除）、`GET /shares/mine`（游标分页）、capabilities 的 `min_ttl_ms/max_ttl_ms`、发布时 `ttl_ms` 边界校验、`source_session_id`、3218/410 与 3217/409 | `packages/quin-server-cli/src/server-core/{shareStore,shareRoutes,shareWire,shareAudit}.ts`、`packages/shared/src/conversation-share.ts`、`packages/services/src/http/sharedToken.ts`、`packages/services/src/conversation-share/conversationShareHttpClient.ts` | 6 条 node:test 用例（撤销→410/3218→恢复→active、归属 403、永久删除、分页、TTL 边界） |
| **S2 前端有效期（已完成，2026-11-19）** | `ConversationShareExpiryPicker`（档位 = 常用 1h/1d/7d/30d ∩ 服务端 `[min,max]`，交集为空退化为默认单档）、预检结果下发 `ttlOptions/defaultTtlMs`、`draft.ttlMs` + `setTtlMs`、Dock 内渲染、发布请求与 attemptKey 带上 `ttlMs`、`source_session_id` | `packages/ui/src/ConversationShareExpiryPicker.tsx`、`conversationShareSelectionStore.ts`、`v4/{ConversationShareConfirmationDock,SessionPane}.tsx`、`services/conversation-share/{conversationShare,conversationShareService,conversationShareHttpClient}.ts`、两个语言包 | 3 条候选推导用例 + 既有 134 条分享 UI/服务用例；稳定引用测试通过（默认值用冻结常量） |
| **S3 服务层（已完成，2026-11-19）** | `IConversationShareService` 增 `listManagedShares / revokeManagedShare / restoreManagedShare / deleteManagedShare`；HTTP 客户端与四个门禁实现同步（手机远控全部 reject） | `services/src/conversation-share/{conversationShare,conversationShareService,conversationShareHttpClient,conversationShareConnectionScope}.ts`、`desktop/src/host/conversationShareAttachmentService.ts` | 类型系统强制收紧：漏实现任何宿主都编译失败 |
| S3 界面 | Web `packages/web/src/share-manage/` + `web-share` 路由 `/share/manage`（必须先于分享码解析匹配）；桌面 `SettingsShareManagement.tsx` + 设置分区 `shares` | `packages/web`、`packages/web-share`、`packages/ui/src/settings/` | 未开工 |

> 管理端点的路径取舍：沿用 Quin 既有的「写操作独立前缀」约定（闸门只按路径判断，
> 见 `sharedToken.ts`），因此是 `POST /shares/restorations` / `POST /shares/deletions`
> 而不是计划里的 `PATCH|DELETE /shares/mine/{id}`；语义与鉴权边界一致。

### 4. i18n 三语（I0–I3）

| 批次 | 内容 | 落点 | 验收 |
|---|---|---|---|
| I0 基础设施 | `SUPPORTED_LOCALES`、两个 zod enum **同批扩值**、`locale.ts` 原生语言名与前缀解析、`localeMessages` 合并回退、`ja-JP/ru-RU/ko-KR` 骨架、语言下拉遍历 | `packages/shared/src/{protocol,validationAppSettings,locale,localeMessages}.ts`、`ui/src/i18n/` | 读到 `ja-JP` 不触发 settingService 回默认值（否则下次写盘覆盖全部设置） |
| I1 上游共享 key | 6812 个共享 key 的三语值 | `ui/src/i18n/locales/` | key 集合与 en-US 对齐 |
| I2 Quin 独有 key | 1669 个 Quin 独有 key × 3 语言，品牌词 `Quin Work` / `Quin CLI` 不翻译 | 同上 | `pnpm i18n:check` 无缺口 |
| I3 习惯与巡检 | 周起点（en/ja/ko 周日、zh/ru 周一）、12/24 小时制补零、`:root:lang(ja|ko)` 字体栈、运行时长整秒化 | `timelineDates.ts`、`messageTimeLabel.ts`、`theme-tokens.css`、`lib/workDuration.ts` | 全语言实机巡检 |

### 5. Extension Host P5（E0–E5）

**现状：Quin 完全没有扩展宿主**（`packages/shared/src/extension-host`、`desktop/src/extension-host`、`services/src/extensions`、`ui/src/extension-slots` 均不存在）。
P5 的 `sessions.*` 19 项能力建立在 P0–P4 之上，且依赖 session-control 与 app-control（两者也未开工）。因此排期必须是：

| 批次 | 内容 | 规模 |
|---|---|---|
| E0（P0） | `shared/src/extension-host/` 28 文件（manifest/slots/capabilities/contributions/…）；先剥掉 `module.ts` 里对 `session-control`、`plugin-host-queries` 的 requires | ~22 文件 |
| E1（P1） | `desktop/src/extension-host/` + `main/extensionHostSupervisor.ts` + tsup 目标 / tsconfig / 产物清单 | ~15 新 + 6 改 |
| E2（P2/P2b） | `services/src/extensions/` 只读子集 + 数据泵（contextPump/generationPump）+ CLI context-composition | ~18 新 + CLI 13 |
| E3（P3） | `ui/src/extension-slots/` 32 文件 + 5 个插槽接线 + 沙箱 `contentKind:"extension"` | 32 新 + 15 接线 |
| E4（P4） | `settings.*`、`plugins/readUserOptions`、`composer.mention`、`file.viewer`、`nav.primary`、日志控制台 | 跨栈 |
| E5（P5） | `sessions.*` 19 项 + grants/审计 + 插件项目 + `resolveInteraction`/`setPermissionMode` + `plugin-api` 类型包 | 跨栈 |

**同批前置**：`session-control`（1.2.0 的 2.3 项）与 `app-control`（1.6.0）——两者都未开工，需先排。

## 四、本轮落地明细（W1）

| 层 | 落点 | 内容 |
|---|---|---|
| shared | `src/managed-worktree/{layout,trust-identity,contract,index,module}.ts` + `CONTRACT.md` + `contract.example.ts` + `contract.test.ts` | 受管根 `<dataBaseDir>/.quin/worktrees/<bucket>/<name>`；Hook Trust identity 唯一 resolver；10 条单测 |
| shared | `src/git.ts` | `ManagedWorktreeInfo/Entry/TaskRef/Error/StartRefs/Creation/Settlement`、`MANAGED_WORKTREE_OUTPUT_LIMIT` |
| shared | `src/channels.ts` | `ServiceChannels.ManagedWorktrees`、`HostEvents.QuitBlockersChanged` |
| shared | `src/quin-protocol-v4/command.ts` | `COMMAND_QUERY_UNAVAILABLE_REASON` |
| shared | `src/quin-task-types-core.ts` | `QuinTaskMeta.cwd / worktreeRoot` |
| services | `src/git/managed-worktree/`（6 文件） | `createGitWorktreeRepo`：list/create/remove/prune/listStartRefs/isDirty/resolveManagedWorktree；porcelain 解析 |
| services | `src/git/providers/gitCommandProvider.ts` | 增加 `onOutput` 逐块回调 |
| services | `src/managed-worktree-tasks/`（8 文件） | 创建/续跑/放弃/删除编排 + 删除租约闸门 |
| services | `src/project-storage/{schema,index,repository-contract,contract,project-repository,legacy-tasks}.ts` | 迁移 `0011_task_worktree_root`（`worktree_root` 列 + 部分索引）、`readTaskCwd`/`releaseReservedTask`/`listTasksByWorktree`、fork 继承父行 cwd、`resolveDirectories` 分离 workspace 与 cwd |
| services | `src/session/taskIndexRepo.ts` | 行投影补 `cwd/worktreeRoot` |
| 协议 | `src/quin-protocol-v4/{command,rows}.ts` | `worktreeCreationRecordSchema`、`forkTargetCwdSchema`、`createSession.cwd/worktreeCreation`、`forkAssistant.targetCwd`、`timelineMarker.worktreeCreated` |
| 分享 | `services/src/conversation-share/conversationSharePublicProjection.ts` | 公开投影显式剔除 `worktreeCreated`（本机路径与 git 输出不外泄），并加穷尽分支守卫 |
| 终端 | `services/src/terminal/{terminal,terminalService}.ts` | `listTerminalIdsUnderPath`（W2 前置缺件）：终端实例记录启动 cwd，只按启动目录判定归属 |
| 架构 | `architecture-policy.yaml` | 新增 `managed-worktree-shared/repo/tasks` 三个 managed 模块与两处行数豁免 |
| 测试 | 各模块 `contract.test.ts` | 16 条（含删除闸门、porcelain 解析） |

## 五、验证证据（2026-11-19）

```
pnpm run typecheck                                       EXIT 0（全量，含 ui/web/desktop）
pnpm run lint                                            0 error（145 warning，基线 147）
pnpm run architecture:check                              OK（0 violations / 0 new）
vitest packages/shared                                   1493 passed / 5 skipped
vitest packages/services                                 3058 passed / 74 skipped
新增/受影响用例（worktree 契约、porcelain、删除闸门、迁移号、分享投影、终端归属）  全部通过
```

> `packages/services/test/quinAgentProcessManager.test.ts` 有 2 条 **Windows 进程树回收超时**失败
> （`runtime process tree cleanup incomplete; remaining pid=…`）。该文件本轮未被改动，
> 失败点是子进程 kill 后的存活判定，属本机环境既有问题，与本次改动无关；
> 需要时可单独复跑该文件确认。
>
> **既有问题处理（2026-11-19）**
>
> 已修：
> 1. `packages/quin-server-cli` 的 `test` 脚本原本跑不起来（包内没装 vitest），改为显式调用根 `node_modules` 的 vitest/tsx。
> 2. 包内 vitest 会收集 node:test 风格用例并整文件报导入失败，已在 `vitest.config.ts` 排除；`ssoNext`（未迁移的官方 SSO 栈）同样排除。
> 3. **tar 盘符问题（真 bug）**：Windows 上 PATH 常被 Git 的 GNU tar 占据，它把 `C:` 当远程主机，绝对路径归档直接失败。`componentCache.extractArchiveSafely` 与两个测试文件改用 `resolveHostTarCommand()`（System32 bsdtar），并让测试用相对归档名。
> 4. `pnpm run i18n:check` 由 16 条问题降为 **0**：补齐 en-US 缺失的 14 条速度档位文案；`remote.action.none` 按「动态构造、渲染为空」的语义登记进 `DECLARED_EMPTY`。
> 5. 官方账号/团队/SCIM/SSO 鉴权栈的 19 个 node:test 文件（118 条用例）依赖已移除的 `adminCredential` 装配：默认脚本不再跑它们，另设 `test:legacy-official-auth` 备查（该栈按迁移红线不实现）。
>
> 6. `packages/quin-server-cli/test/cli.test.ts` 6 条 + `daemonRegistration.test.ts` 1 条由红转绿：根因是 `TEMP` 为 8.3 短路径（`AUT-DE~1`），CLI 更新路径会 `realpath` 归一 server root，而测试用未归一路径算控制管道名 → 连不上 `\\.\pipe\quin-server-<hash>`。测试改用 `resolveCanonicalServerLayout`。
> 7. `packages/services/test/quinAgentProcessManager.test.ts` 的「协议 close 后回收」由红转绿：Windows 对控制台进程的请求式 `taskkill`（无 `/F`）会被拒（"只能强制终止"），修复为**同预算内立即升级 `/F`**（`runWindowsTerminator` 内，仅作用于已确认存活的同一 PID）。
>
> 8. `apps/quin-cli` 子工作区 vitest 默认 5s 超时 → 真实拉起 AgentRuntime 的用例在负载高时"超时失败"；已在 `apps/quin-cli/vitest.config.ts` 对齐根配置的 30s（hook/test）。
> 9. `v4-native-queue.test.ts` 的 `editQueueItem` 断言仍按两参写：2.1 编辑态已改成 `(id, newText, config)` 三参，用例补上第三参（空配置对象）。
>
> 仍红（仅剩 1 条，已定位）：
> - `quinAgentProcessManager.test.ts` > 「app quit 会重试先前失败的进程树回收」：第二次 cleanup 时快照身份过期，
>   `deadlineSnapshotOnly` 路径拿不到可强杀目标（fail-closed 防 PID 复用），10s 后报残留。
>   要修必须先定义「重试时的身份复核语义」（父进程仍持有 ChildProcess 句柄能否作为唯一授权），
>   属于安全语义决策，单独一批处理。
>
> **`apps/quin-cli` 子工作区全量测试现状（2026-11-19 实测）**：`12060 passed / 122 skipped / 13 failed`，
> 另有 **182 个文件级失败**，几乎全是「No test suite found」——即 node:test 风格用例被 vitest 收集
> （与仓根已有 `nodeTestStyleTests` 分流是同一问题，子工作区还没做分流）。13 条真失败集中在
> `dynamic-workflow-runtime`（child-spawn-args / child-entry-file）与 `mcp-oauth-cross-process.e2e`。
> 本轮改动涉及的 `v4-*`、`worktree-cwd`、`v4-native-queue` 用例全绿。

## 六、未决与需要拍板

1. **W2 的终端查询端口**：`terminalService.listTerminalIdsUnderPath` 需要新增只读方法；是否接受在终端服务上开这个口子？
2. **W3 的协议兼容**：`createSession.cwd` 必须由 `capabilities.worktreeCwd` 门控；旧 CLI 静默丢弃字段，误发会让会话创建到主目录。
3. **D1/D2 迁移号**：CLI 用 `0026`、Host 用 `0012`（Host 本轮已占用 0011）。
4. **Extension Host**：P5 无法单独排期，需先接受 E0–E4 的完整投入，或明确「暂不做扩展生态」。
5. **i18n 翻译来源**：1669 × 3 条文案需人工复核品牌词；若走机翻，建议先出术语表。
