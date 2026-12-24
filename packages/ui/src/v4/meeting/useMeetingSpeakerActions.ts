import { useEffect, useMemo } from "react";
import type { IPlatformService } from "@quin/shared";
import { logger } from "@/logger.js";

/**
 * 会议说话人与逐字稿相关 IPC 回调集合（Task 11）。
 * 键名与 MeetingSubtitles / MeetingSummaryPanel 的 props 对齐，主视图可直接 spread。
 */
export interface MeetingSpeakerActions {
  onAssignSegment: (segmentId: string, speakerId: string | null) => Promise<void>;
  onRenameSpeaker: (speakerId: string, name: string) => Promise<void>;
  onMergeSpeaker: (fromSpeakerId: string, intoSpeakerId: string) => Promise<void>;
  onRejectGuess: (speakerId: string) => Promise<void>;
  onEditSegment: (segmentId: string, text: string) => Promise<void>;
  onRemoveSegment: (segmentId: string) => Promise<void>;
  /** 返回 false 仅表示「没有可撤销的历史」；返回 undefined 表示失败/不可用（保持按钮可用）。 */
  onUndoSpeakerOp: () => Promise<boolean | undefined>;
  onToggleAnonymous: (anonymous: boolean) => Promise<void>;
  onRegisterVoice: (speakerId: string, name: string) => Promise<void>;
  onUseSuggestion: (speakerId: string) => Promise<void>;
  onRenameVoiceLibraryEntry: (id: string, name: string) => Promise<void>;
  onRemoveVoiceLibraryEntry: (id: string) => Promise<void>;
}

/** 录制中打开说话人面板时的详情轮询间隔（毫秒）。 */
const MEETING_SPEAKER_POLL_MS = 5_000;

interface MeetingSpeakerActionOptions {
  platform: IPlatformService | null;
  meetingId: string | null;
  loadDetail: (meetingId: string) => Promise<void>;
  reload: () => Promise<void>;
  setListError: (message: string | null) => void;
  /** 录制中且打开说话人面板时为 true：每 5 秒重拉详情，让新建说话人及时出现。 */
  pollWhileLive?: boolean;
}

