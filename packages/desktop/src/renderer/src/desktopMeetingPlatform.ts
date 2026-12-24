import type { IPlatformService } from "@quin/shared";

/**
 * 会议助手的桌面平台桥接（从 desktopPlatform 拆出，保持单文件行数门禁）。
 *
 * 约定：旧 preload 没有对应方法时映射为 undefined，UI 用能力检测隐藏入口。
 * 只做透传，参数与返回值由 shared 契约约束。
 */
export function createDesktopMeetingPlatform(): Partial<IPlatformService> {
  return {
    // 基础采集与列表
    meetingList: window.quin.meetingList
      ? (query) => window.quin.meetingList!(query) as never
      : undefined,
    meetingDetail: window.quin.meetingDetail
      ? (meetingId) => window.quin.meetingDetail!(meetingId) as never
      : undefined,
    meetingStart: window.quin.meetingStart
      ? (request) => window.quin.meetingStart!(request) as never
      : undefined,
    meetingSetStatus: window.quin.meetingSetStatus
      ? (request) => window.quin.meetingSetStatus!(request) as never
      : undefined,
    meetingRename: window.quin.meetingRename
      ? (request) => window.quin.meetingRename!(request) as never
      : undefined,
    meetingListGroups: window.quin.meetingListGroups
      ? () => window.quin.meetingListGroups!() as never
      : undefined,
    meetingCreateGroup: window.quin.meetingCreateGroup
      ? (request) => window.quin.meetingCreateGroup!(request) as never
      : undefined,
    meetingUpdate: window.quin.meetingUpdate
      ? (request) => window.quin.meetingUpdate!(request) as never
      : undefined,
    meetingDelete: window.quin.meetingDelete
      ? (meetingId) => window.quin.meetingDelete!(meetingId) as never
      : undefined,
    meetingFeedAudio: window.quin.meetingFeedAudio
      ? (request) => window.quin.meetingFeedAudio!(request) as never
      : undefined,
    onMeetingEvent: window.quin.onMeetingEvent
      ? (handler) => window.quin.onMeetingEvent!(handler as never)
      : undefined,
    onMeetingDetected: window.quin.onMeetingDetected
      ? (handler) => window.quin.onMeetingDetected!(handler as never)
      : undefined,
    meetingSettings: window.quin.meetingSettings
      ? () => window.quin.meetingSettings!() as never
      : undefined,
    meetingUpdateSettings: window.quin.meetingUpdateSettings
      ? (patch) => window.quin.meetingUpdateSettings!(patch) as never
      : undefined,
    meetingSaveSummary: window.quin.meetingSaveSummary
      ? (request) => window.quin.meetingSaveSummary!(request) as never
      : undefined,
    meetingSaveTodos: window.quin.meetingSaveTodos
      ? (request) => window.quin.meetingSaveTodos!(request) as never
      : undefined,
    meetingExport: window.quin.meetingExport
      ? (request) => window.quin.meetingExport!(request) as never
      : undefined,
    // 说话人 / 逐字稿 / 声纹库
    meetingSpeakerRename: window.quin.meetingSpeakerRename
      ? (request) => window.quin.meetingSpeakerRename!(request) as never
      : undefined,
    meetingSpeakerMerge: window.quin.meetingSpeakerMerge
      ? (request) => window.quin.meetingSpeakerMerge!(request) as never
      : undefined,
    meetingSpeakerAssignSegment: window.quin.meetingSpeakerAssignSegment
      ? (request) => window.quin.meetingSpeakerAssignSegment!(request) as never
      : undefined,
    meetingSpeakerUndo: window.quin.meetingSpeakerUndo
      ? (request) => window.quin.meetingSpeakerUndo!(request) as never
      : undefined,
    meetingSpeakerSaveGuess: window.quin.meetingSpeakerSaveGuess
      ? (request) => window.quin.meetingSpeakerSaveGuess!(request) as never
      : undefined,
    meetingSpeakerRejectGuess: window.quin.meetingSpeakerRejectGuess
      ? (request) => window.quin.meetingSpeakerRejectGuess!(request) as never
      : undefined,
    meetingSpeakerRegisterVoice: window.quin.meetingSpeakerRegisterVoice
      ? (request) => window.quin.meetingSpeakerRegisterVoice!(request) as never
      : undefined,
    meetingSpeakerUseSuggestion: window.quin.meetingSpeakerUseSuggestion
      ? (request) => window.quin.meetingSpeakerUseSuggestion!(request) as never
      : undefined,
    meetingVoiceLibraryList: window.quin.meetingVoiceLibraryList
      ? () => window.quin.meetingVoiceLibraryList!() as never
      : undefined,
    meetingVoiceLibraryRename: window.quin.meetingVoiceLibraryRename
      ? (request) => window.quin.meetingVoiceLibraryRename!(request) as never
      : undefined,
    meetingVoiceLibraryRemove: window.quin.meetingVoiceLibraryRemove
      ? (request) => window.quin.meetingVoiceLibraryRemove!(request) as never
      : undefined,
    meetingSegmentEdit: window.quin.meetingSegmentEdit
      ? (request) => window.quin.meetingSegmentEdit!(request) as never
      : undefined,
    meetingSegmentRemove: window.quin.meetingSegmentRemove
      ? (request) => window.quin.meetingSegmentRemove!(request) as never
      : undefined,
    meetingAutoEndCancel: window.quin.meetingAutoEndCancel
      ? (request) => window.quin.meetingAutoEndCancel!(request) as never
      : undefined,
  };
}
