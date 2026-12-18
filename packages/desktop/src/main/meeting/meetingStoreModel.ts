import type {
  MeetingRecord,
  MeetingSegment,
  MeetingStatus,
  MeetingSummary,
  MeetingSummaryTemplate,
  MeetingTodo,
} from "@quin/shared";

/** 会议库的行类型与映射（与 meetingStore 拆分，保持每个文件在行数门禁以内）。 */
export interface MeetingRow {
  id: string;
  title: string;
  status: string;
  started_at: number;
  ended_at: number | null;
  duration_ms: number;
  source_app: string | null;
  language: string | null;
  group_id: string | null;
  archived: number;
  created_at: number;
  updated_at: number;
}

export interface SegmentRow {
  id: string;
  meeting_id: string;
  source: string;
  start_ms: number;
  end_ms: number;
  text: string;
  speaker: string | null;
  created_at: number;
}

export interface SummaryRow {
  meeting_id: string;
  template: string;
  content: string;
  generated_at: number;
  model_label: string | null;
}

export interface TodoRow {
  id: string;
  meeting_id: string;
  text: string;
  owner: string | null;
  due: string | null;
  segment_id: string | null;
  done: number;
  created_at: number;
}

export function toRecord(row: MeetingRow): MeetingRecord {
  return {
    id: row.id,
    title: row.title,
    status: (["recording", "paused", "ended"] as const).includes(row.status as MeetingStatus)
      ? (row.status as MeetingStatus)
      : "ended",
    startedAtMs: row.started_at,
    ...(row.ended_at === null ? {} : { endedAtMs: row.ended_at }),
    durationMs: row.duration_ms,
    ...(row.source_app ? { sourceApp: row.source_app } : {}),
    ...(row.language ? { language: row.language } : {}),
    ...(row.group_id ? { groupId: row.group_id } : {}),
    ...(row.archived === 1 ? { archived: true } : {}),
    createdAtMs: row.created_at,
    updatedAtMs: row.updated_at,
  };
}

export function toSegment(row: SegmentRow): MeetingSegment {
  return {
    id: row.id,
    meetingId: row.meeting_id,
    source: row.source === "remote" ? "remote" : "local",
    startMs: row.start_ms,
    endMs: row.end_ms,
    text: row.text,
    ...(row.speaker ? { speaker: row.speaker } : {}),
    createdAtMs: row.created_at,
  };
}

export function toSummary(row: SummaryRow): MeetingSummary {
  return {
    meetingId: row.meeting_id,
    template: row.template as MeetingSummaryTemplate,
    content: row.content,
    generatedAtMs: row.generated_at,
    ...(row.model_label ? { modelLabel: row.model_label } : {}),
  };
}

export function toTodo(row: TodoRow): MeetingTodo {
  return {
    id: row.id,
    meetingId: row.meeting_id,
    text: row.text,
    ...(row.owner ? { owner: row.owner } : {}),
    ...(row.due ? { due: row.due } : {}),
    ...(row.segment_id ? { segmentId: row.segment_id } : {}),
    done: row.done === 1,
    createdAtMs: row.created_at,
  };
}