export function useMeetingSpeakerActions({
  platform,
  meetingId,
  loadDetail,
  reload,
  setListError,
  pollWhileLive = false,
}: MeetingSpeakerActionOptions): MeetingSpeakerActions {
  // 录制中详情不会随实时字幕事件刷新（detail.speakers 只在切换会议/录制结束时重拉）。
  // 打开「说话人」面板时低频轮询而不是监听每条 segments 事件，避免转写高频事件造成 IPC 风暴。
  useEffect(() => {
    if (!pollWhileLive || !meetingId) return;
    const timer = window.setInterval(() => {
      void loadDetail(meetingId);
    }, MEETING_SPEAKER_POLL_MS);
    return () => window.clearInterval(timer);
  }, [loadDetail, meetingId, pollWhileLive]);

  return useMemo(() => {
    /**
     * 声音/逐字稿操作统一执行器：成功后刷新详情（loadDetail 内置 selectedIdRef 守卫）；失败记日志并展示。
     * rethrow 为 true 时失败继续抛出，供调用方跳过「成功后才做」的后续动作（如重拉声纹库）。
     */
    const execute = async (
      task: () => Promise<unknown>,
      message: string,
      rethrow = false,
    ): Promise<boolean> => {
      if (!meetingId) return false;
      try {
        await task();
        await loadDetail(meetingId);
        return true;
      } catch (error) {
        logger.warn(message, { error });
        setListError(error instanceof Error ? error.message : String(error));
        if (rethrow) throw error;
        return false;
      }
    };
    /** 只记日志不刷新详情的声纹库条目操作；失败继续抛出，让调用方按「失败不重拉」处理（由 runQuietly 兜底）。 */
    const quietly = async (task: () => Promise<unknown>, message: string): Promise<void> => {
      try {
        await task();
      } catch (error) {
        logger.warn(message, { error });
        setListError(error instanceof Error ? error.message : String(error));
        throw error;
      }
    };
    /** 绑定 meetingId 的简单动作：缺 platform/meetingId 时 no-op。 */
    const action =
      <Args extends unknown[]>(
        message: string,
        run: (p: IPlatformService, id: string, ...args: Args) => Promise<unknown>,
      ) =>
      async (...args: Args): Promise<void> => {
        if (!platform || !meetingId) return;
        await execute(() => run(platform, meetingId, ...args), message);
      };

    return {
      onAssignSegment: action(
        "[meeting] 改派片段说话人失败",
        (p, id, segmentId: string, speakerId: string | null) =>
          p.meetingSpeakerAssignSegment?.call(p, { meetingId: id, segmentId, speakerId }) ??
          Promise.resolve(),
      ),
      onRenameSpeaker: action(
        "[meeting] 说话人改名失败",
        (p, id, speakerId: string, name: string) =>
          p.meetingSpeakerRename?.call(p, { meetingId: id, speakerId, name }) ?? Promise.resolve(),
      ),
      onMergeSpeaker: action(
        "[meeting] 合并说话人失败",
        (p, id, fromSpeakerId: string, intoSpeakerId: string) =>
          p.meetingSpeakerMerge?.call(p, { meetingId: id, fromSpeakerId, intoSpeakerId }) ??
          Promise.resolve(),
      ),
      onRejectGuess: action(
        "[meeting] 否决猜名失败",
        (p, id, speakerId: string) =>
          p.meetingSpeakerRejectGuess?.call(p, { meetingId: id, speakerId }) ?? Promise.resolve(),
      ),
      onEditSegment: action(
        "[meeting] 编辑逐字稿片段失败",
        (p, id, segmentId: string, text: string) =>
          p.meetingSegmentEdit?.call(p, { meetingId: id, segmentId, text }) ?? Promise.resolve(),
      ),
      onRemoveSegment: action(
        "[meeting] 删除逐字稿片段失败",
        (p, id, segmentId: string) =>
          p.meetingSegmentRemove?.call(p, { meetingId: id, segmentId }) ?? Promise.resolve(),
      ),
      /**
       * 撤销最近一条说话人/逐字稿操作；返回值透传给 Manager：
       * false = 明确没有可撤销历史（禁用按钮）；undefined = 不可用或 IPC 异常（保持按钮可用，避免永久禁用）。
       */
      onUndoSpeakerOp: async (): Promise<boolean | undefined> => {
        const undo = platform?.meetingSpeakerUndo;
        if (!meetingId || !platform || !undo) return undefined;
        try {
          const ok = await undo.call(platform, { meetingId });
          if (ok === true) await loadDetail(meetingId);
          return ok === true;
        } catch (error) {
          logger.warn("[meeting] 撤销说话人操作失败", { error });
          setListError(error instanceof Error ? error.message : String(error));
          return undefined;
        }
      },
      /** 切换本场匿名：刷新详情与列表（列表条目含 speakerAnonymous）。 */
      onToggleAnonymous: async (anonymous: boolean): Promise<void> => {
        const update = platform?.meetingUpdate;
        if (!meetingId || !platform || !update) return;
        const ok = await execute(
          () => update.call(platform, { meetingId, speakerAnonymous: anonymous }),
          "[meeting] 切换本场匿名失败",
        );
        if (ok) await reload();
      },
      /** 登记声纹：失败时继续抛出，Manager 据此跳过「成功后重拉声纹库」。 */
      onRegisterVoice: async (speakerId: string, name: string): Promise<void> => {
        const register = platform?.meetingSpeakerRegisterVoice;
        if (!meetingId || !platform || !register) return;
        await execute(
          () => register.call(platform, { meetingId, speakerId, name }),
          "[meeting] 登记声纹失败",
          true,
        );
      },
      onUseSuggestion: action(
        "[meeting] 采用声纹建议失败",
        (p, id, speakerId: string) =>
          p.meetingSpeakerUseSuggestion?.call(p, { meetingId: id, speakerId }) ?? Promise.resolve(),
      ),
      onRenameVoiceLibraryEntry: async (id: string, name: string): Promise<void> => {
        const rename = platform?.meetingVoiceLibraryRename;
        if (!platform || !rename) return;
        await quietly(
          () => rename.call(platform, { id, name }),
          "[meeting] 重命名声纹库条目失败",
        );
      },
      onRemoveVoiceLibraryEntry: async (id: string): Promise<void> => {
        const remove = platform?.meetingVoiceLibraryRemove;
        if (!platform || !remove) return;
        await quietly(() => remove.call(platform, { id }), "[meeting] 删除声纹库条目失败");
      },
    };
  }, [loadDetail, meetingId, platform, reload, setListError]);
}
