# 账号文案、发送图标、ZCode SQLite 会话导入 实现计划

<!-- @brand-check-exempt: 本计划描述「从 ZCode 导入会话」的适配器改造，必须点名来源产品 ZCode 与上游同源产品关系，否则任务边界说不清。 -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 统一账号状态文案（含命令面板）、把「编辑历史消息」输入框的发送按钮换成 Lucide Send 纸飞机、让「数据导入」页真正读到 ZCode 已迁到 SQLite 的会话。

**Architecture:** 三项互不相干。①纯 i18n 词条替换。②共享组件 `ChatPromptEditor` 的分支图标替换。③在 ZCode 适配器里引入「会话定位符」抽象（`json` | `sqlite`），新增一个只读 `node:sqlite` 读取模块，把 `~/.zcode/cli/db/db.sqlite` 里**无导入标记**的会话并入既有 JSON 扫描结果；跨进程契约（`@quin/shared`）零改动。

**Tech Stack:** TypeScript、Vitest、Electron 41（Node 24.14）、`node:sqlite` 的 `DatabaseSync`、lucide-react 1.17。

## Global Constraints

- **全仓仅两个 UI 语言包**：`packages/ui/src/i18n/locales/zh-CN.ts` 与 `en-US.ts`。没有 zh-TW / ja-JP，不要去找。
- **不新增任何依赖**。`node:sqlite` 是 Node 24 内置；Electron 41 运行时已实测可用。
- **加载 `node:sqlite` 必须走 `createRequire`**，照抄 `packages/desktop/src/main/chromeCookieManager.ts:29-32`。tsup/esbuild 会把动态 `import("node:sqlite")` 误改写成 `import("sqlite")`。
- **不改 `@quin/shared` 的跨进程契约**（`ExternalImportedSessionCandidate` / `ExternalImportedSession` 结构保持原样）。
- **不改 testid**：`TID_LOGIN_TRIGGER` / `TID_LOGIN_MENU_ITEM` / `TID_LOGOUT_BUTTON` / `TID_CHAT_SEND_BUTTON`。
- **源文件首行可能带 `@brand-check-exempt`**（`zcodeSessionAdapter.ts:1`、测试文件 `:1`）。改动这些文件时**保留该注释**，否则 `node scripts/check-brand-residuals.mjs` 会失败。
- 提交信息用中文约定式提交（`feat:` / `fix:` / `test:` / `chore:`）。**不要 `git add -A`**——同一仓库常有并行会话在改，提交前 `git status`，只 `git add` 本任务涉及的路径。
- 中文文案里的技术术语（SSO、SQLite、id）保持英文原样。

---

## 文件结构

| 文件 | 责任 | 动作 |
|---|---|---|
| `packages/ui/src/i18n/locales/zh-CN.ts` | 中文词条 | 改 4 个 key |
| `packages/ui/src/i18n/locales/en-US.ts` | 英文词条 | 改 4 个 key |
| `packages/ui/src/prompt-editor/ChatPromptEditor.tsx` | 编辑器（含默认发送按钮） | 换图标 |
| `packages/desktop/src/main/externalImport/zcodeSqliteStore.ts` | **新建**：只读 ZCode SQLite，产出会话元信息与可见消息 | 创建 |
| `packages/desktop/src/main/externalImport/zcodeSessionAdapter.ts` | ZCode 适配器：列会话、解析正文 | 引入定位符 + 分派 |
| `packages/desktop/test/externalImportZcodeSqlite.test.ts` | **新建**：SQLite 分支测试（临时库现建现用） | 创建 |
| `packages/desktop/test/externalImportSessionParsers.test.ts` | 既有解析器测试 | 补一条「无 sqlite 时退回纯 JSON」断言 |
| `packages/ui/test/quickPickCommands.test.ts` | 命令面板词条断言 | 改期望值 |
| `packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs` | 手工用例里的硬编码中文 | 改字面量 |

---

## Task 1: 账号状态文案统一

**Files:**
- Modify: `packages/ui/src/i18n/locales/zh-CN.ts:690,1056,1057,1068`
- Modify: `packages/ui/src/i18n/locales/en-US.ts:766,1165,1166,1178`
- Modify: `packages/ui/test/quickPickCommands.test.ts:310`
- Modify: `packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs:87`

**Interfaces:**
- Consumes: 无
- Produces: 无（纯词条）

四个 key 的引用面已核实：`app.login` / `app.logout` / `sidebar.profile.notLoggedIn` **只**被 `WorkspaceSidebarFooter.tsx:79,421,429` 引用；`quickPick.command.logout` **只**被 `quickPickCommands.ts:275` 引用。改值不会外溢。

