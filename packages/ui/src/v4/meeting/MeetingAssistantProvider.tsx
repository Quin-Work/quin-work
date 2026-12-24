import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  MeetingCaptureEvent,
  MeetingCaptureStatus,
  MeetingRecord,
  MeetingSegment,
} from "@quin/shared";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";
import { setPendingSettingsSection } from "@/lib/settingsNavigation.js";
import { useOptionalTabStore } from "@/store/TabStoreProvider.js";
import { createMeetingAutoEndNoticeHandler } from "./meetingAutoEndNotice.js";
import { MeetingPcmTap } from "./meetingPcmTap.js";
import { useMeetingTranscriptionReadiness } from "./useMeetingTranscriptionReadiness.js";

/**
 * 会议助手的会话状态（应用级 Provider，必须常驻）。
 *
 * 为什么常驻：采集属于「会话」而不是「页面」——用户切到对话/资料库时会议仍在录。
 * 会议页只渲染这里的状态；侧栏入口也读它显示录制中。
 *
 * 音频链路：getUserMedia（麦克风）/ getDisplayMedia（系统回放，Electron main 侧注入 loopback）
 * → MeetingPcmTap 重采样到 16 kHz → IPC 送 main 的 VAD + 本地识别 → segment 事件回填字幕。
 * 音频从不落盘，文本由 main 写 meetings.sqlite。
 */
export interface MeetingAssistantState {
  /** 当前 preload/Host 是否提供会议能力。 */
  available: boolean;
  /** 正在启动/结束（按钮防重入）。 */
  busy: boolean;
  meeting: MeetingRecord | null;
  capture: MeetingCaptureStatus | null;
  segments: MeetingSegment[];
  /** 本地错误是 i18n key（`meeting.error.*`），后端错误是原文。 */
  error: string | null;
  /** 系统回放是否降级（不可用/权限不足时只录麦克风）。 */
  systemAudioDegraded: boolean;
  /** 语音转写是否就绪（null = 正在检查）；未就绪时会议可录但不出字幕。 */
  engineReady: boolean | null;
  start: (options?: { title?: string; sourceApp?: string; language?: string }) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  end: () => Promise<void>;
  clearError: () => void;
}

const MeetingAssistantContext = createContext<MeetingAssistantState | null>(null);

export function useMeetingAssistant(): MeetingAssistantState {
  const value = useContext(MeetingAssistantContext);
  if (!value) {
    throw new Error("useMeetingAssistant must be used inside MeetingAssistantProvider");
  }
  return value;
}

/** 侧栏等可独立渲染的组件用可选版本：没有 Provider 时返回 null，不抛错。 */
export function useOptionalMeetingAssistant(): MeetingAssistantState | null {
  return useContext(MeetingAssistantContext);
}

/**
 * 会议采集的麦克风：优先 meetingSettings.micDeviceId；未配置时跟随「设置 › 语音」选择的设备
 * （localStorage `quin-voice-mic-device`）。否则系统默认设备可能是虚拟声卡（CABLE Output）
 * 等静音输入，会议会录到 0 条字幕。
 */
const VOICE_MIC_STORAGE_KEY = "quin-voice-mic-device";
function resolveMeetingMicDeviceId(configured?: string): string | undefined {
  const trimmed = configured?.trim();
  if (trimmed) return trimmed;
  try {
    return window.localStorage.getItem(VOICE_MIC_STORAGE_KEY)?.trim() || undefined;
  } catch {
    return undefined;
  }
}

/** 设备枚举失败/设备拔出时回落到系统默认设备，与语音输入同一策略。 */
async function openMicrophone(deviceId?: string): Promise<MediaStream> {
  const mediaDevices = navigator.mediaDevices;
  if (!mediaDevices?.getUserMedia) throw new Error("meeting.error.unsupported");
  if (deviceId) {
    try {
      return await mediaDevices.getUserMedia({ audio: { deviceId: { exact: deviceId } } });
    } catch {
      // 选中的设备已拔出/被占用：退回系统默认，而不是让会议开不起来。
    }
  }
  return await mediaDevices.getUserMedia({ audio: true });
}

