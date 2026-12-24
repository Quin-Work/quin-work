# 数据导入页改造（Qoder-CN 风格）+ 项目真实导入 + DeepSeek Reasonix 来源 — 完整方案

日期：2026-12-22　状态：待用户审核（只做了调研，未改源码）

## 0. 结论摘要

1. **现状**：Quin 的「设置 › 数据导入」`ExternalImportSection` 是「每个来源一行 + 只有一个『会话记录』复选框」的平铺结构；没有折叠、没有多类目、没有项目导入、没有已导入台账/逐条回执；来源共 10 个（claude-code/codex/kimi-code/zcode/workbuddy/qoder/minimax-code/trae/deepseek-harness/pi）。WorkBuddy 也只有会话导入，没有 Qoder 截图里的「定时任务 / 记忆 / Skill、MCP 连接器与插件」等类目。
2. **参考 Qoder-CN 页面（`C:\Users\Aut-Design\rea_analysis\Qoder-CN-数据导入页-实现分析与复刻指南.md`）**：页面是「按应用折叠行 + 类目 checkbox + 已选择 N 项 + 导入数据 + 重新检测」；每一类都有发现计数/禁用态/完成态文案。它的「项目空间」不是独立类目，而是并在「任务记录及项目空间」块里，会话用 `cwd/additionalDirectories` 驱动目标工作区「复用已有 / 新建」；全量台账 `sessionMigration.sqlite` 保证幂等增量。指南覆盖来源为 Quest / QoderWork / WorkBuddy / Codex / Cursor / Kiro IDE，**不含 Claude / Claude Code**。
3. **用户补充需求**：
   - 「项目」必须能真实导入 Quin Work（特别点名 Codex、Claude；参考指南没有这部分）。
   - 新增来源 **DeepSeek Reasonix Studio v2.61.0**，会话/项目以及类似 WorkBuddy 的其它类目（定时任务、记忆、Skill/MCP/插件）都能导入；UI 参照 Qoder-CN 截图效果。
4. **可行性结论**：可行，但需要把外部导入从「只有会话」升级为「多来源 × 多类目」的结构（共享类型、IPC、UI、主进程适配器、落库服务都要扩）。Reasonix 的数据全部是本地 JSON/JSONL/TOML/Markdown 文件，无 SQLite 主库，结构可读；其定时任务只有 `at` / `everySec`（无 cron），需要转换成 Quin 的 automation；`.env`/OAuth token 等密钥不导入。

## 1. Quin 现有实现关键事实（影响改造）

- UI：`packages/ui/src/settings/ExternalImportSection.tsx`（卡片「从应用导入」+ 重新检测 + 逐来源平铺行 + 底部报告）；`ExternalImportSourceRow.tsx`（图标徽章 + 来源名 + 已选择 N 项 + 「导入会话」按钮 + 固定类目「会话记录」checkbox + 匹配结果/未匹配目标下拉）。
- 共享类型：`packages/shared/src/platform.ts:697-846`（`ExternalImportSourceStatus` 只有 `sessions`；`ExternalImportRunRequest/Result` 只面向 `sessionItems`）；`externalImportSources.ts`（10 个来源枚举与标签映射）。
- 主进程：`packages/desktop/src/main/desktopExternalImport.ts`（`sourceDefinitions()` 是来源清单；inspect/scan-sessions/run 三个 IPC）；`packages/desktop/src/main/externalImport/`（adapter 接口 `ExternalSessionSourceAdapter`、注册表 `sessionSourceRegistry.ts`，现有 10 个来源适配器，其中 `trae: null`）。
- 落库：renderer 把 `sessionItems` 交给 `persistExternalSessions` → `quinTaskService.importExternalSessions` → `externalImportSessionService.ts`；确定性 taskId `${sourceId}-import-${sha256(sourceId:workspacePath:sessionId).slice(0,24)}`；目标工作区必须已存在（`workspace_path_missing` 跳过）；只写 session + task index + legacy 快照。
- **没有**项目/工作区导入；**没有**外部定时任务导入（Quin 自己有 `automation` / `automation_runs` 存于 tasks-index.sqlite，`shared/src/automation-types.ts`）；**没有**外部记忆导入（Quin 有 `services/src/memory`）；Skill/Commands/Plugins/MCP 的外部导入在另一个入口 `ExternalAgentImportDialog` + `settingsSyncService`（来源列表 `shared/src/settings-sync.ts` 含 qode/qodeCn/traeCn/codeBuddy 等，不含 WorkBuddy/Reasonix）。
- 现有约束/坑（改造需保留）：归属契约「renderer 传 sessionTargets、main 原样采信」、确定性 taskId 幂等、检测失败不能伪装为空、i18n 10 个 locale 同步、Windows 路径大小写归一化、单条坏文件吞掉不炸整页。

