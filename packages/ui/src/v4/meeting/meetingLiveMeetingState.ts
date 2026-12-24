import type { MeetingDetail, MeetingRecord } from "@quin/shared";

/**
 * 直播会议状态判定与展示记录解析（MeetingMainView 的纯函数抽取）。
 *
 * 为什么抽出来：MeetingMainView 已贴近 oxlint max-lines 400 上限；
 * 同时把「直播态只在录制中/暂停生效」与「detail 合并规则」集中在一处便于测试。
 */

/** 直播态仅覆盖流式录制中/暂停：结束后走 detail，编辑/删除/改派/撤销与 VAD 尾段才能刷新。 */
export function isLiveMeetingRecord(
  live: MeetingRecord | null,
  selectedId: string | null,
): boolean {
  return (
    live !== null &&
    live.id === selectedId &&
    (live.status === "recording" || live.status === "paused")
  );
}

/**
 * 直播态的展示会议记录：以实时记录为底，同 id 且 detail 不旧时合并只落库字段
 * （title / speakerAnonymous）。detail 的 speakerAnonymous 关闭时可能为 undefined，
 * 不能覆盖已有值（仅 undefined 时跳过）。
 */
export function resolveShownMeeting(
  live: MeetingRecord | null,
  isLive: boolean,
  detail: MeetingDetail | null,
): MeetingRecord | null {
  if (!isLive || !live) return detail?.meeting ?? null;
  const next = detail?.meeting;
  if (next === undefined || next.id !== live.id || next.updatedAtMs < live.updatedAtMs) {
    return { ...live };
  }
  return {
    ...live,
    title: next.title,
    ...(next.speakerAnonymous !== undefined
      ? { speakerAnonymous: next.speakerAnonymous }
      : {}),
  };
}
