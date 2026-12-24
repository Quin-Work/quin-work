import { randomUUID } from "node:crypto";
import { join } from "node:path";
import type {
  MeetingDetail,
  MeetingGroup,
  MeetingListEntry,
  MeetingListQuery,
  MeetingRecord,
  MeetingSegment,
  MeetingStatus,
  MeetingSummary,
  MeetingTodo,
} from "@quin/shared";
import { logger } from "../logger.js";
import {
  toRecord,
  toSegment,
  toSummary,
  toTodo,
  type MeetingRow,
  type SegmentRow,
  type SummaryRow,
  type TodoRow,
} from "./meetingStoreModel.js";
import {
  createEmptyMeetingSpeakerStore,
  createMeetingSpeakerStore,
  type MeetingSpeakerStore,
} from "./meetingSpeakerStore.js";

import { openMeetingDatabase } from "./meetingStoreDatabase.js";

/**
 * 会议、片段、纪要、待办的本地持久化（桌面 main 进程）。
 *
 * 为什么在 main 而不在 services：会议采集只存在于桌面端（麦克风 / 系统回放），
 * 数据也不参与其他端的同步。库落在数据目录下的 `meetings.sqlite`，
 * 与 `voice-engine/` 同级；删除数据目录即一并清理。
 *
 * 纪律：
 * - 音频默认**不落盘**，这里只有转写文本；
 * - 所有写入都是同步 `node:sqlite`（片段约 2–5 秒一条，主线程压力可忽略）；
 * - 读形状不认识/库损坏一律退化为"没有数据"，不让会议页拖垮整窗。
 */
export interface MeetingStore extends MeetingSpeakerStore {
  list(query?: MeetingListQuery): MeetingListEntry[];
  get(meetingId: string): MeetingDetail | null;
  create(input: {
    id: string;
    title: string;
    startedAtMs: number;
    sourceApp?: string;
    language?: string;
  }): MeetingRecord;
  rename(meetingId: string, title: string): void;
  /** 分组：左侧「分组」区。 */
  listGroups(): MeetingGroup[];
  createGroup(name: string): MeetingGroup;
  /** 改名 / 移动分组 / 归档 / 匿名（未提供的字段保持原值）；会议不存在返回 null。 */
  updateMeeting(
    meetingId: string,
    patch: {
      title?: string;
      groupId?: string | null;
      archived?: boolean;
      speakerAnonymous?: boolean;
    },
  ): MeetingRecord | null;
  setStatus(
    meetingId: string,
    status: MeetingStatus,
    patch?: { endedAtMs?: number; durationMs?: number },
  ): void;
  appendSegment(segment: MeetingSegment): void;
  remove(meetingId: string): void;
  saveSummary(summary: MeetingSummary): void;
  saveTodos(meetingId: string, todos: readonly MeetingTodo[]): void;
  /** 删除早于 `cutoffMs` 的已结束会议（保留策略）；返回删除条数。 */
  pruneEndedBefore(cutoffMs: number): number;
  /** 启动时把崩溃/强退遗留的进行中会议收敛为已结束；返回条数。 */
  endInterrupted(): number;
  close(): void;
}

/**
 * 创建会议存储。库打不开时返回一个「空实现」：界面可用、数据不落盘。
 * 调用方（IPC）不需要区分这两种情况。
 */
