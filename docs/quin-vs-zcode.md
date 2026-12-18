# Quin Work 与上游产品的差异

> **口径**：Quin Work 从上游 **v3.17.2** 演进而来（2026-11 完成 v4 gateway / session lifecycle /
> 数据同步等批次迁移），2026-12-11 又完成 **v4.1.2 + v4.2.0** 的八批 76 项同步（缺陷修复、预览与附件、
> 桌面加固、多语言、模型供应商、浏览器接管、工作树与 Git、后台子代理 parked）。本文只写**差异**：
> 两边共有的能力（会话工作台、任务列表、Provider、插件 / MCP / 技能 / 命令 / 钩子、SSH / WSL 远程工作区、
> 数据同步）不在此重复。
>
> 判断依据是**目录与实现**，不是宣传口径：某能力没有同名目录 ≠ Quin 缺少该能力（见第二节）。

## 一、Quin 新增（上游没有对应实现）

| 能力 | 入口 | 代码位置 |
|---|---|---|
| 团队与成员（邀请 / 成员 / 团队项目） | 设置 → 基础设置 → 团队 | `packages/ui/src/settings/Team*.tsx` |
| 自托管实例接入（地址 / 令牌 / 浏览器登录） | 设置 → 数据与统计 → 自托管实例 | `settings/SelfHostedEntitlementSettingsSection.tsx`、`ui/src/selfHostedAccount/` |
| 数据导入（一次性导入旧数据） | 设置 → 数据与统计 → 数据导入 | `SettingsPage.tsx` 的 `dataImport` 分区 |
| 隐私面板（本机外发记录） | 设置 → 数据与统计 → 隐私 | `settings/PrivacySection.tsx` |
| 语音（转写 / 朗读 / 全局热键） | 设置 → 基础设置 → 语音 | `ui/src/voice/`、`settings/VoiceSettingsSection.tsx` |
| 桌面宠物 | 设置 → 基础设置 → 桌面宠物 | `ui/src/desktopPet/`、`settings/DesktopPetSettingsSection.tsx` |
| 资料库（Markdown 与文件、块级编辑） | 侧栏 → 资料库 | `ui/src/library/` |
| 白板 / 看板 | 工作区面板 | `ui/src/board/` |
| 皮肤与光效 | 设置 → 外观 / 皮肤 | `ui/src/skin/`、`theme-tokens.css` |
| 协作在线状态 | 会话内协作者指示 | `ui/src/collab/` |
| 手机远控：**局域网直连配对** | 侧栏手机图标 / 设置 → 移动端 | `desktop/src/main/desktopMobilePairing.ts`、`ui/src/MobilePairingPane.tsx` |
| 归档任务侧栏、手机端任务索引 | 侧栏 / 手机页 | `WorkspaceArchivedTasksFlatSection.tsx`、`WebRemoteControlTaskIndex*.tsx` |

**设置页分组取向也不同**：Quin 把「团队 / 个性化 / 语音 / 桌面宠物 / 归档管理」收进**基础设置**；
上游把个性化放在「Agent 能力」组，且没有 teams / voice / desktopPet 分区。

## 二、上游有、Quin 没有同名对应

| 上游模块 | 上游用途 | Quin 现状 |
|---|---|---|
| `settings-scope` | 设置页「按设备分组」的 Scope（每台设备的「用户 / 项目」） | **模块已迁入**（2026-11-12，纯模型 + 契约测试 + 架构策略）；按约束**未接设置页 UI**，界面仍是「user + tab 平铺」 |
| `workspace-config-catalog` | 按设备解析配置工作区服务 | **已迁入**（2026-11-12，`ui/src/workspace-config-catalog/`，含契约测试与架构策略登记）；设置页消费方尚未切换 |
| `project-workflow` | 工作流运行保存 / 再次运行 | **已迁入**（2026-11-12）：按上游「登记既有入口」的做法建模块（契约 + 契约测试 + 架构策略）；实现仍在 `components/workflow-timeline/WorkflowRunSaveControls.tsx` 与 `app-shell/WorkflowRunPaneSaveSlots.tsx`，调用路径不变 |
| `conversation-share-interaction` | 会话分享交互 | **已迁入（整体替换上游实现）**（2026-11-12）：浮窗 + 范围编辑事务 + 预检请求/响应；旧的选择 Dock / 遮罩 / reopen tab 已删除 |
| `composer-toolbar-layout` | Composer 工具栏布局契约 | **已迁入**（2026-11-12，纯类型登记 + 契约测试 + 架构策略） |
| `marketing-touch-contract` | 营销触点契约 | **已迁入**（2026-11-12，纯类型登记） |
| 监控遥测（`docs/monitoring`） | 账号级使用上报、错误详情上传 | **不整合**：保留本地诊断日志与 RPC 层遥测，但不做账号级监控上报 |

