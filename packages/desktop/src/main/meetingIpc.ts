import { randomUUID } from "node:crypto";
import { BrowserWindow, ipcMain, type IpcMainInvokeEvent } from "electron";
import {
  MEETING_SUMMARY_TEMPLATE_IDS,
  normalizeMeetingSettings,
  PlatformChannels,
  type AppSettings,
  type MeetingAudioSource,
  type MeetingCaptureEvent,
  type MeetingCaptureStatus,
  type MeetingSegment,
  type MeetingSummaryTemplate,
  type MeetingTodo,
} from "@quin/shared";
import { armMeetingSystemAudio, disarmMeetingSystemAudio } from "./meetingSystemAudio.js";
import { startMeetingDetectionLoop } from "./meetingDetectionLoop.js";
import { exportMeetingToFile } from "./meetingExportService.js";
import { createMeetingResources } from "./meetingResources.js";
import {
  createMeetingTranscriptionPlan,
  type MeetingRemoteTranscriptionInput,
  type MeetingRemoteTranscriptionReadyResult,
  type MeetingRemoteTranscriptionResult,
} from "./meeting/meetingTranscriptionPlan.js";
import { MeetingSession } from "./meeting/meetingSession.js";

/**
 * 会议助手的 main 侧 IPC（P1）。
 *
 * 边界与语音引擎 IPC 一致：只接受窗口主 frame 的调用；数据落在数据目录下的
 * `meetings.sqlite`；音频从不落盘，只把转写文本写库并实时推给发起窗口。
 *
 * 同一时刻只允许一场采集。状态每 500ms 推送一次（时长/两路电平），片段立即推送。
 */
