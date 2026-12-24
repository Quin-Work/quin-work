/**
 * 会议说话人标签配色与首字工具（Task 9）。
 *
 * 配色按「根说话人编号」1 起始取模，圆点与文字成对使用同一设计 token；
 * 说话人编号固定不变，合并后跟随到根，保证同一说话人跨片段颜色一致。
 */

/**
 * 说话人固定配色（按根说话人编号取模）：圆点 + 文字成对，沿用设计 token。
 * `onDot` 是叠在圆点底色上的前景色（首字圆徽用），与各语义色自身的前景 token 配对。
 */
export const MEETING_SPEAKER_TONES = [
  { dot: "bg-warning", text: "text-warning", onDot: "text-warning-foreground" },
  { dot: "bg-success", text: "text-success", onDot: "text-success-foreground" },
  { dot: "bg-primary", text: "text-primary", onDot: "text-primary-foreground" },
  { dot: "bg-destructive", text: "text-destructive", onDot: "text-destructive-foreground" },
] as const;

export type MeetingSpeakerTone = (typeof MEETING_SPEAKER_TONES)[number];

/** 按编号取说话人配色：1 → 第一色，依此循环；缺省或非正数回退第一色。 */
export function speakerToneOf(speakerNumber: number | undefined): MeetingSpeakerTone {
  if (speakerNumber === undefined || !Number.isFinite(speakerNumber) || speakerNumber < 1) {
    return MEETING_SPEAKER_TONES[0];
  }
  const count = MEETING_SPEAKER_TONES.length;
  const index = (((Math.trunc(speakerNumber) - 1) % count) + count) % count;
  return MEETING_SPEAKER_TONES[index] ?? MEETING_SPEAKER_TONES[0];
}

/**
 * 名字首字（标签小圆徽用）：trim 后取首个完整字符（正确处理代理对），
 * 拉丁字母转大写；空名回退 `?`。
 */
export function speakerInitial(name: string): string {
  const first = Array.from(name.trim())[0];
  if (!first) return "?";
  const upper = first.toUpperCase();
  // 某些字符大写后会膨胀成多个码点（如 ß → SS），徽标只放得下一个字符，此时保留原字。
  return Array.from(upper).length === 1 ? upper : first;
}