## 三、Quin 比上游更新的地方

1. **迁移基线**：v4 gateway 整体替换、session lifecycle（`getSessionLifecycle` / `close` / `discard` /
   `shutdown` / `releaseSessionRecord`）、数据同步模块（`packages/services/src/data-sync`、
   `packages/ui/src/data-sync`）。
2. **同步入口收敛**：技能 / MCP / 插件的设置页、Header、侧栏项目菜单共 5 处入口统一到数据同步弹窗，
   旧的三套远端同步弹窗与结果/选择列表组件全部下线；设备解析走「identity → 设备历史别名 → 连接档案」。
3. **手机远控可用性**：局域网配对服务由桌面端本地拉起（`entry-http` + 局域网 URL），不依赖云端 relay；
   本轮修掉了 `node:sqlite` 被构建工具剥掉 `node:` 前缀导致配对服务启动即崩的问题。
4. **主题一致性**：`dark:` 变体改为类驱动（`styles.css` 的 `@custom-variant dark`），
   系统偏好与应用主题不一致时不再错配（此前手机端空态品牌标会选中墨色 Q 画在深色底上）。
5. **门禁更严**：`pnpm typecheck` 覆盖 `desktop/tsconfig.main.json`（此前 `src/main` 的真实错误看不见）；
   CLI 三包（adapters / contracts / core）纳入根 vitest；`architecture:check`；媒体四件套补 `runtimeOutputSchema`
   并加了输出契约测试。
6. **fail-closed 默认**：TLS 只配一半直接启动失败、SCIM 未配置整组端点 503、托管策略未知键启动失败、
   `X-Forwarded-*` 默认不采信（详见根 README 的「Quin Work 命令行版」与 [self-hosting.md](self-hosting.md)）。

## 四、更「开发者容易接受」的方向

| 方向 | 具体做法 | 现状 |
|---|---|---|
| 本地优先、零云端依赖 | 手机远控走局域网直连；不带账号也能用本地工作台 | 已具备（配对服务 / 本地 CLI） |
| fail-closed 默认 | 半配置、拼错键、未声明的信任关系一律报错，不静默降级 | 已具备（TLS / SCIM / 托管策略 / 反代头） |
| 自托管与治理内建 | OIDC、SCIM 目录同步、MDM 模板生成（ADMX / mobileconfig）、审计 | 已具备（见根 README） |
| 门禁可验证 | 类型 / 架构 / 全量单测 / 契约测试分层；flake 用条件轮询修，而不是放宽断言 | 已具备（`docs/testing.md`） |
| 文档可发现 | README 功能概览、`docs/` 索引、本对比文档 | 本轮补齐 |

**建议的下一步**（按收益排序）：

1. **`settings-scope` 的 UI 接线**：模型已迁入，但按「设置页整体界面不可改版」的约束，
   Scope 菜单仍保持「user + tab 平铺」。要升级成按设备分组（每台设备的「用户 / 项目」），
   需要先明确设置页允许改动到什么程度；届时同步切换 `PluginScopeMenu` 与
   Skills / MCP / Plugins / Commands / Hooks / Subagents 六个分区的入参，
   数据同步入口也可从「连接档案反解设备」改回 `scope.syncSourceServerId`。
2. 把「删除源码文件 → 全量单测」的 pre-push 兜底，收窄成「删除文件所在目录的测试 + 受影响测试」，
   缩短推送反馈时间（当前一次全量约 15–20 分钟）。
3. 观察上游后续新增模块时，先按本文件的「登记既有入口」先例判断：能力若已存在（如 run 保存、
   工具栏布局），只补契约与架构登记，不搬实现。

---

最后更新：2026-12-11（对应 Quin Work v2.1.2；上游 v4.1.2 + v4.2.0 已全量同步）
