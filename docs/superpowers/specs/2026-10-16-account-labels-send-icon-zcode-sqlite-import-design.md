# 账号文案、发送图标、ZCode SQLite 会话导入 — 设计

<!-- @brand-check-exempt: 本设计描述「从 ZCode 导入会话」的适配器改造，必须点名来源产品 ZCode 与上游同源产品关系，否则方案说不清。 -->

日期：2026-10-16
状态：待用户审阅

三项互不相干的改动，合并为一份规格，因为都落在同一轮 UI/导入打磨里，且都要改 i18n。

---

## 一、左下角账号状态文案

### 现状

| 位置 | i18n key | 当前 zh-CN | 当前 en-US |
|---|---|---|---|
| 左下角按钮（未登录时） | `sidebar.profile.notLoggedIn` | 连接使用 | Connect |
| 弹出菜单登录项 | `app.login` | 连接使用 | Connect |
| 弹出菜单登出项 | `app.logout` | 断开连接 | Disconnect |

三个 key 全部**只在这一个组件里有引用**（`packages/ui/src/WorkspaceSidebarFooter.tsx:79 / :421 / :429`），改文案不会外溢。

### 改法

命令面板的登出项与左下角菜单是**同一动作的两个入口**，用户要求一并统一（否则同一功能两处说法不一致）。

| key | 出现位置 | 当前 zh-CN | 改为 zh-CN | 当前 en-US | 改为 en-US |
|---|---|---|---|---|---|
| `sidebar.profile.notLoggedIn` | 左下角按钮 | 连接使用 | 未登录 | Connect | Not signed in |
| `app.login` | 弹出菜单登录项 | 连接使用 | 未登录 | Connect | Not signed in |
| `app.logout` | 弹出菜单登出项 | 断开连接 | 退出登录 | Disconnect | Sign out |
| `quickPick.command.logout` | 命令面板登出项 | 断开连接 | 退出登录 | Disconnect | Sign out |

改写位置：

- `packages/ui/src/i18n/locales/zh-CN.ts` — `:1056`(`app.login`)、`:1057`(`app.logout`)、`:1068`(`sidebar.profile.notLoggedIn`)、`:690`(`quickPick.command.logout`)
- `packages/ui/src/i18n/locales/en-US.ts` — `:1165`、`:1166`、`:1178`，以及 `quickPick.command.logout` 的对应行（`:766` 附近）

### 不改的地方

- **testid 不动**（`TID_LOGIN_TRIGGER` / `TID_LOGIN_MENU_ITEM` / `TID_LOGOUT_BUTTON`）——E2E 靠它们定位，改文案不该牵动选择器。
- `logout.confirm.*`（登出确认弹窗文案）不动：它是「断开连接并重启 Quin Work？」这类**二次确认**，措辞与菜单项是两回事，本次不动。

### 连带修改

- `packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs:87` 硬编码了中文「连接使用」，需同步为「未登录」。
- `packages/ui/test/quickPickCommands.test.ts:310` 断言 `zhCN["quickPick.command.logout"] === "断开连接"`，需同步为「退出登录」。
- 菜单顺序断言测试（`workspaceSidebarFooterWebRemoteControlTooltip.test.ts:281-282`）只断言 key 出现顺序，不受影响。

---

## 二、发送按钮图标

### 现状澄清

两处 `ChatPromptEditor` 渲染点，发送按钮来源不同：

| 渲染点 | 是否传 `submitControl` | 发送按钮图标 |
|---|---|---|
| `v4/ConversationComposer.tsx:2413`（主对话框） | 是（`submitControlNode`，:2143） | `SendIcon` — 已是纸飞机 |
| `v4/ConversationRowView.tsx:1147`（编辑历史消息） | 否 | `ArrowUpIcon` — 向上箭头（`ChatPromptEditor.tsx:470` 默认分支） |

用户确认：**改的是编辑历史消息那个**（ArrowUp → Send）。主对话框保持不动。

### 改法

`packages/ui/src/prompt-editor/ChatPromptEditor.tsx`：

- 第 14 行 `import { ArrowUpIcon, Hand, XIcon } from "lucide-react";` → `ArrowUpIcon` 换成 `SendIcon`。
- 第 470 行 `<ArrowUpIcon className="size-4" />` → `<SendIcon className="size-4" />`。

`SendIcon` 是 lucide-react 对 `Send`（纸飞机）的别名导出，仓库已有多处用例（`ConversationComposer.tsx:67`、`ToolCallBlocks/renderers/send-message.tsx:1`）。

### 风险与取舍

