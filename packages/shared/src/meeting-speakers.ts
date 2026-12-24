import type {
  MeetingSegment,
  MeetingSpeaker,
  MeetingSpeakerDisplayMode,
} from "./meeting.js";

/**
 * 远端说话人的展示名与猜名纯函数。
 *
 * 纪律：存储里只放稳定键（`remote-N`）与用户/LLM 给的姓名；显示名在读取时实时解析，
 * 所以改名/合并/改匿名后字幕、纪要、导出、追问立即跟随，不改历史文本。
 */

export const MEETING_SPEAKER_NUMBER_PREFIX = "发言人";
export const MEETING_SPEAKER_REMOTE_PREFIX = "远端";

/** 一句话够长到能认声音：≥3 个含字母的词，或 ≥4 个 CJK 字符（对齐 huiyi SpeakerLabels.Substantive）。 */
export function isSubstantiveSpeechText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0) return false;
  const words = trimmed.split(/\s+/u).filter((word) => /\p{L}/u.test(word));
  if (words.length >= 3) return true;
  const cjk = trimmed.match(/[぀-ヿ一-鿿가-힯]/gu);
  return (cjk?.length ?? 0) >= 4;
}

/** 说话人键里的编号（`remote-3` → 3）；解析不出返回 undefined。 */
export function speakerNumberFromId(speakerId: string): number | undefined {
  const match = /-(\d+)$/u.exec(speakerId);
  if (!match) return undefined;
  const value = Number.parseInt(match[1]!, 10);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

/** 跟随 mergedInto 找到根说话人 id（防环）。 */
export function resolveSpeakerRoot(
  speakers: readonly MeetingSpeaker[],
  speakerId: string,
): string {
  const byId = new Map(speakers.map((speaker) => [speaker.speakerId, speaker]));
  let current = speakerId;
  const seen = new Set<string>([current]);
  for (;;) {
    const next = byId.get(current)?.mergedInto;
    if (!next || seen.has(next)) return current;
    seen.add(next);
    current = next;
  }
}

/** 生效姓名：手填 name > 未被否决的 guess；匿名时永远 undefined。 */
function effectiveSpeakerName(
  speakers: readonly MeetingSpeaker[] | undefined,
  rootId: string,
  anonymous: boolean,
): string | undefined {
  if (anonymous) return undefined;
  const speaker = speakers?.find((entry) => entry.speakerId === rootId);
  const manual = speaker?.name?.trim();
  if (manual) return manual;
  const guess = speaker?.guess;
  if (guess && guess.rejectedAtMs === undefined) {
    const name = guess.name.trim();
    if (name) return name;
  }
  return undefined;
}

/** 远端说话人显示名：姓名 / 姓名（发言人 N）/ 发言人 N；未填名字或匿名按编号。 */
export function formatMeetingSpeakerName(
  speakers: readonly MeetingSpeaker[] | undefined,
  speakerId: string,
  displayMode: MeetingSpeakerDisplayMode = "name",
  anonymous = false,
): string {
  const list = speakers ?? [];
  const rootId = resolveSpeakerRoot(list, speakerId);
  const speaker = list.find((entry) => entry.speakerId === rootId);
  const number = speaker?.number ?? speakerNumberFromId(rootId) ?? 1;
  const numbered = `${MEETING_SPEAKER_NUMBER_PREFIX} ${number}`;
  if (displayMode === "number") return numbered;
  const name = effectiveSpeakerName(list, rootId, anonymous);
  if (!name) return numbered;
  return displayMode === "name-number" ? `${name}（${numbered}）` : name;
}

export interface MeetingSpeakerLabelOptions {
  speakers?: readonly MeetingSpeaker[];
  displayMode?: MeetingSpeakerDisplayMode;
  anonymous?: boolean;
}

/** 片段标签（中文口径，纪要/导出/追问共用）：本机 / 远端 / 远端 · 张三。 */
export function formatMeetingSegmentSpeaker(
  segment: Pick<MeetingSegment, "source" | "speaker">,
  options: MeetingSpeakerLabelOptions = {},
): string {
  if (segment.source === "local") return "本机";
  if (!segment.speaker) return MEETING_SPEAKER_REMOTE_PREFIX;
  const name = formatMeetingSpeakerName(
    options.speakers,
    segment.speaker,
    options.displayMode ?? "name",
    options.anonymous ?? false,
  );
  return `${MEETING_SPEAKER_REMOTE_PREFIX} · ${name}`;
}

export interface ParsedSpeakerNameGuess {
  speakerId: string;
  name: string;
  evidence: string;
  segmentId?: string;
}

function remoteSegmentsByTime(segments: readonly MeetingSegment[]): MeetingSegment[] {
  return [...segments]
    .filter((segment) => segment.source === "remote")
    .sort((left, right) => left.startMs - right.startMs);
}

function formatOffset(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1_000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** LLM 猜名提示词：只发文本；要求 speaker 编号 + 证据行号（L3 = 转写里第 3 行远端句）。 */
export function buildSpeakerNameGuessPrompt(input: {
  segments: readonly MeetingSegment[];
  speakers: readonly MeetingSpeaker[];
}): string {
  const remote = remoteSegmentsByTime(input.segments);
  const lines = remote.map((segment, index) => {
    const who = segment.speaker
      ? formatMeetingSpeakerName(input.speakers, segment.speaker, "name")
      : "远端未识别";
    return `L${index + 1} [${formatOffset(segment.startMs)}] ${who}: ${segment.text}`;
  });
  const roots = input.speakers.filter((speaker) => !speaker.mergedInto);
  const known = roots
    .map((speaker) => `- ${speaker.number}：${speaker.name?.trim() || "未命名"}`)
    .join("\n");
  return [
    "你是会议记录助手。请只根据下面的转写文本，推断每位远端说话人的真实姓名。",
    "依据只能是对话中明确的自我介绍、相互称呼、主持人点名等线索；没有线索就不要猜。",
    "只输出 JSON，不要输出解释或 Markdown 代码块：",
    '{"guesses":[{"speaker":1,"name":"张三","evidenceLine":12}]}',
    "speaker 为说话人编号（整数）；name 为 1-24 个字的姓名；evidenceLine 为支持该判断的转写行号（L 后的数字）。",
    "已有姓名（含用户手填）的说话人不要输出；同一姓名不要分配给两个说话人。",
    "",
    "远端说话人：",
    known || "- （无）",
    "",
    "转写：",
    ...lines,
  ].join("\n");
}

/** 解析猜名输出（容错：围栏/前后缀 JSON）；证据行必须存在且是实质句，已手填名字的不覆盖。 */
export function parseSpeakerNameGuessOutput(
  text: string,
  input: { segments: readonly MeetingSegment[]; speakers: readonly MeetingSpeaker[] },
): ParsedSpeakerNameGuess[] {
  const remote = remoteSegmentsByTime(input.segments);
  const fenced = /```(?:json)?\s*([\s\S]*?)```/iu.exec(text)?.[1] ?? text;
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start < 0 || end <= start) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(fenced.slice(start, end + 1));
  } catch {
    return [];
  }
  const rawGuesses = (parsed as { guesses?: unknown }).guesses;
  if (!Array.isArray(rawGuesses)) return [];
  const roots = input.speakers.filter((speaker) => !speaker.mergedInto);
  const usedSpeakers = new Set<string>();
  const takenNames = new Set<string>();
  const out: ParsedSpeakerNameGuess[] = [];
  for (const raw of rawGuesses) {
    if (typeof raw !== "object" || raw === null) continue;
    const entry = raw as Record<string, unknown>;
    const number = typeof entry["speaker"] === "number" ? Math.trunc(entry["speaker"]) : NaN;
    const name = typeof entry["name"] === "string" ? entry["name"].trim() : "";
    const line = typeof entry["evidenceLine"] === "number" ? Math.trunc(entry["evidenceLine"]) : NaN;
    if (!Number.isFinite(number) || name.length === 0 || name.length > 24) continue;
    const speaker = roots.find((item) => item.number === number);
    if (!speaker || usedSpeakers.has(speaker.speakerId)) continue;
    if (speaker.name?.trim()) continue;
    const nameKey = name.toLowerCase();
    if (takenNames.has(nameKey)) continue;
    const segment = Number.isFinite(line) ? remote[line - 1] : undefined;
    if (!segment || !isSubstantiveSpeechText(segment.text)) continue;
    usedSpeakers.add(speaker.speakerId);
    takenNames.add(nameKey);
    out.push({
      speakerId: speaker.speakerId,
      name,
      evidence: segment.text.slice(0, 120),
      ...(segment.id ? { segmentId: segment.id } : {}),
    });
  }
  return out;
}
