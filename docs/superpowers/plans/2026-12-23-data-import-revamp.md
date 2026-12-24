# 数据导入页改造（多来源 × 多类目 + 项目真实导入 + Reasonix 来源）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **执行方式（用户已指定）：** 每个 Task 先在 `D:\projects\Quin\quin-work\.superpowers\sdd\` 写 brief → 派 implementer 子代理 → 派 reviewer 子代理直接读改动文件复核 → Critical/Important 派 fix 子代理并复评 → 报告写 `.superpowers/sdd\data-import-task-<n>-report.md`，进度追加 `.superpowers/sdd\progress.md`。

**Goal:** 把「设置 › 数据导入」从「单类目会话导入」升级为 Qoder-CN 风格的「按应用折叠 + 多类目 checkbox + 已选择 N 项 + 导入数据 + 重新检测」多来源×多类目导入，新增 Reasonix 来源，并让「项目」类目真实登记到 Quin Work 的项目库（不复制磁盘文件）、让定时任务/记忆/Skill·MCP·插件可导入（密钥一律排除）。

**Architecture:** 共享契约（`@quin/shared`）先扩展多类目模型与 IPC 通道；Desktop main 负责读取外部来源目录/数据库、归一化条目、维护轻量导入台账（`external-import-ledger.json`）并暴露 `scanCategory / commitCategory`；renderer 只做选择、把 main 返回的结构化条目交给现有服务落库（`projectService.saveProject` / `quinAgentService.createAutomation + setAutomationEnabled` / `memoryService` / `settingsSyncService.importSelected`），成功后回写台账提交键；会话沿用既有确定性 taskId 链路。

**Tech Stack:** TypeScript、pnpm workspace、React（`packages/ui`）、Electron main + preload（`packages/desktop`）、Node services（`packages/services`，`node:sqlite`、`node:fs/promises`、`yaml`、`smol-toml`）、vitest、oxlint。

## Global Constraints

- **全程简体中文**：自然语言、代码注释、报告一律中文；技术术语（API、IPC、SQLite 等）保留英文。**新代码必须有中文注释**，**不得新增 `console.log`**。
- **禁止任何 git 操作**：不建分支、不提交、不 stash、不 reset、不跑 `git status`。工作区已有未提交改动（快捷键统一、WorkBuddy 图标、会议说话人 Task 1-18 等）**不得回退**。
- **所有文件操作使用完整绝对 Windows 路径**（如 `D:\projects\Quin\quin-work\packages\shared\src\platform.ts`）。
- **跨平台**：Windows / macOS / Linux 都可运行；路径分隔符、大小写、主目录差异必须在逻辑里处理，禁止写死 `\` 或 `/`。
- **不做远端请求**：Reasonix 图标用本地 SVG（`packages/ui/src/assets/import-source-icons/reasonix-color.svg`），任何来源探测与解析都不访问网络。
- **用户五项拍板（必须照做）**：
  1. 「项目」= 独立 checkbox 类目；导入 = 仅登记/创建工作区入口（存在复用、不存在新建），**不复制磁盘文件**；实现调用 `projectService.saveProject({ roots: [path], reuseExistingRoot: true })`。
  2. Reasonix 显示名固定 `Reasonix`，图标用本地蓝色 R 字标 SVG。
  3. 定时任务映射：`at` → 一次性（`recurring=false, maxRuns=1`）；`everySec ≥ 60` → minute 间隔（`ceil(everySec/60)`）；`< 60 秒` 或无法表达 → 跳过并计数；**不迁移** `grant/confirmed/budget`；导入后必须暂停（`create` 后立即 `setAutomationEnabled(..., false)`，因为 `AutomationRepo.create` 固定 `enabled=1, lifecycle_status='active'`）。
  4. `.env` / provider-keys / mcp-state OAuth token / credentials 等密钥**全部排除**；MCP 导入一律剔除 `env`、`headers`、`env_vars`、`staticEnv`、`staticHeaders` 等敏感字段，导入后由用户重新填写/授权。
  5. P2 本期一并做：WorkBuddy、Codex 等所有现有 10 个来源的其它类目，新增 Reasonix 只是多一个来源；不可支持/不可验证的来源必须在能力矩阵里写明原因（`supported:false, reason`）。
- **既有约束保持**：renderer 传入的 `sessionTargets` 由 main 原样采信；检测失败不得伪装成「0 条」；i18n 10 个 locale 必须同步；单条坏文件/坏库/坏行不能拖垮整页检测。
- **验证命令（每个 Task 结束都跑）**：
  - 受影响测试：`pnpm exec vitest run <spec files>`（在 `D:\projects\Quin\quin-work` 下）
  - Lint：`pnpm exec oxlint <changed files>`（0 error）
  - 类型检查：`pnpm exec tsc -b packages/<受影响的包>/tsconfig.json`（`shared` / `services` / `desktop` / `ui`；**改 preload 后必须** `pnpm exec tsc -b packages/desktop/tsconfig.preload.json`）
  - 改 i18n 后：`pnpm i18n:check`
- **发版提醒**：每次打 tag 前先提醒用户创建 `release-notes/<version>.md`（本计划不执行发版）。

## 能力矩阵（实现与文档共用）

| 来源 id | sessions | projects | automations | memory | capabilities |
| --- | --- | --- | --- | --- | --- |
| claude-code | 既有 | 有（`~/.claude.json` projects + 会话 cwd） | 不支持 | 不支持 | 有（agent `claudeCode`） |
| codex | 既有 | 有（`state_5.sqlite threads.cwd` + 会话 cwd） | 有（`~/.codex/sqlite/codex.db`） | 有（`memories_1.sqlite`） | 有（agent `codexCli`） |
| kimi-code | 既有 | 有（会话 cwd） | 不支持 | 不支持 | 不支持（`notSupported`） |
| zcode | 既有 | 有（会话 cwd） | 不支持 | 不支持 | 不支持（`notSupported`） |
| workbuddy | 既有 | 有（`workbuddy.db workspaces` + 会话 cwd） | 有（`workbuddy.db`） | 有（`~/.workbuddy/memory/*.md`） | 有（新 agent `workbuddy`） |
| qoder | 既有 | 有（会话 cwd） | 不支持 | 不支持 | 有（`qode` + `qodeCn`） |
| minimax-code | 既有 | 不支持（`workspacePathUnavailable`） | 不支持 | 不支持 | 不支持（`notSupported`） |
| trae | 会话不支持（`memorySummaryOnly`） | 不支持（`workspacePathUnavailable`） | 不支持 | 不支持 | 有（`traeCn`） |
| deepseek-harness | 既有 | 有（会话 cwd） | 不支持 | 不支持 | 不支持（`notSupported`） |
| pi | 既有 | 有（会话 cwd） | 不支持 | 不支持 | 不支持（`notSupported`） |
| reasonix | 新增 | 新增（meta/serve-workspaces/desktop-projects） | 新增（`schedules.json`） | 新增（frontmatter md） | 新增（新 agent `reasonix`） |

## 文件结构（新增/修改清单与职责）

**共享契约**
- 改 `D:\projects\Quin\quin-work\packages\shared\src\platform.ts`：`ExternalImportSourceId` 增 `reasonix`；新增类目枚举、类目状态、类目条目联合、scan/commit 请求结果；`ExternalImportSourceStatus` 增 `categories`；`ExternalImportPlatformCapability` 增 `scanCategory/commitCategory`。
- 改 `D:\projects\Quin\quin-work\packages\shared\src\externalImportSources.ts`：枚举与映射增 `reasonix`。
- 改 `D:\projects\Quin\quin-work\packages\shared\src\channels.ts`：两个新通道与 `PlatformChannelMap` 条目。
- 改 `D:\projects\Quin\quin-work\packages\shared\src\index.ts`：导出新类型。
- 改 `D:\projects\Quin\quin-work\packages\desktop\src\preload\index.ts`、`D:\projects\Quin\quin-work\packages\desktop\src\renderer\src\desktopPlatform.ts`：桥接新方法。

**主进程（Desktop main）**
- 新 `packages\desktop\src\main\externalImport\externalImportLedger.ts`：导入台账（读写/过滤/提交，损坏容错、原子写）。
- 新 `packages\desktop\src\main\externalImport\categoryRegistry.ts`：类目 provider 接口、注册表、默认不支持原因。
- 新 `packages\desktop\src\main\externalImport\reasonixPaths.ts`：Reasonix home/state 解析（`REASONIX_HOME` / `REASONIX_STATE_HOME` / `config.toml [storage].state` / 平台默认）。
- 新 `packages\desktop\src\main\externalImport\reasonixSessionAdapter.ts`：Reasonix 会话解析适配器；改 `sessionSourceRegistry.ts` 注册。
- 新 `packages\desktop\src\main\externalImport\projectCategory.ts`：项目候选聚合（会话 cwd + 各来源特有源）。
- 新 `packages\desktop\src\main\externalImport\sqliteReadOnly.ts`：`node:sqlite` 只读打开 + 查询封装的共用工具。
- 新 `packages\desktop\src\main\externalImport\reasonixScheduleMapper.ts` + `reasonixAutomationsProvider.ts`：Reasonix 定时任务映射与扫描。
- 新 `packages\desktop\src\main\externalImport\reasonixMemoryProvider.ts`：Reasonix 记忆扫描。
- 新 `packages\desktop\src\main\externalImport\capabilityCategory.ts`：来源 → settingsSync agent 映射与能力候选扫描。
- 新 `packages\desktop\src\main\externalImport\rruleSchedule.ts` + `codexAutomationsProvider.ts` + `workbuddyAutomationsProvider.ts`：Codex/WorkBuddy 定时任务。
- 新 `packages\desktop\src\main\externalImport\codexMemoryProvider.ts` + `workbuddyMemoryProvider.ts`：Codex/WorkBuddy 记忆。
- 改 `packages\desktop\src\main\desktopExternalImport.ts`：多类目 inspect、`scanCategory`/`commitCategory` handler、reasonix 来源定义。

**Services**
- 改 `packages\services\src\session\external-import\buildImportedExternalTaskFile.ts`：taskId 哈希前归一化路径。
- 新 `packages\services\src\session\external-import\normalizeImportedWorkspacePath.ts`：统一归一化 helper。
- 新 `packages\services\src\memory\projectMemoryWorkspaceId.ts`：由 workspacePath 计算记忆 workspaceId（与 CLI `resolveProjectMemoryRoot` 同口径）。
- 新 `packages\services\src\settings-sync\externalSyncPaths.ts`：`resolveReasonixHome` 等纯路径 helper。
- 改 `packages\services\src\settings-sync\settingsSyncService.ts`：新 agent（workbuddy/reasonix）来源表、插件 cache 布局、MCP 敏感字段剥离、`reasonixToml` 格式、plugin-packages 根、导出 `scanExternalSyncCapabilities`。
- 改 `packages\services\src\node.ts`：导出上述新 helper 与 scanner。
- 改 `packages\shared\src\settings-sync.ts`：`SettingsSyncAgent` 增 `workbuddy`、`reasonix`；更新 `packages\shared\test\settingsSync.test.ts` 列表。

**UI（Renderer）**
- 新 `packages\ui\src\settings\externalImportImportSources.ts`（或 `externalImportCategoryImport.ts`）：项目/自动化/记忆/能力的落库编排 helper（纯依赖注入，可单测）。
- 新 `packages\ui\src\settings\externalImportPresentation.ts`：类目顺序、默认勾选、已选择计数、状态文案键与参数、报告文案构建。
- 重写 `packages\ui\src\settings\ExternalImportSection.tsx`、`ExternalImportSourceRow.tsx`；可新增 `ExternalImportCategoryRow.tsx`。
- 新 `packages\ui\src\assets\import-source-icons\reasonix-color.svg`：蓝色 R 字标。
- 改 `packages\ui\src\i18n\locales\*.ts` 10 个 locale：新 `externalImport.*` 键与 `settingsSync.agent.workbuddy/reasonix`。
- 改 `packages\ui\src\settings\ExternalAgentImportDialog.tsx`：新 agent 显示名分支。

**测试与文档**
- `packages\desktop\test\externalImport*.test.ts`（台账/IPC/Reasonix/项目/自动化/记忆/能力/fixtures）。
- `packages\services\test\externalImportSessionService.test.ts`（追加路径归一化用例）、`projectMemoryWorkspaceId.test.ts`、`settingsSyncService.test.ts`（追加/更新）。
- `packages\ui\test\externalImportPresentation.test.ts`、`externalImportCategoryImport.test.ts`、`externalImportSection.test.tsx`。
- 文档与验收：`.superpowers\sdd\data-import-capability-matrix.md` + `data-import-task-16-report.md`，追加 `.superpowers\sdd\progress.md`。

---

### Task 1: 共享契约 + IPC 通道 + preload/平台桥（reasonix sourceId、多类目 scan/commit）

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\platform.ts`（约 L700-822、L1143 附近）
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\externalImportSources.ts`
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\channels.ts`（L334-340、L1206-1217）
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\index.ts`（L260-283）
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\preload\index.ts`（约 L90-100 类型导入、L455-461）
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\renderer\src\desktopPlatform.ts`（L75-81）

**Interfaces:**
- Consumes: 无（本任务先落地契约）。
- Produces（后续所有任务共用，名字必须逐字一致）:
  - `ExternalImportSourceId` 增加 `"reasonix"`。
  - `ExternalImportCategoryId = "sessions" | "projects" | "automations" | "memory" | "capabilities"`。
  - `ExternalImportCategoryStatus { supported: boolean; reason?: string; total: number; imported?: number; skipped?: number; breakdown?: Record<string, number> }`。
  - `ExternalImportSourceStatus.categories: Record<ExternalImportCategoryId, ExternalImportCategoryStatus>`。
  - `ExternalImportProjectItem { kind: "project"; key: string; path: string; name: string; exists: boolean }`。
  - `ExternalImportAutomationTrigger = { kind: "once"; atMs: number } | { kind: "interval"; intervalMinutes: number } | { kind: "daily"; hour: number; minute: number } | { kind: "weekly"; weekdays: number[]; hour: number; minute: number }`。
  - `ExternalImportAutomationItem { kind: "automation"; key: string; title: string; prompt: string; trigger: ExternalImportAutomationTrigger; workspacePath?: string }`。
  - `ExternalImportMemoryType = "user" | "feedback" | "project" | "reference" | "constraint"`。
  - `ExternalImportMemoryItem { kind: "memory"; key: string; title: string; description?: string; memoryType?: ExternalImportMemoryType; scope: "global" | "project"; workspacePath?: string; workspaceId?: string; fileName: string; content: string }`。
  - `ExternalImportCapabilityKind = "skill" | "command" | "plugin" | "mcp"`。
  - `ExternalImportCapabilityItem { kind: "capability"; key: string; capabilityKind: ExternalImportCapabilityKind; name: string; sourcePath: string; sourceScope: "global" | "project"; syncAgent: SettingsSyncAgent; targetScope: "global" | "project"; version?: string }`。
  - `ExternalImportCategoryItem = ExternalImportProjectItem | ExternalImportAutomationItem | ExternalImportMemoryItem | ExternalImportCapabilityItem`。
  - `ExternalImportCategoryScanRequest { sourceId: ExternalImportSourceId; category: ExternalImportCategoryId; workspacePath?: string }`。
  - `ExternalImportCategoryScanResult { sourceId: ExternalImportSourceId; category: ExternalImportCategoryId; supported: boolean; reason?: string; items: ExternalImportCategoryItem[]; skipped: number; breakdown?: Record<string, number> }`。
  - `ExternalImportCategoryCommitRequest { sourceId: ExternalImportSourceId; category: Exclude<ExternalImportCategoryId, "sessions">; keys: string[] }`。
  - `ExternalImportCategoryCommitResult { committed: number }`。
  - `ExternalImportPlatformCapability.scanCategory(request): Promise<ExternalImportCategoryScanResult>`、`commitCategory(request): Promise<ExternalImportCategoryCommitResult>`。
  - 通道：`PlatformChannels.ExternalImportScanCategory = "quin:external-import-scan-category"`、`PlatformChannels.ExternalImportCommitCategory = "quin:external-import-commit-category"`；`window.quin.externalImport.scanCategory/commitCategory`。

- [ ] **Step 1: 修改 `platform.ts` 类型契约**

在 `ExternalImportSourceId` 末尾加 `| "reasonix"`；在 `ExternalImportSourceStatus` 前新增类目类型；将 `ExternalImportSourceStatus` 改为：

```ts
export type ExternalImportCategoryId =
  | "sessions"
  | "projects"
  | "automations"
  | "memory"
  | "capabilities";

export interface ExternalImportCategoryStatus {
  supported: boolean;
  /** 不支持/禁用原因（如 notSupported / workspacePathUnavailable / memorySummaryOnly）。 */
  reason?: string;
  /** 未记账的新增数量。 */
  total: number;
  /** 台账里已提交的数量。 */
  imported?: number;
  /** 无法映射而被跳过的数量。 */
  skipped?: number;
  /** 类目细分（如定时任务 runs、能力的 skills/mcp/plugins）。 */
  breakdown?: Record<string, number>;
}

export interface ExternalImportSourceStatus {
  id: ExternalImportSourceId;
  detected: boolean;
  sourceDir: string;
  /** 旧字段保留（= categories.sessions 的旧形状投影），供既有调用方过渡。 */
  sessions: ExternalImportSessionStatus;
  categories: Record<ExternalImportCategoryId, ExternalImportCategoryStatus>;
}

export type ExternalImportAutomationTrigger =
  | { kind: "once"; atMs: number }
  | { kind: "interval"; intervalMinutes: number }
  | { kind: "daily"; hour: number; minute: number }
  | { kind: "weekly"; weekdays: number[]; hour: number; minute: number };

export interface ExternalImportProjectItem {
  kind: "project";
  key: string;
  path: string;
  name: string;
  exists: boolean;
}

export interface ExternalImportAutomationItem {
  kind: "automation";
  key: string;
  title: string;
  prompt: string;
  trigger: ExternalImportAutomationTrigger;
  workspacePath?: string;
}

export type ExternalImportMemoryType = "user" | "feedback" | "project" | "reference" | "constraint";

export interface ExternalImportMemoryItem {
  kind: "memory";
  key: string;
  title: string;
  description?: string;
  memoryType?: ExternalImportMemoryType;
  scope: "global" | "project";
  workspacePath?: string;
  /** 项目记忆的 Quin workspaceId（由 main 计算，renderer 直接用于写入）。 */
  workspaceId?: string;
  fileName: string;
  content: string;
}

export type ExternalImportCapabilityKind = "skill" | "command" | "plugin" | "mcp";

export interface ExternalImportCapabilityItem {
  kind: "capability";
  key: string;
  capabilityKind: ExternalImportCapabilityKind;
  name: string;
  sourcePath: string;
  sourceScope: "global" | "project";
  syncAgent: SettingsSyncAgent;
  targetScope: "global" | "project";
  version?: string;
}

export type ExternalImportCategoryItem =
  | ExternalImportProjectItem
  | ExternalImportAutomationItem
  | ExternalImportMemoryItem
  | ExternalImportCapabilityItem;

export interface ExternalImportCategoryScanRequest {
  sourceId: ExternalImportSourceId;
  category: ExternalImportCategoryId;
  /** 当前 workspace；用于附带扫描工作区级能力。 */
  workspacePath?: string;
}

export interface ExternalImportCategoryScanResult {
  sourceId: ExternalImportSourceId;
  category: ExternalImportCategoryId;
  supported: boolean;
  reason?: string;
  items: ExternalImportCategoryItem[];
  skipped: number;
  breakdown?: Record<string, number>;
}

export interface ExternalImportCategoryCommitRequest {
  sourceId: ExternalImportSourceId;
  category: Exclude<ExternalImportCategoryId, "sessions">;
  keys: string[];
}

export interface ExternalImportCategoryCommitResult {
  committed: number;
}
```

在文件顶部（与既有 import 同区）加入 `import type { SettingsSyncAgent } from "./settings-sync.js";`。`ExternalImportPlatformCapability` 增：

```ts
  /** 扫描一个非会话类目的新增条目（已按台账过滤）。 */
  scanCategory(
    request: ExternalImportCategoryScanRequest,
  ): Promise<ExternalImportCategoryScanResult>;
  /** renderer 落库成功后提交台账键，使下一次检测不再重复显示。 */
  commitCategory(
    request: ExternalImportCategoryCommitRequest,
  ): Promise<ExternalImportCategoryCommitResult>;
```

- [ ] **Step 2: 修改 `externalImportSources.ts`**

`externalSessionImportSourceSchema` 的 zod enum 末尾加 `"reasonix"`；`EXTERNAL_IMPORT_SESSION_SOURCE` 末尾加 `reasonix: "reasonix"`。

- [ ] **Step 3: 修改 `channels.ts`**

在 `ExternalImportRun` 后加：

```ts
  /** Renderer → Main：扫描某来源某一类目的新增可导入条目 */
  ExternalImportScanCategory: "quin:external-import-scan-category",
  /** Renderer → Main：renderer 落库成功后提交导入台账键 */
  ExternalImportCommitCategory: "quin:external-import-commit-category",
```

在 `PlatformChannelMap` 的 `ExternalImportRun` 条目后加：

```ts
  [PlatformChannels.ExternalImportScanCategory]: {
    request: ExternalImportCategoryScanRequest;
    response: ExternalImportCategoryScanResult;
  };
  [PlatformChannels.ExternalImportCommitCategory]: {
    request: ExternalImportCategoryCommitRequest;
    response: ExternalImportCategoryCommitResult;
  };
```

（在 channels.ts 的类型导入处补 `ExternalImportCategoryScanRequest/Result`、`ExternalImportCategoryCommitRequest/Result`。）

- [ ] **Step 4: 修改 `index.ts` 导出**

在 `ExternalImportSourceId` 等导出列表补充：`ExternalImportCategoryId`、`ExternalImportCategoryStatus`、`ExternalImportCategoryItem`、`ExternalImportProjectItem`、`ExternalImportAutomationItem`、`ExternalImportAutomationTrigger`、`ExternalImportMemoryItem`、`ExternalImportMemoryType`、`ExternalImportCapabilityItem`、`ExternalImportCapabilityKind`、`ExternalImportCategoryScanRequest`、`ExternalImportCategoryScanResult`、`ExternalImportCategoryCommitRequest`、`ExternalImportCategoryCommitResult`。

- [ ] **Step 5: 修改 preload 与 desktopPlatform**

preload 类型导入补 `ExternalImportCategoryScanRequest`、`ExternalImportCategoryCommitRequest`；`externalImport` 对象加：

```ts
    scanCategory: (request: ExternalImportCategoryScanRequest) =>
      ipcRenderer.invoke(PlatformChannels.ExternalImportScanCategory, request),
    commitCategory: (request: ExternalImportCategoryCommitRequest) =>
      ipcRenderer.invoke(PlatformChannels.ExternalImportCommitCategory, request),
```

`desktopPlatform.ts` 的 `externalImport` 映射加：

```ts
          scanCategory: (request) => window.quin.externalImport.scanCategory(request),
          commitCategory: (request) => window.quin.externalImport.commitCategory(request),
```

- [ ] **Step 6: 校验（此任务只有契约，无行为单测）**

Run:
```bash
cd /d/projects/Quin/quin-work && pnpm exec tsc -b packages/shared/tsconfig.json && pnpm exec tsc -b packages/desktop/tsconfig.preload.json && pnpm exec tsc -b packages/desktop/tsconfig.json
```
Expected: 全部 exit 0（若 desktop 因 main 尚未实现新 handler 而报缺方法，此时 `ExternalImportPlatformCapability` 的方法只在 preload 桥接对象用 `window.quin.externalImport`（类型来自 preload），不会要求 main；若出现 `desktopPlatform` 类型不匹配，按 `Window["quin"]` 实际类型补全同一实现即可）。

---

### Task 2: 主进程类目框架 + 导入台账 + Reasonix 根路径 + inspect/scan/commit IPC

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\externalImportLedger.ts`
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\categoryRegistry.ts`
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\reasonixPaths.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\desktopExternalImport.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportRunHandler.test.ts`（更新 inspect 字段断言）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportLedger.test.ts`

**Interfaces:**
- Consumes: Task 1 的类目类型、通道。
- Produces（后续任务使用）:
  - `externalImportLedger.ts`：
    - `type ExternalImportLedgerCategory = Exclude<ExternalImportCategoryId, "sessions">`
    - `function externalImportLedgerKey(sourceId, category, itemKey): string`（格式 `${sourceId}:${category}:${itemKey}`）
    - `function readExternalImportLedger(filePath: string): Promise<Record<string, number>>`
    - `function filterUncommittedItems<T extends ExternalImportCategoryItem>(items: readonly T[], ledger: Record<string, number>, sourceId, category): T[]`
    - `function countCommittedForCategory(ledger, sourceId, category): number`
    - `function commitExternalImportLedger(filePath: string, entries: readonly {sourceId, category, keys: string[]}[]): Promise<number>`（原子写：写临时文件 + `rename`，返回本次新增键数）
  - `categoryRegistry.ts`：
    - `interface ExternalImportCategoryScanContext { nowMs: number; workspacePath?: string }`
    - `interface ExternalImportCategoryProvider { sourceId; category: ExternalImportLedgerCategory; scan(ctx): Promise<{ items: ExternalImportCategoryItem[]; skipped: number; breakdown?: Record<string, number> }> }`
    - `const EXTERNAL_IMPORT_CATEGORY_PROVIDERS: ExternalImportCategoryProvider[]`（本任务为空数组，后续任务往里加）
    - `function resolveExternalImportCategoryProvider(sourceId, category): ExternalImportCategoryProvider | null`
    - `function resolveUnsupportedCategoryReason(sourceId, category): string`（默认 `"notSupported"`；读取 `EXTERNAL_IMPORT_CATEGORY_UNSUPPORTED_REASONS`，后续任务往里加：`minimax-code:projects`/`trae:projects` → `"workspacePathUnavailable"`）
  - `reasonixPaths.ts`:
    - `function parseReasonixStorageStateFromToml(text: string): string | undefined`
    - `function resolveReasonixRoots(input?: { home?: string; env?: NodeJS.ProcessEnv; platform?: NodeJS.Platform }): Promise<{ home: string; state: string }>`

- [ ] **Step 1: 写台账单测（先失败）**

`packages\desktop\test\externalImportLedger.test.ts`：

```ts
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { ExternalImportProjectItem } from "@quin/shared";
import {
  commitExternalImportLedger,
  countCommittedForCategory,
  filterUncommittedItems,
  readExternalImportLedger,
} from "../src/main/externalImport/externalImportLedger.js";