`ChatPromptEditor` 是共享组件，默认发送按钮只在 `ConversationRowView` 这一条路径生效。**接受**这个共享改动：该分支当前唯一使用者就是编辑历史消息，且用户要的就是这个按钮改样子。若将来主对话框不再传 `submitControl`，会跟着一起变成纸飞机——这是期望行为，不是回归。

### 测试影响

无。全仓没有任何测试或快照断言发送按钮的图标 class / 组件名，现有断言只锚 `data-testid`。

---

## 三、ZCode 会话导入走 SQLite

### 根因

`packages/desktop/src/main/externalImport/zcodeSessionAdapter.ts` 只枚举 `~/.zcode/v2/sessions/**/*.json`，并跳过带 `meta.migrationSource` 的条目。

本机实测：

- `~/.zcode/v2/sessions/` 下 100 个 `.json` **全部**是 `claude-import-*.json`，100/100 带 `migrationSource` → 被全量过滤 → 计数 0 → UI 显示「没有发现新的数据。」
- ZCode 真实的会话存储已经迁到 **`~/.zcode/cli/db/db.sqlite`**：117 条 session / 4376 message / 11976 part。

### 数据事实（本机采样，仅 schema 与计数）

`db.sqlite` 关键表：

| 表 | 行数 | 关键列 |
|---|---|---|
| `session` | 117 | `id`, `directory`, `title`, `time_created`, `time_updated`, `title_source` |
| `message` | 4376 | `id`, `session_id`, `data`(JSON), `sequence` |
| `part` | 11976 | `id`, `message_id`, `session_id`, `data`(JSON), `sequence` |

- `message.data` 形如 `{ role, time: {created}, ... }`，`role ∈ {user, assistant}`。
- `part.data` 形如 `{ type, text?, time? }`，`type ∈ {text, reasoning, tool, step-start, step-finish, file, timeline, compaction}`。
- **权威导入标记**：`message.data.metadata.migrationSource`。全库只有 `"claudeCode"` 一种取值，命中 100 条会话；剩余 17 条无标记。
- 17 条干净会话的 `title_source ∈ {first_input, generated}`，100 条副本为 `custom`——两种判定**完全一致**，但规格以 `migrationSource` 为准（语义正确，不依赖标题来源这种副作用）。

### 目标

- 「数据导入」页对 ZCode 检测到 **17 条**（本机口径），且这 17 条能真正导入。
- 100 条 Claude 副本继续跳过——它们与「迁移 → Claude 历史迁移」是同一段历史，再导一遍只会得到重复会话。
- JSON 目录那条路径保持不变（对其它机器上仍以 JSON 存 ZCode 会话的用户仍然有效）。

### 设计

**1. 会话定位符（locator）取代裸文件路径**

适配器接口事实上假设了「一条会话 = 一个文件路径」。ZCode 现在有两个物理来源，需要把「怎么找到这条会话」抽象出来。新增内部类型：

```
type ZcodeSessionLocator =
  | { kind: "json"; filePath: string }
  | { kind: "sqlite"; sessionId: string }
```

序列化为字符串后放进既有的 `sourcePath` 字段，避免改动 `@quin/shared` 的跨进程契约：

- `json` → 原始绝对路径（保持现状，旧候选/旧日志仍然可读）
- `sqlite` → `zcode-sqlite:<sessionId>`

**2. 新增 SQLite 读取模块**

`packages/desktop/src/main/externalImport/zcodeSqliteStore.ts`：

- 用 `createRequire(import.meta.url)("node:sqlite")` 取 `DatabaseSync`，**照抄 `chromeCookieManager.ts:29-32` 的写法与注释**（tsup 会把 `import("node:sqlite")` 误改写成 `import("sqlite")`，所以必须走 `createRequire`）。不新增任何依赖。
- 库路径 `join(homedir(), ".zcode", "cli", "db", "db.sqlite")`，以 `{ readOnly: true }` 打开；文件不存在返回空集，不抛。
- `listOwnSessions()`：一条 SQL 返回无导入标记的会话元信息——

  ```sql
  SELECT s.id, s.directory, s.title, s.time_created, s.time_updated
  FROM session s
  WHERE NOT EXISTS (
    SELECT 1 FROM message m
    WHERE m.session_id = s.id AND m.data LIKE '%"migrationSource"%'
  )
  ```

  用 `LIKE` 而不是 `json_extract`：ZCode 的 `message.data` 未必是严格合法 JSON（本机采样能解析，但不保证），`LIKE` 在坏行上仍然安全，且该字符串只在导入副本里出现，误命中概率极低（`migrationSource` 是英文驼峰专有名词）。命中后仍会在解析阶段用 `json_extract` 复核一次。