- [ ] **Step 1: 先改测试期望值（红灯）**

`packages/ui/test/quickPickCommands.test.ts:310`：

```ts
    expect(zhCN["quickPick.command.logout"]).toBe("退出登录");
```

（原为 `"断开连接"`）

`packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs:87`：

```js
      name: params.guest === "1" ? "未登录" : "Alex",
```

（原为 `"连接使用"`）

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/ui/test/quickPickCommands.test.ts --project unit`
Expected: FAIL，实际值为 `"断开连接"`

- [ ] **Step 3: 改中文词条**

`packages/ui/src/i18n/locales/zh-CN.ts`：

```ts
  "quickPick.command.logout": "退出登录",
```

```ts
  "app.login": "未登录",
  "app.logout": "退出登录",
```

```ts
  "sidebar.profile.notLoggedIn": "未登录",
```

- [ ] **Step 4: 改英文词条**

`packages/ui/src/i18n/locales/en-US.ts`：

```ts
  "quickPick.command.logout": "Sign out",
```

```ts
  "app.login": "Not signed in",
  "app.logout": "Sign out",
```

```ts
  "sidebar.profile.notLoggedIn": "Not signed in",
```

- [ ] **Step 5: 跑测试确认通过**

Run: `npx vitest run packages/ui/test/quickPickCommands.test.ts --project unit`
Expected: PASS

- [ ] **Step 6: 确认 i18n key 对齐（两个语言包 key 集合必须一致）**

Run: `pnpm i18n:check`
Expected: 通过（只改了值，没增删 key）

- [ ] **Step 7: 确认没有别的测试断言了旧文案**

Run: `grep -rn "连接使用\|断开连接" packages/ --include="*.ts" --include="*.tsx" --include="*.mjs" 2>/dev/null | grep -v node_modules | grep -v dist/`
Expected: 只剩 `logout.confirm.title` / `logout.confirm.ok`（「断开连接并重启 Quin Work？」等**二次确认弹窗**文案，本次有意不改）。若出现其它命中，按实际情况同步。

- [ ] **Step 8: 提交**

```bash
git add packages/ui/src/i18n/locales/zh-CN.ts packages/ui/src/i18n/locales/en-US.ts packages/ui/test/quickPickCommands.test.ts packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
git commit -m "feat: 账号状态文案统一为「未登录 / 退出登录」，含命令面板"
```

---

## Task 2: 编辑历史消息的发送按钮换纸飞机

**Files:**
- Modify: `packages/ui/src/prompt-editor/ChatPromptEditor.tsx:14,470`

**Interfaces:**
- Consumes: 无
- Produces: 无

`ChatPromptEditor` 的默认提交按钮（`:460-474` 的 `submitControl ?? (...)` 分支）只在**没有传 `submitControl`** 时渲染。已核实唯一的这类调用点是 `v4/ConversationRowView.tsx:1147`（编辑历史消息）；主对话框 `v4/ConversationComposer.tsx:2413` 传了 `submitControl`，不受影响。

`sender`（`SendIcon`）已是仓库既有用法：`ConversationComposer.tsx:67`、`ToolCallBlocks/renderers/send-message.tsx:1`。

- [ ] **Step 1: 确认当前没有测试断言这个图标**

Run: `grep -rn "ArrowUpIcon\|lucide-arrow-up" packages/ui/test packages/web/test packages/desktop/test 2>/dev/null | grep -v node_modules`
Expected: 无输出。若有输出，先看清楚断言的是哪个组件再决定是否要同步——**不要盲改测试**。

- [ ] **Step 2: 换 import**

`packages/ui/src/prompt-editor/ChatPromptEditor.tsx:14`：

```ts
import { Hand, SendIcon, XIcon } from "lucide-react";
```

（原为 `import { ArrowUpIcon, Hand, XIcon } from "lucide-react";`）

- [ ] **Step 3: 换渲染**

`packages/ui/src/prompt-editor/ChatPromptEditor.tsx:470`：

```tsx
                  {submitting ? <Spinner className="size-4" /> : <SendIcon className="size-4" />}
