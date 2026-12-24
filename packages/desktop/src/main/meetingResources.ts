import { join } from "node:path";
import { normalizeMeetingSettings, type AppSettings, type VoiceEngineModel } from "@quin/shared";
import { VoiceEngineManager } from "./voiceEngine/engineManager.js";
import { createMeetingStore, type MeetingStore } from "./meeting/meetingStore.js";
import { MeetingVoiceLibrary } from "./meeting/meetingVoiceLibrary.js";
import { logger } from "./logger.js";

/**
 * 会议助手在 main 侧的长生命周期资源：数据库与本地语音引擎。
 *
 * 抽出来的原因有两条：
 * - meetingIpc 只负责 IPC 边界与采集编排，行数需要留在门禁以内；
 * - 这两个资源都按「数据目录 / 引擎目录可能被用户改」惰性重建，
 *   集中在一处比散落在 handler 里更容易保证「改设置不用重启」。
 */
export interface MeetingResources {
  storeFor(): MeetingStore;
  engineFor(): Promise<VoiceEngineManager>;
  readModel(): Promise<VoiceEngineModel>;
  /** 跨会议声纹库（`<数据目录>/meeting-voice-library.json`，只落本地）。 */
  voiceLibraryFor(): MeetingVoiceLibrary;
}

export function createMeetingResources(options: {
  resolveDataBaseDir: () => string;
  resolveEnginePath?: () => Promise<string | undefined>;
  loadSettings: () => Promise<AppSettings>;
}): MeetingResources {
  let store: MeetingStore | undefined;
  let storeRoot: string | undefined;
  let engine: VoiceEngineManager | undefined;
  let engineRoot: string | undefined;
  let voiceLibrary: MeetingVoiceLibrary | undefined;
  let voiceLibraryRoot: string | undefined;

  const storeFor = (): MeetingStore => {
    const root = options.resolveDataBaseDir();
    if (!store || storeRoot !== root) {
      store?.close();
      store = createMeetingStore(root);
      storeRoot = root;
      const created = store;
      void (async () => {
        // 崩溃/强退遗留的进行中会议收敛为已结束，避免列表里出现永远"录制中"的幽灵会议。
        const interrupted = created.endInterrupted?.();
        if (interrupted) {
          logger.info("[meeting] 启动时收敛未正常结束的会议", { count: interrupted });
        }
        // 保留策略：到期自动清理已结束的会议（字幕与纪要一并删除）。
        const settings = normalizeMeetingSettings(
          (await options.loadSettings().catch(() => undefined))?.meeting,
        );
        if (settings.retentionDays > 0) {
          const removed = created.pruneEndedBefore(
            Date.now() - settings.retentionDays * 24 * 60 * 60 * 1_000,
          );
          if (removed > 0) logger.info("[meeting] 已按保留策略清理历史", { count: removed });
        }
      })();
    }
    return store;
  };

  const engineFor = async (): Promise<VoiceEngineManager> => {
    const configured = await options.resolveEnginePath?.();
    const rootDir = configured?.trim() || join(options.resolveDataBaseDir(), "voice-engine");
    if (!engine || engineRoot !== rootDir) {
      engine = new VoiceEngineManager({ rootDir });
      engineRoot = rootDir;
    }
    return engine;
  };

  const readModel = async (): Promise<VoiceEngineModel> => {
    const settings = await options.loadSettings().catch(() => undefined);
    const model = settings?.voice?.localTranscription?.model;
    return model ?? "sensevoice";
  };

  const voiceLibraryFor = (): MeetingVoiceLibrary => {
    const root = options.resolveDataBaseDir();
    if (!voiceLibrary || voiceLibraryRoot !== root) {
      // 数据目录被用户改动后重建，声纹库文件随数据目录走（绝不进云同步）
      voiceLibrary = new MeetingVoiceLibrary({ filePath: join(root, "meeting-voice-library.json") });
      voiceLibraryRoot = root;
    }
    return voiceLibrary;
  };

  return { storeFor, engineFor, readModel, voiceLibraryFor };
}