## 2. 目标 UI（参照 Qoder-CN 截图，用 Quin 现有设计系统组件实现）

- 页头：标题「数据导入」+ 描述「从其他应用导入新增内容；不建立自动同步，也不改动来源应用的数据。」（沿用现有 `externalImport.description` 语气）。
- 区块：**从应用导入** 卡片；右上「重新检测」（检测中 loading）。
- 应用行（收起态）：应用图标 + 名称，右侧「已选择 N 项」+「导入数据」按钮 + chevron。**默认全部收起**；点击行/chevron 展开。应用级「导入数据」按应用内已勾选类目整体执行。
- 展开态：每个类目一行 `Checkbox + 标题 + 动态描述`（发现 N 个新增…/没有发现新增…/正在检测…/已完成…/不支持原因），默认勾选所有可用类目；禁用类目保留显示（带原因 tooltip）。类目行示例：
  - 任务记录（发现 15 个新增任务记录。）
  - 项目（发现 N 个可导入项目。）
  - 定时任务（发现 1 个新增定时任务和 5 个新增执行记录；新导入的任务不会自动运行。）
  - 记忆（发现 4 条可导入记忆。）
  - Skill、MCP 连接器与插件（发现 2 个新增 Skill 和 1 个新增插件。）
- 状态/反馈：导入中、导入完成/部分失败/全部失败 toast 与行内完成态；重新检测清空完成态；检测中禁用 checkbox；无新内容禁用（tooltip）；导入完成后刷新侧栏/工作区。
- 尺寸/配色不照搬 Qoder 浅色示意图，按 Quin 设计 token（check 用现有 Checkbox 组件；展开行缩进、虚线分隔、muted 描述文字）。品牌图标：Reasonix 图标需新增（从其安装包/官网取色或本地打 SVG，避免远端）。

## 3. 数据模型与整体架构改造

### 3.1 共享契约（`packages/shared/src/platform.ts` + `externalImportSources.ts`）

新增统一多类目模型，保持已有会话字段向后兼容：

```ts
export type ExternalImportCategoryId =
  | "sessions"     // 任务记录
  | "projects"     // 项目 / 工作区
  | "automations"  // 定时任务
  | "memory"       // 记忆
  | "capabilities"; // Skill、MCP 连接器与插件

export interface ExternalImportCategoryStatus {
  supported: boolean;
  /** 不支持/禁用原因（如 memorySummaryOnly / notSupported / sourceUnreadable） */
  reason?: string;
  /** 发现的可导入数量（新增） */
  total: number;
  /** 已导入数量（用于幂等/无新内容判断） */
  imported?: number;
  /** 定时任务等摘要：如 runs 数、skills/mcp/plugins 分解 */
  breakdown?: Record<string, number>;
}
```

`ExternalImportSourceStatus` 增加 `categories: Record<ExternalImportCategoryId, ExternalImportCategoryStatus>`（保留旧 `sessions` 字段供过渡）。`ExternalImportSourceId` 增加 `"reasonix"`。`externalSessionImportSourceSchema` / 映射表同步增加 reasonix。新增各类导入请求/结果类型（按类目拆分），以及与参考指南对齐的 `SourceOverview`（total/imported/incrementalCount/unreachable）语义。

### 3.2 主进程

- 目录：`packages/desktop/src/main/externalImport/` 下按类目新增 provider 接口（或统一 `ExternalImportSourceAdapter` 扩展为 `listCategories()/scanCategory()/importCategory()`）；保留现有 session 解析器复用。
- `desktopExternalImport.ts`：`sourceDefinitions()` 加 `reasonix`；IPC 扩展为 inspect 返回多类目状态 + 每类目扫描 + 导入（含事件/进度回传 renderer，可先按类目同步返回结果）。
- 每个来源按能力声明类目：
  - 现有 10 个来源：会话维持现状；新增「项目」类目（见 §4）可按来源逐个开放（优先 Claude Code、Codex；其它有 cwd 的来源也可输出项目）；其余类目暂 `supported:false`（或只对确实可读的来源开放）。
  - `reasonix`：按 §5 实现 sessions/projects/automations/memory/capabilities。
- 幂等：沿用会话确定性 taskId；非会话类目需要轻量去重策略（见 §6）。

### 3.3 渲染层 / 服务层

- 将 `ExternalImportSection` 改造成多类目折叠列表；状态模型 `selected: Record<sourceId, Record<categoryId, boolean>>`；各来源行复用 `ExternalImportSourceRow`（重写）。
- 非会话类目导入复用/扩展 Quin 现有服务：
  - 定时任务 → 通过现有 automation 存储（tasks-index.sqlite；需复用/新增自动化服务 API）。
  - 记忆 → 复用 `packages/services/src/memory` 的写入 API（需确认公共接口）。
  - Skill / MCP / Plugins → 复用 `settingsSyncService` / `ExternalAgentImportDialog` 背后的资源导入能力（把外部源适配为 `ImportResourceCategory` 资源）。