```

（原为 `<ArrowUpIcon className="size-4" />`）

- [ ] **Step 4: 确认没有残留引用**

Run: `grep -n "ArrowUpIcon" packages/ui/src/prompt-editor/ChatPromptEditor.tsx`
Expected: 无输出（否则说明还有漏改的地方，会导致 TS 编译报未定义）

- [ ] **Step 5: typecheck**

Run: `pnpm typecheck`
Expected: 0 错误

- [ ] **Step 6: 跑编辑器相关测试**

Run: `npx vitest run packages/ui/test --project unit 2>&1 | tail -20`
Expected: 与改动前的失败数一致（`v4ConversationDraftSuggestedPromptsContainer.test.ts` 有 12 个**既有失败**，见「验证基线」，不算回归）

- [ ] **Step 7: 提交**

```bash
git add packages/ui/src/prompt-editor/ChatPromptEditor.tsx
git commit -m "feat: 编辑历史消息的发送按钮改用 Lucide Send 纸飞机"
```

---

## Task 3: ZCode SQLite 读取模块

**Files:**
- Create: `packages/desktop/src/main/externalImport/zcodeSqliteStore.ts`
- Test: `packages/desktop/test/externalImportZcodeSqlite.test.ts`

**Interfaces:**
- Consumes: `sessionImportUtils.ts` 的 `readTrimmedString`、`stripInjectedUserContext`、`finalizeVisibleMessages`、`RawVisibleMessage`、`isObjectRecord`
- Produces（Task 4 依赖这些确切签名）：
  - `interface ZcodeSqliteSessionMeta { sessionId: string; directory?: string; title?: string; createdAt: number; updatedAt: number }`
  - `function zcodeSqliteDbPath(home?: string): string`
  - `function listOwnZcodeSessions(home?: string): ZcodeSqliteSessionMeta[]`
  - `function readOwnZcodeSessionMessages(sessionId: string, fallbackTimestamp: number, home?: string): { messages: ExternalImportedSessionMessage[]; meta: ZcodeSqliteSessionMeta } | null`

`home` 参数默认 `homedir()`，**存在的唯一理由是测试**（把库指向临时目录）。

关键查询——「自己的会话」= 不含任何带 `migrationSource` 的 message：

```sql
SELECT s.id, s.directory, s.title, s.time_created, s.time_updated
FROM session s
WHERE NOT EXISTS (
  SELECT 1 FROM message m
  WHERE m.session_id = s.id AND m.data LIKE '%"migrationSource"%'
)
ORDER BY s.time_updated DESC
```

用 `LIKE` 而非 `json_extract`：`message.data` 未必是严格合法 JSON（本机采样能解析，但不保证），`LIKE` 在坏行上仍然安全。该字符串只在导入副本里出现。

- [ ] **Step 1: 写失败测试**

Create `packages/desktop/test/externalImportZcodeSqlite.test.ts`：

```ts
/* @brand-check-exempt: 本文件测试「从 ZCode 导入会话」的 SQLite 读取：用例名与断言必须提到来源产品名 ZCode/zcode。 */
/**
 * ZCode SQLite 会话读取单测。
 *
 * 不往版本库塞二进制 fixture：每个用例用 `node:sqlite` 在临时目录里现建一个小库，
 * 表结构与列名照抄本机真实 `~/.zcode/cli/db/db.sqlite`（session / message / part）。
 */
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it } from "vitest";

const nodeRequire = createRequire(import.meta.url);
const { DatabaseSync } = nodeRequire("node:sqlite") as typeof import("node:sqlite");

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

/** 临时 home，内含 .zcode/cli/db/db.sqlite。 */
async function createTempHome(): Promise<string> {
  const home = await mkdtemp(join(tmpdir(), "zcode-sqlite-"));
  tempDirs.push(home);
  await mkdir(join(home, ".zcode", "cli", "db"), { recursive: true });
  return home;
}

function openFixtureDb(home: string) {
  const db = new DatabaseSync(join(home, ".zcode", "cli", "db", "db.sqlite"));
  db.exec(`
    CREATE TABLE session (
      id TEXT PRIMARY KEY, directory TEXT, title TEXT,
      time_created INTEGER, time_updated INTEGER, title_source TEXT
    );
    CREATE TABLE message (
      id TEXT PRIMARY KEY, session_id TEXT, sequence INTEGER, data TEXT
    );
    CREATE TABLE part (
      id TEXT PRIMARY KEY, message_id TEXT, session_id TEXT, sequence INTEGER, data TEXT
    );
  `);
  return db;
}

function insertMessage(
  db: ReturnType<typeof openFixtureDb>,
  sessionId: string,
  index: number,
  role: "user" | "assistant",
  parts: Array<Record<string, unknown>>,
  createdAt: number,
  extra: Record<string, unknown> = {},
): void {
  const messageId = `${sessionId}-m${index}`;
  db.prepare("INSERT INTO message VALUES (?, ?, ?, ?)").run(
    messageId,
    sessionId,
    index,
    JSON.stringify({ role, time: { created: createdAt }, ...extra }),
  );
  parts.forEach((part, partIndex) => {
    db.prepare("INSERT INTO part VALUES (?, ?, ?, ?, ?)").run(
      `${messageId}-p${partIndex}`,
      messageId,
      sessionId,
      partIndex,
      JSON.stringify(part),
    );
  });
}

