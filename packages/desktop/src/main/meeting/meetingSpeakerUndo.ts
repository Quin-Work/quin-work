import type { DatabaseSync } from "node:sqlite";
import { logger } from "../logger.js";
import { parseJsonObject, type SegmentRow } from "./meetingStoreModel.js";

/**
 * 说话人 / 逐字稿编辑的逆操作栈（`meeting_speaker_ops` 表）。
 *
 * 每次用户操作写入一条**逆操作** JSON；撤销时取该会议最新一条删除并回放。
 * 每场会议最多保留 100 条，超出淘汰最旧的；自动登记与自动折叠不写这里。
 */

export type SpeakerUndoOp =
  | { kind: "rename"; speakerId: string; previousName: string | null }
  | {
      kind: "merge";
      fromSpeakerId: string;
      intoSpeakerId: string;
      previousTargetName: string | null;
      previousFromVoiceId: string | null;
      previousFromSuggestionJson: string | null;
      movedName?: string;
    }
  | { kind: "assign"; segmentId: string; previousSpeaker: string | null }
  | { kind: "guess"; speakerId: string; previousGuessJson: string | null }
  | {
      kind: "voice";
      speakerId: string;
      previousVoiceId: string | null;
      previousSuggestionJson: string | null;
    }
  | { kind: "editText"; segmentId: string; previousText: string }
  | { kind: "removeSegment"; row: SegmentRow };

export interface SpeakerUndoStack {
  /** 记录一条逆操作（超出 100 条时淘汰最旧）。 */
  push(meetingId: string, op: SpeakerUndoOp): void;
  /** 回放该会议最近一条逆操作；无记录或数据损坏返回 false。 */
  undoLast(meetingId: string): boolean;
}

export function createSpeakerUndoStack(db: DatabaseSync): SpeakerUndoStack {
  const insertOp = db.prepare(
    "INSERT INTO meeting_speaker_ops (meeting_id, op_json, created_at) VALUES (?, ?, ?)",
  );
  const pruneOps = db.prepare(
    `DELETE FROM meeting_speaker_ops
     WHERE meeting_id = ? AND id <= (
       SELECT id FROM meeting_speaker_ops WHERE meeting_id = ? ORDER BY id DESC LIMIT 1 OFFSET 100
     )`,
  );
  const selectLatestOp = db.prepare(
    "SELECT id, op_json FROM meeting_speaker_ops WHERE meeting_id = ? ORDER BY id DESC LIMIT 1",
  );
  const deleteOp = db.prepare("DELETE FROM meeting_speaker_ops WHERE id = ?");
  const insertSegment = db.prepare(
    `INSERT OR REPLACE INTO meeting_segments
       (id, meeting_id, source, start_ms, end_ms, text, speaker, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  const setSpeakerName = (meetingId: string, speakerId: string, name: string | null): void => {
    db.prepare("UPDATE meeting_speakers SET name = ? WHERE meeting_id = ? AND speaker_id = ?").run(
      name,
      meetingId,
      speakerId,
    );
  };

  const applyUndo = (meetingId: string, op: SpeakerUndoOp): boolean => {
    switch (op.kind) {
      case "rename":
        setSpeakerName(meetingId, op.speakerId, op.previousName);
        return true;
      case "merge":
        db.prepare(
          `UPDATE meeting_speakers
             SET merged_into = NULL, voice_id = ?, voice_suggestion_json = ?
           WHERE meeting_id = ? AND speaker_id = ?`,
        ).run(
          op.previousFromVoiceId ?? null,
          op.previousFromSuggestionJson ?? null,
          meetingId,
          op.fromSpeakerId,
        );
        setSpeakerName(meetingId, op.intoSpeakerId, op.previousTargetName ?? null);
        if (op.movedName) setSpeakerName(meetingId, op.fromSpeakerId, op.movedName);
        return true;
      case "assign":
        db.prepare("UPDATE meeting_segments SET speaker = ? WHERE id = ? AND meeting_id = ?").run(
          op.previousSpeaker,
          op.segmentId,
          meetingId,
        );
        return true;
      case "guess":
        db.prepare(
          "UPDATE meeting_speakers SET guess_json = ? WHERE meeting_id = ? AND speaker_id = ?",
        ).run(op.previousGuessJson, meetingId, op.speakerId);
        return true;
      case "voice":
        db.prepare(
          `UPDATE meeting_speakers
             SET voice_id = ?, voice_suggestion_json = ?
           WHERE meeting_id = ? AND speaker_id = ?`,
        ).run(op.previousVoiceId, op.previousSuggestionJson, meetingId, op.speakerId);
        return true;
      case "editText":
        db.prepare("UPDATE meeting_segments SET text = ? WHERE id = ? AND meeting_id = ?").run(
          op.previousText,
          op.segmentId,
          meetingId,
        );
        return true;
      case "removeSegment":
        insertSegment.run(
          op.row.id,
          op.row.meeting_id,
          op.row.source,
          op.row.start_ms,
          op.row.end_ms,
          op.row.text,
          op.row.speaker,
          op.row.created_at,
        );
        return true;
      default:
        return false;
    }
  };

  return {
    push(meetingId, op) {
      insertOp.run(meetingId, JSON.stringify(op), Date.now());
      pruneOps.run(meetingId, meetingId);
    },
    undoLast(meetingId) {
      try {
        const latest = selectLatestOp.get(meetingId) as unknown as
          | { id: number; op_json: string }
          | undefined;
        if (!latest) return false;
        deleteOp.run(latest.id);
        const op = parseJsonObject<SpeakerUndoOp>(latest.op_json);
        if (!op || typeof op.kind !== "string") return false;
        return applyUndo(meetingId, op);
      } catch (error) {
        logger.warn("[meeting] 说话人撤销失败", {
          meetingId,
          error: error instanceof Error ? error.message : String(error),
        });
        return false;
      }
    },
  };
}