- 导入结果：按类目 `imported / skipped / failed` 汇总 + 行内完成态；失败原因进日志（可后续补逐条 UI）。
- i18n：10 个 locale 同步新增 `externalImport.category.*`、动态计数文案、toast。

## 4. 「项目」真实导入设计（Codex / Claude / 其它来源）

- **数据来源**：
  - Claude Code：`~/.claude.json` 的 `projects` 键（各项目路径）+ `~/.claude/projects/<编码目录>/` 会话 jsonl 的 `cwd` 字段；现有 `claudeNativeSessionImportRepo` 的扫描结果可提供候选归属。
  - Codex：`~/.codex/sessions/.../rollout-*.jsonl` 的 session_meta/thread 记录里的 `cwd`（或 `~/.codex/state_5.sqlite` 的 threads.cwd），按唯一 cwd 聚合为项目；只出现在 rollout 中而无 state_5 的也要支持。
  - 其它来源：`qoder`/`zcode`/`kimi-code`/`pi`/`minimax-code`/`workbuddy` 等有 workspacePath/cwd 的复用现有候选 `workspacePath`；没有的不展示项目类目。
- **导入语义**：项目导入 = 在 Quin Work 登记/创建工作区入口（path 为根目录），**不复制磁盘文件**。
  - 复用现有工作区解析（路径归一化、Windows 大小写）；已存在则复用、不存在则创建（对应指南 `resolveImportedWorkspace` 的 `reusedPrimaryRoot | created` 语义）。
  - 幂等：按规范化路径判定，已存在不重复创建；改名可沿用目录名（如有外部项目名可带入）。
  - 失败不阻塞会话导入；会话导入的「未匹配工作区」目标选项应包含本批新建的项目。
- **UI**：来源展开后多一个类目「项目」（或并入「任务记录及项目空间」并在描述中说明），勾选即创建；成功 toast 显示「新建 X 个项目、复用 Y 个」。
- **前置调研（实施前需确认）**：Quin 工作区/项目列表的权威存储与创建接口（`lastWorkspaceSession` / `recentProjects` / workspace registry 具体服务）；Claude/Codex 的真实测试 fixture（用用户本机 `~/.claude`、`~/.codex` 验证）。

## 5. DeepSeek Reasonix Studio 来源设计（sourceId: `reasonix`，显示名「DeepSeek Reasonix」）

**数据根**：默认 Windows `%APPDATA%\reasonix`、macOS/Linux `~/.reasonix`；支持 `REASONIX_HOME`、`REASONIX_STATE_HOME`，以及 `<home>/config.toml` 的 `[storage].state`（读取可用轻量 TOML 解析或仅支持该键的文本解析）。检测以 `sessions/`、`projects/`、`schedules/`、`memory/`、`skills/` 等存在或会话文件计数为准；注意区分 `%APPDATA%\Reasonix Studio\...\logs`（非主数据，不要扫描）。

**类目映射（对应 WorkBuddy 四类目 + 项目）**：

| 类目 | Reasonix 数据 | 解析要点 |
| --- | --- | --- |
| 任务记录（sessions） | `<STATE>/sessions/*.jsonl` + `<stem>.jsonl.meta`；`<STATE>/projects/<slug>/sessions/*.jsonl` + meta | 排除 `.events.jsonl`、`.wire.jsonl`、`.adjudication.jsonl`、`.execution.jsonl`、`.conflicts.jsonl`、`.turns.jsonl`、锁/lease、subagents（第一版跳过）；每行 `provider.Message`（role user/assistant/tool/system、content、raw_content、tool_calls）；跳过 `local_only` 与 system；标题 `custom_title > topic_title > preview`；时间取 meta 的 created_at/updated_at 或消息 createdAt；priority `workspace_root` 作为候选工作区。`.jsonl` 损坏时记录并跳过（可选后续 replay `.events.jsonl`）。 |
| 项目 | `.meta.workspace_root`、`serve-workspaces.json` 的 `paths`、`desktop-projects.json` 的 `projects[].root` | 不要仅凭 `projects/<slug>` 反推路径（slug 有损）；只收集存在的目录作项目候选。 |
| 定时任务 | `<STATE>/schedules/schedules.json`（`schedules[]`、`runs[]`） | 触发只有 `at`（一次性）与 `every`（`everySec`+`anchor` 间隔），需转换为 Quin automation 的触发形式（间隔/一次性；若不支持则跳过并给原因）；导入 prompt/target.workspace/model/trigger；**不迁移** `grant`/`confirmed`/`budget` 自动授权；初始状态为暂停/禁用（「新导入的任务不会自动运行」）；`runs` 可忽略或按需转执行记录（第一版可只导 task 定义）。 |
| 记忆 | `<STATE>/memory/global/*.md`、`<STATE>/projects/<slug>/memory/*.md`（忽略 `MEMORY.md` 索引） | 每个 fact = YAML frontmatter + Markdown 正文；读取 name/title/description/type/fact_type/scope/importance/activation/created_at/updated_at + body；全局 vs 项目 scope 写对应 Quin 记忆库；指令文件 `REASONIX.md`/`AGENTS.md`/`CLAUDE.md`/`rules/` 第一版可不导或列为后续。 |
| Skill、MCP 连接器与插件 | Skill：`<HOME>/skills/<name>/SKILL.md`；MCP：`<HOME>/config.toml` 的 `[[plugins]]`（不是插件包！）+ 项目 `reasonix.toml`/`.mcp.json`；插件包：`<HOME>/plugin-packages.json` + `<HOME>/plugins/<name>/` | Skill 按 Agent Skills frontmatter 解析，复制整个 skill 目录（含 references/scripts）；MCP 解析 name/type/command/args/env/url/headers 等，**不导入 `.env` 真实密钥、不导入 `mcp-state` OAuth token**，导入后要求重新授权；插件包遍历 manifest（`reasonix-plugin.json` / `.claude-plugin/plugin.json` / `.codex-plugin/plugin.json`），只抽取 Quin 支持的 skills/MCP/commands/hooks，native runtime/interceptors/tools 跳过并报告「不支持」，数量按 skill/MCP/plugin 统计。 |

