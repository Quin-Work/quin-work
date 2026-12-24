import type { MeetingRecord, MeetingSegment, MeetingSummary, MeetingSummaryTemplate } from "./meeting.js";
import {
  formatMeetingSegmentSpeaker,
  type MeetingSpeakerLabelOptions,
} from "./meeting-speakers.js";

/**
 * 会议纪要/待办的提示词与输出解析（P3）。
 *
 * 为什么要固定输出格式：纪要由用户当前所选主模型生成，不同模型的排版习惯差异很大。
 * 这里要求「`## 待办` + `- [ ] …（负责人：X；截止：Y）[mm:ss]`」的一行一条结构，
 * 解析器只认这一种形状；解析不出的行留在正文里，不会丢内容。
 */

export interface ParsedMeetingTodo {
  text: string;
  owner?: string;
  due?: string;
  /** 回原文的时间锚点（毫秒，相对会议开始）。 */
  startMs?: number;
}

export interface ParsedMeetingSummary {
  /** 原始输出（Markdown）；UI 直接按纯文本渲染。 */
  content: string;
  todos: ParsedMeetingTodo[];
}

const TEMPLATE_LABELS: Record<MeetingSummaryTemplate, string> = {
  general: "通用会议",
  decision: "决策会",
  brainstorm: "头脑风暴",
  weekly: "项目周会",
  standup: "每日站会",
  kickoff: "项目启动会",
  "requirements-review": "需求评审",
  "tech-review": "技术方案评审",
  retrospective: "复盘会",
  "customer-visit": "客户拜访 / 销售沟通",
  "business-review": "经营分析会",
  "one-on-one": "一对一沟通",
  interview: "面试记录",
  training: "培训 / 课程笔记",
  podcast: "访谈 / 播客",
  free: "自由记录",
};

/** 秒 → `mm:ss`（与界面时间轴一致）。 */
function formatOffset(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1_000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number): string => String(value).padStart(2, "0");
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** 转写正文：每行 `[mm:ss][标签] 文本`；标签由说话人选项解析（无选项时退化为 本机/远端）。 */
export function buildMeetingTranscript(
  segments: readonly MeetingSegment[],
  options?: MeetingSpeakerLabelOptions,
): string {
  return segments
    .map(
      (segment) =>
        `[${formatOffset(segment.startMs)}][${formatMeetingSegmentSpeaker(segment, options)}] ${segment.text}`,
    )
    .join("\n");
}

/** 纪要模板名与输出格式要求（全量/增量提示词共用，解析器只认这一种形状）。 */
function buildSummaryFormatLines(template: MeetingSummaryTemplate): string[] {
  return [
    `纪要模板：${TEMPLATE_LABELS[template]}。`,
    "",
    "输出格式（严格遵守，使用 Markdown）：",
    "## 会议信息",
    "- 标题、时间、时长",
    "## 议题时间线",
    "- [mm:ss] 议题与要点",
    "## 关键结论",
    "- 结论（尽量带 [mm:ss] 来源时间）",
    "## 待办",
    "- [ ] 待办内容（负责人：X；截止：Y）[mm:ss]",
  ];
}

/** 纪要内容纪律（全量/增量提示词共用）。 */
function buildSummaryRuleLines(): string[] {
  return [
    "要求：",
    "- 只使用转写里出现的信息，不要编造；不确定的负责人/截止写「未指定」。",
    "- 待办一行一条，以 `- [ ]` 开头，并在行尾用 [mm:ss] 标注出处时间。",
    "- 时间使用转写行首的 [mm:ss]，不要自创时间。",
    "- 只输出纪要正文，不要输出任何解释或前后缀。",
  ];
}

export function buildMeetingSummaryPrompt(input: {
  meeting: MeetingRecord;
  segments: readonly MeetingSegment[];
  template: MeetingSummaryTemplate;
  speakerOptions?: MeetingSpeakerLabelOptions;
}): string {
  const transcript = buildMeetingTranscript(input.segments, input.speakerOptions);
  return [
    "你是一名专业的会议记录助手。请根据下面的会议转写生成会议纪要。",
    "",
    ...buildSummaryFormatLines(input.template),
    "",
    ...buildSummaryRuleLines(),
    "",
    "转写：",
    transcript,
  ].join("\n");
}