const dirs: string[] = [];
async function ledgerFile(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-external-ledger-"));
  dirs.push(dir);
  return join(dir, "external-import-ledger.json");
}

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("外部导入台账", () => {
  it("提交后同一键不再出现在新增里，并按来源+类目计数", async () => {
    const filePath = await ledgerFile();
    const items: ExternalImportProjectItem[] = [
      { kind: "project", key: "d:/a", path: "D:\\a", name: "a", exists: true },
      { kind: "project", key: "d:/b", path: "D:\\b", name: "b", exists: true },
    ];
    expect(await commitExternalImportLedger(filePath, [
      { sourceId: "claude-code", category: "projects", keys: ["d:/a"] },
    ])).toBe(1);
    const ledger = await readExternalImportLedger(filePath);
    expect(countCommittedForCategory(ledger, "claude-code", "projects")).toBe(1);
    expect(filterUncommittedItems(items, ledger, "claude-code", "projects").map((i) => i.key)).toEqual(["d:/b"]);
    // 不同来源互不影响
    expect(filterUncommittedItems(items, ledger, "codex", "projects")).toHaveLength(2);
  });

  it("损坏文件按空台账处理，写入前自动建目录并输出合法 JSON", async () => {
    const filePath = await ledgerFile();
    await writeFile(filePath, "{not-json", "utf-8");
    expect(await readExternalImportLedger(filePath)).toEqual({});
    await commitExternalImportLedger(filePath, [
      { sourceId: "codex", category: "memory", keys: ["m1"] },
    ]);
    const parsed = JSON.parse(await readFile(filePath, "utf-8")) as { version: number; entries: Record<string, number> };
    expect(parsed.version).toBe(1);
    expect(Object.keys(parsed.entries)).toEqual(["codex:memory:m1"]);
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportLedger.test.ts`
Expected: FAIL（模块不存在）。

- [ ] **Step 2: 实现 `externalImportLedger.ts`**

```ts
/**
 * 外部导入台账：记录 renderer 已成功落库的条目键，保证「检测 / 扫描」只展示新增项。
 *
 * 不是业务数据权威源：目标业务库（项目/自动化/记忆/技能）才是事实来源；台账只负责
 * 「别再重复展示同一条外部数据」。文件损坏按空台账处理（宁可多展示，不可拖垮整页）。
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type {
  ExternalImportCategoryId,
  ExternalImportCategoryItem,
  ExternalImportSourceId,
} from "@quin/shared";

export type ExternalImportLedgerCategory = Exclude<ExternalImportCategoryId, "sessions">;

interface ExternalImportLedgerFile {
  version: 1;
  entries: Record<string, number>;
}

export function externalImportLedgerKey(
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
  itemKey: string,
): string {
  return `${sourceId}:${category}:${itemKey}`;
}

export async function readExternalImportLedger(
  filePath: string,
): Promise<Record<string, number>> {
  try {
    const parsed = JSON.parse(await readFile(filePath, "utf-8")) as Partial<ExternalImportLedgerFile>;
    if (parsed.version !== 1 || typeof parsed.entries !== "object" || parsed.entries === null) {
      return {};
    }
    const entries: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed.entries)) {
      if (typeof value === "number" && Number.isFinite(value)) {
        entries[key] = value;
      }
    }
    return entries;
  } catch {
    return {};
  }
}

export function filterUncommittedItems<T extends ExternalImportCategoryItem>(
  items: readonly T[],
  ledger: Record<string, number>,
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
): T[] {
  return items.filter(
    (item) => ledger[externalImportLedgerKey(sourceId, category, item.key)] === undefined,
  );
}

export function countCommittedForCategory(
  ledger: Record<string, number>,
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
): number {
  const prefix = `${sourceId}:${category}:`;
  return Object.keys(ledger).filter((key) => key.startsWith(prefix)).length;
}

export async function commitExternalImportLedger(
  filePath: string,
  entries: ReadonlyArray<{
    sourceId: ExternalImportSourceId;
    category: ExternalImportLedgerCategory;
    keys: readonly string[];
  }>,
): Promise<number> {
  const ledger = await readExternalImportLedger(filePath);
  const now = Date.now();
  let added = 0;
  for (const entry of entries) {
    for (const key of entry.keys) {
      const fullKey = externalImportLedgerKey(entry.sourceId, entry.category, key);
      if (ledger[fullKey] === undefined) {
        ledger[fullKey] = now;
        added += 1;
      }
    }
  }
  if (added === 0) {
    return 0;
  }
  const payload: ExternalImportLedgerFile = { version: 1, entries: ledger };
  const tmpPath = `${filePath}.${process.pid}.${now}.tmp`;
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(tmpPath, `${JSON.stringify(payload, null, 2)}\n`, "utf-8");
  await rename(tmpPath, filePath);
  return added;
}
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportLedger.test.ts`
Expected: PASS（2 例）。

- [ ] **Step 3: 实现 `reasonixPaths.ts` 并补单测**

`packages\desktop\src\main\externalImport\reasonixPaths.ts`：

```ts
/**
 * DeepSeek Reasonix Studio 数据根解析。
 *
 * home：`REASONIX_HOME` > Windows `%APPDATA%\reasonix` / 其它平台 `~/.reasonix`；
 * state：`REASONIX_STATE_HOME` > `<home>/config.toml` 的 `[storage].state` > home。
 * 只识别 `[storage]` 段里的 `state` 键（轻量文本解析，不完整实现 TOML 语义），
 * 免得为一个键引入整份配置解析器并接受注释/多行等边界差异。
 */
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";

function stripTomlScalarQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function parseReasonixStorageStateFromToml(text: string): string | undefined {
  let inStorage = false;
  for (const rawLine of text.split(/\r?\n/u)) {
    const line = rawLine.replace(/#.*$/u, "").trim();
    if (!line) continue;
    if (line.startsWith("[") && line.endsWith("]")) {
      inStorage = line === "[storage]";
      continue;
    }
    if (!inStorage) continue;
    const match = /^state\s*=\s*(.+)$/u.exec(line);
    if (match?.[1]) {
      const value = stripTomlScalarQuotes(match[1]);
      if (value) return value;
    }
  }
  return undefined;
}

export async function resolveReasonixRoots(input: {
  home?: string;
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
} = {}): Promise<{ home: string; state: string }> {
  const env = input.env ?? process.env;
  const platform = input.platform ?? process.platform;
  const userHome = input.home ?? homedir();
  const explicitHome = env.REASONIX_HOME?.trim();
  const home = explicitHome
    ? resolve(explicitHome)
    : platform === "win32"
      ? join(env.APPDATA?.trim() || join(userHome, "AppData", "Roaming"), "reasonix")
      : join(userHome, ".reasonix");
  const explicitState = env.REASONIX_STATE_HOME?.trim();
  if (explicitState) {
    return { home, state: resolve(explicitState) };
  }
  try {
    const stateFromConfig = parseReasonixStorageStateFromToml(
      await readFile(join(home, "config.toml"), "utf-8"),
    );
    if (stateFromConfig) {
      return { home, state: isAbsolute(stateFromConfig) ? resolve(stateFromConfig) : resolve(home, stateFromConfig) };
    }
  } catch {
    // 没有 config.toml 或不可读：state 默认就是 home。
  }
  return { home, state: home };
}
```

补测（可放在 `packages\desktop\test\externalImportReasonixPaths.test.ts`）：

```ts
import { describe, expect, it } from "vitest";
import { parseReasonixStorageStateFromToml } from "../src/main/externalImport/reasonixPaths.js";

describe("Reasonix 根路径解析", () => {
  it("只读取 [storage] 段的 state，忽略其它段与注释", () => {
    const text = [
      "[other]",
      'state = "wrong"',
      "[storage]",
      'cache = "c" # comment',
      'state = "D:/reasonix-state" # 自定义',
      "[storage.extra]",
      'state = "nested"',
    ].join("\n");
    expect(parseReasonixStorageStateFromToml(text)).toBe("D:/reasonix-state");
  });
  it("没有 state 或只有其它段时返回 undefined", () => {
    expect(parseReasonixStorageStateFromToml('[theme]\nstate = "x"')).toBeUndefined();
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportReasonixPaths.test.ts`
Expected: PASS（2 例）。

- [ ] **Step 4: 实现 `categoryRegistry.ts`**

```ts
/**
 * 外部导入「多类目」provider 注册表。
 *
 * mock 约定：每个类目 provider 只做「读取 + 归一化」，不写任何业务库；
 * 台账过滤、是否受支持、IPC 胶水统一由 desktopExternalImport.ts 处理。
 */
import type {
  ExternalImportCategoryId,
  ExternalImportCategoryItem,
  ExternalImportSourceId,
} from "@quin/shared";

export type ExternalImportLedgerCategory = Exclude<ExternalImportCategoryId, "sessions">;

export interface ExternalImportCategoryScanContext {
  nowMs: number;
  /** 当前 workspace（用于附带扫描工作区级能力/项目过滤）。 */
  workspacePath?: string;
}

export interface ExternalImportCategoryProvider {
  sourceId: ExternalImportSourceId;
  category: ExternalImportLedgerCategory;
  scan(context: ExternalImportCategoryScanContext): Promise<{
    items: ExternalImportCategoryItem[];
    skipped: number;
    breakdown?: Record<string, number>;
  }>;
}

/** 各任务向此数组注册 provider（顺序无关，按 sourceId+category 查找）。 */
export const EXTERNAL_IMPORT_CATEGORY_PROVIDERS: ExternalImportCategoryProvider[] = [];

/** 明确不支持的原因；未列出的缺省为 notSupported。 */
export const EXTERNAL_IMPORT_CATEGORY_UNSUPPORTED_REASONS: Partial<
  Record<`${ExternalImportSourceId}:${ExternalImportLedgerCategory}`, string>
> = {
  "minimax-code:projects": "workspacePathUnavailable",
  "trae:projects": "workspacePathUnavailable",
};

export function resolveExternalImportCategoryProvider(
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
): ExternalImportCategoryProvider | null {
  return (
    EXTERNAL_IMPORT_CATEGORY_PROVIDERS.find(
      (provider) => provider.sourceId === sourceId && provider.category === category,
    ) ?? null
  );
}

export function resolveUnsupportedCategoryReason(
  sourceId: ExternalImportSourceId,
  category: ExternalImportLedgerCategory,
): string {
  return EXTERNAL_IMPORT_CATEGORY_UNSUPPORTED_REASONS[`${sourceId}:${category}`] ?? "notSupported";
}
```

- [ ] **Step 5: 改造 `desktopExternalImport.ts` 支持多类目 inspect + scanCategory/commitCategory**

要点：
1. `sourceDefinitions()` 改为 async：在现有 10 个来源后追加：

```ts
    {
      id: "reasonix",
      dir: (await resolveReasonixRoots()).home,
      sessionDir: join((await resolveReasonixRoots()).state, "sessions"),
    },
```
（先 `const reasonix = await resolveReasonixRoots();` 再用，避免读两次。）
2. 新增常量与工具：

```ts
const LEDGER_CATEGORIES: ExternalImportLedgerCategory[] = [
  "projects",
  "automations",
  "memory",
  "capabilities",
];

function ledgerFilePath(): string {
  return join(getAppConfigDir(), "external-import-ledger.json");
}

function categoryStatusFromSessions(sessions: ExternalImportSessionStatus): ExternalImportCategoryStatus {
  return sessions.supported
    ? { supported: true, total: sessions.count }
    : { supported: false, reason: sessions.reason, total: sessions.count };
}

async function inspectCategoryStatus(params: {
  sourceId: ExternalImportSourceId;
  category: ExternalImportLedgerCategory;
  nowMs: number;
  ledger: Record<string, number>;
}): Promise<ExternalImportCategoryStatus> {
  const provider = resolveExternalImportCategoryProvider(params.sourceId, params.category);
  const imported = countCommittedForCategory(params.ledger, params.sourceId, params.category);
  if (!provider) {
    return {
      supported: false,
      reason: resolveUnsupportedCategoryReason(params.sourceId, params.category),
      total: 0,
      ...(imported > 0 ? { imported } : {}),
    };
  }
  try {
    const scan = await provider.scan({ nowMs: params.nowMs });
    const items = filterUncommittedItems(scan.items, params.ledger, params.sourceId, params.category);
    return {
      supported: true,
      total: items.length,
      ...(imported > 0 ? { imported } : {}),
      ...(scan.skipped > 0 ? { skipped: scan.skipped } : {}),
      ...(scan.breakdown ? { breakdown: scan.breakdown } : {}),
    };
  } catch (error) {
    logger.warn("[external-import] 类目检测失败", {
      sourceId: params.sourceId,
      category: params.category,
      error: error instanceof Error ? error.message : String(error),
    });
    return { supported: true, total: 0, ...(imported > 0 ? { imported } : {}) };
  }
}
```
3. `inspectSource` 返回 `categories`：

```ts
async function inspectSource(source: SourceDefinition): Promise<ExternalImportSourceStatus> {
  const nowMs = Date.now();
  const ledger = await readExternalImportLedger(ledgerFilePath());
  const [detected, sessions] = await Promise.all([pathExists(source.dir), inspectSessions(source)]);
  const nonSessionStatuses = await Promise.all(
    LEDGER_CATEGORIES.map((category) =>
      inspectCategoryStatus({ sourceId: source.id, category, nowMs, ledger }),
    ),
  );
  const categories: Record<ExternalImportCategoryId, ExternalImportCategoryStatus> = {
    sessions: categoryStatusFromSessions(sessions),
    projects: nonSessionStatuses[0]!,
    automations: nonSessionStatuses[1]!,
    memory: nonSessionStatuses[2]!,
    capabilities: nonSessionStatuses[3]!,
  };
  return { id: source.id, detected, sourceDir: source.dir, sessions, categories };
}
```

4. 新增两个 handler（在 `registerDesktopExternalImportIpc` 内）：

```ts
  ipcMain.handle(
    PlatformChannels.ExternalImportScanCategory,
    async (_event, request: ExternalImportCategoryScanRequest): Promise<ExternalImportCategoryScanResult> => {
      const base = { sourceId: request.sourceId, category: request.category };
      if (request.category === "sessions") {
        return { ...base, supported: true, items: [], skipped: 0 };
      }
      const provider = resolveExternalImportCategoryProvider(request.sourceId, request.category);
      if (!provider) {
        return {
          ...base,
          supported: false,
          reason: resolveUnsupportedCategoryReason(request.sourceId, request.category),
          items: [],
          skipped: 0,
        };
      }
      try {
        const scan = await provider.scan({
          nowMs: Date.now(),
          ...(request.workspacePath ? { workspacePath: request.workspacePath } : {}),
        });
        const ledger = await readExternalImportLedger(ledgerFilePath());
        const items = filterUncommittedItems(scan.items, ledger, request.sourceId, request.category);
        return {
          ...base,
          supported: true,
          items,
          skipped: scan.skipped,
          ...(scan.breakdown ? { breakdown: scan.breakdown } : {}),
        };
      } catch (error) {
        logger.warn("[external-import] 类目扫描失败", {
          sourceId: request.sourceId,
          category: request.category,
          error: error instanceof Error ? error.message : String(error),
        });
        return { ...base, supported: true, items: [], skipped: 0 };
      }
    },
  );

  ipcMain.handle(
    PlatformChannels.ExternalImportCommitCategory,
    async (_event, request: ExternalImportCategoryCommitRequest): Promise<ExternalImportCategoryCommitResult> => {
      if (request.keys.length === 0) return { committed: 0 };
      const committed = await commitExternalImportLedger(ledgerFilePath(), [
        { sourceId: request.sourceId, category: request.category, keys: request.keys },
      ]);
      return { committed };
    },
  );
```
5. import 区补：`ExternalImportCategoryCommitRequest/Result`、`ExternalImportCategoryId`、`ExternalImportCategoryScanRequest/Result`、`ExternalImportCategoryStatus`、`ExternalImportSessionStatus`，`getAppConfigDir` 从 `@quin/services/node` 导入，`logger` 从 `../logger.js` 导入（路径按现有 main 模块惯例）。`inspectSource` 调用处 `sourceDefinitions()` 变成 `await sourceDefinitions()`（`const sources = await Promise.all((await sourceDefinitions()).map(inspectSource));`）。

- [ ] **Step 6: 更新 `externalImportRunHandler.test.ts`**

把「检测结果只有会话一个类别」的用例改为允许并断言 `categories`：

```ts
    expect(Object.keys(inspect.sources[0] ?? {}).sort()).toEqual([
      "categories",
      "detected",
      "id",
      "sessions",
      "sourceDir",
    ]);
    expect(inspect.sources[0]?.categories.sessions).toEqual(
      inspect.sources[0]?.sessions.supported
        ? { supported: true, total: inspect.sources[0]?.sessions.count }
        : { supported: false, reason: inspect.sources[0]?.sessions.reason, total: inspect.sources[0]?.sessions.count },
    );
```
（同时把 inspect 类型断言补上 `categories: Record<string, { supported: boolean; total: number; reason?: string }>`。）另外该测试文件要设置 `process.env.REASONIX_HOME = join(FIXTURE_HOME, ".reasonix")`（在 `registerHandlers` 里或 `beforeEach`；`afterEach` 还原），并断言 `inspect.sources` 包含 id `reasonix`（fixture 无目录时 `detected=false`）。

Run:
```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run packages/desktop/test/externalImportLedger.test.ts packages/desktop/test/externalImportReasonixPaths.test.ts packages/desktop/test/externalImportRunHandler.test.ts && pnpm exec tsc -b packages/desktop/tsconfig.json
```
Expected: 全部 PASS，tsc 0 错。

---

### Task 3: 会话 taskId 路径归一化（修复同工作区不同写法会生成不同 taskId）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\services\src\session\external-import\normalizeImportedWorkspacePath.ts`
- Modify: `D:\projects\Quin\quin-work\packages\services\src\session\external-import\buildImportedExternalTaskFile.ts`（L17-27）
- Test: `D:\projects\Quin\quin-work\packages\services\test\externalImportSessionService.test.ts`（追加用例）

**Interfaces:**
- Consumes: 无。
- Produces: `normalizeImportedWorkspacePathForHash(workspacePath: string, platform?: NodeJS.Platform): string`（用于哈希前归一；渲染/落库元数据里的 `workspacePath` 仍用调用方原值，不改变归属）。

- [ ] **Step 1: 写失败用例**

在 `externalImportSessionService.test.ts` 的 describe 内追加：

```ts
  it("同一工作区的不同路径写法（尾部斜杠/重复斜杠）生成相同 taskId", async () => {
    const { buildImportedExternalTaskId } = await loadModules();
    const workspacePath = makeTempDir("quin-external-import-normalize-");
    const variant = `${workspacePath}${workspacePath.includes("\\") ? "\\" : "/"}.${workspacePath.includes("\\") ? "\\" : "/"}`;
    expect(buildImportedExternalTaskId("qoder", workspacePath, "session-a")).toBe(
      buildImportedExternalTaskId("qoder", variant, "session-a"),
    );
    if (process.platform === "win32") {
      expect(buildImportedExternalTaskId("qoder", workspacePath, "session-a")).toBe(
        buildImportedExternalTaskId("qoder", workspacePath.toUpperCase(), "session-a"),
      );
    }
  });
```

Run: `pnpm exec vitest run packages/services/test/externalImportSessionService.test.ts`
Expected: FAIL（`variant` 与 `workspacePath` 哈希不同）。

- [ ] **Step 2: 实现归一化并接入**

`normalizeImportedWorkspacePath.ts`：

```ts
import { normalize, resolve } from "node:path";

/**
 * 导入 taskId 哈希前的规范路径：先 resolve 去掉 `.` / `..` / 尾部斜杠，再在 Windows 下转小写。
 * 只用于「身份键」，不改写实际落库的 workspacePath 元数据。
 */
export function normalizeImportedWorkspacePathForHash(
  workspacePath: string,
  platform: NodeJS.Platform = process.platform,
): string {
  const normalized = normalize(resolve(workspacePath));
  return platform === "win32" ? normalized.toLowerCase() : normalized;
}
```

`buildImportedExternalTaskFile.ts` 的 `buildImportedExternalTaskId` 改为：

```ts
export function buildImportedExternalTaskId(
  sourceId: ExternalImportSourceId,
  workspacePath: string,
  sessionId: string,
): string {
  const normalizedWorkspacePath = normalizeImportedWorkspacePathForHash(workspacePath);
  const digest = createHash("sha256")
    .update(`${sourceId}:${normalizedWorkspacePath}:${sessionId}`)
    .digest("hex")
    .slice(0, 24);
  return `${sourceId}-import-${digest}`;
}
```

Run: `pnpm exec vitest run packages/services/test/externalImportSessionService.test.ts && pnpm exec tsc -b packages/services/tsconfig.json`
Expected: PASS，tsc 0 错。

---

### Task 4: Reasonix 会话适配器 + 注册 + fixtures

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\reasonixSessionAdapter.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\sessionSourceRegistry.ts`
- Create fixtures: `D:\projects\Quin\quin-work\packages\desktop\test\fixtures\externalImport\home\.reasonix\sessions\rs-1.jsonl`、`...\rs-1.jsonl.meta`、`...\rs-1.events.jsonl`（sidecar，必须被忽略）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportReasonixSessionAdapter.test.ts`

**Interfaces:**
- Consumes: `ExternalImportedSession/Candidate`、`sessionImportUtils`、`sessionSourceAdapter`、`reasonixPaths.resolveReasonixRoots`。
- Produces:
  - `interface ReasonixSessionMeta { id?: string; name?: string; custom_title?: string; topic_title?: string; preview?: string; workspace_root?: string; created_at?: string; updated_at?: string }`
  - `extractReasonixConversation(entries, meta, filePath, fallbackTs): { sessionId; title?; workspacePath?; createdAt; updatedAt; messages }`
  - `listReasonixSessionFiles(state: string): Promise<string[]>`
  - `reasonixSessionAdapter`（注册进 `EXTERNAL_SESSION_SOURCE_ADAPTERS` 的 `reasonix`）

- [ ] **Step 1: 写失败用例**

`externalImportReasonixSessionAdapter.test.ts`：

```ts
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  extractReasonixConversation,
  listReasonixSessionFiles,
} from "../src/main/externalImport/reasonixSessionAdapter.js";

const dirs: string[] = [];
async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-reasonix-session-"));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("Reasonix 会话解析", () => {
  it("跳过 local_only / system / tool 与推理内容，保留 user/assistant", () => {
    const conv = extractReasonixConversation(
      [
        { role: "system", content: "sys" },
        { role: "user", content: "你好", createdAt: 1700000000000 },
        { role: "user", content: "本地注入", local_only: true, createdAt: 1700000000001 },
        { role: "assistant", content: "回复 A", reasoning_content: "思考过程", createdAt: 1700000000002 },
        { role: "tool", content: "tool output" },
        { role: "assistant", raw_content: "raw 回复", createdAt: 1700000000003 },
      ],
      { id: "rs-1", workspace_root: "D:\\work", created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-02T00:00:00Z" },
      "/any/rs-1.jsonl",
      1700000000000,
    );
    expect(conv.sessionId).toBe("rs-1");
    expect(conv.workspacePath).toBe("D:\\work");
    expect(conv.messages.map((m) => [m.role, m.content])).toEqual([
      ["user", "你好"],
      ["assistant", "回复 A\n\nraw 回复"],
    ]);
  });

  it("标题优先级 custom_title > topic_title > preview", () => {
    const base = { id: "s", created_at: "2024-01-01T00:00:00Z" };
    const entries = [{ role: "user", content: "hi" }];
    expect(extractReasonixConversation(entries, { ...base, custom_title: "自定义", topic_title: "主题", preview: "预览" }, "/x.jsonl", 1).title).toBe("自定义");
    expect(extractReasonixConversation(entries, { ...base, topic_title: "主题", preview: "预览" }, "/x.jsonl", 1).title).toBe("主题");
    expect(extractReasonixConversation(entries, { ...base, preview: "预览" }, "/x.jsonl", 1).title).toBe("预览");
  });

  it("目录列举只收主 jsonl，排除 sidecar 与 subagent-*", async () => {
    const state = await tempDir();
    await mkdir(join(state, "sessions"), { recursive: true });
    await mkdir(join(state, "projects", "proj", "sessions"), { recursive: true });
    await writeFile(join(state, "sessions", "a.jsonl"), "");
    await writeFile(join(state, "sessions", "a.jsonl.meta"), "{}");
    await writeFile(join(state, "sessions", "a.events.jsonl"), "");
    await writeFile(join(state, "sessions", "a.wire.jsonl"), "");
    await writeFile(join(state, "sessions", "a.execution.jsonl"), "");
    await writeFile(join(state, "sessions", "subagent-x.jsonl"), "");
    await writeFile(join(state, "projects", "proj", "sessions", "b.jsonl"), "");
    const files = (await listReasonixSessionFiles(state)).map((p) => p.replace(/\\/g, "/"));
    expect(files.map((p) => p.split("/").pop()).sort()).toEqual(["a.jsonl", "b.jsonl"]);
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportReasonixSessionAdapter.test.ts`
Expected: FAIL（模块不存在）。

- [ ] **Step 2: 实现适配器**

`reasonixSessionAdapter.ts`（完整代码）：

```ts
/**
 * DeepSeek Reasonix Studio 会话适配器。
 *
 * 只读主 `.jsonl` 与 `<stem>.jsonl.meta`：
 * - 忽略 `.events.jsonl` / `.conflicts.jsonl` / `.guardian.jsonl` / `.wire.jsonl` /
 *   `.adjudication.jsonl` / `.execution.jsonl` / `.turns.jsonl` 等 sidecar；
 * - 忽略 `subagent-*` 会话文件；`sessions-v4/` 旧格式不解析；
 * - 每行是 `provider.Message`：跳过 `local_only === true` 与 system/tool 角色；
 * - 标题优先级 `custom_title > topic_title > preview > 首条用户消息`。
 */
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import type {
  ExternalImportedSession,
  ExternalImportedSessionCandidate,
  ExternalImportedSessionMessage,
} from "@quin/shared";
import { resolveReasonixRoots } from "./reasonixPaths.js";
import {
  basenameWithoutExtension,
  extractTextFromContentBlocks,
  finalizeVisibleMessages,
  isObjectRecord,
  readJsonFile,
  readJsonLines,
  readTrimmedString,
  statOrNull,
  toTimestampMs,
  type JsonRecord,
  type RawVisibleMessage,
} from "./sessionImportUtils.js";
import {
  buildCandidate,
  deriveCandidateTitle,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";

const SOURCE_ID = "reasonix" as const;
const SIDECAR_SUFFIXES = [
  ".events.jsonl",
  ".conflicts.jsonl",
  ".guardian.jsonl",
  ".wire.jsonl",
  ".adjudication.jsonl",
  ".execution.jsonl",
  ".turns.jsonl",
];

export interface ReasonixSessionMeta {
  id?: string;
  name?: string;
  custom_title?: string;
  topic_title?: string;
  preview?: string;
  workspace_root?: string;
  created_at?: string;
  updated_at?: string;
}

function isReasonixMainSessionFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (!lower.endsWith(".jsonl")) return false;
  if (lower.startsWith("subagent-")) return false;
  return !SIDECAR_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

async function listJsonlInDir(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && isReasonixMainSessionFile(entry.name))
      .map((entry) => join(dir, entry.name))
      .sort((left, right) => left.localeCompare(right));
  } catch {
    return [];
  }
}

/** 列出 `<state>/sessions` 与 `<state>/projects/<slug>/sessions` 的主会话文件。 */
export async function listReasonixSessionFiles(state: string): Promise<string[]> {
  const files = await listJsonlInDir(join(state, "sessions"));
  const projectsDir = join(state, "projects");
  try {
    const projects = await readdir(projectsDir, { withFileTypes: true });
    for (const entry of projects) {
      if (!entry.isDirectory()) continue;
      files.push(...(await listJsonlInDir(join(projectsDir, entry.name, "sessions"))));
    }
  } catch {
    // 没有 projects 目录是常态
  }
  return files.sort((left, right) => left.localeCompare(right));
}

async function readReasonixMeta(filePath: string): Promise<ReasonixSessionMeta> {
  const raw = await readJsonFile(`${filePath}.meta`);
  if (!raw) return {};
  return raw as ReasonixSessionMeta;
}

export interface ReasonixConversation {
  sessionId: string;
  title?: string;
  workspacePath?: string;
  createdAt: number;
  updatedAt: number;
  messages: ExternalImportedSessionMessage[];
}

export function extractReasonixConversation(
  entries: readonly JsonRecord[],
  meta: ReasonixSessionMeta,
  filePath: string,
  fallbackTimestamp: number,
): ReasonixConversation {
  const raw: RawVisibleMessage[] = [];
  let createdAt = toTimestampMs(meta.created_at);
  let updatedAt = toTimestampMs(meta.updated_at);

  for (const entry of entries) {
    if (entry.local_only === true) continue;
    const role = readTrimmedString(entry.role);
    if (role !== "user" && role !== "assistant") continue;
    let text = extractTextFromContentBlocks(entry.content, ["text", "input_text", "output_text"]);
    if (!text) text = readTrimmedString(entry.raw_content) ?? "";
    if (!text) continue;
    const timestamp = toTimestampMs(entry.createdAt);
    if (timestamp !== undefined) {
      createdAt ??= timestamp;
      updatedAt = timestamp;
    }
    raw.push({ role, content: text, ...(timestamp !== undefined ? { timestamp } : {}) });
  }

  const messages = finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp);
  const explicitTitle =
    readTrimmedString(meta.custom_title) ??
    readTrimmedString(meta.topic_title) ??
    readTrimmedString(meta.preview);
  return {
    sessionId: readTrimmedString(meta.id) ?? basenameWithoutExtension(filePath, ".jsonl"),
    ...(explicitTitle ? { title: explicitTitle } : {}),
    ...(readTrimmedString(meta.workspace_root) ? { workspacePath: readTrimmedString(meta.workspace_root) } : {}),
    createdAt: createdAt ?? messages[0]?.timestamp ?? fallbackTimestamp,
    updatedAt: updatedAt ?? messages.at(-1)?.timestamp ?? fallbackTimestamp,
    messages,
  };
}

async function readReasonixConversation(filePath: string): Promise<ReasonixConversation> {
  const [entries, meta, fileStat] = await Promise.all([
    readJsonLines(filePath),
    readReasonixMeta(filePath),
    statOrNull(filePath),
  ]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  return extractReasonixConversation(entries, meta, filePath, fallbackTimestamp);
}

async function parseReasonixSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conv = await readReasonixConversation(candidate.sourcePath);
  if (conv.messages.length === 0) {
    throw new (await import("./sessionImportUtils.js")).emptySessionError(SOURCE_ID, candidate.sessionId);
  }
  const title = conv.title ?? deriveCandidateTitle(conv.messages);
  return {
    sourceId: SOURCE_ID,
    sessionId: candidate.sessionId,
    workspacePath: targetWorkspacePath,
    sourcePath: candidate.sourcePath,
    ...(title ? { title } : {}),
    createdAt: conv.createdAt ?? candidate.createdAt,
    updatedAt: conv.updatedAt ?? candidate.updatedAt,
    messages: conv.messages,
  };
}

async function currentSessionFiles(): Promise<string[]> {
  const { state } = await resolveReasonixRoots();
  return listReasonixSessionFiles(state);
}

export const reasonixSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: currentSessionFiles,
  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await currentSessionFiles(),
      readCandidate: async (filePath) => {
        const conv = await readReasonixConversation(filePath);
        if (conv.messages.length === 0) return null;
        const title = conv.title ?? deriveCandidateTitle(conv.messages);
        return buildCandidate({
          sourceId: SOURCE_ID,
          sessionId: conv.sessionId,
          sourcePath: filePath,
          ...(conv.workspacePath ? { workspacePath: conv.workspacePath } : {}),
          ...(title ? { title } : {}),
          createdAt: conv.createdAt,
          updatedAt: conv.updatedAt,
          messageCount: conv.messages.length,
        });
      },
    });
  },
  parse: parseReasonixSession,
};
```

注意：把 `emptySessionError` 改为在文件顶部静态 import（不要动态 import），这里写 `import { ..., emptySessionError, ... } from "./sessionImportUtils.js";` 并在 parse 中直接 `throw emptySessionError(SOURCE_ID, candidate.sessionId);`；`readFile` 若未用则删掉（oxlint 会报未使用）。

- [ ] **Step 3: 注册 adapter 并补 fixture**

`sessionSourceRegistry.ts`：import `reasonixSessionAdapter`，在对象里加 `reasonix: reasonixSessionAdapter,`。

fixture（`packages\desktop\test\fixtures\externalImport\home\.reasonix\sessions\`）：
- `rs-1.jsonl`：两行 JSON（role user "reasonix 第一条用户输入"、role assistant "reasonix 第一条助手回复"）
- `rs-1.jsonl.meta`：`{"id":"rs-1","custom_title":"Reasonix 会话","workspace_root":"D:\\reasonix-proj","created_at":"2026-12-01T00:00:00Z","updated_at":"2026-12-01T01:00:00Z"}`
- `rs-1.events.jsonl`：一行任意 JSON（用于验证 sidecar 被忽略）

Run: `pnpm exec vitest run packages/desktop/test/externalImportReasonixSessionAdapter.test.ts packages/desktop/test/externalImportRunHandler.test.ts`
Expected: PASS（Reasonix 适配器 3 例 + handler 既有用例）；随后在 `externalImportRunHandler.test.ts` 追加一个端到端用例：`invokeRun({sourceId:"reasonix", workspacePath:"D:\\target", sessionTargets:[{sessionId:"rs-1", workspacePath:"D:\\target"}]})` 得到 1 条 `sessionItems`，标题为 `Reasonix 会话`（注意 handler 测试里要设置 `REASONIX_HOME` 指向 fixture 的 `.reasonix`）。

---

### Task 5: 「项目」类目 provider（全部来源）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\sqliteReadOnly.ts`
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\projectCategory.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\categoryRegistry.ts`（注册 providers）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportProjectCategory.test.ts`

**Interfaces:**
- Consumes: `resolveExternalSessionSourceAdapter`、`reasonixPaths.resolveReasonixRoots`、`isObjectRecord/readJsonFile/pathExists`。
- Produces:
  - `sqliteReadOnly.ts`: `function readSqliteRows<T = Record<string, unknown>>(dbPath: string, sql: string): Promise<T[]>`（文件不存在/打不开/查询失败一律返回 `[]`，不抛）。
  - `projectCategory.ts`:
    - `function normalizeProjectCandidateKey(path: string, platform?: NodeJS.Platform): string`（`\`→`/`，去重复 `/`、尾 `/`、`.` 段；win32 或盘符路径下小写）
    - `async function scanProjectCandidates(params: { sourceId: ExternalImportSourceId; home?: string; env?: NodeJS.ProcessEnv; platform?: NodeJS.Platform }): Promise<ExternalImportProjectItem[]>`（只返回 `exists=true` 的目录去重候选）
    - `projectCategoryProviders: ExternalImportCategoryProvider[]`（对 11 个来源里除 `minimax-code`、`trae` 之外的 9 个注册）

- [ ] **Step 1: 写失败用例**

```ts
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { normalizeProjectCandidateKey } from "../src/main/externalImport/projectCategory.js";

const dirs: string[] = [];
async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("项目候选", () => {
  it("路径键折叠斜杠、尾斜杠与 Windows 大小写", () => {
    expect(normalizeProjectCandidateKey("D:\\Work\\Proj\\", "win32")).toBe("d:/work/proj");
    expect(normalizeProjectCandidateKey("d:/work/./proj", "win32")).toBe("d:/work/proj");
    expect(normalizeProjectCandidateKey("/Users/Me/Proj/", "darwin")).toBe("/Users/Me/Proj");
  });

  it("Codex state_5.sqlite 的 threads.cwd 与项目表都会成为候选，且只保留存在的目录", async () => {
    const home = await tempDir("quin-proj-home-");
    const existing = join(home, "proj-a");
    await mkdir(existing, { recursive: true });
    await mkdir(join(home, ".codex"), { recursive: true });
    const db = new DatabaseSync(join(home, ".codex", "state_5.sqlite"));
    db.exec("CREATE TABLE threads (id TEXT PRIMARY KEY, cwd TEXT)");
    db.prepare("INSERT INTO threads (id, cwd) VALUES (?, ?)").run("t1", existing);
    db.prepare("INSERT INTO threads (id, cwd) VALUES (?, ?)").run("t2", join(home, "missing"));
    db.close();
    const { scanProjectCandidates } = await import("../src/main/externalImport/projectCategory.js");
    const items = await scanProjectCandidates({ sourceId: "codex", home, env: {}, platform: process.platform });
    expect(items.map((item) => item.path)).toEqual([existing]);
    expect(items[0]?.name).toBe("proj-a");
    expect(items[0]?.exists).toBe(true);
  });

  it("Trae 不提供项目类目（注册表缺省原因 workspacePathUnavailable）", async () => {
    const { resolveExternalImportCategoryProvider, resolveUnsupportedCategoryReason } = await import(
      "../src/main/externalImport/categoryRegistry.js"
    );
    expect(resolveExternalImportCategoryProvider("trae", "projects")).toBeNull();
    expect(resolveUnsupportedCategoryReason("trae", "projects")).toBe("workspacePathUnavailable");
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportProjectCategory.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 `sqliteReadOnly.ts`**

```ts
/**
 * `node:sqlite` 只读查询工具：外部来源的数据库可能是别的应用正在写的，
 * 打不开/表不存在/损坏时一律返回空结果，不能把整页检测拖垮。
 */
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

const nodeRequire = createRequire(import.meta.url);

export async function readSqliteRows<T = Record<string, unknown>>(
  dbPath: string,
  sql: string,
): Promise<T[]> {
  if (!existsSync(dbPath)) {
    return [];
  }
  try {
    const { DatabaseSync } = nodeRequire("node:sqlite") as typeof import("node:sqlite");
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      return db.prepare(sql).all() as T[];
    } finally {
      try {
        db.close();
      } catch {
        // close 失败不能穿透
      }
    }
  } catch {
    return [];
  }
}
```

- [ ] **Step 3: 实现 `projectCategory.ts`**

```ts
/**
 * 「项目」类目：把外部来源记录过的工作目录聚合成项目候选。
 *
 * 语义（用户拍板 #1）：只做目录登记，不复制文件；renderer 再经 projectService.saveProject
 * 复用已存在项目或新建项目。候选只收**磁盘上确实存在的目录**，避免把已删除路径塞进项目库。
 */
import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import type {
  ExternalImportCategoryItem,
  ExternalImportProjectItem,
  ExternalImportSourceId,
} from "@quin/shared";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { resolveReasonixRoots } from "./reasonixPaths.js";
import { resolveExternalSessionSourceAdapter } from "./sessionSourceRegistry.js";
import { isObjectRecord, readJsonFile, readTrimmedString } from "./sessionImportUtils.js";
import { readSqliteRows } from "./sqliteReadOnly.js";

export function normalizeProjectCandidateKey(
  path: string,
  platform: NodeJS.Platform = process.platform,
): string {
  const hasWindowsShape = /^[a-z]:/iu.test(path) || path.includes("\\");
  const collapsed = path
    .replace(/\\/gu, "/")
    .split("/")
    .filter((segment, index) => segment !== "" || index === 0)
    .filter((segment) => segment !== ".")
    .join("/")
    .replace(/\/+$/u, "");
  const nonEmpty = collapsed === "" ? "/" : collapsed;
  return hasWindowsShape || platform === "win32" ? nonEmpty.toLowerCase() : nonEmpty;
}

async function isExistingDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

/** 给所有来源共用的会话工作区候选（会话里记的 cwd / workspacePath）。 */
async function sessionWorkspacePaths(sourceId: ExternalImportSourceId): Promise<string[]> {
  const adapter = resolveExternalSessionSourceAdapter(sourceId);
  if (!adapter) return [];
  try {
    const candidates = await adapter.scan();
    return candidates
      .map((candidate) => candidate.workspacePath)
      .filter((path): path is string => typeof path === "string" && path.trim().length > 0);
  } catch {
    return [];
  }
}

function collectClaudeJsonProjects(home: string): Promise<string[]> {
  return readJsonFile(join(home, ".claude.json")).then((parsed) => {
    const projects = parsed && isObjectRecord(parsed.projects) ? parsed.projects : null;
    return projects ? Object.keys(projects) : [];
  });
}

async function collectCodexProjects(home: string): Promise<string[]> {
  const dbPath = join(home, ".codex", "state_5.sqlite");
  const rows = await readSqliteRows<{ cwd?: unknown }>(
    dbPath,
    "SELECT DISTINCT cwd FROM threads WHERE cwd IS NOT NULL AND cwd != ''",
  );
  return rows.map((row) => readTrimmedString(row.cwd)).filter((p): p is string => Boolean(p));
}

async function collectWorkBuddyProjects(home: string): Promise<string[]> {
  const rows = await readSqliteRows<{ path?: unknown }>(
    join(home, ".workbuddy", "workbuddy.db"),
    "SELECT path FROM workspaces WHERE path IS NOT NULL AND path != ''",
  );
  return rows.map((row) => readTrimmedString(row.path)).filter((p): p is string => Boolean(p));
}

async function collectReasonixProjects(input: {
  home: string;
  state: string;
}): Promise<string[]> {
  const paths: string[] = [];
  for (const file of ["serve-workspaces.json", "desktop-projects.json"]) {
    const parsed = await readJsonFile(join(input.state, file));
    if (!parsed) continue;
    if (file === "serve-workspaces.json") {
      const raw = Array.isArray(parsed) ? parsed : isObjectRecord(parsed) ? parsed.paths : undefined;
      if (Array.isArray(raw)) {
        for (const item of raw) {
          const p = readTrimmedString(item);
          if (p) paths.push(p);
        }
      }
    } else if (isObjectRecord(parsed) && Array.isArray(parsed.projects)) {
      for (const project of parsed.projects) {
        if (isObjectRecord(project)) {
          const root = readTrimmedString(project.root);
          if (root) paths.push(root);
        }
      }
    }
  }
  // 会话 meta 的 workspace_root：直接枚举 sessions 与 projects/<slug>/sessions 下的 .meta 文件。
  const metaFiles = [...(await listMetaFiles(join(input.state, "sessions")))];
  const projectsDir = join(input.state, "projects");
  try {
    const { readdir } = await import("node:fs/promises");
    for (const entry of await readdir(projectsDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        metaFiles.push(...(await listMetaFiles(join(projectsDir, entry.name, "sessions"))));
      }
    }
  } catch {
    // 没有 projects 目录
  }
  for (const metaFile of metaFiles) {
    const parsed = await readJsonFile(metaFile);
    const root = parsed && readTrimmedString(parsed.workspace_root);
    if (root) paths.push(root);
  }
  return paths;
}

async function listMetaFiles(dir: string): Promise<string[]> {
  const { readdir } = await import("node:fs/promises");
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".jsonl.meta"))
      .map((entry) => join(dir, entry.name));
  } catch {
    return [];
  }
}

async function sourceSpecificProjectPaths(params: {
  sourceId: ExternalImportSourceId;
  home: string;
  env: NodeJS.ProcessEnv;
  platform: NodeJS.Platform;
}): Promise<string[]> {
  switch (params.sourceId) {
    case "claude-code":
      return collectClaudeJsonProjects(params.home);
    case "codex":
      return collectCodexProjects(params.home);
    case "workbuddy":
      return collectWorkBuddyProjects(params.home);
    case "reasonix": {
      const { state } = await resolveReasonixRoots({ home: params.home, env: params.env, platform: params.platform });
      return collectReasonixProjects({ home: params.home, state });
    }
    default:
      return [];
  }
}

export async function scanProjectCandidates(params: {
  sourceId: ExternalImportSourceId;
  home?: string;
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
}): Promise<ExternalImportProjectItem[]> {
  const home = params.home ?? homedir();
  const env = params.env ?? process.env;
  const platform = params.platform ?? process.platform;
  const [sessionPaths, extraPaths] = await Promise.all([
    sessionWorkspacePaths(params.sourceId),
    sourceSpecificProjectPaths({ sourceId: params.sourceId, home, env, platform }),
  ]);
  const byKey = new Map<string, ExternalImportProjectItem>();
  for (const rawPath of [...sessionPaths, ...extraPaths]) {
    const path = rawPath.trim();
    if (!path) continue;
    const key = normalizeProjectCandidateKey(path, platform);
    if (byKey.has(key)) continue;
    if (!(await isExistingDirectory(path))) continue;
    byKey.set(key, { kind: "project", key, path, name: basename(path) || path, exists: true });
  }
  return [...byKey.values()].sort((left, right) => left.key.localeCompare(right.key));
}

const PROJECT_SOURCES: ExternalImportSourceId[] = [
  "claude-code",
  "codex",
  "kimi-code",
  "zcode",
  "workbuddy",
  "qoder",
  "deepseek-harness",
  "pi",
  "reasonix",
];

export const projectCategoryProviders: ExternalImportCategoryProvider[] = PROJECT_SOURCES.map((sourceId) => ({
  sourceId,
  category: "projects" as const,
  async scan() {
    return { items: await scanProjectCandidates({ sourceId }), skipped: 0 };
  },
}));
```

把动态 `import("node:fs/promises")` 改为顶部静态 `import { readdir, stat } from "node:fs/promises";`（代码审查会指出避免动态导入；这里保持一致）。类型 `ExternalImportCategoryItem` 若未用则删。

- [ ] **Step 4: 注册**

`categoryRegistry.ts` 末尾追加：

```ts
import { projectCategoryProviders } from "./projectCategory.js";
EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(...projectCategoryProviders);
```
（import 必须放文件顶部；把 push 放在 provider 定义后即可。）

Run:
```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run packages/desktop/test/externalImportProjectCategory.test.ts packages/desktop/test/externalImportRunHandler.test.ts && pnpm exec oxlint packages/desktop/src/main/externalImport/sqliteReadOnly.ts packages/desktop/src/main/externalImport/projectCategory.ts
```
Expected: PASS，oxlint 0 error。

---

### Task 6: 渲染层落库编排 helpers（项目 / 自动化 / 记忆 / 能力）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\ui\src\settings\externalImportCategoryImport.ts`
- Test: `D:\projects\Quin\quin-work\packages\ui\test\externalImportCategoryImport.test.ts`

**Interfaces:**
- Consumes: `ExternalImport*Item` 类型；服务对象用最小结构接口（便于单测）。
- Produces（Task 8 UI 直接调用）:
  - `normalizeExternalImportPathKey(path: string): string`
  - `importExternalProjects({ items, projectService }) => Promise<{ importedKeys: string[]; created: number; reused: number; skipped: number; failed: number }>`
  - `buildAutomationCreatePayload(item, { nowMs, workspacePath, workspaceOptions, workspaceIndex? }) => { workspacePath: string; create: {...} } | { skipReason: string }`
  - `importExternalAutomations({ items, agentService, currentWorkspacePath, workspaceOptions, nowMs? }) => Promise<{ importedKeys: string[]; imported: number; skipped: number; failed: number }>`
  - `importExternalMemory({ items, memoryService, currentWorkspacePath }) => Promise<{ importedKeys: string[]; imported: number; skipped: number; failed: number }>`
  - `importExternalCapabilities({ items, settingsSyncService, workspacePath }) => Promise<{ importedKeys: string[]; imported: number; skipped: number; failed: number }>`

- [ ] **Step 1: 写失败用例**

`packages\ui\test\externalImportCategoryImport.test.ts`：

```ts
import { describe, expect, it, vi } from "vitest";
import type {
  ExternalImportAutomationItem,
  ExternalImportCapabilityItem,
  ExternalImportMemoryItem,
  ExternalImportProjectItem,
} from "@quin/shared";
import {
  buildAutomationCreatePayload,
  importExternalAutomations,
  importExternalCapabilities,
  importExternalMemory,
  importExternalProjects,
} from "@/settings/externalImportCategoryImport.js";

const NOW = new Date(2026, 11, 23, 10, 30, 0).getTime();

describe("外部导入落库编排", () => {
  it("项目：已登记的按路径键复用，不存在的跳过，新建走 reuseExistingRoot", async () => {
    const items: ExternalImportProjectItem[] = [
      { kind: "project", key: "d:/done", path: "D:/done", name: "done", exists: true },
      { kind: "project", key: "d:/new", path: "D:/new", name: "new", exists: true },
      { kind: "project", key: "d:/gone", path: "D:/gone", name: "gone", exists: false },
    ];
    const saveProject = vi.fn(async (input: { roots?: string[] }) => ({
      id: "p1",
      roots: (input.roots ?? []).map((rootPath) => ({ rootPath, position: 0, isPrimary: true })),
    }));
    const result = await importExternalProjects({
      items,
      projectService: {
        readProjects: async () => [
          { roots: [{ rootPath: "d:\\done\\", position: 0, isPrimary: true }] },
        ] as never,
        saveProject: saveProject as never,
      },
    });
    expect(result).toMatchObject({ created: 1, reused: 1, skipped: 1, failed: 0 });
    expect(saveProject).toHaveBeenCalledWith({ roots: ["D:/new"], reuseExistingRoot: true });
    expect(result.importedKeys).toEqual(["d:/done", "d:/new"]);
  });

  it("自动化：一次/间隔/每日按 Quin cron + scheduleRule 映射，创建后立刻暂停", async () => {
    const item: ExternalImportAutomationItem = {
      kind: "automation",
      key: "s1",
      title: "每天早上",
      prompt: "做总结",
      trigger: { kind: "daily", hour: 9, minute: 5 },
      workspacePath: "D:/other",
    };
    const payload = buildAutomationCreatePayload(item, {
      nowMs: NOW,
      workspacePath: "D:/current",
      workspaceOptions: [{ workspacePath: "D:/current", label: "current" }],
    });
    expect("skipReason" in payload).toBe(false);
    if ("skipReason" in payload) return;
    expect(payload.workspacePath).toBe("D:/current");
    expect(payload.create.cronExpr).toBe("5 9 * * *");
    expect(payload.create.scheduleRule).toMatchObject({ unit: "daily", interval: 1, hour: 9, minute: 5 });
    expect(payload.create.recurring).toBe(true);

    const once = buildAutomationCreatePayload(
      { ...item, trigger: { kind: "once", atMs: NOW + 3_600_000 } },
      { nowMs: NOW, workspacePath: "D:/current", workspaceOptions: [] },
    );
    if ("skipReason" in once) throw new Error("once 不应跳过");
    expect(once.create.recurring).toBe(false);
    expect(once.create.maxRuns).toBe(1);

    const interval = buildAutomationCreatePayload(
      { ...item, trigger: { kind: "interval", intervalMinutes: 5 } },
      { nowMs: NOW, workspacePath: "D:/current", workspaceOptions: [] },
    );
    if ("skipReason" in interval) throw new Error("interval 不应跳过");
    expect(interval.create.cronExpr).toBe("*/5 * * * *");
    expect(interval.create.scheduleRule).toMatchObject({ unit: "minute", interval: 5 });

    const expired = buildAutomationCreatePayload(
      { ...item, trigger: { kind: "once", atMs: NOW - 1 } },
      { nowMs: NOW, workspacePath: "D:/current", workspaceOptions: [] },
    );
    expect(expired).toEqual({ skipReason: "expired" });
  });

  it("自动化导入：create 后立即 setAutomationEnabled(false)，达到 20 上限的剩余条目计 skipped", async () => {
    const createAutomation = vi
      .fn()
      .mockResolvedValueOnce({ automationId: "a1" })
      .mockRejectedValueOnce(new Error("AUTOMATION_CREATE_LIMIT_REACHED"));
    const setAutomationEnabled = vi.fn(async () => undefined);
    const item: ExternalImportAutomationItem = {
      kind: "automation",
      key: "k1",
      title: "t",
      prompt: "p",
      trigger: { kind: "interval", intervalMinutes: 10 },
    };
    const result = await importExternalAutomations({
      items: [item, { ...item, key: "k2" }, { ...item, key: "k3" }],
      agentService: { createAutomation, setAutomationEnabled } as never,
      currentWorkspacePath: "D:/current",
      workspaceOptions: [{ workspacePath: "D:/current", label: "current" }],
      nowMs: NOW,
    });
    expect(createAutomation).toHaveBeenCalledTimes(2);
    expect(setAutomationEnabled).toHaveBeenCalledWith({
      workspacePath: "D:/current",
      automationId: "a1",
      enabled: false,
    });
    expect(result).toMatchObject({ imported: 1, skipped: 2, failed: 0, importedKeys: ["k1"] });
  });

  it("记忆：全局先加载再追加保存；项目记忆使用 main 计算的 workspaceId，已有同名文件跳过", async () => {
    const loadMemory = vi.fn(async () => ({ memory: { content: "旧内容", enabled: true } }));
    const saveMemory = vi.fn(async () => undefined);
    const writeProjectMemoryFile = vi.fn(async () => ({ updatedAt: 1 }));
    const items: ExternalImportMemoryItem[] = [
      { kind: "memory", key: "g1", title: "全局", scope: "global", fileName: "a.md", content: "新事实" },
      {
        kind: "memory",
        key: "p1",
        title: "项目",
        scope: "project",
        workspacePath: "D:/w",
        workspaceId: "w-0123456789abcdef",
        fileName: "fact.md",
        content: "---\nmetadata:\n  type: project\n---\n正文",
      },
      {
        kind: "memory",
        key: "p2",
        title: "已有",
        scope: "project",
        workspaceId: "w-0123456789abcdef",
        fileName: "exists.md",
        content: "x",
      },
    ];
    const result = await importExternalMemory({
      items,
      currentWorkspacePath: "D:/current",
      memoryService: {
        loadMemory,
        saveMemory,
        listProjectMemories: async () => [
          { id: "w-0123456789abcdef", label: "w", updatedAt: 1, files: [{ name: "exists.md" }] },
        ],
        writeProjectMemoryFile,
      } as never,
    });
    expect(saveMemory).toHaveBeenCalledWith({
      workspacePath: "D:/current",
      agentId: "claude",
      config: { content: "旧内容\n\n## 全局\n\n新事实", enabled: true },
    });
    expect(writeProjectMemoryFile).toHaveBeenCalledWith({
      workspaceId: "w-0123456789abcdef",
      fileName: "fact.md",
      content: "---\nmetadata:\n  type: project\n---\n正文",
    });
    expect(result).toMatchObject({ imported: 2, skipped: 1, importedKeys: ["g1", "p1"] });
  });

  it("能力：按 agent+category 分组调用 importSelected(copy)，只提交 imported 的 path", async () => {
    const importSelected = vi.fn(async () => ({
      successCount: 1,
      skippedCount: 1,
      failedCount: 0,
      taskResults: [
        {
          agent: "reasonix",
          category: "skills",
          status: "success",
          importedCount: 1,
          skippedCount: 1,
          failedCount: 0,
          skillResults: [
            { name: "skill-a", path: "/r/skills/skill-a", sourceScope: "global", status: "imported" },
            { name: "skill-b", path: "/r/skills/skill-b", sourceScope: "global", status: "skipped", skipReason: "targetExists" },
          ],
        },
      ],
    }));
    const items: ExternalImportCapabilityItem[] = [
      {
        kind: "capability",
        key: "k1",
        capabilityKind: "skill",
        name: "skill-a",
        sourcePath: "/r/skills/skill-a",
        sourceScope: "global",
        syncAgent: "reasonix",
        targetScope: "global",
      },
      {
        kind: "capability",
        key: "k2",
        capabilityKind: "skill",
        name: "skill-b",
        sourcePath: "/r/skills/skill-b",
        sourceScope: "global",
        syncAgent: "reasonix",
        targetScope: "global",
      },
    ];
    const result = await importExternalCapabilities({
      items,
      workspacePath: "D:/current",
      settingsSyncService: { importSelected } as never,
    });
    expect(importSelected).toHaveBeenCalledWith({
      workspacePath: "D:/current",
      selections: [
        {
          agent: "reasonix",
          category: "skills",
          sourceScope: "global",
          targetScope: "global",
          importMode: "copy",
          skillPaths: ["/r/skills/skill-a", "/r/skills/skill-b"],
        },
      ],
    });
    expect(result.importedKeys).toEqual(["k1"]);
    expect(result).toMatchObject({ imported: 1, skipped: 1 });
  });
});
```

Run: `pnpm exec vitest run packages/ui/test/externalImportCategoryImport.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 `externalImportCategoryImport.ts`**

关键实现（全部代码）：

```ts
/**
 * 外部导入「非会话类目」的落库编排。
 *
 * 只在 renderer 运行：main 返回结构化条目，这里调用现有服务写入真实业务库，
 * 并把成功落库的条目键交回给调用方去提交导入台账。导入失败不吞错，按类目计数上报。
 */
import {
  isAutomationCreateLimitError,
  type ExternalImportAutomationItem,
  type ExternalImportCapabilityItem,
  type ExternalImportMemoryItem,
  type ExternalImportProjectItem,
  type ExternalImportAutomationTrigger,
  type QuinAutomationScheduleRule,
} from "@quin/shared";
import type { IServiceAccessor } from "@quin/services";
import type { AutomationProjectOption } from "@/hooks/useAutomationProjectOptions.js";

export function normalizeExternalImportPathKey(path: string): string {
  const windowsShape = /^[a-z]:/iu.test(path) || path.includes("\\");
  const collapsed = path
    .replace(/\\/gu, "/")
    .split("/")
    .filter((segment, index) => segment !== "" || index === 0)
    .filter((segment) => segment !== ".")
    .join("/")
    .replace(/\/+$/u, "");
  const normalized = collapsed === "" ? "/" : collapsed;
  return windowsShape || /^[a-z]:[\\/]/iu.test(path) ? normalized.toLowerCase() : normalized;
}

export interface CategoryImportOutcome {
  importedKeys: string[];
  imported: number;
  skipped: number;
  failed: number;
}

export async function importExternalProjects(params: {
  items: readonly ExternalImportProjectItem[];
  projectService: Pick<IServiceAccessor["projectService"] & object, "readProjects" | "saveProject"> | null | undefined;
}): Promise<CategoryImportOutcome & { created: number; reused: number }> {
  const importedKeys: string[] = [];
  let created = 0;
  let reused = 0;
  let skipped = 0;
  let failed = 0;
  const projectService = params.projectService;
  if (!projectService) {
    return { importedKeys, created, reused, skipped: 0, failed: params.items.length };
  }
  const existingRootKeys = new Set<string>();
  try {
    const projects = await projectService.readProjects();
    for (const project of projects) {
      for (const root of project.roots) {
        existingRootKeys.add(normalizeExternalImportPathKey(root.rootPath));
      }
    }
  } catch {
    // 读取失败时按空集合继续：saveProject 的 reuseExistingRoot 仍会在同事务里复用已存在 root。
  }
  for (const item of params.items) {
    if (!item.exists) {
      skipped += 1;
      continue;
    }
    const key = normalizeExternalImportPathKey(item.path);
    if (existingRootKeys.has(key)) {
      reused += 1;
      importedKeys.push(item.key);
      continue;
    }
    try {
      await projectService.saveProject({ roots: [item.path], reuseExistingRoot: true });
      existingRootKeys.add(key);
      created += 1;
      importedKeys.push(item.key);
    } catch {
      failed += 1;
    }
  }
  return { importedKeys, created, reused, skipped, failed };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function buildTriggerCronAndRule(
  trigger: ExternalImportAutomationTrigger,
  nowMs: number,
): { cronExpr: string; recurring: boolean; maxRuns?: number; scheduleRule?: QuinAutomationScheduleRule } {
  switch (trigger.kind) {
    case "once": {
      const date = new Date(trigger.atMs);
      return {
        cronExpr: `${date.getMinutes()} ${date.getHours()} ${date.getDate()} ${date.getMonth() + 1} *`,
        recurring: false,
        maxRuns: 1,
      };
    }
    case "interval": {
      const minutes = Math.max(1, Math.floor(trigger.intervalMinutes));
      return {
        cronExpr: minutes <= 59 ? `*/${minutes} * * * *` : "0 0 1 1 *",
        recurring: true,
        scheduleRule: { unit: "minute", interval: minutes, hour: 0, minute: 0, anchorAt: nowMs },
      };
    }
    case "daily":
      return {
        cronExpr: `${trigger.minute} ${trigger.hour} * * *`,
        recurring: true,
        scheduleRule: { unit: "daily", interval: 1, hour: trigger.hour, minute: trigger.minute, anchorAt: nowMs },
      };
    case "weekly":
      return {
        cronExpr: `${trigger.minute} ${trigger.hour} * * ${trigger.weekdays.join(",")}`,
        recurring: true,
        scheduleRule: {
          unit: "weekly",
          interval: 1,
          hour: trigger.hour,
          minute: trigger.minute,
          anchorAt: nowMs,
          weekdays: [...trigger.weekdays],
        },
      };
  }
}

export interface AutomationCreatePayload {
  workspacePath: string;
  create: {
    title: string;
    prompt: string;
    cronExpr: string;
    recurring: boolean;
    maxRuns?: number;
    scheduleRule?: QuinAutomationScheduleRule;
  };
}

export function buildAutomationCreatePayload(
  item: ExternalImportAutomationItem,
  context: {
    nowMs: number;
    workspacePath: string | null;
    workspaceOptions: readonly AutomationProjectOption[];
    workspaceIdentity?: string;
  },
): AutomationCreatePayload | { skipReason: string } {
  if (item.trigger.kind === "once" && item.trigger.atMs <= context.nowMs) {
    return { skipReason: "expired" };
  }
  const matchedWorkspace = item.workspacePath
    ? context.workspaceOptions.find(
        (option) =>
          normalizeExternalImportPathKey(option.workspacePath) ===
          normalizeExternalImportPathKey(item.workspacePath ?? ""),
      )?.workspacePath
    : undefined;
  const targetWorkspacePath = matchedWorkspace ?? context.workspacePath ?? null;
  if (!targetWorkspacePath) {
    return { skipReason: "noWorkspace" };
  }
  const trigger = buildTriggerCronAndRule(item.trigger, context.nowMs);
  return {
    workspacePath: targetWorkspacePath,
    create: { title: item.title, prompt: item.prompt, ...trigger },
  };
}

export async function importExternalAutomations(params: {
  items: readonly ExternalImportAutomationItem[];
  agentService: IServiceAccessor["quinAgentService"] | null | undefined;
  currentWorkspacePath: string | null;
  currentWorkspaceIdentity?: string;
  workspaceOptions: readonly AutomationProjectOption[];
  nowMs?: number;
}): Promise<CategoryImportOutcome> {
  const importedKeys: string[] = [];
  let imported = 0;
  let skipped = 0;
  let failed = 0;
  const nowMs = params.nowMs ?? Date.now();
  if (!params.agentService) {
    return { importedKeys, imported, skipped: 0, failed: params.items.length };
  }
  for (let index = 0; index < params.items.length; index += 1) {
    const item = params.items[index]!;
    const payload = buildAutomationCreatePayload(item, {
      nowMs,
      workspacePath: params.currentWorkspacePath,
      workspaceOptions: params.workspaceOptions,
    });
    if ("skipReason" in payload) {
      skipped += 1;
      continue;
    }
    const sameAsCurrent =
      params.currentWorkspacePath !== null &&
      normalizeExternalImportPathKey(payload.workspacePath) ===
        normalizeExternalImportPathKey(params.currentWorkspacePath);
    const workspaceIdentity = sameAsCurrent ? params.currentWorkspaceIdentity : undefined;
    try {
      const created = await params.agentService.createAutomation({
        ...payload.create,
        workspacePath: payload.workspacePath,
        ...(workspaceIdentity ? { workspaceIdentity } : {}),
      });
      await params.agentService.setAutomationEnabled({
        workspacePath: payload.workspacePath,
        ...(workspaceIdentity ? { workspaceIdentity } : {}),
        automationId: created.automationId,
        enabled: false,
      });
      imported += 1;
      importedKeys.push(item.key);
    } catch (error) {
      if (isAutomationCreateLimitError(error)) {
        skipped += params.items.length - index;
        break;
      }
      failed += 1;
    }
  }
  return { importedKeys, imported, skipped, failed };
}

```
（`importExternalMemory` 与 `importExternalCapabilities` 完整实现见下；同样写在同一个文件里。）

```ts
function ensureProjectMemoryFileName(fileName: string): string {
  const cleaned = fileName.replace(/[\\/]+/gu, "_").trim();
  const withExt = cleaned.toLowerCase().endsWith(".md") ? cleaned : `${cleaned}.md`;
  return withExt.toLowerCase() === "memory.md" ? "imported-memory.md" : withExt;
}

export async function importExternalMemory(params: {
  items: readonly ExternalImportMemoryItem[];
  memoryService: IServiceAccessor["memoryService"] | null | undefined;
  currentWorkspacePath: string | null;
}): Promise<CategoryImportOutcome> {
  const importedKeys: string[] = [];
  if (!params.memoryService) {
    return { importedKeys, imported: 0, skipped: 0, failed: params.items.length };
  }
  let failed = 0;
  let skipped = 0;
  const globalItems = params.items.filter((item) => item.scope === "global");
  const projectItems = params.items.filter((item) => item.scope === "project");

  if (globalItems.length > 0) {
    try {
      const loadWorkspace = params.currentWorkspacePath ?? "";
      const loaded = await params.memoryService.loadMemory({ workspacePath: loadWorkspace, agentId: "claude" });
      const sections = globalItems.map((item) => `## ${item.title}\n\n${item.content.trim()}`);
      const previous = loaded.memory?.content?.trim() ?? "";
      const content = [previous, ...sections].filter(Boolean).join("\n\n");
      await params.memoryService.saveMemory({
        workspacePath: loadWorkspace,
        agentId: "claude",
        config: { content, enabled: true },
      });
      importedKeys.push(...globalItems.map((item) => item.key));
    } catch {
      failed += globalItems.length;
    }
  }

  let existingFilesByWorkspace: Map<string, Set<string>> | null = null;
  for (const item of projectItems) {
    if (!item.workspaceId) {
      skipped += 1;
      continue;
    }
    try {
      if (!existingFilesByWorkspace) {
        existingFilesByWorkspace = new Map();
        const workspaces = await params.memoryService.listProjectMemories();
        for (const workspace of workspaces) {
          existingFilesByWorkspace.set(
            workspace.id,
            new Set(workspace.files.map((file) => file.name)),
          );
        }
      }
      const fileName = ensureProjectMemoryFileName(item.fileName);
      const existing = existingFilesByWorkspace.get(item.workspaceId) ?? new Set<string>();
      if (existing.has(fileName)) {
        skipped += 1;
        continue;
      }
      await params.memoryService.writeProjectMemoryFile({
        workspaceId: item.workspaceId,
        fileName,
        content: item.content,
      });
      existing.add(fileName);
      existingFilesByWorkspace.set(item.workspaceId, existing);
      importedKeys.push(item.key);
    } catch {
      failed += 1;
    }
  }

  return {
    importedKeys,
    imported: importedKeys.length,
    skipped,
    failed,
  };
}
```

`importExternalCapabilities`：

```ts
const CAPABILITY_CATEGORY: Record<
  ExternalImportCapabilityItem["capabilityKind"],
  "skills" | "commands" | "plugins" | "mcpServers"
> = {
  skill: "skills",
  command: "commands",
  plugin: "plugins",
  mcp: "mcpServers",
};

const CAPABILITY_PATH_FIELD: Record<
  ExternalImportCapabilityItem["capabilityKind"],
  "skillPaths" | "commandPaths" | "pluginPaths" | "mcpServerPaths"
> = {
  skill: "skillPaths",
  command: "commandPaths",
  plugin: "pluginPaths",
  mcp: "mcpServerPaths",
};

export async function importExternalCapabilities(params: {
  items: readonly ExternalImportCapabilityItem[];
  settingsSyncService: IServiceAccessor["settingsSyncService"] | null | undefined;
  workspacePath: string | null;
}): Promise<CategoryImportOutcome> {
  const importedKeys: string[] = [];
  if (!params.settingsSyncService) {
    return { importedKeys, imported: 0, skipped: 0, failed: params.items.length };
  }
  const groups = new Map<
    string,
    { item: ExternalImportCapabilityItem; items: ExternalImportCapabilityItem[] }
  >();
  for (const item of params.items) {
    const groupKey = `${item.syncAgent}:${item.capabilityKind}:${item.sourceScope}:${item.targetScope}`;
    const existing = groups.get(groupKey);
    if (existing) existing.items.push(item);
    else groups.set(groupKey, { item, items: [item] });
  }
  let skipped = 0;
  let failed = 0;
  for (const group of groups.values()) {
    const head = group.item;
    const category = CAPABILITY_CATEGORY[head.capabilityKind];
    const pathField = CAPABILITY_PATH_FIELD[head.capabilityKind];
    try {
      const result = await params.settingsSyncService.importSelected({
        ...(params.workspacePath ? { workspacePath: params.workspacePath } : {}),
        selections: [
          {
            agent: head.syncAgent,
            category,
            sourceScope: head.sourceScope,
            targetScope: head.targetScope,
            importMode: "copy",
            [pathField]: group.items.map((item) => item.sourcePath),
          },
        ],
      });
      const importedPaths = new Set<string>();
      for (const taskResult of result.taskResults) {
        const results =
          taskResult.skillResults ??
          taskResult.commandResults ??
          taskResult.pluginResults ??
          taskResult.mcpServerResults ??
          [];
        for (const itemResult of results) {
          if ("status" in itemResult && itemResult.status === "imported" && "path" in itemResult) {
            importedPaths.add(itemResult.path);
          }
        }
      }
      for (const item of group.items) {
        if (importedPaths.has(item.sourcePath)) {
          importedKeys.push(item.key);
        } else {
          skipped += 1;
        }
      }
      skipped += result.failedCount;
    } catch {
      failed += group.items.length;
    }
  }
  return { importedKeys, imported: importedKeys.length, skipped, failed };
}
```

注意：`importExternalMemory` 的全局记忆行为按测试期望 `"旧内容\n\n## 全局\n\n新事实"`；如果 `loaded.memory` 不存在，previous 为空串。`IServiceAccessor["projectService"]` 是可选类型，可能无法 `& object`；可自行定义最小接口：

```ts
export interface ExternalImportProjectService {
  readProjects(): Promise<Array<{ roots: Array<{ rootPath: string }> }>>;
  saveProject(input: { roots?: string[]; reuseExistingRoot?: boolean }): Promise<unknown>;
}
```
并用它替代 `Pick<IServiceAccessor["projectService"] & object, ...>`；UI 传入 `services.projectService` 时需 `as unknown as` 或直接 compatible。更简单：参数类型用上面的最小接口，Task 8 调用处传 `services.projectService`（满足结构）；若 tsc 报不兼容，改为 `projectService: ExternalImportProjectService | null | undefined` 并在调用处传 `services.projectService as ExternalImportProjectService | undefined`（`readProjects` 返回 `VirtualProject[]` 兼容 `roots: {rootPath}[]`；`saveProject` 参数兼容 `SaveProjectInput`）。

Run:
```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run packages/ui/test/externalImportCategoryImport.test.ts && pnpm exec tsc -b packages/ui/tsconfig.json
```
Expected: 5 例 PASS，tsc 0 错（如 `isAutomationCreateLimitError` 未从 `@quin/shared` 导出，检查 `automation-types.ts` 已 export，`index.ts` 有 `export * from "./automation-types.js"`，可直接导入）。

---

### Task 7: 渲染层展示纯逻辑 + Reasonix 图标 + i18n（10 locale）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\ui\src\assets\import-source-icons\reasonix-color.svg`
- Create: `D:\projects\Quin\quin-work\packages\ui\src\settings\externalImportPresentation.ts`
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\i18n\locales\zh-CN.ts`、`en-US.ts`、`ja-JP.ts`、`ko-KR.ts`、`ru-RU.ts`、`es-ES.ts`、`pt-BR.ts`、`id-ID.ts`、`hi-IN.ts`、`tr-TR.ts`（各文件 `externalImport.*` 键区）
- Test: `D:\projects\Quin\quin-work\packages\ui\test\externalImportPresentation.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `ExternalImportSourceStatus` / 类目类型。
- Produces（Task 8 组件直接使用）:
  - `EXTERNAL_IMPORT_CATEGORY_ORDER: readonly ExternalImportCategoryId[] = ["sessions","projects","automations","memory","capabilities"]`
  - `type CategoryCheckState = Record<ExternalImportCategoryId, boolean>`
  - `defaultSelectedCategories(source: ExternalImportSourceStatus): CategoryCheckState`（支持且 `total>0` 的类目默认勾选）
  - `countSelectedItems(source: ExternalImportSourceStatus, selected: CategoryCheckState): number`（选中且 total>0 的类目 `total` 之和；sessions 取 `sessions.count`）
  - `canImportCategory(source, category, selected): boolean`
  - `formatCategoryCount(status: ExternalImportCategoryStatus, category: ExternalImportCategoryId): { id: string; values: Record<string, number> }`（动态描述键与全部参数：projects→`projectsFound{count}`；automations→`automationsFound{count,runs}`（runs 取 breakdown.runs ?? 0）；memory→`memoryFound{count}`；capabilities→`capabilitiesFound{skills,mcp,plugins,commands}`（从 breakdown 取，缺省 0）；sessions→`found{count}`）
  - `formatCategoryStatusMessage(params: { source; category; selected; scan?: CategoryScanView; completedCount?: number }): { id: string; values?: Record<string, number> }`（优先级：完成了→`done{count}`；扫描中→`scanning`；扫描失败→`scanFailed`；不支持→`unsupported` + reason；没选中且 total=0→`noNew`；选中→formatCategoryCount；未选中且有 total>0→formatCategoryCount 仍显示数量）
  - `type CategoryScanView = { status: "idle" | "loading" | "error" | "ready" }`

- [ ] **Step 1: 写展示纯逻辑测试（先失败）**

```ts
import { describe, expect, it } from "vitest";
import type { ExternalImportSourceStatus } from "@quin/shared";
import {
  countSelectedItems,
  defaultSelectedCategories,
  formatCategoryCount,
  formatCategoryStatusMessage,
} from "@/settings/externalImportPresentation.js";

function source(overrides: Partial<ExternalImportSourceStatus> = {}): ExternalImportSourceStatus {
  const baseCategory = { supported: false, total: 0 };
  return {
    id: "reasonix",
    detected: true,
    sourceDir: "/home/.reasonix",
    sessions: { supported: true, found: true, count: 2 },
    categories: {
      sessions: { supported: true, total: 2 },
      projects: { supported: true, total: 3 },
      automations: { supported: true, total: 1, breakdown: { runs: 5 } },
      memory: { supported: true, total: 4 },
      capabilities: { supported: true, total: 6, breakdown: { skills: 2, mcp: 1, plugins: 1, commands: 2 } },
    },
    ...overrides,
  };
}

describe("数据导入页展示逻辑", () => {
  it("默认勾选有新增且受支持的类目，未知原因不勾", () => {
    const s = source();
    s.categories.memory = { supported: false, reason: "notSupported", total: 0 };
    expect(defaultSelectedCategories(s)).toEqual({
      sessions: true,
      projects: true,
      automations: true,
      memory: false,
      capabilities: true,
    });
    expect(countSelectedItems(s, defaultSelectedCategories(s))).toBe(2 + 3 + 1 + 6);
  });

  it("各类目描述带齐全部占位符参数（缺省补 0）", () => {
    const s = source();
    s.categories.capabilities = { supported: true, total: 2, breakdown: { skills: 2 } };
    expect(formatCategoryCount(s.categories.automations, "automations")).toEqual({
      id: "externalImport.category.automationsFound",
      values: { count: 1, runs: 5 },
    });
    expect(formatCategoryCount(s.categories.capabilities, "capabilities")).toEqual({
      id: "externalImport.category.capabilitiesFound",
      values: { skills: 2, mcp: 0, plugins: 0, commands: 0 },
    });
  });

  it("状态优先级：完成 > 扫描中 > 失败 > 不支持 > 新增/无新增", () => {
    const s = source();
    expect(
      formatCategoryStatusMessage({ source: s, category: "projects", selected: true, completedCount: 3 }),
    ).toEqual({ id: "externalImport.category.done", values: { count: 3 } });
    expect(
      formatCategoryStatusMessage({ source: s, category: "projects", selected: true, scan: { status: "loading" } }),
    ).toEqual({ id: "externalImport.category.scanning" });
    expect(
      formatCategoryStatusMessage({ source: s, category: "projects", selected: true, scan: { status: "error" } }),
    ).toEqual({ id: "externalImport.category.scanFailed" });
    const unsupported = source();
    unsupported.categories.projects = { supported: false, reason: "workspacePathUnavailable", total: 0 };
    expect(
      formatCategoryStatusMessage({ source: unsupported, category: "projects", selected: false }),
    ).toEqual({ id: "externalImport.category.unsupported" });
  });
});
```

Run: `pnpm exec vitest run packages/ui/test/externalImportPresentation.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 `externalImportPresentation.ts`**

```ts
import type {
  ExternalImportCategoryId,
  ExternalImportCategoryStatus,
  ExternalImportSourceStatus,
} from "@quin/shared";

export const EXTERNAL_IMPORT_CATEGORY_ORDER: readonly ExternalImportCategoryId[] = [
  "sessions",
  "projects",
  "automations",
  "memory",
  "capabilities",
];

export type CategoryCheckState = Record<ExternalImportCategoryId, boolean>;
export type CategoryScanView = { status: "idle" | "loading" | "error" | "ready" };

function categoryTotal(source: ExternalImportSourceStatus, category: ExternalImportCategoryId): number {
  if (category === "sessions") {
    return source.sessions.count;
  }
  return source.categories[category].total;
}

export function defaultSelectedCategories(source: ExternalImportSourceStatus): CategoryCheckState {
  const next = {} as CategoryCheckState;
  for (const category of EXTERNAL_IMPORT_CATEGORY_ORDER) {
    const status = source.categories[category];
    next[category] = status.supported && categoryTotal(source, category) > 0;
  }
  return next;
}

export function countSelectedItems(source: ExternalImportSourceStatus, selected: CategoryCheckState): number {
  let count = 0;
  for (const category of EXTERNAL_IMPORT_CATEGORY_ORDER) {
    if (!selected[category]) continue;
    if (!source.categories[category].supported) continue;
    count += categoryTotal(source, category);
  }
  return count;
}

export function formatCategoryCount(
  status: ExternalImportCategoryStatus,
  category: ExternalImportCategoryId,
): { id: string; values: Record<string, number> } {
  switch (category) {
    case "sessions":
      return { id: "externalImport.category.found", values: { count: status.total } };
    case "projects":
      return { id: "externalImport.category.projectsFound", values: { count: status.total } };
    case "automations":
      return {
        id: "externalImport.category.automationsFound",
        values: { count: status.total, runs: status.breakdown?.runs ?? 0 },
      };
    case "memory":
      return { id: "externalImport.category.memoryFound", values: { count: status.total } };
    case "capabilities":
      return {
        id: "externalImport.category.capabilitiesFound",
        values: {
          skills: status.breakdown?.skills ?? 0,
          mcp: status.breakdown?.mcp ?? 0,
          plugins: status.breakdown?.plugins ?? 0,
          commands: status.breakdown?.commands ?? 0,
        },
      };
  }
}

export function formatCategoryStatusMessage(params: {
  source: ExternalImportSourceStatus;
  category: ExternalImportCategoryId;
  selected: boolean;
  scan?: CategoryScanView;
  completedCount?: number;
}): { id: string; values?: Record<string, number> } {
  const { source, category, scan } = params;
  if (params.completedCount !== undefined && params.completedCount > 0) {
    return { id: "externalImport.category.done", values: { count: params.completedCount } };
  }
  if (scan?.status === "loading") {
    return { id: "externalImport.category.scanning" };
  }
  if (scan?.status === "error") {
    return { id: "externalImport.category.scanFailed" };
  }
  const status = source.categories[category];
  if (!status.supported) {
    return { id: "externalImport.category.unsupported" };
  }
  if (status.total <= 0) {
    return { id: "externalImport.category.noNew" };
  }
  return formatCategoryCount(status, category);
}
```
（`selectableCategoryIds` 如需要可在 Task 8 里直接用 `status.supported` 判断。）

- [ ] **Step 3: 新建 Reasonix 本地 SVG**

`packages\ui\src\assets\import-source-icons\reasonix-color.svg`：

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <rect width="32" height="32" rx="8" fill="#2563EB"/>
  <path d="M10 24V8h7.2c3.3 0 5.4 1.9 5.4 4.9 0 2.3-1.2 3.9-3.4 4.5L24 24h-3.9l-4-6.1H13.3V24H10Zm3.3-8.8h3.6c1.7 0 2.7-.8 2.7-2.2 0-1.4-1-2.2-2.7-2.2h-3.6v4.4Z" fill="#FFFFFF"/>
</svg>
```

- [ ] **Step 4: 同步 10 个 locale**

在 10 个 locale 文件中同步以下键（**已有键改值，新键追加到 `externalImport.*` 附近**；其它 8 个语言按 en-US 翻译并保持 `{占位符}` 完全一致）：

| key | zh-CN | en-US |
| --- | --- | --- |
| `externalImport.import`（改值） | 导入数据 | Import data |
| `externalImport.category.sessions`（改值） | 任务记录 | Task history |
| `externalImport.category.found`（改值） | 发现 {count} 个新增任务记录。 | {count} new task records found. |
| `externalImport.source.reasonix` | Reasonix | Reasonix |
| `externalImport.category.projects` | 项目 | Projects |
| `externalImport.category.automations` | 定时任务 | Scheduled tasks |
| `externalImport.category.memory` | 记忆 | Memory |
| `externalImport.category.capabilities` | Skill、MCP 连接器与插件 | Skills, MCP connectors & plugins |
| `externalImport.category.scanning` | 正在检测… | Scanning… |
| `externalImport.category.scanFailed` | 检测失败，请重试。 | Scan failed. Try again. |
| `externalImport.category.done` | 本次已导入 {count} 项。 | Imported {count} items this time. |
| `externalImport.category.unsupported` | 当前不支持导入此类数据。 | Importing this data type is not supported. |
| `externalImport.category.noNew` | 没有发现新增数据。 | No new data found. |
| `externalImport.category.projectsFound` | 发现 {count} 个可导入项目（只登记工作区入口，不复制文件）。 | {count} importable projects found (registers workspace entries only; files are not copied). |
| `externalImport.category.automationsFound` | 发现 {count} 个新增定时任务和 {runs} 个新增执行记录；新导入的任务不会自动运行。 | {count} new scheduled tasks and {runs} new run records found; imported tasks will not run automatically. |
| `externalImport.category.memoryFound` | 发现 {count} 条可导入记忆。 | {count} importable memories found. |
| `externalImport.category.capabilitiesFound` | 发现 {skills} 个新增 Skill、{mcp} 个新增 MCP 连接器、{plugins} 个新增插件和 {commands} 个新增命令。 | {skills} new skills, {mcp} new MCP connectors, {plugins} new plugins and {commands} new commands found. |
| `externalImport.reason.workspacePathUnavailable` | 该来源没有可用的工作目录记录，无法导入项目。 | This source has no recorded working directories, so projects cannot be imported. |
| `externalImport.reason.notSupported` | 该来源暂不支持此类数据。 | This data type is not supported for this source. |
| `externalImport.report.importedItems` | 已导入 {count} 项。 | Imported {count} items. |
| `externalImport.report.skippedItems` | 跳过 {count} 项。 | Skipped {count} items. |
| `externalImport.report.projectsCreated` | 新建 {created} 个项目、复用 {reused} 个。 | Created {created} projects, reused {reused}. |
| `externalImport.committing` | 正在导入… | Importing… |

注意：10 个 locale 键集必须完全一致；如果只给 es-ES 等 5 个语言放占位翻译，`pnpm i18n:check` 会检查占位符，所以务必保留 `{count}` 等占位符。

- [ ] **Step 5: 校验**

```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run packages/ui/test/externalImportPresentation.test.ts && pnpm i18n:check && pnpm exec tsc -b packages/ui/tsconfig.json
```
Expected: 测试 PASS，i18n:check 通过，tsc 0 错。

---

### Task 8: 重写 `ExternalImportSection` / `ExternalImportSourceRow`（折叠 + 多类目 + 导入编排）

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\settings\ExternalImportSection.tsx`（整体重写）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\settings\ExternalImportSourceRow.tsx`（整体重写，导出 `ScanState` 仍保留）
- Create: `D:\projects\Quin\quin-work\packages\ui\src\settings\ExternalImportCategoryRow.tsx`
- Test: `D:\projects\Quin\quin-work\packages\ui\test\externalImportSection.test.tsx`

**Interfaces:**
- Consumes: Task 1 类型与通道；Task 6 `externalImportCategoryImport.ts`；Task 7 `externalImportPresentation.ts` 与 reasonix svg；既有 `externalImportSessionTargets.ts`（`normalizeWorkspacePath`、`summarizeSessions`、`persistExternalSessions`、`resolveTargetWorkspacePath`、`workspaceLeafLabel`）。
- Produces: 无（页面组件）。

- [ ] **Step 1: 写渲染测试（先失败）**

新建 `packages\ui\test\externalImportSection.test.tsx`：

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExternalImportInspectResult, ExternalImportSourceStatus } from "@quin/shared";

const mocks = vi.hoisted(() => ({
  inspect: vi.fn(),
  scanSessions: vi.fn(async () => ({ candidates: [] })),
  run: vi.fn(async () => ({ sessionItems: [], skipped: [], errors: [] })),
  scanCategory: vi.fn(),
  commitCategory: vi.fn(async () => ({ committed: 1 })),
  saveProject: vi.fn(async () => ({ id: "p1" })),
  readProjects: vi.fn(async () => []),
  importExternalSessions: vi.fn(async () => ({ imported: [], skipped: [], failed: [] })),
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => ({ externalImport: mocks }),
  useOptionalPlatform: () => ({ externalImport: mocks }),
}));
vi.mock("@/hooks/useAutomationProjectOptions.js", () => ({
  useAutomationProjectOptions: () => [{ workspacePath: "D:\\ws", label: "ws" }],
}));
vi.mock("@/hooks/useWorkspaceServices.js", () => ({
  useBaseWorkspaceServices: () => ({
    quinTaskService: { importExternalSessions: mocks.importExternalSessions },
    projectService: { readProjects: mocks.readProjects, saveProject: mocks.saveProject },
  }),
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));

import { ExternalImportSection } from "@/settings/ExternalImportSection.js";

const reasonixSource: ExternalImportSourceStatus = {
  id: "reasonix",
  detected: true,
  sourceDir: "/home/.reasonix",
  sessions: { supported: true, found: true, count: 0 },
  categories: {
    sessions: { supported: true, total: 0 },
    projects: { supported: true, total: 1 },
    automations: { supported: false, reason: "notSupported", total: 0 },
    memory: { supported: false, reason: "notSupported", total: 0 },
    capabilities: { supported: false, reason: "notSupported", total: 0 },
  },
};
const inspectResult: ExternalImportInspectResult = { sources: [reasonixSource] };

beforeAll(() => {
  vi.stubGlobal("PointerEvent", MouseEvent);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Object.defineProperties(HTMLElement.prototype, {
    hasPointerCapture: { configurable: true, value: () => false },
    releasePointerCapture: { configurable: true, value: () => {} },
    scrollIntoView: { configurable: true, value: () => {} },
    setPointerCapture: { configurable: true, value: () => {} },
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.inspect.mockResolvedValue(inspectResult);
  mocks.scanCategory.mockResolvedValue({
    sourceId: "reasonix",
    category: "projects",
    supported: true,
    items: [{ kind: "project", key: "d:/proj", path: "D:\\proj", name: "proj", exists: true }],
    skipped: 0,
  });
});

afterEach(() => cleanup());

describe("数据导入页多类目交互", () => {
  it("默认折叠；展开后显示类目；导入项目后调用 saveProject 与 commitCategory 并展示完成态", async () => {
    render(<ExternalImportSection workspacePath="D:\\ws" />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    // 默认折叠：看不到类目
    expect(screen.queryByText("externalImport.category.projects")).toBeNull();
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(screen.getByText("externalImport.category.projects")).toBeTruthy());
    // 展开时对已勾选且 total>0 的 projects 扫描
    await waitFor(() =>
      expect(mocks.scanCategory).toHaveBeenCalledWith({
        sourceId: "reasonix",
        category: "projects",
        workspacePath: "D:\\ws",
      }),
    );
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);
    await waitFor(() =>
      expect(mocks.saveProject).toHaveBeenCalledWith({ roots: ["D:\\proj"], reuseExistingRoot: true }),
    );
    await waitFor(() =>
      expect(mocks.commitCategory).toHaveBeenCalledWith({
        sourceId: "reasonix",
        category: "projects",
        keys: ["d:/proj"],
      }),
    );
    await waitFor(() => expect(screen.getByText("externalImport.category.done")).toBeTruthy());
  });

  it("重新检测清空完成态并重新拉取检测结果", async () => {
    render(<ExternalImportSection workspacePath="D:\\ws" />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(screen.getByText("externalImport.category.projects")).toBeTruthy());
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);
    await waitFor(() => expect(screen.getByText("externalImport.category.done")).toBeTruthy());
    mocks.inspect.mockClear();
    fireEvent.click(screen.getByText("externalImport.redetect").closest("button")!);
    await waitFor(() => expect(mocks.inspect).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText("externalImport.category.done")).toBeNull());
  });
});
```

Run: `pnpm exec vitest run packages/ui/test/externalImportSection.test.tsx`
Expected: FAIL（组件仍是旧实现）。

- [ ] **Step 2: 实现 `ExternalImportCategoryRow.tsx`**

-  props: `{ category, source, selected, scan, completedCount, importing, disabled, onToggle, children? }`。
- 渲染 `<label>`：`Checkbox`（`checked=selected`，`disabled = disabled || !status.supported || (status.total<=0 && !selected)`，`onCheckedChange`）+ 左侧标题 `intl.formatMessage({ id: \`externalImport.category.${category}\` })` + 描述按 `formatCategoryStatusMessage` 映射：`done`→values `{count}`；`unsupported`→拼接原因文案（若 `status.reason` 存在且非 `notSupported` 则用 `externalImport.reason.${status.reason}`；否则 `externalImport.reason.notSupported`；当 `category==="sessions" && reason==="memorySummaryOnly"` 用既有键 `externalImport.category.memorySummaryOnly` 并传 count）——描述文字用两段（主描述 + 原因），保证用户看得懂为什么不可勾。
-  校验：如果 `formatCategoryStatusMessage` 返回 `scanning/scanFailed/unsupported/noNew/done` 这些键，直接用 `intl.formatMessage({id}, values)`；`scanning` 时可在文字前加 `Loader2` 旋转图标。

- [ ] **Step 3: 重写 `ExternalImportSourceRow.tsx`**

Props 改为：

```ts
export interface ExternalImportSourceRowProps {
  source: ExternalImportSourceStatus;
  expanded: boolean;
  selected: Record<ExternalImportCategoryId, boolean>;
  sessionScan: ScanState;
  categoryScans: Partial<Record<ExternalImportCategoryId, CategoryScanView>>;
  completed: Partial<Record<ExternalImportCategoryId, number>>;
  importing: boolean;
  anyImporting: boolean;
  workspaceIndex: ReadonlyMap<string, string>;
  unmatchedTarget: string;
  workspaceOptions: readonly AutomationProjectOption[];
  onToggleExpand: (sourceId: ExternalImportSourceStatus["id"]) => void;
  onToggleCategory: (sourceId: ExternalImportSourceStatus["id"], category: ExternalImportCategoryId, value: boolean) => void;
  onUnmatchedTargetChange: (sourceId: ExternalImportSourceStatus["id"], value: string) => void;
  onImport: (source: ExternalImportSourceStatus) => void;
  onOpenCategoryChange?: (sourceId: ExternalImportSourceStatus["id"], category: ExternalImportCategoryId, open: boolean) => void;
}
```

要点：
1. `SOURCE_LABEL_IDS` 补 `reasonix: "externalImport.source.reasonix"`。
2. `SOURCE_BADGE_ICONS` 使用 `Record<ExternalImportSourceStatus["id"], LobeBrandIcon | ComponentType<{className?: string; "aria-hidden"?: "true"}>>` 或保持 `Partial<Record<..., ...>>` + 单独 `ReasonixColorIcon` 使用 `import reasonixColorIconUrl from "@/assets/import-source-icons/reasonix-color.svg";`（仿 WorkBuddy）；`SourceBadge` 支持新增的来源。
3. Header 改成 `<button type="button" className="flex w-full ..." onClick={() => onToggleExpand(source.id)} aria-expanded={expanded}>` 包含 badge、名称、`未检测到` 标记、右端 `intl.formatMessage({ id: "externalImport.selected" }, { count })`（`count` 用 `countSelectedItems(source, selected)`）、导入按钮要 `stopPropagation`（放在 button 外的兄弟元素，避免嵌套 button；用 `<div>` 容器：左侧 button 触发器 + 右侧操作区放 Button；避免 button 内嵌 button 的非法 DOM）。
4. 展开面板：按 `EXTERNAL_IMPORT_CATEGORY_ORDER` 渲染 `ExternalImportCategoryRow`，每个类目：
   - `selected[category]` 从 props 来；
   - `scan`：sessions 用 `sessionScan`（映射到 loading/error/ready）；其它用 `categoryScans[category]`；
   - `completed`：completed[category]；
   - `importing`：props.importing；
   - `disabled`：`!source.detected && category !== "sessions"`? 统一用 `!source.detected || anyImporting`（未检测到不能勾选？旧 UI 对未 detected 置灰；保持 `disabled={!source.detected}`）。
   - 对 `sessions` 保留旧逻辑：当选中 `sessions` 且 `sessionScan.status==="ready"` 时，显示 summary、未匹配数、目标工作区 Select（使用 `workspaceOptions` 与 `unmatchedTarget`）。
5. 行内按需显示“检测中…”等。

- [ ] **Step 4: 重写 `ExternalImportSection.tsx`**

核心实现要点（完整状态与函数）：

```tsx
function tryUseBaseServices() {
  try {
    return useBaseWorkspaceServices();
  } catch {
    return null;
  }
}
```

- `services = tryUseBaseServices()`；`capability = usePlatform().externalImport`；`workspaceOptions = useAutomationProjectOptions()`；`workspaceIndex` 同旧实现。
- `detect(clearState = true)`：

```tsx
const detect = useCallback(async (clearState = true) => {
  if (!capability) return;
  setDetecting(true);
  if (clearState) {
    setCategoryScans({});
    setSessionScans({});
    setCompleted({});
    setLastReport(null);
  }
  try {
    const result = await capability.inspect();
    setInspect(result);
    setSelected((previous) => {
      const next = { ...previous };
      for (const source of result.sources) {
        next[source.id] = defaultSelectedCategories(source);
      }
      return next;
    });
  } catch (error) {
    logger.warn("[ExternalImport] 检测失败", error);
  } finally {
    setDetecting(false);
  }
}, [capability]);
useEffect(() => { void detect(true); }, [detect]);
```

- 扫描函数：`scanSessions(sourceId)` 旧代码保持（结果写入 `sessionScans[sourceId]`）；`scanCategory(sourceId, category)` 调 `capability.scanCategory({sourceId, category, ...(workspacePath ? {workspacePath} : {})})`，把 loading/error/ready 写到 `categoryScans[`${sourceId}:${category}`]`（`CategoryScanView`），并把结果完整保存在另一个 map `categoryResults`（key 同上）供导入时取 items。
- 展开：

```tsx
const handleToggleExpand = useCallback((sourceId) => {
  setExpanded((prev) => {
    const nextOpen = !prev[sourceId];
    if (nextOpen) {
      const source = sources.find((s) => s.id === sourceId);
      if (source) {
        // 展开时对已勾选且 total>0 的类目触发首次扫描
        const selection = selected[sourceId];
        for (const category of EXTERNAL_IMPORT_CATEGORY_ORDER) {
          const key = `${sourceId}:${category}`;
          if (!selection?.[category]) continue;
          if (source.categories[category].total <= 0) continue;
          if (category === "sessions") {
            if (!sessionScans[sourceId]) void scanSessions(sourceId);
          } else if (!categoryScans[key]) {
            void scanCategory(sourceId, category);
          }
        }
      }
    }
    return { ...prev, [sourceId]: nextOpen };
  });
}, [categoryScans, scanCategory, scanSessions, selected, sessionScans, sources]);
```
（由于 `sources` 从 `inspect` 计算，`useCallback` 依赖要写全。）

- 勾选类目：

```tsx
const handleToggleCategory = useCallback((sourceId, category, value) => {
  setSelected((prev) => ({
    ...prev,
    [sourceId]: { ...(prev[sourceId] ?? defaultSelectedCategories(source)), [category]: value },
  }));
  if (!value) return;
  const source = sources.find((s) => s.id === sourceId);
  if (!source || source.categories[category].total <= 0) return;
  if (category === "sessions") {
    if (!sessionScans[sourceId]) void scanSessions(sourceId);
  } else if (!categoryScans[`${sourceId}:${category}`]) {
    void scanCategory(sourceId, category);
  }
}, [/* deps */]);
```

- `runImport(source)`：

```tsx
const runImport = useCallback(async (source: ExternalImportSourceStatus) => {
  if (!capability || importingSources[source.id]) return;
  const selection = selected[source.id] ?? defaultSelectedCategories(source);
  const parts: string[] = [];
  let totalImported = 0;
  let totalSkipped = 0;
  let totalFailed = 0;
  setImportingSources((prev) => ({ ...prev, [source.id]: true }));
  setLastReport(null);
  try {
    for (const category of EXTERNAL_IMPORT_CATEGORY_ORDER) {
      if (!selection[category]) continue;
      if (!source.categories[category].supported || source.categories[category].total <= 0) continue;
      if (category === "sessions") {
        // 复用旧链路：需要已 scan 的 sessionScans[sourceId]
        const scan = sessionScans[source.id];
        const candidates = scan?.status === "ready"
          ? scan.candidates.filter((c) => c.messageCount > 0)
          : [];
        if (candidates.length === 0) continue;
        const unmatchedTarget = unmatchedTargets[source.id] ?? defaultUnmatchedTarget;
        const sessionTargets = candidates
          .map((candidate) => {
            const target = resolveTargetWorkspacePath({ candidate, workspaceIndex, unmatchedTarget });
            return target ? { sessionId: candidate.sessionId, workspacePath: target } : null;
          })
          .filter((t): t is { sessionId: string; workspacePath: string } => t !== null);
        const result = await capability.run({
          sourceId: source.id,
          workspacePath: workspacePath ?? "",
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
          sessionTargets,
        });
        const persist = await persistExternalSessions({
          sessions: result.sessionItems,
          quinTaskService: services?.quinTaskService,
          workspacePath: workspacePath ?? "",
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
        });
        totalImported += persist.imported;
        const skipped = candidates.length - persist.imported - persist.failed;
        totalSkipped += Math.max(0, skipped) + result.skipped.length;
        totalFailed += persist.failed + result.errors.length;
        if (persist.imported > 0) {
          setCompleted((prev) => ({ ...prev, [source.id]: { ...(prev[source.id] ?? {}), sessions: persist.imported } }));
        }
        continue;
      }
      // 其它类目：用已扫描结果（没有则即时扫描一次）
      let scanResult = categoryResults[`${source.id}:${category}`];
      if (!scanResult) {
        const scanned = await capability.scanCategory({
          sourceId: source.id, category, ...(workspacePath ? { workspacePath } : {}),
        });
        scanResult = scanned;
      }
      const items = scanResult.items;
      if (items.length === 0) continue;
      let outcome: { importedKeys: string[]; imported: number; skipped?: number; failed: number; created?: number; reused?: number };
      if (category === "projects") {
        const projectOutcome = await importExternalProjects({
          items: items.filter((i): i is ExternalImportProjectItem => i.kind === "project"),
          projectService: services?.projectService,
        });
        outcome = projectOutcome;
        const projectParts = intl.formatMessage(
          { id: "externalImport.report.projectsCreated" },
          { created: projectOutcome.created, reused: projectOutcome.reused },
        );
        if (projectOutcome.created + projectOutcome.reused > 0) parts.push(projectParts);
      } else if (category === "automations") {
        outcome = await importExternalAutomations({
          items: items.filter((i): i is ExternalImportAutomationItem => i.kind === "automation"),
          agentService: services?.quinAgentService,
          currentWorkspacePath: workspacePath,
          ...(workspaceIdentity ? { currentWorkspaceIdentity: workspaceIdentity } : {}),
          workspaceOptions,
        });
      } else if (category === "memory") {
        outcome = await importExternalMemory({
          items: items.filter((i): i is ExternalImportMemoryItem => i.kind === "memory"),
          memoryService: services?.memoryService,
          currentWorkspacePath: workspacePath,
        });
      } else {
        outcome = await importExternalCapabilities({
          items: items.filter((i): i is ExternalImportCapabilityItem => i.kind === "capability"),
          settingsSyncService: services?.settingsSyncService,
          workspacePath,
        });
      }
      if (outcome.importedKeys.length > 0) {
        await capability.commitCategory({
          sourceId: source.id,
          category,
          keys: outcome.importedKeys,
        });
      }
      totalImported += outcome.imported;
      totalSkipped += (outcome.skipped ?? 0) + (items.length - outcome.imported - (outcome.failed ?? 0) - (outcome.skipped ?? 0));
      totalFailed += outcome.failed;
      if (outcome.imported > 0) {
        setCompleted((prev) => ({
          ...prev,
          [source.id]: { ...(prev[source.id] ?? {}), [category]: outcome.imported },
        }));
        // 更新本地类目计数，避免立即再点导入重复提交
        setInspect((prevInspect) => prevInspect ? {
          ...prevInspect,
          sources: prevInspect.sources.map((s) => s.id === source.id ? {
            ...s,
            categories: { ...s.categories, [category]: { ...s.categories[category], total: Math.max(0, s.categories[category].total - outcome.imported) } },
          } : s),
        } : prevInspect);
      }
    }
    parts.push(intl.formatMessage({ id: "externalImport.report.importedItems" }, { count: totalImported }));
    if (totalSkipped > 0) parts.push(intl.formatMessage({ id: "externalImport.report.skippedItems" }, { count: totalSkipped }));
    if (totalFailed > 0) parts.push(intl.formatMessage({ id: "externalImport.report.errors" }));
    setLastReport(parts.join(" "));
    if (source.id === "reasonix" || totalImported > 0) {
      // 会话类目仍保持旧的「导入后重扫」行为（已重扫见 scanSessions）；这里不重新 inspect，保留完成态直到用户点「重新检测」。
    }
  } catch (error) {
    logger.warn("[ExternalImport] 导入失败", error);
    setLastReport(intl.formatMessage({ id: "externalImport.report.failed" }));
  } finally {
    setImportingSources((prev) => ({ ...prev, [source.id]: false }));
  }
}, [/* 所有依赖：capability, categoryResults, defaultUnmatchedTarget, intl, selected, services, sessionScans, unmatchedTargets, workspaceIdentity, workspaceIndex, workspaceOptions, workspacePath */]);
```
（注意：旧代码在会话导入后调用 `scanSessions(source.id)` 与 `detect()`；本计划要求「完成态保留到重新检测」——所以**不要**在 `runImport` 末尾调 `detect()`，会话类目导入成功后只重扫 sessions（`void scanSessions(source.id)`）以刷新会话计数，不重置 completed/其它类目。若 reviewer 认为需要保留旧行为，可在 sessions 分支结束后 `void scanSessions(source.id)`。）

- 渲染：顶部标题/描述保留；「重新检测」按钮 `onClick={() => void detect(true)}`；渲染每个 `ExternalImportSourceRow` 传入各状态与回调；底部 `lastReport`。

- [ ] **Step 5: 运行测试与校验**

```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run packages/ui/test/externalImportSection.test.tsx packages/ui/test/externalImportPresentation.test.ts packages/ui/test/externalImportCategoryImport.test.ts packages/ui/test/externalImportSessionTargets.test.ts && pnpm exec oxlint packages/ui/src/settings/ExternalImportSection.tsx packages/ui/src/settings/ExternalImportSourceRow.tsx packages/ui/src/settings/ExternalImportCategoryRow.tsx packages/ui/src/settings/externalImportPresentation.ts packages/ui/src/settings/externalImportCategoryImport.ts && pnpm exec tsc -b packages/ui/tsconfig.json
```
Expected: 全部 PASS，oxlint 0 error，tsc 0 错。

---

### Task 9: Reasonix 定时任务映射纯函数 + provider

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\reasonixScheduleMapper.ts`
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\reasonixAutomationsProvider.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\categoryRegistry.ts`（注册）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportReasonixAutomations.test.ts`

**Interfaces:**
- Consumes: 共享 `ExternalImportAutomationItem/Trigger`、`reasonixPaths.resolveReasonixRoots`、`sessionImportUtils.isObjectRecord/readTrimmedString`。
- Produces:
  - `mapReasonixSchedule(schedule: unknown, nowMs: number): { item?: ExternalImportAutomationItem; skipReason?: string }`
  - `scanReasonixAutomations(input: { state: string; nowMs: number }): Promise<{ items: ExternalImportAutomationItem[]; skipped: number; breakdown?: Record<string, number> }>`
  - provider 注册 `{sourceId:"reasonix", category:"automations"}`。

- [ ] **Step 1: 写失败用例（边界齐全）**

```ts
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  mapReasonixSchedule,
  scanReasonixAutomations,
} from "../src/main/externalImport/reasonixScheduleMapper.js";
import { scanReasonixAutomations as scanProvider } from "../src/main/externalImport/reasonixAutomationsProvider.js";

const NOW = new Date(2026, 11, 23, 10, 0, 0).getTime();

describe("Reasonix 定时任务映射", () => {
  it("at → 一次性 trigger（未过期）", () => {
    const { item } = mapReasonixSchedule(
      { id: "s1", label: "提醒", prompt: "p", target: { workspace: "D:/w" }, trigger: { kind: "at", at: new Date(NOW + 3600_000).toISOString() }, grant: { x: 1 }, confirmed: true, budget: { y: 2 } },
      NOW,
    );
    expect(item).toEqual({
      kind: "automation",
      key: "schedules:s1",
      title: "提醒",
      prompt: "p",
      workspacePath: "D:/w",
      trigger: { kind: "once", atMs: NOW + 3600_000 },
    });
  });

  it("at 过期/非法跳过；every < 60 秒跳过；60/61/90 秒向上取整到分钟", () => {
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "at", at: new Date(NOW).toISOString() } }, NOW).skipReason).toBe("expired");
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "at", at: "bad" } }, NOW).skipReason).toBe("invalid_at");
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "every", everySec: 59 } }, NOW).skipReason).toBe("interval_under_60s");
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "every", everySec: 60 } }, NOW).item?.trigger).toEqual({ kind: "interval", intervalMinutes: 1 });
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "every", everySec: 61 } }, NOW).item?.trigger).toEqual({ kind: "interval", intervalMinutes: 2 });
    expect(mapReasonixSchedule({ id: "a", prompt: "p", trigger: { kind: "every", everySec: 90 } }, NOW).item?.trigger).toEqual({ kind: "interval", intervalMinutes: 2 });
  });

  it("缺 id/prompt 跳过；无 label 时用 prompt 首行生成标题（截断 60 字符）", () => {
    expect(mapReasonixSchedule({ prompt: "p", trigger: { kind: "every", everySec: 60 } }, NOW).skipReason).toBe("missing_id");
    expect(mapReasonixSchedule({ id: "a", trigger: { kind: "every", everySec: 60 } }, NOW).skipReason).toBe("missing_prompt");
    const veryLong = "第一行标题\n第二行";
    const result = mapReasonixSchedule({ id: "a", prompt: veryLong, trigger: { kind: "every", everySec: 60 } }, NOW);
    expect(result.item?.title).toBe("第一行标题");
  });

  it("provider 读取 schedules.json：不迁移 grant/confirmed/budget，runs 只计数不进 items", async () => {
    const state = await mkdtemp(join(tmpdir(), "quin-reasonix-sched-"));
    try {
      await mkdir(join(state, "schedules"), { recursive: true });
      await writeFile(
        join(state, "schedules", "schedules.json"),
        JSON.stringify({
          schemaVersion: 1,
          revision: 3,
          pausedAll: true,
          schedules: [
            { id: "s1", label: "每小时", prompt: "总结", trigger: { kind: "every", everySec: 3600 }, grant: { a: 1 }, confirmed: true, budget: 10 },
            { id: "s2", prompt: "太快", trigger: { kind: "every", everySec: 10 } },
            { id: "s3", prompt: "已过期", trigger: { kind: "at", at: new Date(NOW - 1000).toISOString() } },
          ],
          runs: [{ triggerId: "s1" }, { triggerId: "s1" }],
        }),
        "utf-8",
      );
      const result = await scanProvider({ state, nowMs: NOW });
      expect(result.items).toHaveLength(1);
      expect(result.items[0]).not.toHaveProperty("grant");
      expect(result.items[0]).not.toHaveProperty("confirmed");
      expect(result.items[0]).not.toHaveProperty("budget");
      expect(result.skipped).toBe(2);
      expect(result.breakdown).toEqual({ runs: 2 });
      expect(await scanReasonixAutomations({ state, nowMs: NOW })).toEqual(result);
    } finally {
      await rm(state, { recursive: true, force: true });
    }
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportReasonixAutomations.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 `reasonixScheduleMapper.ts`**

```ts
/**
 * Reasonix `schedules.json` → Quin 定时任务条目的纯映射。
 *
 * 用户拍板 #3：at → 一次性；everySec >= 60 → minute 间隔（向上取整到分钟）；
 * < 60 秒 / 非法 / 过期 → 跳过并计数。grant/confirmed/budget 一律不迁移。
 */
import type {
  ExternalImportAutomationItem,
  ExternalImportAutomationTrigger,
} from "@quin/shared";
import { isObjectRecord, readJsonFile, readTrimmedString } from "./sessionImportUtils.js";

export interface ReasonixScheduleMapResult {
  item?: ExternalImportAutomationItem;
  skipReason?: string;
}

const MAX_TITLE_LENGTH = 60;

function fallbackTitle(prompt: string): string {
  const firstLine = prompt.split(/\r?\n/u)[0]?.trim() ?? "";
  return Array.from(firstLine).slice(0, MAX_TITLE_LENGTH).join("") || "Reasonix schedule";
}

export function mapReasonixSchedule(schedule: unknown, nowMs: number): ReasonixScheduleMapResult {
  if (!isObjectRecord(schedule)) return { skipReason: "invalid_schedule" };
  const id = readTrimmedString(schedule.id);
  if (!id) return { skipReason: "missing_id" };
  const prompt = readTrimmedString(schedule.prompt);
  if (!prompt) return { skipReason: "missing_prompt" };
  const trigger = isObjectRecord(schedule.trigger) ? schedule.trigger : null;
  if (!trigger) return { skipReason: "missing_trigger" };
  const kind = readTrimmedString(trigger.kind);
  let mapped: ExternalImportAutomationTrigger;
  if (kind === "at") {
    const atMs = Date.parse(readTrimmedString(trigger.at) ?? "");
    if (!Number.isFinite(atMs)) return { skipReason: "invalid_at" };
    if (atMs <= nowMs) return { skipReason: "expired" };
    mapped = { kind: "once", atMs };
  } else if (kind === "every") {
    const everySec = trigger.everySec;
    if (typeof everySec !== "number" || !Number.isFinite(everySec) || everySec <= 0) {
      return { skipReason: "invalid_interval" };
    }
    if (everySec < 60) return { skipReason: "interval_under_60s" };
    mapped = { kind: "interval", intervalMinutes: Math.ceil(everySec / 60) };
  } else {
    return { skipReason: "unsupported_trigger" };
  }
  const target = isObjectRecord(schedule.target) ? schedule.target : null;
  const workspacePath = target ? readTrimmedString(target.workspace) : undefined;
  const title = readTrimmedString(schedule.label) ?? fallbackTitle(prompt);
  return {
    item: {
      kind: "automation",
      key: `schedules:${id}`,
      title,
      prompt,
      ...(workspacePath ? { workspacePath } : {}),
      trigger: mapped,
    },
  };
}

export async function scanReasonixAutomations(input: {
  state: string;
  nowMs: number;
}): Promise<{ items: ExternalImportAutomationItem[]; skipped: number; breakdown?: Record<string, number> }> {
  const parsed = await readJsonFile(join(input.state, "schedules", "schedules.json"));
  if (!parsed) return { items: [], skipped: 0 };
  const items: ExternalImportAutomationItem[] = [];
  let skipped = 0;
  for (const schedule of Array.isArray(parsed.schedules) ? parsed.schedules : []) {
    const result = mapReasonixSchedule(schedule, input.nowMs);
    if (result.item) items.push(result.item);
    else skipped += 1;
  }
  const runs = Array.isArray(parsed.runs) ? parsed.runs.length : 0;
  return { items, skipped, breakdown: { runs } };
}
```
（顶部补 `import { join } from "node:path";`；`readJsonFile` 解析 JSON 对象；可用 `readJsonLines` 吗？不需要，`readJsonFile` 已在 utils 中返回对象。）

- [ ] **Step 3: 实现 `reasonixAutomationsProvider.ts` 并注册**

```ts
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { EXTERNAL_IMPORT_CATEGORY_PROVIDERS } from "./categoryRegistry.js";
import { resolveReasonixRoots } from "./reasonixPaths.js";
import { scanReasonixAutomations } from "./reasonixScheduleMapper.js";

export const reasonixAutomationsProvider: ExternalImportCategoryProvider = {
  sourceId: "reasonix",
  category: "automations",
  async scan(context) {
    const { state } = await resolveReasonixRoots();
    return scanReasonixAutomations({ state, nowMs: context.nowMs });
  },
};

EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(reasonixAutomationsProvider);
```
（provider 再导出 `scanReasonixAutomations` 用 `export { scanReasonixAutomations } from "./reasonixScheduleMapper.js";` 避免测试导入路径不一致。）

Run: `pnpm exec vitest run packages/desktop/test/externalImportReasonixAutomations.test.ts && pnpm exec tsc -b packages/desktop/tsconfig.json`
Expected: PASS，tsc 0 错。

---

### Task 10: services 项目记忆 workspaceId helper + Reasonix 记忆 provider

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\services\src\memory\projectMemoryWorkspaceId.ts`
- Modify: `D:\projects\Quin\quin-work\packages\services\src\node.ts`（导出 helper）
- Test: `D:\projects\Quin\quin-work\packages\services\test\projectMemoryWorkspaceId.test.ts`
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\reasonixMemoryProvider.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\categoryRegistry.ts`（注册）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportReasonixMemory.test.ts`

**Interfaces:**
- Consumes: `yaml` 包（desktop 已有依赖）、`resolveProjectMemoryWorkspaceId`（services/node）。
- Produces:
  - services: `resolveProjectMemoryWorkspaceId(input: { workspacePath: string; workspaceIdentity?: string; platform?: NodeJS.Platform }): string`（算法与 `apps/quin-cli/packages/core/src/memory/project-root.ts` 完全一致）
  - desktop: `parseReasonixMemoryFile(content: string, fileName: string): { title; description?; memoryType?; body; raw: string } | null`
  - `scanReasonixMemory(input: { state: string; onWorkspaceId?: (workspacePath: string) => string }): Promise<{ items: ExternalImportMemoryItem[]; skipped: number }>`
  - provider 注册 `{sourceId:"reasonix", category:"memory"}`。

- [ ] **Step 1: services helper 单测（先失败）**

`packages\services\test\projectMemoryWorkspaceId.test.ts`：

```ts
import { createHash } from "node:crypto";
import { basename, normalize, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveProjectMemoryWorkspaceId } from "../src/memory/projectMemoryWorkspaceId.js";

function expected(workspacePath: string, identity?: string): string {
  const resolved = resolve(workspacePath);
  const keySource = identity?.trim() || (process.platform === "win32" ? normalize(resolved).toLowerCase() : normalize(resolved));
  const hash = createHash("sha256").update(keySource).digest("hex").slice(0, 16);
  const slug = identity?.trim()
    ? "project"
    : (basename(resolved).toLowerCase().replace(/[^a-z0-9._-]+/gu, "-").replace(/^-+|-+$/gu, "").slice(0, 48) || "project");
  return `${slug}-${hash}`;
}

describe("项目记忆 workspaceId 计算", () => {
  it("与 CLI 的 resolveProjectMemoryRoot 同口径（workspacePath 与 identity 两分支）", () => {
    const workspacePath = resolve("tmp-demo", "My Project");
    expect(resolveProjectMemoryWorkspaceId({ workspacePath })).toBe(expected(workspacePath));
    expect(resolveProjectMemoryWorkspaceId({ workspacePath, workspaceIdentity: "remote:abc" })).toBe(
      expected(workspacePath, "remote:abc"),
    );
    expect(resolveProjectMemoryWorkspaceId({ workspacePath, workspaceIdentity: "remote:abc" }).startsWith("project-")).toBe(true);
  });
});
```

Run: `pnpm exec vitest run packages/services/test/projectMemoryWorkspaceId.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 services helper 并导出**

`projectMemoryWorkspaceId.ts`：

```ts
import { createHash } from "node:crypto";
import { basename, normalize, resolve } from "node:path";

function sanitizeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 48);
}

/** 与 CLI 侧 `apps/quin-cli/packages/core/src/memory/project-root.ts` 保持同一算法。 */
export function resolveProjectMemoryWorkspaceId(input: {
  workspacePath: string;
  workspaceIdentity?: string;
  platform?: NodeJS.Platform;
}): string {
  const platform = input.platform ?? process.platform;
  const identity = input.workspaceIdentity?.trim();
  const resolved = normalize(resolve(input.workspacePath));
  const keySource = identity || (platform === "win32" ? resolved.toLowerCase() : resolved);
  const hash = createHash("sha256").update(keySource).digest("hex").slice(0, 16);
  const slug = identity ? "project" : sanitizeSlug(basename(resolved)) || "project";
  return `${slug}-${hash}`;
}
```

`packages\services\src\node.ts` 加导出：

```ts
export { resolveProjectMemoryWorkspaceId } from "./memory/projectMemoryWorkspaceId.js";
```

Run 测试与 tsc：`pnpm exec vitest run packages/services/test/projectMemoryWorkspaceId.test.ts && pnpm exec tsc -b packages/services/tsconfig.json` → PASS。

- [ ] **Step 3: 写 Reasonix 记忆 provider 单测（先失败）**

`externalImportReasonixMemory.test.ts`：

```ts
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  parseReasonixMemoryFile,
  scanReasonixMemory,
} from "../src/main/externalImport/reasonixMemoryProvider.js";

const dirs: string[] = [];
async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-reasonix-memory-"));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("Reasonix 记忆解析", () => {
  it("解析 frontmatter（含嵌套 metadata），正文保留", () => {
    const parsed = parseReasonixMemoryFile(
      [
        "---",
        "name: prefer-tabs",
        "description: 偏好制表符",
        "metadata:",
        "  type: feedback",
        "  scope: project",
        "---",
        "",
        "用户喜欢制表符缩进。",
      ].join("\n"),
      "fact-1.md",
    );
    expect(parsed).toMatchObject({
      title: "prefer-tabs",
      description: "偏好制表符",
      memoryType: "feedback",
      body: "用户喜欢制表符缩进。",
    });
  });

  it("没有 frontmatter 时返回 null；全局/项目记忆都输出 raw 内容并跳过 MEMORY.md", async () => {
    expect(parseReasonixMemoryFile("plain text", "x.md")).toBeNull();
    const state = await tempDir();
    const globalDir = join(state, "memory", "global");
    const projMemDir = join(state, "projects", "my-slug", "memory");
    await mkdir(globalDir, { recursive: true });
    await mkdir(projMemDir, { recursive: true });
    await writeFile(join(globalDir, "MEMORY.md"), "# index", "utf-8");
    const globalContent = "---\nname: g1\ndescription: 全局\ntype: user\n---\n\n全局事实";
    await writeFile(join(globalDir, "g1.md"), globalContent, "utf-8");
    const projContent = "---\nname: p1\ndescription: 项目\nmetadata:\n  type: project\n---\n\n项目事实";
    await writeFile(join(projMemDir, "p1.md"), projContent, "utf-8");

    const result = await scanReasonixMemory({
      state,
      resolveSlugWorkspacePath: (slug) => (slug === "my-slug" ? "D:/proj" : undefined),
      resolveWorkspaceId: () => "proj-0123456789abcdef",
    });
    expect(result.items.map((item) => item.key)).toEqual([
      "memory:global:g1.md",
      "memory:project:my-slug:p1.md",
    ]);
    expect(result.items[0]).toMatchObject({ scope: "global", fileName: "g1.md", content: globalContent, memoryType: "user" });
    expect(result.items[1]).toMatchObject({
      scope: "project",
      workspacePath: "D:/proj",
      workspaceId: "proj-0123456789abcdef",
      fileName: "p1.md",
      content: projContent,
    });
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportReasonixMemory.test.ts`
Expected: FAIL。

- [ ] **Step 4: 实现 `reasonixMemoryProvider.ts`**

要点实现（完整逻辑）：

```ts
/**
 * Reasonix 记忆扫描：
 * - 全局：`<state>/memory/global/*.md`（忽略 `MEMORY.md` 派生索引）
 * - 项目：`<state>/projects/<slug>/memory/*.md`（slug 需要由会话 meta 的 workspace_root 反查；
 *   反查不到就跳过并计数——slug 有损，不能瞎猜项目）。
 * 每个文件是「YAML frontmatter + Markdown 正文」，content 原样保留（含 frontmatter），
 * 让 Quin 的项目记忆解析器能读到 metadata.type。
 */
import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { parse as parseYaml } from "yaml";
import type { ExternalImportMemoryItem, ExternalImportMemoryType } from "@quin/shared";
import { resolveProjectMemoryWorkspaceId } from "@quin/services/node";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { EXTERNAL_IMPORT_CATEGORY_PROVIDERS } from "./categoryRegistry.js";
import { resolveReasonixRoots } from "./reasonixPaths.js";
import { isObjectRecord, readJsonFile, readTrimmedString } from "./sessionImportUtils.js";

const MEMORY_TYPES = new Set(["user", "feedback", "project", "reference", "constraint"]);

export function parseReasonixMemoryFile(
  content: string,
  _fileName: string,
): { title: string; description?: string; memoryType?: ExternalImportMemoryType; body: string; raw: string } | null {
  const normalized = content.replace(/\r\n/gu, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(normalized);
  if (!match) return null;
  let parsed: unknown;
  try {
    parsed = parseYaml(match[1] ?? "");
  } catch {
    return null;
  }
  if (!isObjectRecord(parsed)) return null;
  const name = readTrimmedString(parsed.name);
  const title = readTrimmedString(parsed.title) ?? name ?? readTrimmedString(parsed.description) ?? "memory";
  const description = readTrimmedString(parsed.description);
  const meta = isObjectRecord(parsed.metadata) ? parsed.metadata : undefined;
  const rawType = readTrimmedString(meta?.type) ?? readTrimmedString(parsed.type) ?? readTrimmedString(parsed.fact_type);
  const memoryType = rawType && MEMORY_TYPES.has(rawType) ? (rawType as ExternalImportMemoryType) : undefined;
  const body = normalized.slice(match[0].length).trim();
  return {
    title,
    ...(description ? { description } : {}),
    ...(memoryType ? { memoryType } : {}),
    body,
    raw: content,
  };
}

async function listMarkdownFiles(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".md") && entry.name !== "MEMORY.md")
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right));
  } catch {
    return [];
  }
}