/**
 * 系统回放：Electron 的 `setDisplayMediaRequestHandler` 在会议开始前已安装
 * （main 侧 `MeetingStart` 里 arm）。只保留音频轨，视频轨立刻停掉。
 * 平台不支持 / 用户拒绝时返回 null，由调用方降级为仅麦克风并明示。
 */
async function openSystemAudio(): Promise<MediaStream | null> {
  const mediaDevices = navigator.mediaDevices;
  if (!mediaDevices?.getDisplayMedia) return null;
  try {
    const stream = await mediaDevices.getDisplayMedia({ audio: true, video: true });
    for (const track of stream.getVideoTracks()) track.stop();
    if (stream.getAudioTracks().length === 0) {
      for (const track of stream.getTracks()) track.stop();
      return null;
    }
    return stream;
  } catch (error) {
    logger.warn("[meeting] 系统回放采集不可用，降级为仅麦克风", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

function useMeetingAssistantState(): MeetingAssistantState {
  const platform = useOptionalPlatform();
  const { intl } = useQuinIntl();
  const { settings } = useSettings();
  const openSettingsTab = useOptionalTabStore((state) => state.openSettingsTab);
  const [meeting, setMeeting] = useState<MeetingRecord | null>(null);
  const [capture, setCapture] = useState<MeetingCaptureStatus | null>(null);
  const [segments, setSegments] = useState<MeetingSegment[]>([]);
  const [engineReady, setEngineReady] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [systemAudioDegraded, setSystemAudioDegraded] = useState(false);
  const micTapRef = useRef<MeetingPcmTap | null>(null);
  const remoteTapRef = useRef<MeetingPcmTap | null>(null);
  const meetingIdRef = useRef<string | null>(null);

  const available =
    platform?.meetingStart !== undefined &&
    platform.meetingFeedAudio !== undefined &&
    platform.meetingSetStatus !== undefined;

  // 转写就绪来源：本地转写开启看本地引擎；否则看是否有可用的「语音识别（ASR）」能力 provider。
  const { localTranscriptionEnabled, providerView, remoteAsrReady, recordingReady } =
    useMeetingTranscriptionReadiness(settings);

  const releaseLocalAudio = useCallback(() => {
    micTapRef.current?.stop();
    remoteTapRef.current?.stop();
    micTapRef.current = null;
    remoteTapRef.current = null;
  }, []);

  useEffect(() => releaseLocalAudio, [releaseLocalAudio]);

  // 实时事件：状态、片段、错误。
  useEffect(() => {
    if (!platform?.onMeetingEvent) return;
    const handleAutoEnd = createMeetingAutoEndNoticeHandler(intl, platform, meetingIdRef);
    const unsubscribe = platform.onMeetingEvent((event: MeetingCaptureEvent) => {
      if (event.kind === "status") {
        setCapture(event.status);
        if (event.status.status !== "ended") return;
        // main 侧收敛为 ended（自动结束/退出/重启恢复）：对齐 end()，释放本地音频并清掉当前会议引用。
        if (meetingIdRef.current === event.status.meetingId) {
          releaseLocalAudio();
          meetingIdRef.current = null;
        }
        // 音频已释放：活跃标志置 false，保留 durationMs 等展示字段。
        setCapture({ ...event.status, localAudioActive: false, remoteAudioActive: false });
        setMeeting((current) =>
          current?.id === event.status.meetingId ? { ...current, status: "ended" } : current,
        );
        return;
      }
      if (event.kind === "segment") {
        setSegments((current) =>
          current.some((segment) => segment.id === event.segment.id)
            ? current
            : [...current, event.segment],
        );
        return;
      }
      if (handleAutoEnd(event)) return;
      setError(event.message);
    });
    return unsubscribe;
  }, [intl, platform, releaseLocalAudio]);

  const start = useCallback(
    async (options?: { title?: string; sourceApp?: string; language?: string }) => {
      if (!platform?.meetingStart || !platform.meetingFeedAudio) {
        setError("meeting.error.unsupported");
        return;
      }
      if (busy) return;
      // 语音识别未配置时不直接开始录制，提示先到设置页完成配置。
      if (!recordingReady) {
        toast(intl.formatMessage({ id: "chat.composer.voice.notConfigured" }), {
          variant: "warning",
          durationMs: 6000,
          dedupeKey: "meeting-not-configured",
          actionLabel: intl.formatMessage({ id: "chat.composer.voice.goSettings" }),
          onAction: () => {
            setPendingSettingsSection("voice");
            openSettingsTab?.();
          },
        });
        return;
      }
      setBusy(true);
      setError(null);
      setSystemAudioDegraded(false);
      let created: MeetingRecord | null = null;
      try {
        // 先取会议设置：启动时需要把识别语言提示带给 main；后面的麦克风/系统回放也复用同一份。
        const meetingSettings = platform.meetingSettings
          ? await platform.meetingSettings().catch(() => null)
          : null;
        const requestedLanguage = options?.language ?? meetingSettings?.language;
        created = await platform.meetingStart({
          ...options,
          ...(requestedLanguage ? { language: requestedLanguage } : {}),
        });
        meetingIdRef.current = created.id;
        setMeeting(created);
        setSegments([]);

        const micStream = await openMicrophone(
          resolveMeetingMicDeviceId(meetingSettings?.micDeviceId),
        );
        const micTap = new MeetingPcmTap({
          stream: micStream,
          source: "local",
          onChunk: (source, samples) => {
            const meetingId = meetingIdRef.current;
            if (!meetingId) return;
            void Promise.resolve(
              platform.meetingFeedAudio?.({ meetingId, source, samples }),
            ).catch((cause) => {
              logger.warn("[meeting] 麦克风 PCM 发送失败", {
                error: cause instanceof Error ? cause.message : String(cause),
              });
            });
          },
        });
        micTap.start();
        micTapRef.current = micTap;

        if (meetingSettings?.captureSystemAudio !== false) {
          const remoteStream = await openSystemAudio();
          if (!remoteStream) {
            setSystemAudioDegraded(true);
          } else {
            const remoteTap = new MeetingPcmTap({
              stream: remoteStream,
              source: "remote",
              onChunk: (source, samples) => {
                const meetingId = meetingIdRef.current;
                if (!meetingId) return;
                void Promise.resolve(
                  platform.meetingFeedAudio?.({ meetingId, source, samples }),
                ).catch(() => {
                  // 系统回放中断不改会议状态：单路降级仍可用，状态条会显示 remote 未活动。
                });
              },
            });
            remoteTap.start();
            remoteTapRef.current = remoteTap;
          }
        }
      } catch (cause) {
        releaseLocalAudio();
        meetingIdRef.current = null;
        if (created && platform.meetingSetStatus) {
          await platform.meetingSetStatus({ meetingId: created.id, action: "end" }).catch(
            () => undefined,
          );
        }
        const message = cause instanceof Error ? cause.message : String(cause);
        setError(message.startsWith("meeting.") ? message : message || "meeting.error.startFailed");
        setMeeting(null);
      } finally {
        setBusy(false);
      }
    },
    [busy, intl, openSettingsTab, platform, recordingReady, releaseLocalAudio],
  );

  const pause = useCallback(async () => {
    const meetingId = meetingIdRef.current;
    if (!meetingId || !platform?.meetingSetStatus) return;
    // 暂停即释放设备：麦克风指示器熄灭，系统回放也停下。
    releaseLocalAudio();
    await platform.meetingSetStatus({ meetingId, action: "pause" });
    setMeeting((current) => (current ? { ...current, status: "paused" } : current));
  }, [platform, releaseLocalAudio]);

  const resume = useCallback(async () => {
    const meetingId = meetingIdRef.current;
    if (!meetingId || !platform?.meetingSetStatus || !platform.meetingFeedAudio) return;
    // resume 不重传 language：main 端的会议记录在 start 时已经保存了语言提示。
    await platform.meetingSetStatus({ meetingId, action: "resume" });
    setMeeting((current) => (current ? { ...current, status: "recording" } : current));
    setSystemAudioDegraded(false);
    try {
      const settings = await platform.meetingSettings?.().catch(() => null);
      const micStream = await openMicrophone(resolveMeetingMicDeviceId(settings?.micDeviceId));
      const micTap = new MeetingPcmTap({
        stream: micStream,
        source: "local",
        onChunk: (source, samples) => {
          const currentId = meetingIdRef.current;
          if (!currentId) return;
          void Promise.resolve(
            platform.meetingFeedAudio?.({ meetingId: currentId, source, samples }),
          ).catch(() => undefined);
        },
      });
      micTap.start();
      micTapRef.current = micTap;
      if (settings?.captureSystemAudio !== false) {
        const remoteStream = await openSystemAudio();
        if (!remoteStream) {
          setSystemAudioDegraded(true);
        } else {
          const remoteTap = new MeetingPcmTap({
            stream: remoteStream,
            source: "remote",
            onChunk: (source, samples) => {
              const currentId = meetingIdRef.current;
              if (!currentId) return;
              void Promise.resolve(
                platform.meetingFeedAudio?.({ meetingId: currentId, source, samples }),
              ).catch(() => undefined);
            },
          });
          remoteTap.start();
          remoteTapRef.current = remoteTap;
        }
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message.startsWith("meeting.") ? message : message || "meeting.error.micUnavailable");
    }
  }, [platform]);

  const end = useCallback(async () => {
    const meetingId = meetingIdRef.current;
    releaseLocalAudio();
    meetingIdRef.current = null;
    setCapture(null);
    if (!meetingId || !platform?.meetingSetStatus) return;
    setBusy(true);
    try {
      await platform.meetingSetStatus({ meetingId, action: "end" });
      setMeeting((current) =>
        current ? { ...current, status: "ended", endedAtMs: Date.now() } : current,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }, [platform, releaseLocalAudio]);

  const clearError = useCallback(() => setError(null), []);

  /**
   * 转写就绪状态：会议页底部/设置页都要在**未录制时**也能看到真实状态。
   * 之前读的是录制快照（capture.engineReady），没在录时永远是 null，界面停在「正在检查」。
   * 这里在挂载与窗口重新获得焦点时查询（用户可能刚在设置里下载完引擎）。
   * 关闭本地转写时改看是否有可用的 ASR 能力 provider；真正的 Key/端点就绪由
   * main 启动采集时判定（capture.engineReady）。
   */
  useEffect(() => {
    let cancelled = false;
    const refresh = (): void => {
      if (!settings) {
        setEngineReady(null);
        return;
      }
      if (!localTranscriptionEnabled) {
        setEngineReady(providerView === null ? null : remoteAsrReady);
        return;
      }
      if (!platform?.voiceEngineStatus) {
        setEngineReady(false);
        return;
      }
      void platform
        .voiceEngineStatus()
        .then((status) => {
          if (!cancelled) setEngineReady(status.ready);
        })
        .catch(() => {
          if (!cancelled) setEngineReady(false);
        });
    };
    refresh();
    const onFocus = (): void => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
    };
  }, [localTranscriptionEnabled, platform, providerView, remoteAsrReady, settings]);

  // P2 检测提示：只提示，用户点「开始记录」才创建会话（绝不自动录）。
  useEffect(() => {
    if (!platform?.onMeetingDetected) return;
    return platform.onMeetingDetected((payload) => {
      if (meetingIdRef.current) return;
      toast(intl.formatMessage({ id: "meeting.detect.prompt" }, { app: payload.appName }), {
        actionLabel: intl.formatMessage({ id: "meeting.detect.start" }),
        // 窗口标题命中时直接作为会议标题（main 侧无 title 才生成默认标题）。
        onAction: () => void start({ sourceApp: payload.appName, ...(payload.windowTitle ? { title: payload.windowTitle } : {}) }),
        dedupeKey: `meeting-detect:${payload.appName}`,
        durationMs: 12_000,
      });
    });
  }, [intl, platform, start]);

  return useMemo(
    () => ({
      available,
      busy,
      meeting,
      capture,
      segments,
      error,
      systemAudioDegraded,
      engineReady,
      start,
      pause,
      resume,
      end,
      clearError,
    }),
    [
      available,
      busy,
      meeting,
      capture,
      segments,
      error,
      systemAudioDegraded,
      engineReady,
      start,
      pause,
      resume,
      end,
      clearError,
    ],
  );
}

export function MeetingAssistantProvider({ children }: { children: ReactNode }) {
  const value = useMeetingAssistantState();
  return (
    <MeetingAssistantContext.Provider value={value}>{children}</MeetingAssistantContext.Provider>
  );
}