/**
 * 增量纪要提示词（录制中定时刷新）：已有纪要 + 自上次生成以来的新增转写，
 * 要求输出「更新后的完整纪要」（与 `parseMeetingSummaryOutput` 兼容），而不是增量片段。
 * `meeting` 与全量 `buildMeetingSummaryPrompt` 保持同构签名（当前均未拼入 prompt）。
 */
export function buildMeetingIncrementalSummaryPrompt(input: {
  meeting: MeetingRecord;
  summary: Pick<MeetingSummary, "content">;
  newSegments: readonly MeetingSegment[];
  template: MeetingSummaryTemplate;
  speakerOptions?: MeetingSpeakerLabelOptions;
}): string {
  const transcript = buildMeetingTranscript(input.newSegments, input.speakerOptions);
  const previous = input.summary.content.trim();
  return [
    "你是一名专业的会议记录助手。会议仍在进行中，请根据「已有纪要」与「新增转写」更新会议纪要。",
    "",
    ...buildSummaryFormatLines(input.template),
    "",
    ...buildSummaryRuleLines(),
    "- 在已有纪要的基础上整合新增转写：补充新出现的议题、结论与待办，保留仍然有效的原有内容，不要丢失已有信息。",
    "- 输出更新后的完整纪要（不是增量片段），结构仍严格遵循上面的输出格式。",
    "",
    "已有纪要：",
    previous.length > 0 ? previous : "（暂无已有纪要，请根据新增转写生成完整纪要）",
    "",
    "新增转写：",
    transcript,
  ].join("\n");
}

function parseTimestampMs(raw: string): number | undefined {
  const parts = raw.split(":").map((part) => Number.parseInt(part, 10));
  if (parts.some((part) => !Number.isFinite(part))) return undefined;
  if (parts.length === 2) return (parts[0]! * 60 + parts[1]!) * 1_000;
  if (parts.length === 3) return ((parts[0]! * 60 + parts[1]!) * 60 + parts[2]!) * 1_000;
  return undefined;
}

/** 解析 `- [ ] …（负责人：X；截止：Y）[mm:ss]` 一行。 */
export function parseMeetingTodoLine(line: string): ParsedMeetingTodo | null {
  const match = /^\s*[-*]\s*\[[ xX]\]\s*(.+)$/u.exec(line);
  if (!match) return null;
  let body = match[1]!.trim();
  if (body.length === 0) return null;

  const metas: { owner?: string; due?: string; startMs?: number } = {};
  const timestampMatch = /\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*$/u.exec(body);
  if (timestampMatch) {
    metas.startMs = parseTimestampMs(timestampMatch[1]!);
    body = body.slice(0, timestampMatch.index).trim();
  }
  const metaMatch = /[（(]([^）)]*)[）)]\s*$/u.exec(body);
  if (metaMatch) {
    const inner = metaMatch[1]!;
    const ownerMatch = /负责人\s*[:：]\s*([^；;，,]+)/u.exec(inner);
    const dueMatch = /截止\s*[:：]\s*([^；;，,]+)/u.exec(inner);
    if (ownerMatch) metas.owner = ownerMatch[1]!.trim();
    if (dueMatch) metas.due = dueMatch[1]!.trim();
    // 只有确实认出了 meta 字段才从正文里去掉括号，否则保留原文。
    if (ownerMatch || dueMatch) body = body.slice(0, metaMatch.index).trim();
  }
  if (body.length === 0) return null;
  return {
    text: body,
    ...(metas.owner ? { owner: metas.owner } : {}),
    ...(metas.due ? { due: metas.due } : {}),
    ...(metas.startMs === undefined ? {} : { startMs: metas.startMs }),
  };
}

/** 从模型输出里拆出纪要正文与待办列表。 */
export function parseMeetingSummaryOutput(text: string): ParsedMeetingSummary {
  const content = text.trim();
  const todos: ParsedMeetingTodo[] = [];
  for (const line of content.split(/\r?\n/u)) {
    const todo = parseMeetingTodoLine(line);
    if (todo) todos.push(todo);
  }
  return { content, todos };
}
