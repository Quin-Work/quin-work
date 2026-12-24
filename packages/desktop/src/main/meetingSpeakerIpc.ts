import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from "electron";
import { PlatformChannels, type MeetingSpeaker } from "@quin/shared";
import { logger } from "./logger.js";
import type { MeetingSessionOptions } from "./meeting/meetingSession.js";
import type { MeetingStore } from "./meeting/meetingStore.js";
import { matchVoiceLibrary, type MeetingVoiceLibrary } from "./meeting/meetingVoiceLibrary.js";

/**
 * 会议说话人 / 逐字稿编辑 / 声纹库的 main 侧 IPC（方案 A）。
 *
 * 从 meetingIpc 拆出，保持单文件行数门禁；沿用同一套边界：
 * 只接受窗口主 frame 的调用，参数逐项校验后调 store / voiceLibrary。
 * 隐私纪律：声纹库只写本地数据目录的 JSON 文件，不碰网络。
 */
export interface MeetingSpeakerIpcOptions {
  storeFor: () => MeetingStore;
  voiceLibraryFor: () => MeetingVoiceLibrary;
  /** 只接受窗口主 frame 的调用（由 meetingIpc 传入同一份校验函数）。 */
  senderWindow: (event: IpcMainInvokeEvent) => BrowserWindow;
  /** 取消即将触发的自动结束（Task 13 接入自动结束循环；缺省 no-op）。 */
  cancelAutoEnd?: () => void;
}

