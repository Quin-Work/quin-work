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
import { logger } from "../logger.js";
import {
  dropInjectedUserMessage,
  finalizeVisibleMessages,
  isObjectRecord,
  readTrimmedString,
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
  } catch (error) {
    // 驱动不可用、库损坏、或 ZCode 崩溃遗留的 WAL 未恢复导致只读打开失败。
    // 退化成"没有数据"是对的（不能拖垮整页检测），但必须留痕：否则会静默退回 JSON 路径，
    // 表现为「又检测不到 ZCode 会话了」而毫无线索。打包后 stdout 用户看不到，故走统一 logger 落盘。
    logger.warn("[external-import] zcode sqlite 打开失败，退回 JSON 路径", {
      dbPath,
      error: error instanceof Error ? error.message : String(error),
    });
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
    try {
      db.close();
    } catch {
      // close 失败不能穿透：本模块在 inspectSource() 的 Promise.all 里，
      // 抛出去会让整个数据导入页检测失败。
    }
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
 * - 用户消息先剥掉框架注入（带标记的块 + ZCode 的裸文本注入），剥完没剩人话的整条丢弃。
 * - 时间戳取 `message.data.time.created`，缺失交给 `finalizeVisibleMessages` 补齐。
 * - **调用契约**：只应传入 `listOwnZcodeSessions()` 返回过的 sessionId。本函数本身
 *   不重复校验 `migrationSource`，对任何 sessionId 都会返回正文——过滤职责在枚举那一侧。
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
      .prepare("SELECT id, sequence, data FROM message WHERE session_id = ? ORDER BY sequence, id")
      .all(sessionId) as Array<Record<string, unknown>>;
    const partStatement = db.prepare(
      "SELECT sequence, id, data FROM part WHERE message_id = ? ORDER BY sequence, id",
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
      const normalized = joined.replace(/\r\n/gu, "\n");
      const content = role === "user" ? dropInjectedUserMessage(normalized) : normalized.trim();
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
    try {
      db.close();
    } catch {
      // close 失败不能穿透：本模块在 inspectSource() 的 Promise.all 里，
      // 抛出去会让整个数据导入页检测失败。
    }
  }
}
