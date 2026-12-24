/**
 * 会议助手的数据契约（P1–P3 共用）。
 *
 * 存储与采集都在桌面 main 进程（`packages/desktop/src/main/meeting/`）：
 * 这里只放跨进程可序列化的形状，renderer 不直接碰 SQLite。
 *
 * 两条纪律：
 * - 音频默认**不落盘**，只存转写文本与时间戳（隐私说明见设置页）；
 * - 每个片段都带 `source`（麦克风 = local，系统回放 = remote）与相对时间，
 *   字幕合并与纪要回溯都依赖它们。
 */

/** 声音来源：本机麦克风（local）与系统回放（remote）。 */
export type MeetingAudioSource = "local" | "remote";

/** 会议生命周期。`paused` 暂停采集但保留会话与已得片段。 */
export type MeetingStatus = "recording" | "paused" | "ended";

/**
 * 纪要模板（P3）：与 huiyi 的模板列表对齐（15 项，默认「通用会议」）。
 * `free` 为旧版「自由记录」的遗留 id，仅保留解析兼容，不再出现在选项中。
 */
export const MEETING_SUMMARY_TEMPLATES = [
  "general",
  "decision",
  "brainstorm",
  "weekly",
  "standup",
  "kickoff",
  "requirements-review",
  "tech-review",
  "retrospective",
  "customer-visit",
  "business-review",
  "one-on-one",
  "interview",
  "training",
  "podcast",
] as const;

/** 可持久化/校验的合法模板 id（含旧版遗留 `free`）。 */
export const MEETING_SUMMARY_TEMPLATE_IDS = [...MEETING_SUMMARY_TEMPLATES, "free"] as const;

export type MeetingSummaryTemplate = (typeof MEETING_SUMMARY_TEMPLATE_IDS)[number];

export interface MeetingRecord {
  id: string;
  title: string;
  status: MeetingStatus;
  /** 会议开始时刻（epoch ms）。 */
  startedAtMs: number;
  endedAtMs?: number;
  /** 累计录制时长（暂停不计）。 */
  durationMs: number;
  /** 触发提示的会议应用（P2 检测，如 `腾讯会议`）；手动开始为空。 */
  sourceApp?: string;
  /** 识别语言提示；缺省自动。 */
  language?: string;
  /** 本场匿名：忽略姓名，只显示「发言人 N」。 */
  speakerAnonymous?: boolean;
  /** 自定义分组 id（`MeetingGroup.id`）；缺省 = 未分组。 */
  groupId?: string;
  /** 已归档：默认列表的「未归档」标签不显示。 */
  archived?: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

/** 会议分组（左侧分组列表；删除分组会把会议退回未分组）。 */
export interface MeetingGroup {
  id: string;
  name: string;
  createdAtMs: number;
}

export interface MeetingSegment {
  id: string;
  meetingId: string;
  source: MeetingAudioSource;
  /** 相对会议开始的毫秒数（暂停期间不推进）。 */
  startMs: number;
  endMs: number;
  text: string;
  /** 说话人键（远端 `remote-N`，本机不写）：展示名用 meeting-speakers.ts 解析。 */
  speaker?: string;
  createdAtMs: number;
}

export interface MeetingSummary {
  meetingId: string;
  template: MeetingSummaryTemplate;
  /** Markdown 正文。 */
  content: string;
  generatedAtMs: number;
  /** 生成时使用的模型标识（展示用，例如 `anthropic-messages/xxx`）。 */
  modelLabel?: string;
}

export interface MeetingTodo {
  id: string;
  meetingId: string;
  text: string;
  owner?: string;
  due?: string;
  /** 回到原文的锚点（片段 id）。 */
  segmentId?: string;
  done: boolean;
  createdAtMs: number;
}

/** 列表项：会议 + 片段数（列表页不加载全部正文）。 */
export interface MeetingListEntry {
  meeting: MeetingRecord;
  segmentCount: number;
  hasSummary: boolean;
}

/** 详情：会议 + 片段 + 纪要 + 待办。 */
export interface MeetingDetail {
  meeting: MeetingRecord;
  segments: MeetingSegment[];
  summary?: MeetingSummary;
  todos: MeetingTodo[];
  /** 说话人注册表（旧数据可为空）。 */
  speakers?: MeetingSpeaker[];
}

/** 采集状态（renderer 工具条与 main 会话共享）。 */
export interface MeetingCaptureStatus {
  meetingId: string;
  status: MeetingStatus;
  /** 引擎是否就绪；未就绪时采集可开始但不会产出字幕。 */
  engineReady: boolean;
  /** 系统回放是否真的采到了音频（平台/权限降级时如实显示）。 */
  remoteAudioActive: boolean;
  localAudioActive: boolean;
  /** 累计时长（毫秒，随事件刷新）。 */
  durationMs: number;
}

/** main → renderer 的实时事件。 */
export type MeetingCaptureEvent =
  | { kind: "status"; status: MeetingCaptureStatus }
  | { kind: "segment"; segment: MeetingSegment }
  | { kind: "error"; message: string }
  /** 检测到会议应用静音一段时间，将在 deadlineMs 时自动结束（可取消）。 */
  | { kind: "autoEnd"; deadlineMs: number }
  | { kind: "autoEndCancelled" };

/** 分页/搜索入参（列表页）。 */
export interface MeetingListQuery {
  query?: string;
  limit?: number;
}

/** 说话人显示模式（对齐 huiyi）：姓名 / 姓名（发言人 N）/ 仅编号。 */
export type MeetingSpeakerDisplayMode = "name" | "name-number" | "number";
export const MEETING_SPEAKER_DISPLAY_MODES: readonly MeetingSpeakerDisplayMode[] = [
  "name",
  "name-number",
  "number",
];

/** LLM 猜名建议（带证据；可被用户否决；用户手填 name 优先）。 */
export interface MeetingSpeakerGuess {
  name: string;
  /** 证据原文（截断 120 字）。 */
  evidence: string;
  segmentId?: string;
  guessedAtMs: number;
  rejectedAtMs?: number;
}

/** 声纹库「建议匹配」（第二档阈值）：UI 提示「像声纹库里的 XX」，需用户点「是 TA」才采用。 */
export interface MeetingSpeakerVoiceSuggestion {
  voiceId: string;
  name: string;
  similarity: number;
}

/** 一场会议内的说话人（stable key = speakerId，展示编号 number 永不改变）。 */
export interface MeetingSpeaker {
  meetingId: string;
  speakerId: string;
  source: MeetingAudioSource;
  number: number;
  /** 用户手动命名（最高优先级）。 */
  name?: string;
  /** 合并进的目标 speakerId（解析时跟随到根）。 */
  mergedInto?: string;
  guess?: MeetingSpeakerGuess;
  /** 声纹库条目 id（「记住这个声音」/ 自动匹配后填写）。 */
  voiceId?: string;
  voiceSuggestion?: MeetingSpeakerVoiceSuggestion;
  createdAtMs: number;
}

/** 跨会议声纹库条目（只存归一化向量，绝不存音频）。 */
export interface MeetingVoiceProfile {
  id: string;
  name: string;
  embedding: number[];
  samples: number;
  updatedAtMs: number;
}
