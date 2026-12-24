import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { logger } from "../logger.js";

// tsup/esbuild 会把动态 import("node:sqlite") 改写为 import("sqlite")；
// 与 zcodeSqliteStore 同一处理，统一走 createRequire。
const nodeRequire = createRequire(import.meta.url);

/**
 * 打开会议库并补齐 schema（含旧库迁移：分组/归档是后加的列）。
 * 打不开（驱动不可用/库损坏）返回 null，由 store 退化为内存空实现。
 */
export function openMeetingDatabase(dbPath: string): DatabaseSync | null {
  try {
    mkdirSync(dirname(dbPath), { recursive: true });
    const { DatabaseSync } = nodeRequire("node:sqlite") as typeof import("node:sqlite");
    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA busy_timeout = 5000;");
    db.exec(`
      CREATE TABLE IF NOT EXISTS meetings (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        status TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        ended_at INTEGER,
        duration_ms INTEGER NOT NULL DEFAULT 0,
        source_app TEXT,
        language TEXT,
        group_id TEXT,
        archived INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS meeting_groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS meeting_segments (
        id TEXT PRIMARY KEY,
        meeting_id TEXT NOT NULL,
        source TEXT NOT NULL,
        start_ms INTEGER NOT NULL,
        end_ms INTEGER NOT NULL,
        text TEXT NOT NULL,
        speaker TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS meeting_segments_meeting
        ON meeting_segments(meeting_id, start_ms);
      CREATE TABLE IF NOT EXISTS meeting_summaries (
        meeting_id TEXT PRIMARY KEY,
        template TEXT NOT NULL,
        content TEXT NOT NULL,
        generated_at INTEGER NOT NULL,
        model_label TEXT
      );
      CREATE TABLE IF NOT EXISTS meeting_todos (
        id TEXT PRIMARY KEY,
        meeting_id TEXT NOT NULL,
        text TEXT NOT NULL,
        owner TEXT,
        due TEXT,
        segment_id TEXT,
        done INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS meeting_todos_meeting
        ON meeting_todos(meeting_id, created_at);
      CREATE TABLE IF NOT EXISTS meeting_speakers (
        meeting_id TEXT NOT NULL,
        speaker_id TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'remote',
        number INTEGER NOT NULL,
        name TEXT,
        merged_into TEXT,
        guess_json TEXT,
        voice_id TEXT,
        voice_suggestion_json TEXT,
        centroid_json TEXT,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (meeting_id, speaker_id)
      );
      CREATE TABLE IF NOT EXISTS meeting_speaker_ops (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        meeting_id TEXT NOT NULL,
        op_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS meeting_speaker_ops_meeting
        ON meeting_speaker_ops(meeting_id, id);
    `);
    // 旧库迁移：分组与归档是后加的列（CREATE TABLE IF NOT EXISTS 不会补列）。
    const meetingColumns = new Set(
      (db.prepare("PRAGMA table_info(meetings)").all() as unknown as Array<{ name: string }>).map(
        (column) => column.name,
      ),
    );
    if (!meetingColumns.has("group_id")) {
      db.exec("ALTER TABLE meetings ADD COLUMN group_id TEXT");
    }
    if (!meetingColumns.has("archived")) {
      db.exec("ALTER TABLE meetings ADD COLUMN archived INTEGER NOT NULL DEFAULT 0");
    }
    if (!meetingColumns.has("speaker_anonymous")) {
      db.exec("ALTER TABLE meetings ADD COLUMN speaker_anonymous INTEGER NOT NULL DEFAULT 0");
    }
    return db;
  } catch (error) {
    // 驱动不可用（旧 Electron/Node）或库损坏：会议页显示空列表，而不是整窗报错。
    logger.warn("[meeting] 打开会议库失败，会议功能降级为空数据", {
      dbPath,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