export function createMeetingStore(dataBaseDir: string): MeetingStore {
  const dbPath = join(dataBaseDir, "meetings.sqlite");
  const db = openMeetingDatabase(dbPath);

  if (!db) {
    return {
      ...createEmptyMeetingSpeakerStore(),
      list: () => [],
      get: () => null,
      create: (input) => ({
        id: input.id,
        title: input.title,
        status: "recording",
        startedAtMs: input.startedAtMs,
        durationMs: 0,
        ...(input.sourceApp ? { sourceApp: input.sourceApp } : {}),
        ...(input.language ? { language: input.language } : {}),
        createdAtMs: input.startedAtMs,
        updatedAtMs: input.startedAtMs,
      }),
      rename: () => undefined,
      listGroups: () => [],
      createGroup: (name) => ({ id: randomUUID(), name, createdAtMs: Date.now() }),
      updateMeeting: (meetingId) => {
        void meetingId;
        return null;
      },
      setStatus: () => undefined,
      appendSegment: () => undefined,
      remove: () => undefined,
      saveSummary: () => undefined,
      saveTodos: () => undefined,
      pruneEndedBefore: () => 0,
      endInterrupted: () => 0,
      close: () => undefined,
    };
  }

  const listSegments = db.prepare(
    "SELECT * FROM meeting_segments WHERE meeting_id = ? ORDER BY start_ms ASC, created_at ASC",
  );
  const listTodos = db.prepare(
    "SELECT * FROM meeting_todos WHERE meeting_id = ? ORDER BY created_at ASC",
  );
  const speakerStore = createMeetingSpeakerStore(db);

  return {
    ...speakerStore,
    list(query = {}) {
      const limit = Math.min(500, Math.max(1, query.limit ?? 200));
      const text = query.query?.trim();
      try {
        const rows = text
          ? (db
              .prepare(
                `SELECT m.*, (SELECT COUNT(*) FROM meeting_segments s WHERE s.meeting_id = m.id) AS segment_count,
                        (SELECT COUNT(*) FROM meeting_summaries sm WHERE sm.meeting_id = m.id) AS summary_count
                 FROM meetings m
                 WHERE m.title LIKE ? OR EXISTS (
                   SELECT 1 FROM meeting_segments s2 WHERE s2.meeting_id = m.id AND s2.text LIKE ?
                 )
                 ORDER BY m.started_at DESC LIMIT ?`,
              )
              .all(`%${text}%`, `%${text}%`, limit) as unknown as unknown as Array<
              MeetingRow & { segment_count: number; summary_count: number }
            >)
          : (db
              .prepare(
                `SELECT m.*, (SELECT COUNT(*) FROM meeting_segments s WHERE s.meeting_id = m.id) AS segment_count,
                        (SELECT COUNT(*) FROM meeting_summaries sm WHERE sm.meeting_id = m.id) AS summary_count
                 FROM meetings m ORDER BY m.started_at DESC LIMIT ?`,
              )
              .all(limit) as unknown as unknown as Array<
              MeetingRow & { segment_count: number; summary_count: number }
            >);
        return rows.map((row) => ({
          meeting: toRecord(row),
          segmentCount: Number(row.segment_count ?? 0),
          hasSummary: Number(row.summary_count ?? 0) > 0,
        }));
      } catch (error) {
        logger.warn("[meeting] 列表查询失败", {
          error: error instanceof Error ? error.message : String(error),
        });
        return [];
      }
    },

    get(meetingId) {
      try {
        const row = db.prepare("SELECT * FROM meetings WHERE id = ?").get(meetingId) as
          | MeetingRow
          | undefined;
        if (!row) return null;
        const segments = (listSegments.all(meetingId) as unknown as SegmentRow[]).map(toSegment);
        const summaryRow = db
          .prepare("SELECT * FROM meeting_summaries WHERE meeting_id = ?")
          .get(meetingId) as SummaryRow | undefined;
        const todos = (listTodos.all(meetingId) as unknown as TodoRow[]).map(toTodo);
        return {
          meeting: toRecord(row),
          segments,
          ...(summaryRow ? { summary: toSummary(summaryRow) } : {}),
          todos,
          speakers: speakerStore.listSpeakers(meetingId),
        };
      } catch (error) {
        logger.warn("[meeting] 详情读取失败", {
          meetingId,
          error: error instanceof Error ? error.message : String(error),
        });
        return null;
      }
    },

    create(input) {
      const now = input.startedAtMs;
      db.prepare(
        `INSERT INTO meetings (id, title, status, started_at, duration_ms, source_app, language, created_at, updated_at)
         VALUES (?, ?, 'recording', ?, 0, ?, ?, ?, ?)`,
      ).run(
        input.id,
        input.title,
        input.startedAtMs,
        input.sourceApp ?? null,
        input.language ?? null,
        now,
        now,
      );
      return {
        id: input.id,
        title: input.title,
        status: "recording",
        startedAtMs: input.startedAtMs,
        durationMs: 0,
        ...(input.sourceApp ? { sourceApp: input.sourceApp } : {}),
        ...(input.language ? { language: input.language } : {}),
        createdAtMs: now,
        updatedAtMs: now,
      };
    },

    rename(meetingId, title) {
      db.prepare("UPDATE meetings SET title = ?, updated_at = ? WHERE id = ?").run(
        title,
        Date.now(),
        meetingId,
      );
    },

    listGroups() {
      try {
        const rows = db
          .prepare("SELECT * FROM meeting_groups ORDER BY created_at ASC")
          .all() as unknown as Array<{ id: string; name: string; created_at: number }>;
        return rows.map((row) => ({
          id: row.id,
          name: row.name,
          createdAtMs: row.created_at,
        }));
      } catch (error) {
        logger.warn("[meeting] 分组列表读取失败", {
          error: error instanceof Error ? error.message : String(error),
        });
        return [];
      }
    },

    createGroup(name) {
      const id = randomUUID();
      const createdAtMs = Date.now();
      db.prepare("INSERT INTO meeting_groups (id, name, created_at) VALUES (?, ?, ?)").run(
        id,
        name,
        createdAtMs,
      );
      return { id, name, createdAtMs };
    },

    updateMeeting(meetingId, patch) {
      try {
        const current = db.prepare("SELECT * FROM meetings WHERE id = ?").get(meetingId) as
          | MeetingRow
          | undefined;
        if (!current) return null;
        const nextTitle = patch.title === undefined ? current.title : patch.title;
        const nextGroupId = patch.groupId === undefined ? current.group_id : patch.groupId;
        const nextArchived =
          patch.archived === undefined ? current.archived : patch.archived ? 1 : 0;
        const nextAnonymous =
          patch.speakerAnonymous === undefined
            ? current.speaker_anonymous
            : patch.speakerAnonymous
              ? 1
              : 0;
        db.prepare(
          `UPDATE meetings
           SET title = ?, group_id = ?, archived = ?, speaker_anonymous = ?, updated_at = ?
           WHERE id = ?`,
        ).run(nextTitle, nextGroupId, nextArchived, nextAnonymous, Date.now(), meetingId);
        const row = db
          .prepare("SELECT * FROM meetings WHERE id = ?")
          .get(meetingId) as unknown as MeetingRow;
        return toRecord(row);
      } catch (error) {
        logger.warn("[meeting] 更新会议失败", {
          meetingId,
          error: error instanceof Error ? error.message : String(error),
        });
        return null;
      }
    },

    setStatus(meetingId, status, patch = {}) {
      db.prepare(
        `UPDATE meetings
         SET status = ?, ended_at = COALESCE(?, ended_at), duration_ms = COALESCE(?, duration_ms), updated_at = ?
         WHERE id = ?`,
      ).run(
        status,
        patch.endedAtMs ?? null,
        patch.durationMs ?? null,
        Date.now(),
        meetingId,
      );
    },

    appendSegment(segment) {
      db.prepare(
        `INSERT OR REPLACE INTO meeting_segments
           (id, meeting_id, source, start_ms, end_ms, text, speaker, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        segment.id,
        segment.meetingId,
        segment.source,
        segment.startMs,
        segment.endMs,
        segment.text,
        segment.speaker ?? null,
        segment.createdAtMs,
      );
      // 首次见到的说话人自动登记（不记撤销；ensureSpeaker 内部吞错，不影响片段落库）
      if (segment.speaker) speakerStore.ensureSpeaker(segment.meetingId, segment.speaker);
    },

    remove(meetingId) {
      db.prepare("DELETE FROM meeting_segments WHERE meeting_id = ?").run(meetingId);
      db.prepare("DELETE FROM meeting_speakers WHERE meeting_id = ?").run(meetingId);
      db.prepare("DELETE FROM meeting_speaker_ops WHERE meeting_id = ?").run(meetingId);
      db.prepare("DELETE FROM meeting_summaries WHERE meeting_id = ?").run(meetingId);
      db.prepare("DELETE FROM meeting_todos WHERE meeting_id = ?").run(meetingId);
      db.prepare("DELETE FROM meetings WHERE id = ?").run(meetingId);
    },

    saveSummary(summary) {
      db.prepare(
        `INSERT OR REPLACE INTO meeting_summaries
           (meeting_id, template, content, generated_at, model_label)
         VALUES (?, ?, ?, ?, ?)`,
      ).run(
        summary.meetingId,
        summary.template,
        summary.content,
        summary.generatedAtMs,
        summary.modelLabel ?? null,
      );
    },

    saveTodos(meetingId, todos) {
      db.prepare("DELETE FROM meeting_todos WHERE meeting_id = ?").run(meetingId);
      const insert = db.prepare(
        `INSERT INTO meeting_todos
           (id, meeting_id, text, owner, due, segment_id, done, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      for (const todo of todos) {
        insert.run(
          todo.id,
          meetingId,
          todo.text,
          todo.owner ?? null,
          todo.due ?? null,
          todo.segmentId ?? null,
          todo.done ? 1 : 0,
          todo.createdAtMs,
        );
      }
    },

    pruneEndedBefore(cutoffMs) {
      try {
        const rows = db
          .prepare("SELECT id FROM meetings WHERE status = 'ended' AND started_at < ?")
          .all(cutoffMs) as Array<{ id: string }>;
        for (const row of rows) {
          db.prepare("DELETE FROM meeting_segments WHERE meeting_id = ?").run(row.id);
          db.prepare("DELETE FROM meeting_speakers WHERE meeting_id = ?").run(row.id);
          db.prepare("DELETE FROM meeting_speaker_ops WHERE meeting_id = ?").run(row.id);
          db.prepare("DELETE FROM meeting_summaries WHERE meeting_id = ?").run(row.id);
          db.prepare("DELETE FROM meeting_todos WHERE meeting_id = ?").run(row.id);
          db.prepare("DELETE FROM meetings WHERE id = ?").run(row.id);
        }
        return rows.length;
      } catch (error) {
        logger.warn("[meeting] 历史清理失败", {
          error: error instanceof Error ? error.message : String(error),
        });
        return 0;
      }
    },

    endInterrupted() {
      try {
        const result = db
          .prepare(
            `UPDATE meetings
             SET status = 'ended', ended_at = COALESCE(ended_at, ?), updated_at = ?
             WHERE status != 'ended'`,
          )
          .run(Date.now(), Date.now()) as { changes?: number };
        return Number(result.changes ?? 0);
      } catch (error) {
        logger.warn("[meeting] 收敛遗留会议失败", {
          error: error instanceof Error ? error.message : String(error),
        });
        return 0;
      }
    },

    close() {
      try {
        db.close();
      } catch {
        // 关闭失败不影响退出流程。
      }
    },
  };
}