async function loadStore() {
  return import("../src/main/externalImport/zcodeSqliteStore.js");
}

describe("ZCode SQLite 会话读取", () => {
  it("只列没有 migrationSource 标记的会话", async () => {
    const home = await createTempHome();
    const db = openFixtureDb(home);
    db.prepare("INSERT INTO session VALUES (?, ?, ?, ?, ?, ?)").run(
      "sess_own", "D:\\demo-proj", "本地会话", 1_767_323_045_000, 1_767_323_103_000, "generated",
    );
    db.prepare("INSERT INTO session VALUES (?, ?, ?, ?, ?, ?)").run(
      "sess_imported", "D:\\demo-proj", "导入副本", 1_767_000_000_000, 1_767_000_100_000, "custom",
    );
    insertMessage(db, "sess_own", 0, "user", [{ type: "text", text: "本地第一句" }], 1_767_323_046_000);
    insertMessage(db, "sess_imported", 0, "user",
      [{ type: "text", text: "副本内容" }], 1_767_000_001_000,
      { metadata: { migrationSource: "claudeCode" } });
    db.close();

    const { listOwnZcodeSessions } = await loadStore();
    const sessions = listOwnZcodeSessions(home);

    expect(sessions.map((s) => s.sessionId)).toEqual(["sess_own"]);
    expect(sessions[0]?.directory).toBe("D:\\demo-proj");
    expect(sessions[0]?.title).toBe("本地会话");
  });

  it("按 message/part 顺序还原可见正文，reasoning 与 tool 不进正文", async () => {
    const home = await createTempHome();
    const db = openFixtureDb(home);
    db.prepare("INSERT INTO session VALUES (?, ?, ?, ?, ?, ?)").run(
      "sess_own", "D:\\demo-proj", "标题", 1_767_323_045_000, 1_767_323_103_000, "generated",
    );
    insertMessage(db, "sess_own", 0, "user", [{ type: "text", text: "第一句用户输入" }], 1_767_323_046_000);
    insertMessage(db, "sess_own", 1, "assistant", [
      { type: "reasoning", text: "内心独白不应出现" },
      { type: "text", text: "第一条助手回复" },
    ], 1_767_323_047_000);
    insertMessage(db, "sess_own", 2, "assistant", [
      { type: "text", text: "第二条助手回复" },
      { type: "tool", name: "bash" },
    ], 1_767_323_048_000);
    insertMessage(db, "sess_own", 3, "user", [{ type: "text", text: "第二句用户输入" }], 1_767_323_100_000);
    db.close();

    const { readOwnZcodeSessionMessages } = await loadStore();
    const result = readOwnZcodeSessionMessages("sess_own", 0, home);

    expect(result?.messages.map((m) => m.content)).toEqual([
      "第一句用户输入",
      "第一条助手回复第二条助手回复",
      "第二句用户输入",
    ]);
  });

  it("只有 reasoning/tool、没有 text 的会话不产生可见消息", async () => {
    const home = await createTempHome();
    const db = openFixtureDb(home);
    db.prepare("INSERT INTO session VALUES (?, ?, ?, ?, ?, ?)").run(
      "sess_empty", "D:\\demo-proj", "空壳", 1_767_323_045_000, 1_767_323_103_000, "generated",
    );
    insertMessage(db, "sess_empty", 0, "assistant", [{ type: "reasoning", text: "只有思考" }], 1_767_323_046_000);
    db.close();

    const { readOwnZcodeSessionMessages } = await loadStore();
    expect(readOwnZcodeSessionMessages("sess_empty", 0, home)?.messages).toEqual([]);
  });

  it("库文件不存在时返回空集，不抛", async () => {
    const home = await mkdtemp(join(tmpdir(), "zcode-nodb-"));
    tempDirs.push(home);

    const { listOwnZcodeSessions, readOwnZcodeSessionMessages } = await loadStore();
    expect(listOwnZcodeSessions(home)).toEqual([]);
    expect(readOwnZcodeSessionMessages("sess_x", 0, home)).toBeNull();
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run packages/desktop/test/externalImportZcodeSqlite.test.ts --project unit`
Expected: FAIL —— `Cannot find module '../src/main/externalImport/zcodeSqliteStore.js'`

- [ ] **Step 3: 写实现**

Create `packages/desktop/src/main/externalImport/zcodeSqliteStore.ts`：

```ts
/* @brand-check-exempt: 本文件是「从 ZCode 导入会话」的 SQLite 读取层：类型、函数与注释必须以来源产品名 zcode/ZCode 命名与指代。 */
/**
 * ZCode 会话的 SQLite 读取层。
 *
 * ZCode 已经把会话从 `~/.zcode/v2/sessions/*.json` 迁到了 `~/.zcode/cli/db/db.sqlite`
 * （表：session / message / part）。旧目录里只剩它从别的工具导入的副本，因此只读 JSON
 * 会数出 0 条——这就是「检测不到 ZCode 会话」的根因。
 *
 * **只读**：以 `readOnly: true` 打开，绝不写入别人的数据库。
 * **不猜**：库不存在、表缺失、单行 JSON 坏掉都退化成"没有这条会话"，不抛异常——
 * 这个模块在 `inspectSource()` 的 `Promise.all` 里，抛出去会让整个数据导入页检测失败。
 */
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportedSessionMessage } from "@quin/shared";
import {
  finalizeVisibleMessages,
  isObjectRecord,
  readTrimmedString,
  stripInjectedUserContext,
  type RawVisibleMessage,
} from "./sessionImportUtils.js";

// tsup/esbuild 会把动态 import("node:sqlite") 错误改写为 import("sqlite")，
// 因此这里必须走 createRequire（与 chromeCookieManager.ts 同一处理）。
const nodeRequire = createRequire(import.meta.url);

export interface ZcodeSqliteSessionMeta {
  sessionId: string;
  directory?: string;
  title?: string;
  createdAt: number;
  updatedAt: number;
}

export function zcodeSqliteDbPath(home: string = homedir()): string {
  return join(home, ".zcode", "cli", "db", "db.sqlite");
}

function openReadOnlyDb(home: string) {
  const dbPath = zcodeSqliteDbPath(home);
  if (!existsSync(dbPath)) {
    return null;
  }
  try {
    const { DatabaseSync } = nodeRequire("node:sqlite") as typeof import("node:sqlite");
    return new DatabaseSync(dbPath, { readOnly: true });
  } catch {
    // 驱动不可用或库损坏：按"没有数据"处理，让调用方退回 JSON 路径。
    return null;
  }
}

function toMeta(row: Record<string, unknown>): ZcodeSqliteSessionMeta | null {
  const sessionId = readTrimmedString(row.id);
  if (!sessionId) {
    return null;
  }
  const directory = readTrimmedString(row.directory);
  const title = readTrimmedString(row.title);
  const createdAt = typeof row.time_created === "number" ? row.time_created : 0;
  const updatedAt = typeof row.time_updated === "number" ? row.time_updated : createdAt;
  return {
    sessionId,
    ...(directory ? { directory } : {}),
    ...(title ? { title } : {}),
    createdAt,
    updatedAt,
  };
}

/**
 * ZCode 自己产生的会话 = 不含任何带 `migrationSource` 的 message 的会话。
 *
 * 用 `LIKE` 而不是 `json_extract`：`message.data` 未必是严格合法 JSON，`LIKE` 在坏行上
 * 也不会出错；而 `migrationSource` 是导入副本独有的英文驼峰字段名，误命中概率极低。
 */
export function listOwnZcodeSessions(home: string = homedir()): ZcodeSqliteSessionMeta[] {
  const db = openReadOnlyDb(home);
  if (!db) {
    return [];
  }
  try {
    const rows = db
      .prepare(
        `SELECT s.id, s.directory, s.title, s.time_created, s.time_updated
         FROM session s
         WHERE NOT EXISTS (
           SELECT 1 FROM message m
           WHERE m.session_id = s.id AND m.data LIKE '%"migrationSource"%'
         )
         ORDER BY s.time_updated DESC`,
      )
      .all() as Array<Record<string, unknown>>;
    return rows.map(toMeta).filter((meta): meta is ZcodeSqliteSessionMeta => meta !== null);
  } catch {
    return [];
  } finally {
    db.close();
  }
}

function parseJsonColumn(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "string") {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return isObjectRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * 把一条会话的 message / part 还原成可见消息。
 *
 * - 一条 message 的多个 `text` part 按 `(message.sequence, part.sequence)` 顺序用换行拼接；
 *   `reasoning` / `tool` / `step-*` 不是用户可见回复，整段跳过。
 * - 用户消息先剥掉框架注入（system-reminder 等），剥完没剩人话的整条丢弃。
 * - 时间戳取 `message.data.time.created`，缺失交给 `finalizeVisibleMessages` 补齐。
 */
export function readOwnZcodeSessionMessages(
  sessionId: string,
  fallbackTimestamp: number,
  home: string = homedir(),
): { messages: ExternalImportedSessionMessage[]; meta: ZcodeSqliteSessionMeta } | null {
  const db = openReadOnlyDb(home);
  if (!db) {
    return null;
  }
  try {
    const sessionRow = db
      .prepare("SELECT id, directory, title, time_created, time_updated FROM session WHERE id = ?")
      .get(sessionId) as Record<string, unknown> | undefined;
    const meta = sessionRow ? toMeta(sessionRow) : null;
    if (!meta) {
      return null;
    }

    const messageRows = db
      .prepare("SELECT id, sequence, data FROM message WHERE session_id = ? ORDER BY sequence")
      .all(sessionId) as Array<Record<string, unknown>>;
    const partStatement = db.prepare(
      "SELECT sequence, data FROM part WHERE message_id = ? ORDER BY sequence",
    );

    const raw: RawVisibleMessage[] = [];
    for (const messageRow of messageRows) {
      const data = parseJsonColumn(messageRow.data);
      const role = readTrimmedString(data?.role);
      if (role !== "user" && role !== "assistant") {
        continue;
      }
      const messageId = readTrimmedString(messageRow.id);
      if (!messageId) {
        continue;
      }

      const textParts: string[] = [];
      for (const partRow of partStatement.all(messageId) as Array<Record<string, unknown>>) {
        const part = parseJsonColumn(partRow.data);
        if (readTrimmedString(part?.type) !== "text") {
          continue;
        }
        const text = readTrimmedString(part?.text);
        if (text) {
          textParts.push(text);
        }
      }
      if (textParts.length === 0) {
        continue;
      }

      const joined = textParts.join("\n\n");
      const content = role === "user" ? stripInjectedUserContext(joined) : joined.trim();
      if (!content) {
        continue;
      }

      const time = isObjectRecord(data?.time) ? data.time : undefined;
      const created = typeof time?.created === "number" ? time.created : undefined;
      raw.push({ role, content, ...(created !== undefined ? { timestamp: created } : {}) });
    }

    return { messages: finalizeVisibleMessages(raw, fallbackTimestamp), meta };
  } catch {
    return null;
  } finally {
    db.close();
  }
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run packages/desktop/test/externalImportZcodeSqlite.test.ts --project unit`
Expected: PASS（4 个用例）

- [ ] **Step 5: typecheck**

Run: `pnpm typecheck`
Expected: 0 错误

- [ ] **Step 6: 提交**

```bash
git add packages/desktop/src/main/externalImport/zcodeSqliteStore.ts packages/desktop/test/externalImportZcodeSqlite.test.ts
git commit -m "feat: 新增 ZCode SQLite 会话只读读取层"
```

---

## Task 4: ZCode 适配器接入 SQLite 数据源

**Files:**
- Modify: `packages/desktop/src/main/externalImport/zcodeSessionAdapter.ts`
- Test: `packages/desktop/test/externalImportSessionParsers.test.ts`（补一条断言）

**Interfaces:**
- Consumes（Task 3 产出）：`listOwnZcodeSessions(home?)`、`readOwnZcodeSessionMessages(sessionId, fallbackTimestamp, home?)`、`ZcodeSqliteSessionMeta`
- Produces: `zcodeSessionAdapter`（签名不变，仍是 `ExternalSessionSourceAdapter`）

**定位符编码**：`sourcePath` 是跨进程契约里唯一的「怎么找到这条会话」字段，复用它避免改 `@quin/shared`：

- JSON 会话 → 原始绝对路径（保持现状）
- SQLite 会话 → `zcode-sqlite:<sessionId>`

`listSessionFiles()`（检测计数用）与 `scan()` 共用同一个定位符列表——这是文件头注释明确保护的性质：两处口径不一致会让 UI 出现「检测到 N 条、能导入 0 条」。

- [ ] **Step 1: 先补一条「无 sqlite 时退回纯 JSON」的断言（红灯前的基线）**

在 `packages/desktop/test/externalImportSessionParsers.test.ts` 的 ZCode 用例组里（`it("ZCode：带 migrationSource 的副本不算 zcode 自己的会话，枚举与扫描都跳过", ...)` 之后）追加：

```ts
  it("ZCode：fixture 家目录没有 SQLite 库时，枚举结果与纯 JSON 时代一致", async () => {
    const { zcode } = await loadFixtureAdapters();

    // fixture home 下不存在 `.zcode/cli/db/db.sqlite`，SQLite 分支必须安静退化成空集，
    // 不能抛异常、也不能凭空多出候选——否则「检测到 N 条」会与真实可导入条数脱节。
    expect(await zcode.listSessionFiles()).toEqual([
      fixturePath(".zcode", "v2", "sessions", "fedcba987654", "own-task.json"),
    ]);
  });
```

- [ ] **Step 2: 跑测试确认这条本身通过（回归护栏先立起来）**

Run: `npx vitest run packages/desktop/test/externalImportSessionParsers.test.ts --project unit -t "没有 SQLite 库"`
Expected: PASS（此时还没接 SQLite，行为本来就是纯 JSON）

- [ ] **Step 3: 改造适配器**

修改 `packages/desktop/src/main/externalImport/zcodeSessionAdapter.ts`。

**3a. 头部注释追加一段**（在既有「带 `meta.migrationSource` 的条目不算 zcode 自己的会话」那段之后）：

```
 * **ZCode 自己的会话现在主要存在 SQLite 里**：`~/.zcode/cli/db/db.sqlite` 的
 * `session` / `message` / `part` 三张表，`v2/sessions/` 只剩从别的工具导入的副本。
 * 所以除了枚举 JSON，还要枚举该库中不带 `migrationSource` 标记的会话。
 * 两条来源共用一个「定位符」列表，保证检测计数与可导入条数同源。
```

**3b. 新增定位符类型与编解码**（放在 `const SOURCE_ID = "zcode" as const;` 之后）：

```ts
/**
 * 「怎么找到这条会话」。
 *
 * 复用一个字符串字段（`sourcePath`）而不是给跨进程契约加字段：`json` 就是原本的绝对路径，
 * `sqlite` 编码成 `zcode-sqlite:<sessionId>`。老候选与老日志里的绝对路径仍然可读。
 */
const SQLITE_LOCATOR_PREFIX = "zcode-sqlite:";

type ZcodeSessionLocator =
  | { kind: "json"; filePath: string }
  | { kind: "sqlite"; sessionId: string };

function encodeSqliteLocator(sessionId: string): string {
  return `${SQLITE_LOCATOR_PREFIX}${sessionId}`;
}

function decodeLocator(sourcePath: string): ZcodeSessionLocator {
  return sourcePath.startsWith(SQLITE_LOCATOR_PREFIX)
    ? { kind: "sqlite", sessionId: sourcePath.slice(SQLITE_LOCATOR_PREFIX.length) }
    : { kind: "json", filePath: sourcePath };
}
```

**3c. 新增 `readSqliteConversation`**（放在 `readZcodeConversation` 之后）：

```ts
function readSqliteConversation(
  sessionId: string,
  fallbackTimestamp: number,
): ZcodeConversation | null {
  const read = readOwnZcodeSessionMessages(sessionId, fallbackTimestamp);
  if (!read) {
    return null;
  }
  return {
    sessionId: read.meta.sessionId,
    ...(read.meta.directory ? { workspacePath: read.meta.directory } : {}),
    ...(read.meta.title ? { title: read.meta.title } : {}),
    createdAt: read.meta.createdAt,
    updatedAt: read.meta.updatedAt,
    messages: read.messages,
  };
}
```

**3d. 新增按定位符分派的读取器**（放在 `readSqliteConversation` 之后，替换 `readZcodeConversation` 在调用点的位置）：

```ts
async function readConversationByLocator(sourcePath: string): Promise<ZcodeConversation | null> {
  const locator = decodeLocator(sourcePath);
  if (locator.kind === "sqlite") {
    // SQLite 行没有文件 mtime 可用。兜底时间戳只作用于**消息级**缺失时间（会话级的
    // createdAt/updatedAt 由 meta 提供，见 readSqliteConversation），所以这里给 0 即可——
    // 不要为了取 meta.updatedAt 再开一次库：scan() 会对每条候选调用一次本函数，
    // 那等于每条候选都重新打开并查询整个 session 表。
    return readSqliteConversation(locator.sessionId, 0);
  }
  return readZcodeConversation(locator.filePath);
}
```

**3e. 改 `listSessionFilePaths`**：函数体末尾把 SQLite 定位符并进去。

把当前的 `return own;` 改成：

```ts
  const sqliteLocators = listOwnZcodeSessions().map((session) =>
    encodeSqliteLocator(session.sessionId),
  );
  return [...own, ...sqliteLocators];
```

同时在函数名与 JSDoc 上说明它现在返回的是**定位符**而非纯文件路径（保持函数名不变，减少调用点改动；JSDoc 补一句「返回值可能是 `zcode-sqlite:<sessionId>` 形式的定位符，交给 `readConversationByLocator` 解析」）。

**3f. 改 `parseZcodeSession`**：把 `readZcodeConversation(candidate.sourcePath)` 换成 `readConversationByLocator(candidate.sourcePath)`。

**3g. 改 `scan()` 里的 `readCandidate`**：同样把 `readZcodeConversation(filePath)` 换成 `readConversationByLocator(filePath)`。

**3h. 补 import**：

```ts
import {
  listOwnZcodeSessions,
  readOwnZcodeSessionMessages,
} from "./zcodeSqliteStore.js";
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run packages/desktop/test/externalImportSessionParsers.test.ts --project unit`
Expected: PASS（含新加的回归护栏与原有 ZCode 用例）

- [ ] **Step 5: 跑 Task 3 的测试确认没被打破**

Run: `npx vitest run packages/desktop/test/externalImportZcodeSqlite.test.ts --project unit`
Expected: PASS

- [ ] **Step 6: typecheck**

Run: `pnpm typecheck`
Expected: 0 错误

- [ ] **Step 7: 品牌残留检查**

Run: `node scripts/check-brand-residuals.mjs`
Expected: `Brand residual check passed`

- [ ] **Step 8: 提交**

```bash
git add packages/desktop/src/main/externalImport/zcodeSessionAdapter.ts packages/desktop/test/externalImportSessionParsers.test.ts
git commit -m "feat: ZCode 导入接入 SQLite 数据源，读出迁移后的真实会话"
```

---

## Task 5: 端到端验证与真实环境核对

**Files:** 无源码改动（验证任务）

**Interfaces:**
- Consumes: Task 1–4 的全部产出
- Produces: 一份核对结论（写进提交信息或回顾里）

- [ ] **Step 1: 全量跑三项改动相关的测试**

Run:
```bash
npx vitest run packages/ui/test/quickPickCommands.test.ts packages/desktop/test/externalImportSessionParsers.test.ts packages/desktop/test/externalImportZcodeSqlite.test.ts --project unit
```
Expected: 全部 PASS

- [ ] **Step 2: 用真实 ZCode 数据核对条数**

Run:
```bash
node -e "
const {DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync('C:/Users/Aut-Design/.zcode/cli/db/db.sqlite',{readOnly:true});
const rows=db.prepare(\`SELECT COUNT(*) n FROM session s WHERE NOT EXISTS (
  SELECT 1 FROM message m WHERE m.session_id=s.id AND m.data LIKE '%\\\"migrationSource\\\"%')\`).get();
console.log('无导入标记的会话数 =', rows.n);
"
```
Expected: `17`

- [ ] **Step 3: 人工验证 UI**

启动桌面端（`pnpm --filter @quin/desktop dev`），打开 **系统设置 → 数据导入**，确认：

1. ZCode 一行显示「发现 17 条可导入会话」（不再是「没有发现新的数据。」）
2. 展开后能看到 17 条候选，标题与工作目录合理
3. 勾选并导入其中一条，导入后的会话能打开、正文顺序正确、没有 reasoning/工具噪音
4. 左下角按钮（未登录时）显示「未登录」；点开菜单是「未登录」与「退出登录」
5. 命令面板搜索「退出登录」能命中登出项
6. 编辑一条历史用户消息，出现的输入框发送按钮是纸飞机

- [ ] **Step 4: 若第 3 步里发现正文顺序或去噪不对**

不要就地改。回到 Task 3 Step 3 的 `readOwnZcodeSessionMessages`，补充一个**失败用例**（把该真实会话的形状固化成临时 fixture），再改实现。避免在 UI 上黑盒试错。

- [ ] **Step 5: 记录结论并提交（若有改动）**

```bash
git status
git add <本任务实际改动的路径>
git commit -m "test: 补充 ZCode SQLite 导入的回归用例"
```

---

## 验证基线（改动前的既有状态，不要误判成回归）

- `npx vitest run packages/web/test --project unit` → 23 文件全过（上一轮已修）
- **`npx vitest run --project unit` 全量有 134 个既有失败**，分布：
  - `packages/services/test/quinLegacyTaskCompatTaskIndex.test.ts` — 109
  - `packages/ui/test/v4ConversationDraftSuggestedPromptsContainer.test.ts` — 12
  - `packages/services/test/codingPlanSubscriptionService.test.ts` — 11
  - `packages/services/test/botsService.messageFlow.test.ts` — 1
  - `packages/desktop/test/autoUpdaterReadyState.test.ts` — 1
- Windows 上全量跑完会撞 libuv 断言 `fs-event.c line 72` 而崩溃退出（exit=127），拿不到汇总行，需要从日志里 grep。
- `pnpm typecheck` → 0 错误
- `pnpm official:check` 与 `pnpm architecture:check` **基线即为失败**（分别为 40 处残留、若干 missing-module-artifact），与本次无关。