/** 用会话 meta 的 workspace_root 建立 Reasonix slug → 工作区路径映射（与 Go 侧 WorkspaceSlug 同规则）。 */
export async function buildReasonixSlugWorkspaceMap(state: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const metaDirs = [join(state, "sessions")];
  try {
    const projects = await readdir(join(state, "projects"), { withFileTypes: true });
    for (const entry of projects) {
      if (entry.isDirectory()) metaDirs.push(join(state, "projects", entry.name, "sessions"));
    }
  } catch {
    // 无 projects 目录
  }
  for (const dir of metaDirs) {
    let files: string[];
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      files = entries.filter((e) => e.isFile() && e.name.endsWith(".jsonl.meta")).map((e) => join(dir, e.name));
    } catch {
      continue;
    }
    for (const file of files) {
      const meta = await readJsonFile(file);
      const root = meta ? readTrimmedString(meta.workspace_root) : undefined;
      if (root) map.set(reasonixWorkspaceSlug(root), root);
    }
  }
  return map;
}

export function reasonixWorkspaceSlug(absPath: string): string {
  const lowered = process.platform === "win32" ? absPath.toLowerCase() : absPath;
  return lowered.replace(/[\\/:]/gu, "-");
}

export async function scanReasonixMemory(input: {
  state: string;
  resolveSlugWorkspacePath?: (slug: string) => string | undefined;
  resolveWorkspaceId?: (workspacePath: string) => string;
}): Promise<{ items: ExternalImportMemoryItem[]; skipped: number }> {
  const items: ExternalImportMemoryItem[] = [];
  let skipped = 0;
  const resolveWorkspaceId = input.resolveWorkspaceId ?? ((workspacePath: string) =>
    resolveProjectMemoryWorkspaceId({ workspacePath }));
  for (const fileName of await listMarkdownFiles(join(input.state, "memory", "global"))) {
    const content = await readFile(join(input.state, "memory", "global", fileName), "utf-8").catch(() => null);
    if (content === null) { skipped += 1; continue; }
    const parsed = parseReasonixMemoryFile(content, fileName);
    if (!parsed) { skipped += 1; continue; }
    items.push({
      kind: "memory",
      key: `memory:global:${fileName}`,
      title: parsed.title,
      ...(parsed.description ? { description: parsed.description } : {}),
      ...(parsed.memoryType ? { memoryType: parsed.memoryType } : {}),
      scope: "global",
      fileName,
      content: parsed.raw,
    });
  }

  let slugMap: Map<string, string> | null = null;
  let slugDirs: string[] = [];
  try {
    const projects = await readdir(join(input.state, "projects"), { withFileTypes: true });
    slugDirs = projects.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {
    slugDirs = [];
  }
  for (const slug of slugDirs.sort((a, b) => a.localeCompare(b))) {
    const names = await listMarkdownFiles(join(input.state, "projects", slug, "memory"));
    if (names.length === 0) continue;
    let workspacePath = input.resolveSlugWorkspacePath?.(slug);
    if (!workspacePath) {
      slugMap ??= await buildReasonixSlugWorkspaceMap(input.state);
      workspacePath = slugMap.get(slug);
    }
    if (!workspacePath) {
      skipped += names.length;
      continue;
    }
    const workspaceId = resolveWorkspaceId(workspacePath);
    for (const fileName of names) {
      const content = await readFile(join(input.state, "projects", slug, "memory", fileName), "utf-8").catch(() => null);
      if (content === null) { skipped += 1; continue; }
      const parsed = parseReasonixMemoryFile(content, fileName);
      if (!parsed) { skipped += 1; continue; }
      items.push({
        kind: "memory",
        key: `memory:project:${slug}:${fileName}`,
        title: parsed.title,
        ...(parsed.description ? { description: parsed.description } : {}),
        ...(parsed.memoryType ? { memoryType: parsed.memoryType } : {}),
        scope: "project",
        workspacePath,
        workspaceId,
        fileName,
        content: parsed.raw,
      });
    }
  }
  return { items, skipped };
}

export const reasonixMemoryProvider: ExternalImportCategoryProvider = {
  sourceId: "reasonix",
  category: "memory",
  async scan() {
    const { state } = await resolveReasonixRoots();
    return scanReasonixMemory({ state });
  },
};

EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(reasonixMemoryProvider);
```
（`basename` 未用就删，oxlint 会报。）

Run: `pnpm exec vitest run packages/desktop/test/externalImportReasonixMemory.test.ts packages/services/test/projectMemoryWorkspaceId.test.ts && pnpm exec tsc -b packages/desktop/tsconfig.json && pnpm exec tsc -b packages/services/tsconfig.json`
Expected: PASS，tsc 0 错。

---

### Task 11: settingsSync 扩展（workbuddy / reasonix agent、插件 cache、MCP 脱敏、TOML 格式、能力扫描导出）

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\settings-sync.ts`（`SettingsSyncAgent` 加 `"workbuddy" | "reasonix"`）
- Modify: `D:\projects\Quin\quin-work\packages\shared\test\settingsSync.test.ts`（L342-361、L439-458 的 agent 列表补 `"workbuddy","reasonix"`）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\settings\ExternalAgentImportDialog.tsx`（`formatAgentName` 加两个 case）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\i18n\locales\*.ts`（10 locale 加 `settingsSync.agent.workbuddy` = WorkBuddy、`settingsSync.agent.reasonix` = Reasonix）
- Create: `D:\projects\Quin\quin-work\packages\services\src\settings-sync\externalSyncPaths.ts`
- Modify: `D:\projects\Quin\quin-work\packages\services\src\settings-sync\settingsSyncService.ts`
- Modify: `D:\projects\Quin\quin-work\packages\services\src\node.ts`（导出 `resolveReasonixHome`、`scanExternalSyncCapabilities`）
- Test: `D:\projects\Quin\quin-work\packages\services\test\settingsSyncService.test.ts`（改既有 env 用例期望 + 追加新用例）

**Interfaces:**
- Consumes: Task 4 `resolveReasonixRoots` 无关；这里自建 `resolveReasonixHome`（仅 home，不依赖 state；settingsSync 的 skills/config.toml/plugins 都在 HOME 下）。
- Produces:
  - `resolveReasonixHome(input?: { home?: string; env?: NodeJS.ProcessEnv; platform?: NodeJS.Platform }): string`
  - `scanExternalSyncCapabilities(params: { agents: readonly SettingsSyncAgent[]; workspacePath?: string }): Promise<Array<{ agent: SettingsSyncAgent; kind: "skill" | "command" | "plugin" | "mcp"; name: string; sourcePath: string; sourceScope: "global" | "project"; version?: string }>>`
  - 新 agent 来源表（见下）。

- [ ] **Step 1: 扩展 `SettingsSyncAgent` 并同步共享测试/对话框**

`shared\src\settings-sync.ts` 末尾加 `| "workbuddy" | "reasonix"`。`shared\test\settingsSync.test.ts` 的 `everyAgent` 与 `AGENTS` 列表各加 `"workbuddy","reasonix"`。UI 对话框 `formatAgentName` 加：

```ts
    case "workbuddy":
      return intl.formatMessage({ id: "settingsSync.agent.workbuddy" });
    case "reasonix":
      return intl.formatMessage({ id: "settingsSync.agent.reasonix" });
```
10 个 locale 增加键 `settingsSync.agent.workbuddy`: `"WorkBuddy"`、`settingsSync.agent.reasonix`: `"Reasonix"`。

Run: `pnpm exec vitest run packages/shared/test/settingsSync.test.ts && pnpm i18n:check`

- [ ] **Step 2: 写 settingsSync 新能力测试（先失败）**

在 `packages\services\test\settingsSyncService.test.ts` 末尾追加一个 describe（或新文件 `externalSyncCapabilities.test.ts`，推荐新文件避免巨大文件超行数限制）：

```ts
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createSettingService } from "../src/setting/settingService.js";
import {
  createSettingsSyncService,
  scanExternalSyncCapabilities,
} from "../src/settings-sync/settingsSyncService.js";
import { resolveReasonixHome } from "../src/settings-sync/externalSyncPaths.js";

const dirs: string[] = [];
const originalHome = process.env.HOME;
const originalAppData = process.env.APPDATA;
const originalReasonixHome = process.env.REASONIX_HOME;
async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  process.env.HOME = originalHome;
  process.env.APPDATA = originalAppData;
  if (originalReasonixHome === undefined) delete process.env.REASONIX_HOME;
  else process.env.REASONIX_HOME = originalReasonixHome;
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("settingsSync 扩展（workbuddy / reasonix）", () => {
  it("resolveReasonixHome：REASONIX_HOME 优先，Windows 默认 %APPDATA%\\reasonix，其它 ~/.reasonix", () => {
    expect(resolveReasonixHome({ home: "/h", env: { REASONIX_HOME: "/custom" }, platform: "linux" })).toBe("/custom");
    expect(resolveReasonixHome({ home: "C:\\Users\\u", env: { APPDATA: "C:\\Users\\u\\AppData\\Roaming" }, platform: "win32" })).toBe(
      "C:\\Users\\u\\AppData\\Roaming\\reasonix",
    );
    expect(resolveReasonixHome({ home: "/h", env: {}, platform: "linux" })).toBe("/h/.reasonix");
  });

  it("WorkBuddy：cache 插件被识别；MCP 导入剥离 env/headers；copy 模式复制 skill 与插件", async () => {
    const home = await tempDir("quin-sync-wb-");
    const workspacePath = join(home, "workspace");
    process.env.HOME = home;
    process.env.USERPROFILE = home;
    await mkdir(join(home, ".workbuddy", "skills", "wb-skill"), { recursive: true });
    await writeFile(join(home, ".workbuddy", "skills", "wb-skill", "SKILL.md"), "---\nname: wb-skill\ndescription: d\n---\nbody", "utf-8");
    const pluginDir = join(home, ".workbuddy", "plugins", "cache", "market", "wb-plugin", "1.0.0");
    await mkdir(join(pluginDir, ".workbuddy-plugin"), { recursive: true });
    await writeFile(join(pluginDir, ".workbuddy-plugin", "plugin.json"), JSON.stringify({ name: "wb-plugin", version: "1.0.0" }), "utf-8");
    await mkdir(join(home, ".workbuddy", "connectors", "default"), { recursive: true });
    await writeFile(
      join(home, ".workbuddy", "connectors", "default", "mcp.json"),
      JSON.stringify({ mcpServers: { wbMcp: { command: "npx", args: ["x"], env: { TOKEN: "secret" }, headers: { Authorization: "Bearer x" }, startup_timeout_sec: 5 } } }),
      "utf-8",
    );

    const candidates = await scanExternalSyncCapabilities({ agents: ["workbuddy"] });
    expect(candidates.map((c) => `${c.kind}:${c.name}`).sort()).toEqual(["mcp:wbMcp", "plugin:wb-plugin", "skill:wb-skill"]);

    const service = createSettingsSyncService({ settingService: createSettingService() });
    const result = await service.importSelected({
      workspacePath,
      selections: [
        { agent: "workbuddy", category: "skills", sourceScope: "global", targetScope: "global", importMode: "copy" },
        { agent: "workbuddy", category: "plugins", sourceScope: "global", targetScope: "global", importMode: "copy" },
        { agent: "workbuddy", category: "mcpServers", sourceScope: "global", targetScope: "global" },
      ],
    });
    expect(result.successCount).toBe(3);
    const config = JSON.parse(await readFile(join(home, ".quin", "cli", "config.json"), "utf-8")) as {
      mcp?: { servers?: Record<string, Record<string, unknown>> };
    };
    expect(config.mcp?.servers?.wbMcp).toEqual({ command: "npx", args: ["x"] });
  });

  it("Reasonix：config.toml 的 [[plugins]] 映射与敏感字段剥离；plugin-packages.json 的 root 指向都被识别", async () => {
    const home = await tempDir("quin-sync-rx-");
    process.env.REASONIX_HOME = home;
    await mkdir(join(home, "skills", "rx-skill"), { recursive: true });
    await writeFile(join(home, "skills", "rx-skill", "SKILL.md"), "---\nname: rx-skill\n---\nbody", "utf-8");
    await writeFile(
      join(home, "config.toml"),
      [
        "[[plugins]]",
        'name = "rxMcp"',
        'type = "stdio"',
        'command = "node"',
        'args = ["server.js"]',
        "[plugins.env]",
        'API_KEY = "secret"',
        "[plugins.headers]",
        'Authorization = "Bearer t"',
      ].join("\n"),
      "utf-8",
    );
    const externalPluginDir = join(home, "pkgs", "rx-plugin");
    await mkdir(join(externalPluginDir, ".claude-plugin"), { recursive: true });
    await writeFile(join(externalPluginDir, ".claude-plugin", "plugin.json"), JSON.stringify({ name: "rx-plugin", version: "0.1.0" }), "utf-8");
    await writeFile(
      join(home, "plugin-packages.json"),
      JSON.stringify({ version: 1, plugins: [{ name: "rx-plugin", root: externalPluginDir, enabled: true }] }),
      "utf-8",
    );

    const candidates = await scanExternalSyncCapabilities({ agents: ["reasonix"] });
    expect(candidates.map((c) => `${c.kind}:${c.name}`).sort()).toEqual(["mcp:rxMcp", "plugin:rx-plugin", "skill:rx-skill"]);

    const service = createSettingsSyncService({ settingService: createSettingService() });
    await service.importSelected({
      selections: [{ agent: "reasonix", category: "mcpServers", sourceScope: "global", targetScope: "global" }],
    });
    const config = JSON.parse(await readFile(join(home, ".quin", "cli", "config.json"), "utf-8")) as {
      mcp?: { servers?: Record<string, Record<string, unknown>> };
    };
    expect(config.mcp?.servers?.rxMcp).toEqual({ type: "stdio", command: "node", args: ["server.js"] });
  });
});
```

Run: `pnpm exec vitest run packages/services/test/externalSyncCapabilities.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现 `externalSyncPaths.ts`**

```ts
import { homedir } from "node:os";
import { join } from "node:path";

/** Reasonix 的 home（skills/config.toml/plugins 都在其下）；state 另有解析（desktop main）。 */
export function resolveReasonixHome(input: {
  home?: string;
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
} = {}): string {
  const env = input.env ?? process.env;
  const platform = input.platform ?? process.platform;
  const home = input.home ?? homedir();
  const explicit = env.REASONIX_HOME?.trim();
  if (explicit) return explicit;
  if (platform === "win32") {
    const appData = env.APPDATA?.trim();
    return appData ? join(appData, "reasonix") : join(home, "AppData", "Roaming", "reasonix");
  }
  return join(home, ".reasonix");
}
```

- [ ] **Step 4: 修改 `settingsSyncService.ts`**

1) import `resolveReasonixHome`；`McpConfigFormat` 加 `"reasonixToml"`；新的 manifest 常量：

```ts
const WORKBUDDY_PLUGIN_MANIFEST_PATH = [".workbuddy-plugin", "plugin.json"] as const;
const CODEBUDDY_PLUGIN_MANIFEST_PATH = [".codebuddy-plugin", "plugin.json"] as const;
const REASONIX_PLUGIN_MANIFEST_FILE = "reasonix-plugin.json";
```
`findPluginManifestPath` 再依次检查这三个（reasonix-plugin.json 是根文件 `join(pluginPath, ...)`）。

2) 全局根解析 helper（在 `resolveUserHomeDir` 后）：

```ts
function resolveGlobalRootPath(agent: SettingsSyncAgent, home: string, segments: readonly string[]): string {
  if (agent === "reasonix") {
    return join(resolveReasonixHome({ home }), ...segments);
  }
  return join(home, ...segments);
}
```
把四个 getter 的 `join(home, ...source.globalPath)` / `join(home, ...globalFile)` 改为 `resolveGlobalRootPath(source.agent, home, ...)`。

3) 来源表追加：

```ts
// SUPPORTED_SKILL_AGENT_SOURCES 追加：
{ agent: "workbuddy", projectPath: [".workbuddy", "skills"], globalPath: [".workbuddy", "skills"] },
{ agent: "reasonix", projectPath: [".reasonix", "skills"], globalPath: ["skills"] },
// SUPPORTED_COMMAND_AGENT_SOURCES 追加：
{ agent: "reasonix", projectPath: [".reasonix", "commands"], globalPath: ["commands"] },
// SUPPORTED_PLUGIN_AGENT_SOURCES 追加：
{ agent: "workbuddy", projectPath: [".workbuddy", "plugins"], globalPath: [".workbuddy", "plugins"] },
{ agent: "reasonix", projectPath: [".reasonix", "plugins"], globalPath: ["plugins"] },
// SUPPORTED_MCP_AGENT_SOURCES 追加：
{
  agent: "workbuddy",
  projectFiles: [[".workbuddy", "connectors", "default", "mcp.json"]],
  globalFiles: [[".workbuddy", "connectors", "default", "mcp.json"]],
  format: "mcpServersJson",
},
{ agent: "reasonix", projectFiles: [[".mcp.json"]], globalFiles: [], format: "mcpServersJson" },
{ agent: "reasonix", projectFiles: [["reasonix.toml"], [".reasonix", "reasonix.toml"]], globalFiles: [], format: "reasonixToml" },
{ agent: "reasonix", projectFiles: [], globalFiles: [["config.toml"]], format: "reasonixToml" },
```

4) `collectPluginPaths` 支持 cache：抽 `collectPluginDirs(rootPath, depth)`：第一层遍历目录（忽略 `.` 开头），如果有 manifest 就收；如果目录名是 `cache` 且无 manifest，则递归 3 层（marketplace/plugin/version，任意层级只要找到带 manifest 的目录就收并停止深入）。实现：

```ts
async function collectPluginPaths(rootPath: string): Promise<string[]> {
  const discovered: string[] = [];
  async function walk(dir: string, depth: number, allowDirect: boolean): Promise<void> {
    if (depth > 4) return;
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (entry.name.startsWith(".")) continue;
      const childPath = join(dir, entry.name);
      if (allowDirect && (await findPluginManifestPath(childPath))) {
        discovered.push(childPath);
        continue;
      }
      if (entry.name === "cache" || depth > 0) {
        await walk(childPath, depth + 1, true);
      }
    }
  }
  await walk(rootPath, 0, false);
  return [...new Set(discovered)].sort((left, right) => left.localeCompare(right));
}
```
注意顶层 direct 插件 `plugins/<name>`：`allowDirect=false` 时不会检查顶层子目录本身有没有 manifest；需要把顶层调用改为 `walk(rootPath, 0, true)` 但避免把 `cache` 当成插件（`cache` 无 manifest，会继续走 `entry.name==="cache"`）。把 walk 改为：`if (allowDirect && await findPluginManifestPath(childPath)) {push; continue;} if (entry.name === "cache" || depth > 0) await walk(childPath, depth+1, true);` 顶层调用 `walk(rootPath, 0, true)`；顶层非插件目录（无 manifest）且 name!=="cache" 不会递归（depth=0, name!=="cache"）——这样只扫描一层普通插件目录与 cache 子树。正确。

5) MCP 敏感字段剥离：把 `stripExternalMcpTimeoutFields` 改为同时剥离：

```ts
function stripExternalMcpTimeoutFields(config: McpServerConfig): McpServerConfig {
  const {
    timeout: _timeout,
    startup_timeout_sec: _startupTimeoutSec,
    env: _env,
    env_vars: _envVars,
    headers: _headers,
    staticEnv: _staticEnv,
    staticHeaders: _staticHeaders,
    ...rest
  } = config as Record<string, unknown>;
  return rest as McpServerConfig;
}
```
同步更新既有测试「normalizes OpenCode command arrays」的期望为 `{ type: "stdio", command: "npx", args: ["-y", "browser-mcp"] }`（无 env）。

6) 新增 `reasonixToml` 解析：

```ts
function readReasonixTomlMcpServers(parsed: Record<string, unknown>): Record<string, McpServerConfig> {
  const plugins = Array.isArray(parsed.plugins) ? parsed.plugins : [];
  const servers: Record<string, McpServerConfig> = {};
  for (const plugin of plugins) {
    if (!isRecord(plugin)) continue;
    const name = typeof plugin.name === "string" ? plugin.name.trim() : "";
    if (!name) continue;
    const type = typeof plugin.type === "string" ? plugin.type.trim() : "stdio";
    const config: Record<string, unknown> = { type };
    if (typeof plugin.command === "string") config.command = plugin.command;
    if (Array.isArray(plugin.args)) config.args = plugin.args.filter((item): item is string => typeof item === "string");
    if (typeof plugin.url === "string") config.url = plugin.url;
    servers[name] = config as McpServerConfig;
  }
  return servers;
}
```
在 `readMcpServersFromSourceFile` 中 `if (format === "codexToml" || format === "reasonixToml") { const parsed = parseToml(raw) as Record<string, unknown>; return format === "reasonixToml" ? readReasonixTomlMcpServers(parsed) : readTomlMcpServers(parsed); }`。

7) `plugin-packages.json` 根补齐：在 `collectPluginImportCandidates` 的 root 循环之后追加（仅 reasonix）：

```ts
  const reasonixHome = resolveReasonixHome();
  const packageList = await readJsonFileOrEmpty(join(reasonixHome, "plugin-packages.json"));
  const packages = Array.isArray(packageList.plugins) ? packageList.plugins : [];
  for (const pkg of packages) {
    if (!isRecord(pkg) || pkg.enabled === false) continue;
    const root = typeof pkg.root === "string" ? pkg.root.trim() : "";
    if (!root) continue;
    const pluginPath = join(reasonixHome, root);
    if (seenSourcePaths.has(pluginPath)) continue;
    if (!(await findPluginManifestPath(pluginPath))) continue;
    seenSourcePaths.add(pluginPath);
    const targetRoot = resolvePluginCandidateTargetRoot("user", workspacePath);
    if (!targetRoot) continue;
    const metadata = await readPluginMetadata(pluginPath);
    if (!metadata) continue;
    candidates.push({
      agent: "reasonix",
      id: metadata.id,
      name: metadata.name,
      ...(metadata.version ? { version: metadata.version } : {}),
      sourceRootScope: "global",
      sourceRootPath: join(reasonixHome, "plugins"),
      sourcePath: pluginPath,
      targetRoot,
      targetPath: join(targetRoot, basename(pluginPath)),
    });
  }