- `readOwnSession(sessionId)`：读 message + part，还原成 `RawVisibleMessage[]`：
  - 只取 `role ∈ {user, assistant}` 的 message；`part.type === "text"` 且 `text` 非空的按 `(message.sequence, part.sequence)` 顺序拼接为**该条 message 的正文**。
  - 一条 message 的多段 text 用 `\n\n` 连接（同一轮里模型可能分多段输出）。
  - 纯 `reasoning` / `tool` / `step-*` 的 message 不产生可见消息，跳过。
  - 时间戳取 `message.data.time.created`。
- 单条会话解析失败（坏 JSON、缺列）返回 `null`，让这条会话"导不动"而不是吞掉整次扫描。

**3. 适配器改造** `zcodeSessionAdapter.ts`

- `listSessionFilePaths()` 改为 `listSessionLocators()`：JSON 侧现有逻辑不变（仍过滤 `meta.migrationSource`），追加 `listOwnSessions()` 的 sqlite 定位符。**计数口径与可导入口径继续同源**——这是该文件头注释明确保护的性质，不能破坏。
- `readCandidate(locator)` / `parse(candidate, targetWorkspacePath)` 按 locator 分派：`json` 走既有 `readZcodeConversation`，`sqlite` 走新模块。
- `workspacePath` 取 `session.directory`（本机存在该列且非空）；缺失时留空，由既有链路用 UI 指定目标工作区兜底。
- `title` 取 `session.title`；为空则沿用 `deriveCandidateTitle(messages)`。

**4. 启动时的可用性校验（必须先做）**

`node:sqlite` 在 Node 24 已内置，`chromeCookieManager.ts` 已在用同一 API——但**该文件未必与本次改动在同一个进程/构建产物里**。实现第一步先验证：

- 从 desktop 主进程构建产物里实际 `createRequire("node:sqlite")` 一次并 `new DatabaseSync(":memory:")`，确认打包后仍可用（tsup 打包 + Electron 41 的 Node 24）。
- 若运行时不可用，适配器**必须降级为只读 JSON**（`listOwnSessions()` 返回空、不抛），让 ZCode 这一源退回当前行为，而不是让整个「数据导入」页崩掉。

这条降级不是可选项：`inspectSource()` 是 `Promise.all` 里的一员，任何一条源抛异常都会让整页检测失败。

**5. 工作区归属**

`session.directory` 是 ZCode 记录的原工作目录。本机 17 条抽样非空，但**不保证所有用户的目录都还存在**（目录被删/改名）。解析器照实上报，匹配不到时由既有链路（renderer 先按原路径匹配 Quin 工作区，匹配不到用向导里指定的目标）兜底——解析器**不得**自己替换或猜测路径。

**6. 不做的**

- **不改** `@quin/shared` 的 `ExternalImportedSessionCandidate` / `ExternalImportedSession` 结构。locator 编码在 `sourcePath` 里，跨进程契约零改动。
- **不读** `~/.zcode/v2/tasks-index.sqlite`（它是任务索引，不是对话正文）。
- **不动** `~/.zcode/cli/rollout/*.jsonl`（模型请求流水，非会话——文件头注释已说明）。
- **不碰** `apps/quin-cli` 的 `quin import --from-zcode`（那是整目录文件搬运，另一条链路）。

### 测试计划

- 现有 `packages/desktop/test/fixtures/externalImport/home/.zcode/` 只有 JSON fixture，覆盖不到 sqlite 分支。新增一个**用 `node:sqlite` 在测试里现建现用**的临时 sqlite fixture（建在 `mkdtemp` 目录下，`afterEach` 清理），不往版本库里塞二进制。
- 断言：
  1. 无导入标记的会话被列出；带 `migrationSource` 的会话不出现在候选里。
  2. `message`/`part` → 可见消息的还原顺序与拼接正确（user / assistant、text 段合并、reasoning/tool 被跳过）。
  3. 空壳会话（只有 reasoning、无 text）不产生候选。
  4. sqlite 文件不存在时，适配器退回纯 JSON 行为且不抛。
- 回归：现有 `externalImportSessionParsers.test.ts` 的 ZCode 用例（fixture 里的 `own-task.json` / `demo-task.json`）必须保持通过。

---

## 验证基线

- `npx vitest run packages/web/test --project unit` → 23 文件全过（本轮的既有基线）
- `pnpm typecheck` → 0 错误
- `pnpm --filter @quin/ui test` 与 `packages/desktop` 的 externalImport 相关测试全过
- `pnpm lint` → 0 error（改动文件不得新增 warning）