**明确不导**：`.env` 明文 key、`mcp-state` 的 oauth.json、`.lease.*`/锁、`.outputs`/`.blobs`（第一版可跳过图片）、`stats/`、`themes/`、`agent-presets/`（除非后续确认有映射）。`sessions-v4` 旧格式第一版不直接解析（提示先让 Reasonix 2.x 打开一次生成 `v4-<id>.jsonl`，或后续加 replay）。

**UI 文案示例**：`任务记录`「发现 N 个新增任务记录。」；`项目`「发现 N 个可导入项目。」；`定时任务`「发现 N 个新增定时任务和 M 个新增执行记录；新导入的任务不会自动运行。」；`记忆`「发现 N 条可导入记忆。」；`Skill、MCP 连接器与插件`「发现 N 个新增 Skill、M 个新增 MCP 连接器和 K 个新增插件。」。

## 6. 幂等与去重

- 会话：沿用确定性 taskId；但需修复规范路径不一致问题（同一工作区不同大小写/斜杠 → taskId 不同，可能重复导入）——建议 taskId 哈希前先按规范路径归一。
- 其它类目：第一版可按「来源内容指纹」（文件路径 + 内容 hash）记录到轻量导入台账（如 setting.json 的 `externalImportLedger` 或独立 JSON 文件，放在用户数据目录），或按目标侧同 ID/同路径已存在即跳过；返回 skipped 计数。Qoder 指南的 `sessionMigration.sqlite` 是重型做法，Quin 第一版可做简化版台账，但**不要写目标库就覆盖已有项**。

## 7. 分阶段实施建议（供审核后拆分）

- **P0（基础改造）**：共享类型多类目化；`ExternalImportSourceRow/Section` 改折叠 + 多类目 checkbox + 已选择计数 + 导入数据；i18n；现有 10 来源会话回归；Reasonix 来源探测 + 任务记录（sessions）+ 项目候选；Claude/Codex 项目类目真实导入；会话导入自动创建/复用工作区。
- **P1（Reasonix 其它类目）**：Reasonix 定时任务、记忆、Skill/MCP/插件（复用现有 memory / automation / settingsSync 服务）；台账幂等；完成态/toast。
- **P2**：其它来源（WorkBuddy/Codex 等）的其它类目对齐 Qoder（需要进一步调研 WorkBuddy 数据库结构与 Codex automations/memory/capabilities 源）；逐条回执/进度 UI、SSH 远端导入等。

## 8. 待用户审核确认

1. 来源「项目」类目语义：是否按「只登记/创建工作区入口、不复制文件」实现；是否作为独立 checkbox 类目（Recommended）还是并入「任务记录」块。
2. Reasonix 显示名（「DeepSeek Reasonix」/「DeepSeek Reasonix Studio」）与图标来源。
3. 定时任务转换：Quin automation 是否支持 `at` 一次性 + `everySec` 间隔；不支持时的降级（跳过并计数 vs 转 cron 近似）。
4. 是否允许把 `.env`/OAuth 等密钥**排除**在外（默认不导）并让用户导入后重新填写/授权。
5. P2 的其它来源其它类目（WorkBuddy/Codex 等）是否本期要一起做，还是先做 Reasonix。