/** 校验并取非空字符串 id。 */
function requireId(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Invalid ${label}`);
  }
  return value.trim();
}

/** 组装 MeetingSession 的远端说话人相关选项（声纹抽取 + 建档 + 声纹库匹配 + 自动折叠）。 */
export function createMeetingSpeakerSessionOptions(input: {
  meetingId: string;
  storeFor: () => MeetingStore;
  voiceLibraryFor: () => MeetingVoiceLibrary;
  /** 声纹抽取（模型缺失时返回 null，自动降级为无说话人）。 */
  embedSpeaker: (samples: Float32Array) => Promise<Float32Array | null>;
  echoDedupe: boolean;
}): Pick<MeetingSessionOptions, "embedSpeaker" | "echoDedupe" | "onSpeakerCreated" | "onSpeakerFold"> {
  const { meetingId, storeFor, voiceLibraryFor } = input;
  return {
    // 抽取失败（引擎/模型异常）一律降级为 null，不能影响字幕
    embedSpeaker: async (samples) => {
      try {
        return await input.embedSpeaker(samples);
      } catch (error) {
        logger.warn("[meeting] 声纹抽取失败，按无说话人降级", {
          error: error instanceof Error ? error.message : String(error),
        });
        return null;
      }
    },
    echoDedupe: input.echoDedupe,
    onSpeakerCreated: async ({ speakerId, number, embedding }) => {
      try {
        const store = storeFor();
        store.ensureSpeaker(meetingId, speakerId, number);
        store.setSpeakerCentroid(meetingId, speakerId, Array.from(embedding));
        const hit = matchVoiceLibrary(voiceLibraryFor().list(), embedding);
        if (hit.auto) {
          // 自动命中：不写手填 name，只设 voiceId + 猜名，用户可改可撤
          store.setSpeakerVoice(meetingId, speakerId, hit.auto.profile.id, null);
          store.saveSpeakerGuess(meetingId, speakerId, {
            name: hit.auto.profile.name,
            evidence: "声纹库自动匹配",
            guessedAtMs: Date.now(),
          });
          return { named: true };
        }
        if (hit.suggest) {
          store.setSpeakerVoice(meetingId, speakerId, null, {
            voiceId: hit.suggest.profile.id,
            name: hit.suggest.profile.name,
            similarity: hit.suggest.similarity,
          });
        }
        return undefined;
      } catch (error) {
        logger.warn("[meeting] 说话人建档/声纹匹配失败", {
          speakerId,
          error: error instanceof Error ? error.message : String(error),
        });
        return undefined;
      }
    },
    onSpeakerFold: (from, into) => {
      // 自动折叠不入撤销栈（recordUndo: false）
      storeFor().mergeSpeakers(meetingId, from, into, { recordUndo: false });
    },
  };
}

/** 绑定引擎与会话依赖，返回按 meetingId + 回声去重开关取会话选项的工厂。 */
export function createMeetingSpeakerSessionOptionsFactory(input: {
  storeFor: () => MeetingStore;
  voiceLibraryFor: () => MeetingVoiceLibrary;
  engineFor: () => Promise<{
    embedSpeaker: (samples: Float32Array, sampleRate: number) => Promise<Float32Array | null>;
  }>;
}): (
  meetingId: string,
  echoDedupe: boolean,
) => Pick<MeetingSessionOptions, "embedSpeaker" | "echoDedupe" | "onSpeakerCreated" | "onSpeakerFold"> {
  return (meetingId, echoDedupe) =>
    createMeetingSpeakerSessionOptions({
      meetingId,
      storeFor: input.storeFor,
      voiceLibraryFor: input.voiceLibraryFor,
      embedSpeaker: async (samples) => (await input.engineFor()).embedSpeaker(samples, 16_000),
      echoDedupe,
    });
}

export function registerMeetingSpeakerIpc(options: MeetingSpeakerIpcOptions): void {
  const { storeFor, voiceLibraryFor, senderWindow } = options;

  /** 沿 mergedInto 找到根说话人（找不到或成环时返回 undefined）。 */
  const findRootSpeaker = (meetingId: string, speakerId: string): MeetingSpeaker | undefined => {
    const byId = new Map(storeFor().listSpeakers(meetingId).map((item) => [item.speakerId, item]));
    let current = byId.get(speakerId);
    const seen = new Set<string>();
    while (current?.mergedInto && !seen.has(current.speakerId)) {
      seen.add(current.speakerId);
      const next = byId.get(current.mergedInto);
      if (!next) break;
      current = next;
    }
    return current;
  };

  ipcMain.handle(PlatformChannels.MeetingSpeakerRename, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; speakerId?: unknown; name?: unknown };
    const meetingId = requireId(request.meetingId, "meeting id");
    const speakerId = requireId(request.speakerId, "speaker id");
    if (typeof request.name !== "string") throw new Error("Invalid speaker name");
    return storeFor().renameSpeaker(meetingId, speakerId, request.name);
  });

  ipcMain.handle(PlatformChannels.MeetingSpeakerMerge, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as {
      meetingId?: unknown;
      fromSpeakerId?: unknown;
      intoSpeakerId?: unknown;
    };
    const meetingId = requireId(request.meetingId, "meeting id");
    const fromSpeakerId = requireId(request.fromSpeakerId, "from speaker id");
    const intoSpeakerId = requireId(request.intoSpeakerId, "into speaker id");
    // 默认记撤销；store 内部负责清空来源的声纹关联
    storeFor().mergeSpeakers(meetingId, fromSpeakerId, intoSpeakerId);
  });

  ipcMain.handle(PlatformChannels.MeetingSpeakerAssignSegment, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as {
      meetingId?: unknown;
      segmentId?: unknown;
      speakerId?: unknown;
    };
    const meetingId = requireId(request.meetingId, "meeting id");
    const segmentId = requireId(request.segmentId, "segment id");
    const speakerId =
      request.speakerId === null || request.speakerId === undefined
        ? null
        : requireId(request.speakerId, "speaker id");
    storeFor().assignSegmentSpeaker(meetingId, segmentId, speakerId);
  });

  ipcMain.handle(PlatformChannels.MeetingSpeakerUndo, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown };
    return storeFor().undoLastSpeakerOp(requireId(request.meetingId, "meeting id"));
  });

  ipcMain.handle(PlatformChannels.MeetingSpeakerSaveGuess, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as {
      meetingId?: unknown;
      speakerId?: unknown;
      name?: unknown;
      evidence?: unknown;
      segmentId?: unknown;
    };
    const meetingId = requireId(request.meetingId, "meeting id");
    const speakerId = requireId(request.speakerId, "speaker id");
    const name = typeof request.name === "string" ? request.name.trim() : "";
    if (name.length === 0) throw new Error("猜名不能为空");
    const evidence =
      typeof request.evidence === "string" ? request.evidence.trim().slice(0, 120) : "";
    const segmentId =
      typeof request.segmentId === "string" && request.segmentId.length > 0
        ? request.segmentId
        : undefined;
    storeFor().saveSpeakerGuess(meetingId, speakerId, {
      name,
      evidence,
      ...(segmentId ? { segmentId } : {}),
      guessedAtMs: Date.now(),
    });
  });

  ipcMain.handle(PlatformChannels.MeetingSpeakerRejectGuess, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; speakerId?: unknown };
    const meetingId = requireId(request.meetingId, "meeting id");
    const speakerId = requireId(request.speakerId, "speaker id");
    storeFor().rejectSpeakerGuess(meetingId, speakerId);
  });

  ipcMain.handle(PlatformChannels.MeetingSpeakerRegisterVoice, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; speakerId?: unknown; name?: unknown };
    const meetingId = requireId(request.meetingId, "meeting id");
    const speakerId = requireId(request.speakerId, "speaker id");
    const name = typeof request.name === "string" ? request.name.trim() : "";
    if (name.length === 0) throw new Error("声纹名称不能为空");
    const store = storeFor();
    const root = findRootSpeaker(meetingId, speakerId);
    const rootId = root?.speakerId ?? speakerId;
    // 声纹向量来自最近一次建档时写入根说话人的质心；没有向量不登记
    const embedding = store.getSpeakerCentroid(meetingId, rootId);
    if (!embedding) return null;
    const profile = voiceLibraryFor().enroll({ name, embedding });
    if (!profile) return null;
    store.setSpeakerVoice(meetingId, rootId, profile.id, null);
    // 说话人没有手填名时用登记名补上；已有手填名不覆盖
    if ((root?.name?.trim() ?? "").length === 0) {
      store.renameSpeaker(meetingId, rootId, profile.name);
    }
    return profile;
  });

  ipcMain.handle(PlatformChannels.MeetingSpeakerUseSuggestion, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; speakerId?: unknown };
    const meetingId = requireId(request.meetingId, "meeting id");
    const speakerId = requireId(request.speakerId, "speaker id");
    const root = findRootSpeaker(meetingId, speakerId);
    const suggestion = root?.voiceSuggestion;
    if (!root || !suggestion) return;
    const store = storeFor();
    store.setSpeakerVoice(meetingId, root.speakerId, suggestion.voiceId, null);
    if ((root.name?.trim() ?? "").length === 0) {
      store.renameSpeaker(meetingId, root.speakerId, suggestion.name);
    }
  });

  ipcMain.handle(PlatformChannels.MeetingVoiceLibraryList, (event) => {
    senderWindow(event);
    return voiceLibraryFor().list();
  });

  ipcMain.handle(PlatformChannels.MeetingVoiceLibraryRename, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { id?: unknown; name?: unknown };
    const id = requireId(request.id, "voice id");
    if (typeof request.name !== "string") throw new Error("Invalid voice name");
    return voiceLibraryFor().rename(id, request.name);
  });

  ipcMain.handle(PlatformChannels.MeetingVoiceLibraryRemove, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { id?: unknown };
    return voiceLibraryFor().remove(requireId(request.id, "voice id"));
  });

  ipcMain.handle(PlatformChannels.MeetingSegmentEdit, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as {
      meetingId?: unknown;
      segmentId?: unknown;
      text?: unknown;
    };
    const meetingId = requireId(request.meetingId, "meeting id");
    const segmentId = requireId(request.segmentId, "segment id");
    if (request.text !== undefined && typeof request.text !== "string") {
      throw new Error("Invalid segment text");
    }
    return storeFor().updateSegment(
      meetingId,
      segmentId,
      request.text === undefined ? {} : { text: request.text },
    );
  });

  ipcMain.handle(PlatformChannels.MeetingSegmentRemove, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; segmentId?: unknown };
    const meetingId = requireId(request.meetingId, "meeting id");
    const segmentId = requireId(request.segmentId, "segment id");
    return storeFor().removeSegment(meetingId, segmentId);
  });

  ipcMain.handle(PlatformChannels.MeetingAutoEndCancel, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown };
    requireId(request.meetingId, "meeting id");
    // 自动结束循环尚未接入（Task 13）时保持 no-op
    options.cancelAutoEnd?.();
  });
}