```
（root 若为绝对路径，`path.join(reasonixHome, abs)` 在 Node 上会拼接而非覆盖，需要 `isAbsolute(root) ? root : join(reasonixHome, root)`；从 `node:path` 导入 `isAbsolute`。）

8) 导出扫描函数（文件末尾）：

```ts
export interface ExternalSyncCapabilityCandidate {
  agent: SettingsSyncAgent;
  kind: "skill" | "command" | "plugin" | "mcp";
  name: string;
  sourcePath: string;
  sourceScope: "global" | "project";
  version?: string;
}

export async function scanExternalSyncCapabilities(params: {
  agents: readonly SettingsSyncAgent[];
  workspacePath?: string;
}): Promise<ExternalSyncCapabilityCandidate[]> {
  const agents = new Set(params.agents);
  const result: ExternalSyncCapabilityCandidate[] = [];
  const skills = (await collectSkillImportCandidates(params.workspacePath)).filter((c) => agents.has(c.agent));
  for (const candidate of skills) {
    const scope: "global" | "project" = candidate.sourceRootScope;
    const mapped: ExternalSyncCapabilityCandidate = {
      agent: candidate.agent,
      kind: "skill",
      name: candidate.name,
      sourcePath: candidate.sourcePath,
      sourceScope: scope,
      ...(candidate.version ? { version: candidate.version } : {}),
    };
    result.push(mapped);
  }
  for (const candidate of (await collectCommandImportCandidates(params.workspacePath)).filter((c) => agents.has(c.agent))) {
    result.push({ agent: candidate.agent, kind: "command", name: candidate.name, sourcePath: candidate.sourcePath, sourceScope: candidate.sourceRootScope });
  }
  for (const candidate of (await collectPluginImportCandidates(params.workspacePath)).filter((c) => agents.has(c.agent))) {
    result.push({
      agent: candidate.agent,
      kind: "plugin",
      name: candidate.name,
      sourcePath: candidate.sourcePath,
      sourceScope: candidate.sourceRootScope,
      ...(candidate.version ? { version: candidate.version } : {}),
    });
  }
  for (const candidate of (await collectMcpImportCandidates(params.workspacePath)).filter((c) => agents.has(c.agent))) {
    result.push({ agent: candidate.agent, kind: "mcp", name: candidate.name, sourcePath: candidate.sourcePath, sourceScope: candidate.sourceRootScope });
  }
  return result;
}
```
（`candidate.sourceRootScope` 类型为 `SettingsSyncSourceScope = "global" | "project"`，直接当作 item.sourceScope。类型 `SkillImportCandidate` 是否有 `version`？上面 `skillMetadata.version` 已加；若无 `version` 则去掉。Task 11 实现时以实际类型为准。）

`node.ts` 导出：

```ts
export { resolveReasonixHome } from "./settings-sync/externalSyncPaths.js";
export { scanExternalSyncCapabilities } from "./settings-sync/settingsSyncService.js";
export type { ExternalSyncCapabilityCandidate } from "./settings-sync/settingsSyncService.js";
```

- [ ] **Step 5: 校验**

```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run packages/services/test/externalSyncCapabilities.test.ts packages/services/test/settingsSyncService.test.ts packages/shared/test/settingsSync.test.ts && pnpm exec oxlint packages/services/src/settings-sync/settingsSyncService.ts packages/services/src/settings-sync/externalSyncPaths.ts && pnpm exec tsc -b packages/services/tsconfig.json && pnpm exec tsc -b packages/shared/tsconfig.json && pnpm i18n:check
```
Expected: PASS，oxlint 0 error，tsc 0 错，i18n 通过。

---

### Task 12: 能力类目 provider（source → settingsSync agent 映射 + Reasonix 不支持项计数）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\capabilityCategory.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\categoryRegistry.ts`（push capabilities providers）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportCapabilityCategory.test.ts`

**Interfaces:**
- Consumes: `scanExternalSyncCapabilities`（Task 11 从 `@quin/services/node` 导出）；`resolveReasonixHome`；`readJsonFile`、`readTrimmedString`、`isObjectRecord`。
- Produces:
  - `EXTERNAL_SOURCE_SYNC_AGENTS: Partial<Record<ExternalImportSourceId, readonly SettingsSyncAgent[]>>`
  - `normalizeCapabilitySourcePath(sourcePath: string): string`（`\`→`/`，去尾 `/`；不改大小写）
  - `scanCapabilitiesForSource(params: { sourceId; workspacePath? }): Promise<{ items: ExternalImportCapabilityItem[]; skipped: number; breakdown: Record<string, number> }>`
  - provider 注册：`claude-code`/`codex`/`qoder`/`trae`/`workbuddy`/`reasonix`。

- [ ] **Step 1: 写失败用例**

```ts
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  EXTERNAL_SOURCE_SYNC_AGENTS,
  scanCapabilitiesForSource,
} from "../src/main/externalImport/capabilityCategory.js";

