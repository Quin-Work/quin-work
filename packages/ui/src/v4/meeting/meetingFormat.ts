/** 会议时长的显示形式：`mm:ss`，超过一小时用 `h:mm:ss`。 */
export function formatMeetingClock(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1_000));
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number): string => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/** 字幕相对时间戳（与会议时钟同格式，便于对照）。 */
export function formatMeetingTimestamp(offsetMs: number): string {
  return formatMeetingClock(offsetMs);
}
