import type { DatabaseSync } from "node:sqlite";
import type {
  MeetingSegment,
  MeetingSpeaker,
  MeetingSpeakerGuess,
  MeetingSpeakerVoiceSuggestion,
} from "@quin/shared";
import { speakerNumberFromId } from "@quin/shared";
import { logger } from "../logger.js";
import { createSpeakerUndoStack, type SpeakerUndoOp } from "./meetingSpeakerUndo.js";
import {
  parseJsonObject,
  toSegment,
  toSpeaker,
  type SegmentRow,
  type SpeakerRow,
} from "./meetingStoreModel.js";

/**
 * 会议说话人注册表、逐字稿编辑与逆操作撤销。
 *
 * 从 meetingStore 拆出以保持单文件行数门禁。纪律：
 * - 只有用户操作才往 `meeting_speaker_ops` 写**逆操作** JSON，供 `undoLastSpeakerOp` 回放；
 * - 自动登记（appendSegment 首次见到 speaker）与自动折叠（散簇合并，`recordUndo: false`）不入撤销栈；
 * - 每场会议最多保留 100 条逆操作，超出淘汰最旧的。
 */

/** 说话人 / 逐字稿相关能力（`MeetingStore` 继承本接口）。 */
export interface MeetingSpeakerStore {
  listSpeakers(meetingId: string): MeetingSpeaker[];
  /** 确保说话人已登记并返回；已存在直接返回原记录（不记撤销）。 */
  ensureSpeaker(meetingId: string, speakerId: string, number?: number): MeetingSpeaker;
  /** 改名；空串（含纯空白）= 清除手填名。可撤销。 */
  renameSpeaker(meetingId: string, speakerId: string, name: string): MeetingSpeaker | null;
  /** 合并说话人；有环/不存在返回 false。默认记撤销；`recordUndo: false` 供自动折叠。 */
  mergeSpeakers(
    meetingId: string,
    fromSpeakerId: string,
    intoSpeakerId: string,
    options?: { recordUndo?: boolean },
  ): boolean;
  /** 改派片段说话人（`null` = 清空回「远端」；目标解析到根）。可撤销。 */
  assignSegmentSpeaker(meetingId: string, segmentId: string, speakerId: string | null): boolean;
  saveSpeakerGuess(meetingId: string, speakerId: string, guess: MeetingSpeakerGuess | null): boolean;
  /** 否决猜名（写入 `rejectedAtMs`）；无猜名返回 false。可撤销。 */
  rejectSpeakerGuess(meetingId: string, speakerId: string): boolean;
  setSpeakerVoice(
    meetingId: string,
    speakerId: string,
    voiceId: string | null,
    suggestion: MeetingSpeakerVoiceSuggestion | null,
  ): boolean;
  /** 写/清声纹质心（落在根说话人上，与 getSpeakerCentroid 对称）；不记撤销。 */
  setSpeakerCentroid(meetingId: string, speakerId: string, embedding: readonly number[] | null): boolean;
  /** 读声纹质心（沿 mergedInto 解析到根）；解析不出/JSON 损坏返回 null。 */
  getSpeakerCentroid(meetingId: string, speakerId: string): number[] | null;
  updateSegment(meetingId: string, segmentId: string, patch: { text?: string }): MeetingSegment | null;
  /** 删除片段（可撤销：恢复完整片段）。 */
  removeSegment(meetingId: string, segmentId: string): boolean;
  /** 撤销该会议最近一条用户操作；无记录返回 false。 */
  undoLastSpeakerOp(meetingId: string): boolean;
}

/** 撤销栈里的逆操作由 meetingSpeakerUndo 负责写入与回放。 */
function warn(message: string, context: Record<string, unknown>, error: unknown): void {
  logger.warn(message, {
    ...context,
    error: error instanceof Error ? error.message : String(error),
  });
}