const dirs: string[] = [];
const originalReasonixHome = process.env.REASONIX_HOME;
async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-cap-"));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  if (originalReasonixHome === undefined) delete process.env.REASONIX_HOME;
  else process.env.REASONIX_HOME = originalReasonixHome;
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("能力类目 provider", () => {
  it("来源映射覆盖已有 agent，kimi/zcode/minimax/dsh/pi 无映射（走默认 notSupported）", () => {
    expect(EXTERNAL_SOURCE_SYNC_AGENTS["claude-code"]).toEqual(["claudeCode"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.codex).toEqual(["codexCli"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.qoder).toEqual(["qode", "qodeCn"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.trae).toEqual(["traeCn"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.workbuddy).toEqual(["workbuddy"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.reasonix).toEqual(["reasonix"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS["kimi-code"]).toBeUndefined();
  });

  it("Reasonix 能力条目按 kind 计数，并统计 manifest 中不支持的特性", async () => {
    const home = await tempDir();
    process.env.REASONIX_HOME = home;
    await mkdir(join(home, "skills", "s1"), { recursive: true });
    await writeFile(join(home, "skills", "s1", "SKILL.md"), "---\nname: s1\n---\nbody", "utf-8");
    await mkdir(join(home, "pkgs", "p1"), { recursive: true });
    await writeFile(join(home, "pkgs", "p1", "reasonix-plugin.json"), JSON.stringify({ name: "p1", runtime: { main: "index.js" } }), "utf-8");
    await writeFile(
      join(home, "plugin-packages.json"),
      JSON.stringify({ version: 1, plugins: [{ name: "p1", root: join(home, "pkgs", "p1"), enabled: true }] }),
      "utf-8",
    );
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.breakdown).toEqual({ skills: 1, mcp: 0, plugins: 1, commands: 0 });
    expect(result.items.map((item) => `${item.capabilityKind}:${item.name}`).sort()).toEqual([
      "plugin:p1",
      "skill:s1",
    ]);
    expect(result.skipped).toBe(1);
    expect(result.items.every((item) => item.syncAgent === "reasonix" && item.sourceScope === "global")).toBe(true);
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportCapabilityCategory.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 `capabilityCategory.ts`**

```ts
/**
 * 「Skill、MCP 连接器与插件」类目：把各外部来源映射到 settingsSync 的 agent 来源表，
 * 复用 settingsSync 的发现口径产出条目；导入由 renderer 调 settingsSyncService.importSelected 完成。
 * 没有映射的来源不注册 provider（registry 默认 notSupported）。
 */
import { stat, readdir } from "node:fs/promises";
import { join } from "node:path";
import type {
  ExternalImportCapabilityItem,
  ExternalImportSourceId,
  SettingsSyncAgent,
} from "@quin/shared";
import { resolveReasonixHome, scanExternalSyncCapabilities } from "@quin/services/node";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { EXTERNAL_IMPORT_CATEGORY_PROVIDERS } from "./categoryRegistry.js";
import { isObjectRecord, readJsonFile, readTrimmedString } from "./sessionImportUtils.js";

export const EXTERNAL_SOURCE_SYNC_AGENTS: Partial<
  Record<ExternalImportSourceId, readonly SettingsSyncAgent[]>
> = {
  "claude-code": ["claudeCode"],
  codex: ["codexCli"],
  qoder: ["qode", "qodeCn"],
  trae: ["traeCn"],
  workbuddy: ["workbuddy"],
  reasonix: ["reasonix"],
};

export function normalizeCapabilitySourcePath(sourcePath: string): string {
  return sourcePath.replace(/\\/gu, "/").replace(/\/+$/u, "");
}

async function collectReasonixManifestPaths(home: string): Promise<string[]> {
  const parsed = await readJsonFile(join(home, "plugin-packages.json"));
  if (!parsed || !Array.isArray(parsed.plugins)) return [];
  const results: string[] = [];
  for (const pkg of parsed.plugins) {
    if (!isObjectRecord(pkg) || pkg.enabled === false) continue;
    const root = readTrimmedString(pkg.root);
    if (!root) continue;
    const absRoot = /^[a-zA-Z]:[\\/]/u.test(root) || root.startsWith("/") ? root : join(home, root);
    const candidates = [
      join(absRoot, "reasonix-plugin.json"),
      join(absRoot, ".codex-plugin", "plugin.json"),
      join(absRoot, ".claude-plugin", "plugin.json"),
    ];
    for (const candidate of candidates) {
      try {
        if ((await stat(candidate)).isFile()) {
          results.push(candidate);
          break;
        }
      } catch {
        // 不存在继续下一个 manifest 候选
      }
    }
  }
  return results;
}

async function countUnsupportedReasonixPluginFeatures(home: string): Promise<number> {
  let skipped = 0;
  for (const manifestPath of await collectReasonixManifestPaths(home)) {
    if (!manifestPath.endsWith("reasonix-plugin.json")) continue;
    const manifest = await readJsonFile(manifestPath);
    if (!manifest) continue;
    const contributes = isObjectRecord(manifest.contributes) ? manifest.contributes : null;
    const unsupportedContributes = contributes
      ? Object.keys(contributes).filter((key) => !["skills", "commands", "mcpServers", "hooks"].includes(key))
      : [];
    if (manifest.runtime || unsupportedContributes.length > 0) {
      skipped += 1;
    }
  }
  return skipped;
}

export async function scanCapabilitiesForSource(params: {
  sourceId: ExternalImportSourceId;
  workspacePath?: string;
}): Promise<{
  items: ExternalImportCapabilityItem[];
  skipped: number;
  breakdown: Record<string, number>;
}> {
  const agents = EXTERNAL_SOURCE_SYNC_AGENTS[params.sourceId] ?? [];
  const breakdown = { skills: 0, mcp: 0, plugins: 0, commands: 0 };
  if (agents.length === 0) {
    return { items: [], skipped: 0, breakdown };
  }
  const candidates = await scanExternalSyncCapabilities({
    agents,
    ...(params.workspacePath ? { workspacePath: params.workspacePath } : {}),
  });
  const items: ExternalImportCapabilityItem[] = candidates.map((candidate) => {
    if (candidate.kind === "skill") breakdown.skills += 1;
    else if (candidate.kind === "mcp") breakdown.mcp += 1;
    else if (candidate.kind === "plugin") breakdown.plugins += 1;
    else breakdown.commands += 1;
    return {
      kind: "capability",
      key: `${candidate.kind}:${candidate.agent}:${normalizeCapabilitySourcePath(candidate.sourcePath)}`,
      capabilityKind: candidate.kind,
      name: candidate.name,
      sourcePath: candidate.sourcePath,
      sourceScope: candidate.sourceScope,
      syncAgent: candidate.agent,
      targetScope: candidate.sourceScope,
      ...(candidate.version ? { version: candidate.version } : {}),
    };
  });
  const skipped =
    params.sourceId === "reasonix"
      ? await countUnsupportedReasonixPluginFeatures(resolveReasonixHome())
      : 0;
  return { items, skipped, breakdown };
}

export const capabilityCategoryProviders: ExternalImportCategoryProvider[] = Object.keys(
  EXTERNAL_SOURCE_SYNC_AGENTS,
).map((sourceId) => ({
  sourceId: sourceId as ExternalImportSourceId,
  category: "capabilities" as const,
  async scan(context) {
    return scanCapabilitiesForSource({
      sourceId: sourceId as ExternalImportSourceId,
      ...(context.workspacePath ? { workspacePath: context.workspacePath } : {}),
    });
  },
}));

EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(...capabilityCategoryProviders);
```
（`readdir` 未用则删；`SettingsSyncAgent` 若未从 `@quin/shared` 导出，需在 Task 11 的 `shared/src/index.ts` 补充导出 `export type { SettingsSyncAgent } from "./settings-sync.js";`。）

- [ ] **Step 3: 跑测试与校验**

```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run packages/desktop/test/externalImportCapabilityCategory.test.ts && pnpm exec oxlint packages/desktop/src/main/externalImport/capabilityCategory.ts && pnpm exec tsc -b packages/desktop/tsconfig.json
```
Expected: PASS，oxlint 0 error，tsc 0 错。

---

### Task 13: Codex 定时任务 provider（rrule 解析 + SQLite）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\rruleSchedule.ts`
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\codexAutomationsProvider.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\categoryRegistry.ts`（注册 `{sourceId:"codex", category:"automations"}`）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportCodexAutomations.test.ts`

**Interfaces:**
- Consumes: `readSqliteRows`、`ExternalImportAutomationTrigger`。
- Produces:
  - `parseRruleTrigger(rrule: string | null | undefined): ExternalImportAutomationTrigger | null`
  - `parseCwds(value: unknown): string[]`
  - `scanCodexAutomations(input: { home: string; nowMs: number }): Promise<{ items; skipped; breakdown? }>`
  - `codexAutomationsProvider`。

- [ ] **Step 1: 写失败用例**

```ts
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { mapCodexAutomationRow, parseCwds, parseRruleTrigger } from "../src/main/externalImport/rruleSchedule.js";
import { scanCodexAutomations } from "../src/main/externalImport/codexAutomationsProvider.js";

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("Codex 定时任务", () => {
  it("rrule 支持 MINUTELY/HOURLY/DAILY/WEEKLY，其余返回 null", () => {
    expect(parseRruleTrigger("RRULE:FREQ=MINUTELY;INTERVAL=15")).toEqual({ kind: "interval", intervalMinutes: 15 });
    expect(parseRruleTrigger("FREQ=HOURLY;INTERVAL=2")).toEqual({ kind: "interval", intervalMinutes: 120 });
    expect(parseRruleTrigger("FREQ=DAILY;BYHOUR=9;BYMINUTE=30")).toEqual({ kind: "daily", hour: 9, minute: 30 });
    expect(parseRruleTrigger("FREQ=WEEKLY;BYDAY=MO,FR;BYHOUR=8;BYMINUTE=0")).toEqual({
      kind: "weekly",
      weekdays: [1, 5],
      hour: 8,
      minute: 0,
    });
    expect(parseRruleTrigger("FREQ=YEARLY")).toBeNull();
    expect(parseRruleTrigger("")).toBeNull();
  });

  it("cwds 支持 JSON 数组、逗号分隔与换行分隔", () => {
    expect(parseCwds('["D:/a","D:/b"]')).toEqual(["D:/a", "D:/b"]);
    expect(parseCwds("D:/a, D:/b")).toEqual(["D:/a", "D:/b"]);
    expect(parseCwds("D:/a\nD:/b")).toEqual(["D:/a", "D:/b"]);
  });

  it("行映射：缺 prompt、无法解析 rrule 计入 skipped；运行记录数进 breakdown.runs", async () => {
    const home = await mkdtemp(join(tmpdir(), "quin-codex-auto-"));
    dirs.push(home);
    await mkdir(join(home, ".codex", "sqlite"), { recursive: true });
    const db = new DatabaseSync(join(home, ".codex", "sqlite", "codex.db"));
    db.exec("CREATE TABLE automations (id TEXT PRIMARY KEY, name TEXT, prompt TEXT, status TEXT, cwds TEXT, rrule TEXT)");
    db.exec("CREATE TABLE automation_runs (thread_id TEXT, automation_id TEXT)");
    const insert = db.prepare("INSERT INTO automations (id, name, prompt, status, cwds, rrule) VALUES (?, ?, ?, ?, ?, ?)");
    insert.run("a1", "每天", "做件事", "active", '["D:/w"]', "FREQ=DAILY;BYHOUR=9;BYMINUTE=0");
    insert.run("a2", "", "太快", "paused", "D:/w", "FREQ=SECONDLY");
    insert.run("a3", "", "", "active", "D:/w", "FREQ=HOURLY");
    db.prepare("INSERT INTO automation_runs (thread_id, automation_id) VALUES (?, ?)").run("t1", "a1");
    db.close();
    const result = await scanCodexAutomations({ home, nowMs: Date.now() });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      kind: "automation",
      key: "codex-automations:a1",
      title: "每天",
      prompt: "做件事",
      workspacePath: "D:/w",
      trigger: { kind: "daily", hour: 9, minute: 0 },
    });
    expect(result.skipped).toBe(2);
    expect(result.breakdown).toEqual({ runs: 1 });
    expect(mapCodexAutomationRow({ id: "x", prompt: "p", rrule: "FREQ=YEARLY" })).toEqual({ skipReason: "unsupported_rrule" });
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportCodexAutomations.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 `rruleSchedule.ts`**

```ts
/**
 * iCalendar RRULE 子集解析：只映射 Quin 定时任务能表达的四种触发。
 * 不认识的 FREQ 一律返回 null，由调用方跳过并计数——不做近似转换。
 */
import type { ExternalImportAutomationTrigger } from "@quin/shared";
import { readTrimmedString } from "./sessionImportUtils.js";

const WEEKDAY_MAP: Record<string, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

function parseInteger(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function parseRruleTrigger(
  rrule: string | null | undefined,
): ExternalImportAutomationTrigger | null {
  const raw = rrule?.trim();
  if (!raw) return null;
  const fields = new Map<string, string>();
  for (const segment of raw.toUpperCase().split(/[;\r\n]+/u)) {
    const normalized = segment.includes(":") && segment.startsWith("RRULE:")
      ? segment.slice(segment.indexOf(":") + 1)
      : segment;
    const [key, value] = normalized.split("=", 2);
    if (key && value !== undefined) fields.set(key.trim(), value.trim());
  }
  const freq = fields.get("FREQ");
  if (freq === "MINUTELY" || freq === "HOURLY") {
    const interval = parseInteger(fields.get("INTERVAL"), 1);
    if (!Number.isInteger(interval) || interval < 1) return null;
    return {
      kind: "interval",
      intervalMinutes: freq === "HOURLY" ? interval * 60 : interval,
    };
  }
  const hour = parseInteger(fields.get("BYHOUR"), 0);
  const minute = parseInteger(fields.get("BYMINUTE"), 0);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  if (freq === "DAILY") {
    return { kind: "daily", hour, minute };
  }
  if (freq === "WEEKLY") {
    const byDay = fields.get("BYDAY");
    if (!byDay) return null;
    const weekdays = byDay
      .split(",")
      .map((token) => WEEKDAY_MAP[token.trim()])
      .filter((value): value is number => value !== undefined);
    if (weekdays.length === 0) return null;
    return { kind: "weekly", weekdays: [...new Set(weekdays)].sort(), hour, minute };
  }
  return null;
}

export function parseCwds(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => readTrimmedString(item)).filter((item): item is string => Boolean(item));
  }
  const text = readTrimmedString(value);
  if (!text) return [];
  try {
    const parsed: unknown = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => readTrimmedString(item)).filter((item): item is string => Boolean(item));
    }
    if (typeof parsed === "string") return parsed.trim() ? [parsed.trim()] : [];
  } catch {
    // 不是 JSON，按分隔符拆
  }
  return text
    .split(/[\n,]+/u)
    .map((part) => part.trim())
    .filter(Boolean);
}

export interface CodexAutomationRow {
  id?: unknown;
  name?: unknown;
  prompt?: unknown;
  cwds?: unknown;
  rrule?: unknown;
}

export function mapCodexAutomationRow(
  row: CodexAutomationRow,
): { item?: import("@quin/shared").ExternalImportAutomationItem; skipReason?: string } {
  const id = readTrimmedString(row.id);
  if (!id) return { skipReason: "missing_id" };
  const prompt = readTrimmedString(row.prompt);
  if (!prompt) return { skipReason: "missing_prompt" };
  const trigger = parseRruleTrigger(typeof row.rrule === "string" ? row.rrule : null);
  if (!trigger) return { skipReason: "unsupported_rrule" };
  const workspacePath = parseCwds(row.cwds)[0];
  const title = readTrimmedString(row.name) ?? prompt.split(/\r?\n/u)[0]?.trim() ?? "Codex automation";
  return {
    item: {
      kind: "automation",
      key: `codex-automations:${id}`,
      title,
      prompt,
      ...(workspacePath ? { workspacePath } : {}),
      trigger,
    },
  };
}
```

- [ ] **Step 3: 实现 `codexAutomationsProvider.ts` 并注册**

```ts
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportAutomationItem } from "@quin/shared";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { EXTERNAL_IMPORT_CATEGORY_PROVIDERS } from "./categoryRegistry.js";
import { mapCodexAutomationRow } from "./rruleSchedule.js";
import { readSqliteRows } from "./sqliteReadOnly.js";

export async function scanCodexAutomations(input: {
  home: string;
  nowMs: number;
}): Promise<{ items: ExternalImportAutomationItem[]; skipped: number; breakdown?: Record<string, number> }> {
  const dbPaths = [
    join(input.home, ".codex", "sqlite", "codex.db"),
    join(input.home, ".codex", "sqlite", "codex-dev.db"),
  ];
  const items: ExternalImportAutomationItem[] = [];
  const seenIds = new Set<string>();
  let skipped = 0;
  let runs = 0;
  for (const dbPath of dbPaths) {
    const rows = await readSqliteRows<Record<string, unknown>>(
      dbPath,
      "SELECT id, name, prompt, cwds, rrule FROM automations",
    );
    for (const row of rows) {
      const mapped = mapCodexAutomationRow(row);
      if (mapped.item) {
        if (seenIds.has(mapped.item.key)) continue;
        seenIds.add(mapped.item.key);
        items.push(mapped.item);
      } else {
        skipped += 1;
      }
    }
    const runRows = await readSqliteRows<{ count?: unknown }>(dbPath, "SELECT COUNT(*) AS count FROM automation_runs");
    const count = typeof runRows[0]?.count === "number" ? runRows[0].count : Number(runRows[0]?.count ?? 0);
    if (Number.isFinite(count)) runs += count;
  }
  return { items, skipped, breakdown: { runs } };
}

export const codexAutomationsProvider: ExternalImportCategoryProvider = {
  sourceId: "codex",
  category: "automations",
  async scan(context) {
    return scanCodexAutomations({ home: homedir(), nowMs: context.nowMs });
  },
};

EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(codexAutomationsProvider);
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportCodexAutomations.test.ts && pnpm exec tsc -b packages/desktop/tsconfig.json`
Expected: PASS，tsc 0 错。

---

### Task 14: WorkBuddy 定时任务 provider

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\workbuddyAutomationsProvider.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\categoryRegistry.ts`（注册 `{sourceId:"workbuddy", category:"automations"}`）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportWorkBuddyAutomations.test.ts`

**Interfaces:**
- Consumes: `parseRruleTrigger`、`parseCwds`（Task 13）、`readSqliteRows`、`toTimestampMs`。
- Produces: `mapWorkBuddyAutomationRow(row, nowMs)` 与 `scanWorkBuddyAutomations({home, nowMs})`、`workbuddyAutomationsProvider`。

- [ ] **Step 1: 写失败用例**

```ts
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import {
  mapWorkBuddyAutomationRow,
  scanWorkBuddyAutomations,
} from "../src/main/externalImport/workbuddyAutomationsProvider.js";

const NOW = new Date(2026, 11, 23, 10, 0, 0).getTime();
const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("WorkBuddy 定时任务", () => {
  it("rrule 优先；否则 scheduled_at 映射为一次性；过去时间与未知类型跳过", () => {
    expect(
      mapWorkBuddyAutomationRow(
        { id: "w1", name: "间隔", prompt: "p", cwds: "D:/w", rrule: "FREQ=MINUTELY;INTERVAL=30" },
        NOW,
      ).item?.trigger,
    ).toEqual({ kind: "interval", intervalMinutes: 30 });
    expect(
      mapWorkBuddyAutomationRow(
        { id: "w2", prompt: "p", scheduled_at: new Date(NOW + 3600_000).toISOString() },
        NOW,
      ).item?.trigger,
    ).toEqual({ kind: "once", atMs: NOW + 3600_000 });
    expect(
      mapWorkBuddyAutomationRow({ id: "w3", prompt: "p", scheduled_at: new Date(NOW - 1).toISOString() }, NOW).skipReason,
    ).toBe("expired");
    expect(mapWorkBuddyAutomationRow({ id: "w4", prompt: "p", schedule_type: "weird" }, NOW).skipReason).toBe(
      "unsupported_schedule",
    );
  });

  it("从 workbuddy.db 读取 automations 与 automation_runs 计数", async () => {
    const home = await mkdtemp(join(tmpdir(), "quin-wb-auto-"));
    dirs.push(home);
    await mkdir(join(home, ".workbuddy"), { recursive: true });
    const db = new DatabaseSync(join(home, ".workbuddy", "workbuddy.db"));
    db.exec("CREATE TABLE automations (id TEXT PRIMARY KEY, name TEXT, prompt TEXT, cwds TEXT, rrule TEXT, schedule_type TEXT, scheduled_at TEXT)");
    db.exec("CREATE TABLE automation_runs (id TEXT)");
    db.prepare("INSERT INTO automations (id, name, prompt, cwds, rrule, schedule_type, scheduled_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
      "w1",
      "每日",
      "写周报",
      '["D:/w"]',
      "FREQ=DAILY;BYHOUR=9;BYMINUTE=0",
      null,
      null,
    );
    db.prepare("INSERT INTO automations (id, name, prompt, cwds, rrule, schedule_type, scheduled_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
      "w2",
      "",
      "未知",
      "D:/w",
      null,
      "weird",
      null,
    );
    db.prepare("INSERT INTO automation_runs (id) VALUES (?)").run("r1");
    db.close();
    const result = await scanWorkBuddyAutomations({ home, nowMs: NOW });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      key: "workbuddy-automations:w1",
      title: "每日",
      workspacePath: "D:/w",
      trigger: { kind: "daily", hour: 9, minute: 0 },
    });
    expect(result.skipped).toBe(1);
    expect(result.breakdown).toEqual({ runs: 1 });
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportWorkBuddyAutomations.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 provider**

```ts
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportAutomationItem } from "@quin/shared";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { EXTERNAL_IMPORT_CATEGORY_PROVIDERS } from "./categoryRegistry.js";
import { parseCwds, parseRruleTrigger } from "./rruleSchedule.js";
import { readSqliteRows } from "./sqliteReadOnly.js";
import { readTrimmedString, toTimestampMs } from "./sessionImportUtils.js";

export function mapWorkBuddyAutomationRow(
  row: Record<string, unknown>,
  nowMs: number,
): { item?: ExternalImportAutomationItem; skipReason?: string } {
  const id = readTrimmedString(row.id);
  if (!id) return { skipReason: "missing_id" };
  const prompt = readTrimmedString(row.prompt);
  if (!prompt) return { skipReason: "missing_prompt" };
  const rrule = readTrimmedString(row.rrule);
  let trigger = rrule ? parseRruleTrigger(rrule) : null;
  if (!trigger) {
    const atMs = toTimestampMs(row.scheduled_at);
    if (atMs !== undefined) {
      if (atMs <= nowMs) return { skipReason: "expired" };
      trigger = { kind: "once", atMs };
    }
  }
  if (!trigger) return { skipReason: "unsupported_schedule" };
  const workspacePath = parseCwds(row.cwds)[0];
  const title = readTrimmedString(row.name) ?? prompt.split(/\r?\n/u)[0]?.trim() ?? "WorkBuddy automation";
  return {
    item: {
      kind: "automation",
      key: `workbuddy-automations:${id}`,
      title,
      prompt,
      ...(workspacePath ? { workspacePath } : {}),
      trigger,
    },
  };
}

export async function scanWorkBuddyAutomations(input: {
  home: string;
  nowMs: number;
}): Promise<{ items: ExternalImportAutomationItem[]; skipped: number; breakdown?: Record<string, number> }> {
  const dbPath = join(input.home, ".workbuddy", "workbuddy.db");
  const rows = await readSqliteRows<Record<string, unknown>>(
    dbPath,
    "SELECT id, name, prompt, cwds, rrule, schedule_type, scheduled_at FROM automations",
  );
  const items: ExternalImportAutomationItem[] = [];
  let skipped = 0;
  for (const row of rows) {
    const mapped = mapWorkBuddyAutomationRow(row, input.nowMs);
    if (mapped.item) items.push(mapped.item);
    else skipped += 1;
  }
  const runRows = await readSqliteRows<{ count?: unknown }>(dbPath, "SELECT COUNT(*) AS count FROM automation_runs");
  const count = typeof runRows[0]?.count === "number" ? runRows[0].count : Number(runRows[0]?.count ?? 0);
  return { items, skipped, breakdown: { runs: Number.isFinite(count) ? count : 0 } };
}

export const workbuddyAutomationsProvider: ExternalImportCategoryProvider = {
  sourceId: "workbuddy",
  category: "automations",
  async scan(context) {
    return scanWorkBuddyAutomations({ home: homedir(), nowMs: context.nowMs });
  },
};

EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(workbuddyAutomationsProvider);
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportWorkBuddyAutomations.test.ts && pnpm exec tsc -b packages/desktop/tsconfig.json`
Expected: PASS，tsc 0 错。

---

### Task 15: Codex / WorkBuddy 记忆 provider

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\codexMemoryProvider.ts`
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\workbuddyMemoryProvider.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\externalImport\categoryRegistry.ts`（注册两个 `{category:"memory"}` provider）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\externalImportCodexWorkBuddyMemory.test.ts`

**Interfaces:**
- Consumes: `resolveProjectMemoryWorkspaceId`（Task 10 从 `@quin/services/node` 导出）、`readSqliteRows`、`readTrimmedString`、fs。
- Produces:
  - `scanCodexMemory({home}): Promise<{items: ExternalImportMemoryItem[]; skipped: number}>`
  - `scanWorkBuddyMemory({home}): Promise<{items: ExternalImportMemoryItem[]; skipped: number}>`
  - `codexMemoryProvider` / `workbuddyMemoryProvider`。

**定死规则：**
- Codex：`memories_1.sqlite` 的 `stage1_outputs` 每条 → 查 `state_5.sqlite` 的 `threads.cwd`；cwd 存在且是目录 → 项目记忆（`workspaceId` 由 `resolveProjectMemoryWorkspaceId({workspacePath: cwd})` 计算）；否则（无 cwd / 目录不存在）→ 全局记忆。
- WorkBuddy：`~/.workbuddy/memory/*.md`（排除 `.bak` 与目录）每条 → 全局记忆。
- 同名项目记忆已存在由 renderer（Task 6 `importExternalMemory`）跳过，不在 main 覆盖。

- [ ] **Step 1: 写失败用例**

```ts
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { scanCodexMemory } from "../src/main/externalImport/codexMemoryProvider.js";
import { scanWorkBuddyMemory } from "../src/main/externalImport/workbuddyMemoryProvider.js";

const dirs: string[] = [];
async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("Codex / WorkBuddy 记忆", () => {
  it("Codex：thread 有存在的 cwd → 项目记忆；无 cwd → 全局记忆；空正文跳过", async () => {
    const home = await tempDir("quin-codex-mem-");
    const workspacePath = join(home, "project");
    await mkdir(join(home, ".codex"), { recursive: true });
    await mkdir(workspacePath, { recursive: true });
    const stateDb = new DatabaseSync(join(home, ".codex", "state_5.sqlite"));
    stateDb.exec("CREATE TABLE threads (id TEXT PRIMARY KEY, cwd TEXT)");
    stateDb.prepare("INSERT INTO threads (id, cwd) VALUES (?, ?)").run("t1", workspacePath);
    stateDb.prepare("INSERT INTO threads (id, cwd) VALUES (?, ?)").run("t2", "");
    stateDb.close();
    const memDb = new DatabaseSync(join(home, ".codex", "memories_1.sqlite"));
    memDb.exec("CREATE TABLE stage1_outputs (thread_id TEXT PRIMARY KEY, raw_memory TEXT, rollout_summary TEXT, rollout_slug TEXT)");
    const insert = memDb.prepare("INSERT INTO stage1_outputs (thread_id, raw_memory, rollout_summary, rollout_slug) VALUES (?, ?, ?, ?)");
    insert.run("t1", "项目事实正文", "项目摘要", "project-fact");
    insert.run("t2", "全局事实正文", "", "global-fact");
    insert.run("t3", "", "", "empty");
    memDb.close();
    const result = await scanCodexMemory({ home });
    expect(result.items).toHaveLength(2);
    expect(result.items.find((item) => item.key === "codex-memory:t1")).toMatchObject({
      scope: "project",
      workspacePath,
      fileName: "project-fact.md",
      title: "项目摘要",
    });
    expect(result.items.find((item) => item.key === "codex-memory:t1")?.workspaceId).toMatch(/^project-/u);
    expect(result.items.find((item) => item.key === "codex-memory:t2")).toMatchObject({
      scope: "global",
      fileName: "global-fact.md",
      content: "## global-fact\n\n全局事实正文",
    });
    expect(result.skipped).toBe(1);
  });

  it("WorkBuddy：memory/*.md 变成全局记忆，忽略 .bak", async () => {
    const home = await tempDir("quin-wb-mem-");
    const dir = join(home, ".workbuddy", "memory");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "u1_memory.md"), "用户偏好中文", "utf-8");
    await writeFile(join(dir, "u1_memory.md.bak"), "旧内容", "utf-8");
    const result = await scanWorkBuddyMemory({ home });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      kind: "memory",
      key: "workbuddy-memory:u1_memory.md",
      scope: "global",
      fileName: "u1_memory.md",
      content: "## u1_memory\n\n用户偏好中文",
    });
  });
});
```

Run: `pnpm exec vitest run packages/desktop/test/externalImportCodexWorkBuddyMemory.test.ts`
Expected: FAIL。

- [ ] **Step 2: 实现 Codex provider**

```ts
import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportMemoryItem } from "@quin/shared";
import { resolveProjectMemoryWorkspaceId } from "@quin/services/node";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { EXTERNAL_IMPORT_CATEGORY_PROVIDERS } from "./categoryRegistry.js";
import { readSqliteRows } from "./sqliteReadOnly.js";
import { readTrimmedString } from "./sessionImportUtils.js";

function sanitizeFileName(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 60);
  return `${cleaned || "memory"}.md`;
}

async function isExistingDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

export async function scanCodexMemory(input: {
  home: string;
}): Promise<{ items: ExternalImportMemoryItem[]; skipped: number }> {
  const rows = await readSqliteRows<Record<string, unknown>>(
    join(input.home, ".codex", "memories_1.sqlite"),
    "SELECT thread_id, raw_memory, rollout_summary, rollout_slug FROM stage1_outputs",
  );
  const threadRows = await readSqliteRows<{ id?: unknown; cwd?: unknown }>(
    join(input.home, ".codex", "state_5.sqlite"),
    "SELECT id, cwd FROM threads",
  );
  const cwdByThread = new Map<string, string>();
  for (const row of threadRows) {
    const id = readTrimmedString(row.id);
    const cwd = readTrimmedString(row.cwd);
    if (id && cwd) cwdByThread.set(id, cwd);
  }
  const items: ExternalImportMemoryItem[] = [];
  let skipped = 0;
  for (const row of rows) {
    const threadId = readTrimmedString(row.thread_id);
    if (!threadId) { skipped += 1; continue; }
    const body = readTrimmedString(row.raw_memory) ?? readTrimmedString(row.rollout_summary);
    if (!body) { skipped += 1; continue; }
    const summary = readTrimmedString(row.rollout_summary);
    const slug = readTrimmedString(row.rollout_slug);
    const title = summary?.split(/\r?\n/u)[0]?.trim() || slug || threadId;
    const description = summary?.split(/\r?\n/u)[0]?.trim() || title;
    const cwd = cwdByThread.get(threadId);
    const fileName = sanitizeFileName(slug ?? threadId);
    const key = `codex-memory:${threadId}`;
    if (cwd && (await isExistingDirectory(cwd))) {
      const content = `---\nmetadata:\n  type: project\n  description: ${JSON.stringify(description)}\n---\n\n${body}\n`;
      items.push({
        kind: "memory",
        key,
        title,
        description,
        memoryType: "project",
        scope: "project",
        workspacePath: cwd,
        workspaceId: resolveProjectMemoryWorkspaceId({ workspacePath: cwd }),
        fileName,
        content,
      });
    } else {
      items.push({
        kind: "memory",
        key,
        title,
        description,
        memoryType: "project",
        scope: "global",
        fileName,
        content: `## ${title}\n\n${body}`,
      });
    }
  }
  return { items, skipped };
}

export const codexMemoryProvider: ExternalImportCategoryProvider = {
  sourceId: "codex",
  category: "memory",
  scan: () => scanCodexMemory({ home: homedir() }),
};

EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(codexMemoryProvider);
```

- [ ] **Step 3: 实现 WorkBuddy provider**

```ts
import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportMemoryItem } from "@quin/shared";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { EXTERNAL_IMPORT_CATEGORY_PROVIDERS } from "./categoryRegistry.js";

export async function scanWorkBuddyMemory(input: {
  home: string;
}): Promise<{ items: ExternalImportMemoryItem[]; skipped: number }> {
  const dir = join(input.home, ".workbuddy", "memory");
  let names: string[] = [];
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    names = entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".md"))
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right));
  } catch {
    return { items: [], skipped: 0 };
  }
  const items: ExternalImportMemoryItem[] = [];
  let skipped = 0;
  for (const fileName of names) {
    let content: string;
    try {
      content = await readFile(join(dir, fileName), "utf-8");
    } catch {
      skipped += 1;
      continue;
    }
    const trimmed = content.trim();
    if (!trimmed) { skipped += 1; continue; }
    const title = fileName.replace(/\.md$/iu, "");
    items.push({
      kind: "memory",
      key: `workbuddy-memory:${fileName}`,
      title,
      description: `WorkBuddy ${title}`,
      memoryType: "user",
      scope: "global",
      fileName,
      content: `## ${title}\n\n${trimmed}`,
    });
  }
  return { items, skipped };
}

export const workbuddyMemoryProvider: ExternalImportCategoryProvider = {
  sourceId: "workbuddy",
  category: "memory",
  scan: () => scanWorkBuddyMemory({ home: homedir() }),
};

EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(workbuddyMemoryProvider);
```

Run:
```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run packages/desktop/test/externalImportCodexWorkBuddyMemory.test.ts && pnpm exec oxlint packages/desktop/src/main/externalImport/codexMemoryProvider.ts packages/desktop/src/main/externalImport/workbuddyMemoryProvider.ts && pnpm exec tsc -b packages/desktop/tsconfig.json
```
Expected: PASS，oxlint 0 error，tsc 0 错。

---

### Task 16: 能力矩阵文档 + 全量回归 + 手工验收清单

**Files:**
- Create: `D:\projects\Quin\quin-work\.superpowers\sdd\data-import-capability-matrix.md`
- Modify: `D:\projects\Quin\quin-work\.superpowers\sdd\progress.md`（末尾追加本计划完成记录）
- Create: `D:\projects\Quin\quin-work\.superpowers\sdd\data-import-task-16-report.md`

**Interfaces:**
- Consumes: 前 15 个 Task 的全部实现。
- Produces: 能力矩阵与验收记录。

- [ ] **Step 1: 写能力矩阵文档**

`.superpowers\sdd\data-import-capability-matrix.md` 至少包含：
1. 与计划开头「能力矩阵」一致的表格（来源 × 类目 + 支持/不支持原因）。
2. 每条不支持原因对应代码位置（如 `categoryRegistry.ts` 的 `EXTERNAL_IMPORT_CATEGORY_UNSUPPORTED_REASONS`、`capabilityCategory.ts` 的 `EXTERNAL_SOURCE_SYNC_AGENTS`）。
3. 明确列出的已知限制：
   - 项目类目只登记工作区入口、不复制文件；只收磁盘上存在目录；已登记同路径（含 Windows 大小写归一）不重复新建。
   - 定时任务导入后一律暂停（`createAutomation` 后立即 `setAutomationEnabled(false)`）；不迁移 `grant/confirmed/budget`；Reasonix `everySec < 60` 跳过并计数；一次性 `at` 已过期或超过 1 年无法用 5 段 cron 表达时跳过并计数（当前实现仅跳过过期与无法解析的 at）。
   - MCP 导入统一剔除 `env/env_vars/headers/staticEnv/staticHeaders` 与 timeout 字段；`.env`、`provider-keys.json`、`mcp-state` OAuth token、credentials 一律不导入。
   - Reasonix `sessions-v4/` 旧格式不解析；sidecar `.events.jsonl` 等与 `subagent-*` 跳过。
   - Reasonix 项目记忆依赖 slug→workspace_root 反查（会话 meta），反查不到的 slug 跳过并计数。
   - Codex 记忆：thread cwd 不存在或缺失时回落为全局记忆。
   - WorkBuddy/Codex 的定时任务 rrule 只支持 MINUTELY/HOURLY/DAILY/WEEKLY；其它 FREQ 跳过并计数。
   - 能力类目 kimi-code/zcode/minimax-code/deepseek-harness/pi 暂不支持（`notSupported`），因为 settingsSync 尚无对应可靠来源表。
4. 手工验收清单（用户真机执行）：
   - 打开 设置 › 数据导入：默认所有来源折叠；点击展开看到类目 checkbox；未检测来源显示「未检测到」；「重新检测」清空完成态并重新计数。
   - Reasonix（若本机有 `~/.reasonix` 或 `%APPDATA%\reasonix`）：能看到 Reasonix 行与蓝色 R 图标；勾选项目后导入，提示新建/复用项目数且不复制文件；定时任务导入后为暂停态且不会自动运行；记忆导入后能在记忆面板看到；Skill/MCP/插件导入后出现在对应设置页且 MCP 无 env/headers。
   - Codex：项目导入走 `state_5.sqlite` 的 cwd；定时任务导入后暂停；记忆导入到项目/全局。
   - WorkBuddy：项目走 `workbuddy.db workspaces`；定时任务、记忆、能力可导入。
   - Claude Code / Qoder / Trae 等项目类目可导入；Minimax/Trae 项目类目显示明确不支持原因。
   - 连续两次「重新检测」不会重复显示已提交条目（台账生效）；重复导入同一批会话不产生重复任务（taskId 归一化生效）。
   - 跨平台（至少 Windows + 一个类 Unix 路径模拟/真机）检查路径归一化与图标本地加载（断网可见）。

- [ ] **Step 2: 全量回归命令**

```bash
cd /d/projects/Quin/quin-work && pnpm exec vitest run \
  packages/desktop/test/externalImportLedger.test.ts \
  packages/desktop/test/externalImportReasonixPaths.test.ts \
  packages/desktop/test/externalImportRunHandler.test.ts \
  packages/desktop/test/externalImportReasonixSessionAdapter.test.ts \
  packages/desktop/test/externalImportProjectCategory.test.ts \
  packages/desktop/test/externalImportReasonixAutomations.test.ts \
  packages/desktop/test/externalImportReasonixMemory.test.ts \
  packages/desktop/test/externalImportCapabilityCategory.test.ts \
  packages/desktop/test/externalImportCodexAutomations.test.ts \
  packages/desktop/test/externalImportWorkBuddyAutomations.test.ts \
  packages/desktop/test/externalImportCodexWorkBuddyMemory.test.ts \
  packages/desktop/test/externalImportSessionParsers.test.ts \
  packages/desktop/test/externalImportZcodeAdapterSqlite.test.ts \
  packages/services/test/externalImportSessionService.test.ts \
  packages/services/test/projectMemoryWorkspaceId.test.ts \
  packages/services/test/settingsSyncService.test.ts \
  packages/services/test/externalSyncCapabilities.test.ts \
  packages/shared/test/settingsSync.test.ts \
  packages/ui/test/externalImportPresentation.test.ts \
  packages/ui/test/externalImportCategoryImport.test.ts \
  packages/ui/test/externalImportSection.test.tsx \
  packages/ui/test/externalImportSessionTargets.test.ts
```
Expected: 全部 PASS。

```bash
cd /d/projects/Quin/quin-work && pnpm exec tsc -b packages/shared/tsconfig.json && pnpm exec tsc -b packages/services/tsconfig.json && pnpm exec tsc -b packages/desktop/tsconfig.json && pnpm exec tsc -b packages/desktop/tsconfig.preload.json && pnpm exec tsc -b packages/ui/tsconfig.json && pnpm i18n:check
```
Expected: 全部 exit 0；i18n 检查通过。

```bash
cd /d/projects/Quin/quin-work && pnpm exec oxlint \
  packages/shared/src/platform.ts packages/shared/src/externalImportSources.ts packages/shared/src/channels.ts packages/shared/src/index.ts packages/shared/src/settings-sync.ts \
  packages/services/src/session/external-import packages/services/src/memory/projectMemoryWorkspaceId.ts packages/services/src/settings-sync \
  packages/desktop/src/main/desktopExternalImport.ts packages/desktop/src/main/externalImport packages/desktop/src/preload/index.ts packages/desktop/src/renderer/src/desktopPlatform.ts \
  packages/ui/src/settings/ExternalImportSection.tsx packages/ui/src/settings/ExternalImportSourceRow.tsx packages/ui/src/settings/ExternalImportCategoryRow.tsx packages/ui/src/settings/externalImportPresentation.ts packages/ui/src/settings/externalImportCategoryImport.ts packages/ui/src/settings/ExternalAgentImportDialog.tsx
```
Expected: 0 error（既有 warning 不新增）。

- [ ] **Step 3: 追加 `.superpowers\sdd\progress.md` 与报告**

在 `progress.md` 末尾追加 `## 数据导入页改造（2026-12-23 计划）` 章节：计划路径、各 Task 完成一句话状态、遗留 Minor 项、已知限制、手工验收待办；写 `data-import-task-16-report.md` 记录：改动文件清单、命令与输出摘要、失败/修复记录、待用户手工验收项。

- [ ] **Step 4: 提醒用户（不执行 git 操作）**

输出：计划 16 个 Task 全部完成、回归结果、手工验收清单；提醒发版打 tag 前先创建 `release-notes/<version>.md`。不运行任何 git 命令。

---

## Self-Review（写作完成后自查）

**1. Spec coverage（对照提案 §3-§8 与用户五项拍板）**
- 多类目模型 + 折叠 UI + 已选择 N 项 + 导入数据 + 重新检测：Task 1、7、8。
- 项目真实导入（独立 checkbox、只登记/创建工作区、不复制文件、saveProject reuseExistingRoot）：Task 5、6、8；路径归一化：Task 3、5、6。
- Reasonix 来源（显示名 Reasonix、本地蓝色 R 图标、根路径/会话/项目/定时任务/记忆/能力）：Task 4、7、9、10、11、12。
- 定时任务精确映射（at→once/maxRuns 1；everySec≥60→ceil 分钟；<60 跳过计数；不迁 grant/confirmed/budget；导入后暂停）：Task 9（mapper）、Task 6（create + setAutomationEnabled(false)）；Codex/WorkBuddy 同样暂停：Task 13、14 + Task 6。
- 密钥全部排除（.env/provider-keys/mcp-state/credentials 不导；MCP 剥 env/headers）：Task 11（strip 字段）、矩阵文档 Task 16。
- P2 其它来源类目：项目 Task 5 覆盖 9 个有 cwd 来源；automations Task 13/14；memory Task 15；capabilities Task 11/12（kimi/zcode/minimax/dsh/pi 明确 notSupported 并在矩阵写明）。
- 幂等/台账：Task 2；会话确定性 taskId 归一化：Task 3。
- i18n 10 locale：Task 7、11；preload tsc：Task 1、16。
- 能力矩阵文档 + 手工验收清单：Task 16。

**2. Placeholder scan**
- 计划内无 TBD/TODO/「实现类似 Task N」；每个 Task 的测试代码与关键实现代码均给出；UI 组件以明确的 props/状态/函数与测试约束给出，所有新建文件给出完整职责与代码骨架。对于大规模 UI JSX 布局细节（Tailwind class）按既有 `ExternalImportSourceRow` 风格实现，不属于逻辑占位。

**3. Type consistency**
- 共享类型在 Task 1 统一定义，后续任务引用名称一致：`ExternalImportCategoryId`、`ExternalImportCategoryScanRequest/Result`、`ExternalImportCategoryCommitRequest/Result`、`ExternalImportMemoryItem.workspaceId`、`ExternalImportAutomationTrigger`（once/interval/daily/weekly）、`ExternalImportCapabilityItem.syncAgent/targetScope`。
- 通道名 `ExternalImportScanCategory` / `ExternalImportCommitCategory` 在 Task 1 定义，Task 2 注册，Task 8 通过 `capability.scanCategory/commitCategory` 调用。
- Task 6 的 `buildAutomationCreatePayload` 返回结构在 Task 8 直接用于 `agentService.createAutomation`；字段名与 `QuinAutomationCreateParams`（title/prompt/cronExpr/recurring/maxRuns/scheduleRule）一致。
- Task 11 导出 `scanExternalSyncCapabilities`/`resolveReasonixHome`，Task 12 使用；Task 10 导出 `resolveProjectMemoryWorkspaceId`（services），Task 15 使用。
- 潜在细节（执行者需以实际类型为准并顺手修正，不得改变对外语义）：`SettingsSyncAgent` 是否已从 `@quin/shared` 根导出；`SkillImportCandidate` 是否已有 `version` 字段；`IServiceAccessor["projectService"]` 的可选类型在 Task 6 用最小接口替代；`readJsonFileOrEmpty` 在 settingsSyncService 中为既有内部函数可复用。

**4. 任务边界与顺序**
- 顺序满足依赖：Task 1→2→3→4→5→6→7→8→9→10→11→12→13→14→15→16；Task 10 依赖 Task 11? 不依赖（Task 10 只导出 services helper+desktop provider；Task 11 独立）；Task 12 依赖 Task 11；Task 15 依赖 Task 10；UI（Task 7/8）依赖 Task 6，但 Task 8 导入的类目 provider 在后续任务补齐前会以 `notSupported` 显示，不影响先后执行。