export function registerMeetingIpc(options: {
  resolveDataBaseDir: () => string;
  resolveEnginePath?: () => Promise<string | undefined>;
  loadSettings: () => Promise<AppSettings>;
  patchSettings: (patch: Partial<AppSettings>) => Promise<void>;
  /** 远程 ASR（provider 能力）转写：主进程经启动器 Host 桥转发到主窗 Host。 */
  transcribeRemote?: (
    input: MeetingRemoteTranscriptionInput,
  ) => Promise<MeetingRemoteTranscriptionResult>;
  /** 远程 ASR 是否就绪（至少有一个可用的「语音识别（ASR）」能力 provider）。 */
  checkRemoteTranscriptionReady?: () => Promise<MeetingRemoteTranscriptionReadyResult>;
}): { shutdown: () => Promise<void> } {
  const { storeFor, engineFor, readModel } = createMeetingResources(options);

  // 当前唯一的采集会话（同一时刻只允许一场；null = 没有在录）。
  let active: {
    window: BrowserWindow;
    session: MeetingSession;
    timer: NodeJS.Timeout;
    lastPersistedDurationMs: number;
  } | null = null;

  const senderWindow = (event: IpcMainInvokeEvent): BrowserWindow => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.webContents !== event.sender || event.senderFrame !== event.sender.mainFrame) {
      throw new Error("Meeting assistant requires a desktop window");
    }
    return win;
  };

  const broadcast = (event: MeetingCaptureEvent): void => {
    const win = active?.window;
    if (!win || win.isDestroyed()) return;
    win.webContents.send(PlatformChannels.MeetingEvent, event);
  };

  const pushStatus = (): void => {
    if (!active) return;
    const status: MeetingCaptureStatus = active.session.snapshot();
    broadcast({ kind: "status", status });
  };

  const persistDuration = (durationMs: number): void => {
    if (!active) return;
    if (Math.abs(durationMs - active.lastPersistedDurationMs) < 5_000) return;
    active.lastPersistedDurationMs = durationMs;
    // 不能写死 recording：暂停中的会议被改回 recording 会显示成"又在录"。
    storeFor().setStatus(active.session.meetingId, active.session.status, { durationMs });
  };

  const stopActive = async (): Promise<void> => {
    if (!active) return;
    const current = active;
    active = null;
    clearInterval(current.timer);
    disarmMeetingSystemAudio();
    await current.session.end();
    storeFor().setStatus(current.session.meetingId, "ended", {
      endedAtMs: Date.now(),
      durationMs: current.session.durationMs,
    });
    if (!current.window.isDestroyed()) {
      current.window.webContents.send(PlatformChannels.MeetingEvent, {
        kind: "status",
        status: { ...current.session.snapshot(), status: "ended" },
      } satisfies MeetingCaptureEvent);
    }
  };

  const parseSource = (value: unknown): MeetingAudioSource => {
    if (value === "local" || value === "remote") return value;
    throw new Error("Invalid meeting audio source");
  };

  const requireMeetingId = (value: unknown): string => {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error("Invalid meeting id");
    }
    return value.trim();
  };

  ipcMain.handle(PlatformChannels.MeetingStart, async (event, payload: unknown) => {
    const win = senderWindow(event);
    const request = (payload ?? {}) as {
      title?: unknown;
      sourceApp?: unknown;
      language?: unknown;
    };
    // 单采集会话：新会议会先结束上一场，绝不并行占两路麦克风。
    await stopActive();
    const now = Date.now();
    const title =
      typeof request.title === "string" && request.title.trim().length > 0
        ? request.title.trim().slice(0, 120)
        : `会议 ${new Date(now).toLocaleString()}`;
    const meeting = storeFor().create({
      id: randomUUID(),
      title,
      startedAtMs: now,
      ...(typeof request.sourceApp === "string" && request.sourceApp.trim().length > 0
        ? { sourceApp: request.sourceApp.trim() }
        : {}),
      ...(typeof request.language === "string" && request.language.trim().length > 0
        ? { language: request.language.trim() }
        : {}),
    });

    const settings = await options.loadSettings().catch(() => undefined);
    const model = await readModel();
    const meetingSettings = normalizeMeetingSettings(settings?.meeting);
    if (meetingSettings.captureSystemAudio) armMeetingSystemAudio(win);
    const transcriptionLanguage =
      typeof request.language === "string" && request.language.trim().length > 0
        ? request.language.trim()
        : undefined;
    const transcription = await createMeetingTranscriptionPlan({
      settings,
      model,
      ...(transcriptionLanguage ? { language: transcriptionLanguage } : {}),
      ...(options.transcribeRemote ? { transcribeRemote: options.transcribeRemote } : {}),
      ...(options.checkRemoteTranscriptionReady
        ? { checkRemoteReady: options.checkRemoteTranscriptionReady }
        : {}),
      transcribeLocal: async (samples, sampleRate) =>
        (await engineFor()).transcribe(samples, sampleRate, model),
      checkLocalReady: async () =>
        (await engineFor())
          .status(model)
          .then((status) => status.ready)
          .catch(() => false),
    });
    const session = new MeetingSession({
      meetingId: meeting.id,
      transcribe: transcription.transcribe,
      engineReady: transcription.checkReady,
      ...(transcription.notReadyMessage
        ? { notReadyMessage: transcription.notReadyMessage }
        : {}),
      onSegment: (segment: MeetingSegment) => {
        storeFor().appendSegment(segment);
        broadcast({ kind: "segment", segment });
      },
      onError: (message) => broadcast({ kind: "error", message }),
    });
    await session.setEngineReady(await transcription.checkReady().catch(() => false));

    const timer = setInterval(() => {
      if (!active) return;
      pushStatus();
      persistDuration(active.session.durationMs);
    }, 500);
    // 不阻止进程退出；会议状态在 will-quit 时由 stopActive 收敛。
    timer.unref?.();

    active = { window: win, session, timer, lastPersistedDurationMs: 0 };
    pushStatus();
    return meeting;
  });

  ipcMain.handle(PlatformChannels.MeetingSetStatus, async (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; action?: unknown };
    const meetingId = requireMeetingId(request.meetingId);
    const action = request.action;
    if (action !== "pause" && action !== "resume" && action !== "end") {
      throw new Error("Invalid meeting action");
    }
    if (!active || active.session.meetingId !== meetingId) {
      // 对历史会议点结束：只收敛库里的状态，不触碰采集。
      if (action === "end") {
        storeFor().setStatus(meetingId, "ended", { endedAtMs: Date.now() });
        return;
      }
      throw new Error("没有正在进行的会议采集");
    }
    if (action === "pause") {
      active.session.pause();
      disarmMeetingSystemAudio();
      storeFor().setStatus(meetingId, "paused", { durationMs: active.session.durationMs });
      pushStatus();
      return;
    }
    if (action === "resume") {
      active.session.resume();
      const settings = await options.loadSettings().catch(() => undefined);
      if (normalizeMeetingSettings(settings?.meeting).captureSystemAudio) {
        armMeetingSystemAudio(active.window);
      }
      storeFor().setStatus(meetingId, "recording", { durationMs: active.session.durationMs });
      pushStatus();
      return;
    }
    await stopActive();
  });

  ipcMain.handle(PlatformChannels.MeetingFeedAudio, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as {
      meetingId?: unknown;
      source?: unknown;
      samples?: unknown;
    };
    const meetingId = requireMeetingId(request.meetingId);
    const source = parseSource(request.source);
    const samples = request.samples;
    if (!(samples instanceof Float32Array)) {
      throw new Error("Invalid meeting audio payload");
    }
    // 单次最多 5 秒 PCM：renderer 正常每 ~200ms 送一次，超限说明调用方失步。
    if (samples.length > 16_000 * 5) {
      throw new Error("Meeting audio chunk too large");
    }
    if (!active || active.session.meetingId !== meetingId) {
      return;
    }
    active.session.feed(source, samples);
  });

  ipcMain.handle(PlatformChannels.MeetingList, (event, payload: unknown) => {
    senderWindow(event);
    const query = (payload ?? {}) as { query?: unknown; limit?: unknown };
    return storeFor().list({
      ...(typeof query.query === "string" && query.query.trim().length > 0
        ? { query: query.query.trim() }
        : {}),
      ...(typeof query.limit === "number" ? { limit: query.limit } : {}),
    });
  });

  ipcMain.handle(PlatformChannels.MeetingDetail, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown };
    return storeFor().get(requireMeetingId(request.meetingId));
  });

  ipcMain.handle(PlatformChannels.MeetingRename, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; title?: unknown };
    const meetingId = requireMeetingId(request.meetingId);
    const title = typeof request.title === "string" ? request.title.trim().slice(0, 120) : "";
    if (title.length === 0) throw new Error("会议标题不能为空");
    storeFor().rename(meetingId, title);
  });

  ipcMain.handle(PlatformChannels.MeetingListGroups, (event) => {
    senderWindow(event);
    return storeFor().listGroups();
  });

  ipcMain.handle(PlatformChannels.MeetingCreateGroup, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { name?: unknown };
    const name = typeof request.name === "string" ? request.name.trim().slice(0, 60) : "";
    if (name.length === 0) throw new Error("分组名称不能为空");
    return storeFor().createGroup(name);
  });

  ipcMain.handle(PlatformChannels.MeetingUpdate, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as {
      meetingId?: unknown;
      title?: unknown;
      groupId?: unknown;
      archived?: unknown;
    };
    const meetingId = requireMeetingId(request.meetingId);
    const patch: { title?: string; groupId?: string | null; archived?: boolean } = {};
    if (request.title !== undefined) {
      const title = typeof request.title === "string" ? request.title.trim().slice(0, 120) : "";
      if (title.length === 0) throw new Error("会议标题不能为空");
      patch.title = title;
    }
    if (request.groupId !== undefined) {
      patch.groupId =
        typeof request.groupId === "string" && request.groupId.trim().length > 0
          ? request.groupId.trim()
          : null;
    }
    if (request.archived !== undefined) {
      patch.archived = request.archived === true;
    }
    const updated = storeFor().updateMeeting(meetingId, patch);
    if (!updated) throw new Error("会议不存在");
    return updated;
  });

  ipcMain.handle(PlatformChannels.MeetingDelete, async (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown };
    const meetingId = requireMeetingId(request.meetingId);
    if (active?.session.meetingId === meetingId) {
      await stopActive();
    }
    storeFor().remove(meetingId);
  });

  // P3 导出：Markdown / Word（HTML .doc）/ PDF（printToPDF）。保存位置由用户选择。
  ipcMain.handle(PlatformChannels.MeetingExport, async (event, payload: unknown) => {
    const win = senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; format?: unknown };
    const meetingId = requireMeetingId(request.meetingId);
    const format = request.format;
    if (format !== "markdown" && format !== "docx" && format !== "pdf") {
      throw new Error("Invalid export format");
    }
    const detail = storeFor().get(meetingId);
    if (!detail) throw new Error("会议不存在");
    return await exportMeetingToFile(win, detail, format);
  });

  ipcMain.handle(PlatformChannels.MeetingSettings, async (event) => {
    senderWindow(event);
    const settings = await options.loadSettings();
    return normalizeMeetingSettings(settings.meeting);
  });

  // P3：纪要正文与待办由 renderer 用当前主模型生成，main 只做校验与落库。
  ipcMain.handle(PlatformChannels.MeetingSaveSummary, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as {
      meetingId?: unknown;
      template?: unknown;
      content?: unknown;
      modelLabel?: unknown;
    };
    const meetingId = requireMeetingId(request.meetingId);
    const content = typeof request.content === "string" ? request.content.trim() : "";
    if (content.length === 0) throw new Error("纪要内容为空");
    const template = (MEETING_SUMMARY_TEMPLATE_IDS as readonly string[]).includes(
      request.template as string,
    )
      ? (request.template as MeetingSummaryTemplate)
      : "free";
    storeFor().saveSummary({
      meetingId,
      template,
      content,
      generatedAtMs: Date.now(),
      ...(typeof request.modelLabel === "string" && request.modelLabel.trim().length > 0
        ? { modelLabel: request.modelLabel.trim() }
        : {}),
    });
  });

  ipcMain.handle(PlatformChannels.MeetingSaveTodos, (event, payload: unknown) => {
    senderWindow(event);
    const request = (payload ?? {}) as { meetingId?: unknown; todos?: unknown };
    const meetingId = requireMeetingId(request.meetingId);
    const rawTodos = Array.isArray(request.todos) ? request.todos : [];
    const todos: MeetingTodo[] = [];
    for (const raw of rawTodos.slice(0, 200)) {
      if (typeof raw !== "object" || raw === null) continue;
      const entry = raw as Record<string, unknown>;
      const text = typeof entry["text"] === "string" ? entry["text"].trim() : "";
      if (text.length === 0) continue;
      todos.push({
        id: typeof entry["id"] === "string" && entry["id"].length > 0 ? entry["id"] : randomUUID(),
        meetingId,
        text,
        ...(typeof entry["owner"] === "string" && entry["owner"].trim().length > 0
          ? { owner: entry["owner"].trim() }
          : {}),
        ...(typeof entry["due"] === "string" && entry["due"].trim().length > 0
          ? { due: entry["due"].trim() }
          : {}),
        ...(typeof entry["segmentId"] === "string" && entry["segmentId"].length > 0
          ? { segmentId: entry["segmentId"] }
          : {}),
        done: entry["done"] === true,
        createdAtMs: typeof entry["createdAtMs"] === "number" ? entry["createdAtMs"] : Date.now(),
      });
    }
    storeFor().saveTodos(meetingId, todos);
  });

  ipcMain.handle(PlatformChannels.MeetingUpdateSettings, async (event, payload: unknown) => {
    senderWindow(event);
    const settings = await options.loadSettings();
    const next = normalizeMeetingSettings({
      ...normalizeMeetingSettings(settings.meeting),
      ...(typeof payload === "object" && payload !== null ? payload : {}),
    });
    await options.patchSettings({ meeting: next });
    return next;
  });

  // 检测提示（P2）：只提示，绝不自动录；录制中不提示。
  const stopDetection = startMeetingDetectionLoop({
    readSettings: async () =>
      normalizeMeetingSettings((await options.loadSettings().catch(() => undefined))?.meeting),
    isRecording: () => active !== null,
  });

  return {
    shutdown: async () => {
      stopDetection();
      await stopActive().catch(() => undefined);
    },
  };
}