/** 库打不开时的降级实现：全部返回空值/false，不抛错。 */
export function createEmptyMeetingSpeakerStore(): MeetingSpeakerStore {
  return {
    listSpeakers: () => [],
    ensureSpeaker: (meetingId, speakerId, number) => ({
      meetingId,
      speakerId,
      source: "remote",
      number: number ?? speakerNumberFromId(speakerId) ?? 1,
      createdAtMs: Date.now(),
    }),
    renameSpeaker: () => null,
    mergeSpeakers: () => false,
    assignSegmentSpeaker: () => false,
    saveSpeakerGuess: () => false,
    rejectSpeakerGuess: () => false,
    setSpeakerVoice: () => false,
    setSpeakerCentroid: () => false,
    getSpeakerCentroid: () => null,
    updateSegment: () => null,
    removeSegment: () => false,
    undoLastSpeakerOp: () => false,
  };
}

export function createMeetingSpeakerStore(db: DatabaseSync): MeetingSpeakerStore {
  const selectAll = db.prepare(
    "SELECT * FROM meeting_speakers WHERE meeting_id = ? ORDER BY number ASC, created_at ASC",
  );
  const selectOne = db.prepare("SELECT * FROM meeting_speakers WHERE meeting_id = ? AND speaker_id = ?");
  const insertSpeaker = db.prepare(
    `INSERT OR IGNORE INTO meeting_speakers
       (meeting_id, speaker_id, source, number, centroid_json, created_at)
     VALUES (?, ?, 'remote', ?, ?, ?)`,
  );
  const selectNextNumber = db.prepare(
    "SELECT COALESCE(MAX(number), 0) + 1 AS next FROM meeting_speakers WHERE meeting_id = ?",
  );
  const selectSegment = db.prepare("SELECT * FROM meeting_segments WHERE id = ? AND meeting_id = ?");

  const findSpeaker = (meetingId: string, speakerId: string): SpeakerRow | undefined =>
    selectOne.get(meetingId, speakerId) as unknown as SpeakerRow | undefined;

  /** 跟随 merged_into 找到根说话人 id（防环）。 */
  const resolveRootId = (meetingId: string, speakerId: string): string => {
    let current = speakerId;
    const seen = new Set<string>([current]);
    for (;;) {
      const next = findSpeaker(meetingId, current)?.merged_into;
      if (!next || seen.has(next)) return current;
      seen.add(next);
      current = next;
    }
  };

  const undoStack = createSpeakerUndoStack(db);
  const pushOp = (meetingId: string, op: SpeakerUndoOp): void => undoStack.push(meetingId, op);
  const setSpeakerName = (meetingId: string, speakerId: string, name: string | null): void => {
    db.prepare("UPDATE meeting_speakers SET name = ? WHERE meeting_id = ? AND speaker_id = ?").run(
      name,
      meetingId,
      speakerId,
    );
  };

  return {
    listSpeakers(meetingId) {
      try {
        const rows = selectAll.all(meetingId) as unknown as SpeakerRow[];
        return rows.map(toSpeaker);
      } catch (error) {
        warn("[meeting] 说话人列表读取失败", { meetingId }, error);
        return [];
      }
    },

    ensureSpeaker(meetingId, speakerId, number) {
      try {
        const existing = findSpeaker(meetingId, speakerId);
        if (existing) return toSpeaker(existing);
        const parsed = number ?? speakerNumberFromId(speakerId);
        const next =
          parsed ??
          Number((selectNextNumber.get(meetingId) as { next?: number } | undefined)?.next ?? 1);
        const createdAtMs = Date.now();
        insertSpeaker.run(meetingId, speakerId, next, null, createdAtMs);
        const row = findSpeaker(meetingId, speakerId);
        if (row) return toSpeaker(row);
        return { meetingId, speakerId, source: "remote", number: next, createdAtMs };
      } catch (error) {
        warn("[meeting] 说话人登记失败", { meetingId, speakerId }, error);
        return {
          meetingId,
          speakerId,
          source: "remote",
          number: number ?? speakerNumberFromId(speakerId) ?? 1,
          createdAtMs: Date.now(),
        };
      }
    },

    renameSpeaker(meetingId, speakerId, name) {
      try {
        const row = findSpeaker(meetingId, speakerId);
        if (!row) return null;
        const trimmed = name.trim();
        const nextName = trimmed.length > 0 ? trimmed : null;
        pushOp(meetingId, { kind: "rename", speakerId, previousName: row.name });
        setSpeakerName(meetingId, speakerId, nextName);
        return toSpeaker({ ...row, name: nextName });
      } catch (error) {
        warn("[meeting] 说话人改名失败", { meetingId, speakerId }, error);
        return null;
      }
    },

    mergeSpeakers(meetingId, fromSpeakerId, intoSpeakerId, options = {}) {
      try {
        if (fromSpeakerId === intoSpeakerId) return false;
        const from = findSpeaker(meetingId, fromSpeakerId);
        if (!from) return false;
        // 目标解析到根；目标链回到来源即构成环
        const targetId = resolveRootId(meetingId, intoSpeakerId);
        const target = findSpeaker(meetingId, targetId);
        if (!target || targetId === fromSpeakerId) return false;
        // 两条分支共同动作：标记 merged_into 并清空来源声纹关联
        const markMerged = (): void => {
          db.prepare(
            `UPDATE meeting_speakers
               SET merged_into = ?, voice_id = NULL, voice_suggestion_json = NULL
             WHERE meeting_id = ? AND speaker_id = ?`,
          ).run(targetId, meetingId, fromSpeakerId);
        };

        if (options.recordUndo === false) {
          // 自动折叠：清空来源声纹并设 mergedInto，不迁移名字/猜名，也不入撤销栈
          markMerged();
          return true;
        }

        const fromName = from.name?.trim();
        const targetName = target.name?.trim();
        const movedName = fromName && !targetName ? fromName : undefined;
        pushOp(meetingId, {
          kind: "merge",
          fromSpeakerId,
          intoSpeakerId: targetId,
          previousTargetName: target.name,
          previousFromVoiceId: from.voice_id,
          previousFromSuggestionJson: from.voice_suggestion_json,
          ...(movedName ? { movedName } : {}),
        });
        // 用户合并：清空来源的声纹关联；名字仅在目标无名时迁移
        markMerged();
        if (movedName) {
          setSpeakerName(meetingId, fromSpeakerId, null);
          setSpeakerName(meetingId, targetId, movedName);
        }
        return true;
      } catch (error) {
        warn("[meeting] 合并说话人失败", { meetingId, fromSpeakerId, intoSpeakerId }, error);
        return false;
      }
    },

    assignSegmentSpeaker(meetingId, segmentId, speakerId) {
      try {
        const segment = selectSegment.get(segmentId, meetingId) as unknown as SegmentRow | undefined;
        if (!segment) return false;
        const trimmed = speakerId?.trim() ?? "";
        const nextSpeaker = trimmed.length > 0 ? resolveRootId(meetingId, trimmed) : null;
        pushOp(meetingId, { kind: "assign", segmentId, previousSpeaker: segment.speaker });
        db.prepare("UPDATE meeting_segments SET speaker = ? WHERE id = ? AND meeting_id = ?").run(
          nextSpeaker,
          segmentId,
          meetingId,
        );
        return true;
      } catch (error) {
        warn("[meeting] 改派片段说话人失败", { meetingId, segmentId }, error);
        return false;
      }
    },

    saveSpeakerGuess(meetingId, speakerId, guess) {
      try {
        const row = findSpeaker(meetingId, speakerId);
        if (!row) return false;
        pushOp(meetingId, { kind: "guess", speakerId, previousGuessJson: row.guess_json });
        db.prepare(
          "UPDATE meeting_speakers SET guess_json = ? WHERE meeting_id = ? AND speaker_id = ?",
        ).run(guess === null ? null : JSON.stringify(guess), meetingId, speakerId);
        return true;
      } catch (error) {
        warn("[meeting] 保存猜名失败", { meetingId, speakerId }, error);
        return false;
      }
    },

    rejectSpeakerGuess(meetingId, speakerId) {
      try {
        const row = findSpeaker(meetingId, speakerId);
        const guess = parseJsonObject<MeetingSpeakerGuess>(row?.guess_json);
        if (!row || !guess) return false;
        pushOp(meetingId, { kind: "guess", speakerId, previousGuessJson: row.guess_json });
        const rejected: MeetingSpeakerGuess = { ...guess, rejectedAtMs: Date.now() };
        db.prepare(
          "UPDATE meeting_speakers SET guess_json = ? WHERE meeting_id = ? AND speaker_id = ?",
        ).run(JSON.stringify(rejected), meetingId, speakerId);
        return true;
      } catch (error) {
        warn("[meeting] 否决猜名失败", { meetingId, speakerId }, error);
        return false;
      }
    },

    setSpeakerVoice(meetingId, speakerId, voiceId, suggestion) {
      try {
        const row = findSpeaker(meetingId, speakerId);
        if (!row) return false;
        pushOp(meetingId, {
          kind: "voice",
          speakerId,
          previousVoiceId: row.voice_id,
          previousSuggestionJson: row.voice_suggestion_json,
        });
        db.prepare(
          `UPDATE meeting_speakers
             SET voice_id = ?, voice_suggestion_json = ?
           WHERE meeting_id = ? AND speaker_id = ?`,
        ).run(
          voiceId,
          suggestion === null ? null : JSON.stringify(suggestion),
          meetingId,
          speakerId,
        );
        return true;
      } catch (error) {
        warn("[meeting] 设置说话人声纹失败", { meetingId, speakerId }, error);
        return false;
      }
    },

    setSpeakerCentroid(meetingId, speakerId, embedding) {
      try {
        // 写根说话人，保证与 getSpeakerCentroid 的根解析对称
        const rootId = resolveRootId(meetingId, speakerId);
        if (!findSpeaker(meetingId, rootId)) return false;
        db.prepare(
          "UPDATE meeting_speakers SET centroid_json = ? WHERE meeting_id = ? AND speaker_id = ?",
        ).run(embedding === null ? null : JSON.stringify(embedding), meetingId, rootId);
        return true;
      } catch (error) {
        warn("[meeting] 写入说话人质心失败", { meetingId, speakerId }, error);
        return false;
      }
    },

    getSpeakerCentroid(meetingId, speakerId) {
      try {
        const rootId = resolveRootId(meetingId, speakerId);
        const raw = findSpeaker(meetingId, rootId)?.centroid_json ?? null;
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.length === 0) return null;
        if (!parsed.every((value) => typeof value === "number" && Number.isFinite(value))) return null;
        return parsed as number[];
      } catch {
        return null;
      }
    },

    updateSegment(meetingId, segmentId, patch) {
      try {
        const row = selectSegment.get(segmentId, meetingId) as unknown as SegmentRow | undefined;
        if (!row) return null;
        if (patch.text === undefined) return toSegment(row);
        pushOp(meetingId, { kind: "editText", segmentId, previousText: row.text });
        db.prepare("UPDATE meeting_segments SET text = ? WHERE id = ? AND meeting_id = ?").run(
          patch.text,
          segmentId,
          meetingId,
        );
        return toSegment({ ...row, text: patch.text });
      } catch (error) {
        warn("[meeting] 编辑片段失败", { meetingId, segmentId }, error);
        return null;
      }
    },

    removeSegment(meetingId, segmentId) {
      try {
        const row = selectSegment.get(segmentId, meetingId) as unknown as SegmentRow | undefined;
        if (!row) return false;
        pushOp(meetingId, { kind: "removeSegment", row });
        db.prepare("DELETE FROM meeting_segments WHERE id = ? AND meeting_id = ?").run(
          segmentId,
          meetingId,
        );
        return true;
      } catch (error) {
        warn("[meeting] 删除片段失败", { meetingId, segmentId }, error);
        return false;
      }
    },

    undoLastSpeakerOp(meetingId) {
      return undoStack.undoLast(meetingId);
    },
  };
}
