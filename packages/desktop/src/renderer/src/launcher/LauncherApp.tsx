/* eslint-disable max-lines -- 启动器需要把窗口事件、听写、提交、mini 与内嵌截图串在同一个状态机里。 */
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { playLauncherSound } from "@quin/ui";
import {
  LAUNCHER_CAPSULE_WIDTH,
  encodeMonoPcm16Wav,
  type LauncherRelocatePayload,
  type LauncherRuntimeState,
  type LauncherSlashCommandOption,
  type LauncherSubmitAttachment,
  type LauncherSubmitTaskPayload,
  type ScreenshotCaptureStartPayload,
} from "@quin/shared";
import { createPageTranslator, pageId } from "../pageRuntime.js";
import { CaptureSurface, type CaptureApi } from "../capture/CaptureSurface.js";
import { LauncherComposer } from "./LauncherComposer.js";
import { LauncherOnboarding } from "./LauncherOnboarding.js";
import { MiniCapsule } from "./MiniCapsule.js";

interface Layout {
  left: number;
  bottom: number;
}

interface DictationSession {
  stream: MediaStream;
  recorder: MediaRecorder;
  chunks: Blob[];
  token: number;
  micDeviceId?: string;
  micLabel?: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** 与主窗口语音输入 / 会议助手共用同一个麦克风偏好（`quin-voice-mic-device`）。 */
function preferredMicDeviceId(): string | undefined {
  try {
    return window.localStorage.getItem("quin-voice-mic-device")?.trim() || undefined;
  } catch {
    return undefined;
  }
}

/**
 * 打开麦克风：优先设置 › 语音里选中的设备，失败（设备已拔出/被占用）退回系统默认。
 * 系统默认设备可能是虚拟声卡（CABLE Output）等静音输入，直接 `{ audio: true }` 会录到静音。
 */
async function openLauncherMicrophone(): Promise<MediaStream> {
  const mediaDevices = navigator.mediaDevices;
  const deviceId = preferredMicDeviceId();
  if (deviceId) {
    try {
      return await mediaDevices.getUserMedia({ audio: { deviceId: { exact: deviceId } } });
    } catch {
      // 选中的设备不可用：退回系统默认设备。
    }
  }
  return await mediaDevices.getUserMedia({ audio: true });
}

interface LauncherDragTracker {
  anchor: { x: number; y: number };
  current: { x: number; y: number };
  released: boolean;
}

export function LauncherApp() {
  const api = window.launcherAPI;
  const t = useMemo(() => createPageTranslator(), []);
  const [runtime, setRuntime] = useState<LauncherRuntimeState | null>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [show, setShow] = useState(false);
  const [mini, setMini] = useState(false);
  const [onboarding, setOnboarding] = useState(false);
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<LauncherSubmitAttachment[]>([]);
  const [workspacePath, setWorkspacePath] = useState("");
  const [dictating, setDictating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [captureStart, setCaptureStart] = useState<
    (Pick<ScreenshotCaptureStartPayload, "displayId" | "delaySeconds" | "soundEnabled"> & {
      dragTracker?: LauncherDragTracker;
    }) | null
  >(null);
  const [miniTarget, setMiniTarget] = useState<{
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
  } | null>(null);
  const [slashCommands, setSlashCommands] = useState<LauncherSlashCommandOption[]>([]);
  const [inlineNotice, setInlineNotice] = useState<{
    message: string;
    tone: "success" | "warning" | "info";
  } | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [pointerOverInteractive, setPointerOverInteractive] = useState(false);
  const [dragHintDismissed, setDragHintDismissed] = useState(false);
  const inlineNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const generationRef = useRef(0);
  const showRef = useRef(false);
  const miniRef = useRef(false);
  const runtimeRef = useRef<LauncherRuntimeState | null>(null);
  const workspaceRef = useRef("");
  const textRef = useRef("");
  const attachmentsRef = useRef<LauncherSubmitAttachment[]>([]);
  const dictatingRef = useRef(false);
  const captureStartRef = useRef<typeof captureStart>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dictationSessionRef = useRef<DictationSession | null>(null);
  const dictationDesiredRef = useRef(false);
  const dictationTokenRef = useRef(0);
  const viewedOnboardingRef = useRef(false);
  const onboardingRef = useRef(false);
  const focusLoopRef = useRef<number | null>(null);

  showRef.current = show;
  miniRef.current = mini;
  onboardingRef.current = onboarding;
  runtimeRef.current = runtime;
  workspaceRef.current = workspacePath;
  textRef.current = text;
  attachmentsRef.current = attachments;
  dictatingRef.current = dictating;
  captureStartRef.current = captureStart;

  const projects = runtime?.projects ?? [];

  // 输入 `/...` 时按当前工作区向 Host 查询斜杠命令（工作区 Agent 预热后会推送列表，短超时即回空）。
  useEffect(() => {
    if (!/^\/[^\s]*$/.test(text) || !workspacePath) {
      setSlashCommands([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void api
        .listSlashCommands({ requestId: pageId("slash"), workspacePath })
        .then((result) => {
          if (cancelled) return;
          setSlashCommands(result.ok ? result.commands ?? [] : []);
        })
        .catch(() => {
          if (!cancelled) setSlashCommands([]);
        });
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [api, text, workspacePath]);

  /** 追加一个附件（拖拽 / 粘贴 / 截图回填共用）。 */
  const appendAttachment = useCallback((attachment: LauncherSubmitAttachment) => {
    setAttachments((current) => {
      const next = [...current, attachment];
      attachmentsRef.current = next;
      return next;
    });
  }, []);

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const focusTextarea = useCallback(() => {
    // 参考 Kimi：只在 document 已获得焦点时才 focus 输入框；窗口刚从后台唤起时
    // `show` 事件可能先于系统激活到达，逐帧重试直到窗口真正拿到焦点并聚焦成功。
    // 一旦启动器隐藏/进入 mini/截图立即停止，不会在隐藏后把焦点抢回来。
    if (focusLoopRef.current !== null) cancelAnimationFrame(focusLoopRef.current);
    let attempts = 0;
    const tryFocus = () => {
      focusLoopRef.current = null;
      if (!showRef.current || miniRef.current || captureStartRef.current !== null) return;
      const textarea = textareaRef.current;
      if (textarea && document.hasFocus()) {
        textarea.focus({ preventScroll: true });
        if (document.activeElement === textarea) return;
      }
      if (attempts >= 90) return;
      attempts += 1;
      focusLoopRef.current = requestAnimationFrame(tryFocus);
    };
    focusLoopRef.current = requestAnimationFrame(tryFocus);
  }, []);

  useEffect(
    () => () => {
      if (focusLoopRef.current !== null) cancelAnimationFrame(focusLoopRef.current);
      focusLoopRef.current = null;
    },
    [],
  );

  /** 退出动画结束后让主进程隐藏窗口。 */
  const hideLauncher = useCallback(
    (options?: { silentKeepInput?: boolean }) => {
      clearHideTimer();
      setShow(false);
      setMini(false);
      setOnboarding(false);
      const finish = () => {
        void api.hide(generationRef.current).catch(() => undefined);
        if (!options?.silentKeepInput) {
          setText("");
          setAttachments([]);
        }
      };
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      exitTimerRef.current = setTimeout(finish, 180);
    },
    [api],
  );

  const showLauncherNotice = useCallback(
    (
      message: string,
      options?: { variant?: "success" | "warning" | "info" | "error"; tone?: "success" | "warning" | "info" },
    ) => {
      const rawTone = options?.variant ?? options?.tone ?? "info";
      const tone = rawTone === "success" ? "success" : rawTone === "warning" || rawTone === "error" ? "warning" : "info";
      setInlineNotice({ message, tone });
      if (inlineNoticeTimerRef.current) clearTimeout(inlineNoticeTimerRef.current);
      inlineNoticeTimerRef.current = setTimeout(() => {
        inlineNoticeTimerRef.current = null;
        setInlineNotice(null);
      }, 2400);
    },
    [],
  );

  const showLauncherFrame = useCallback((nextLayout: Layout | null) => {
    if (nextLayout) setLayout(nextLayout);
    setShow(true);
  }, []);

  // 启动器可见时空白区域显示十字光标，提示可拖拽截图。
  useEffect(() => {
    if (typeof document === "undefined") return;
    const active =
      show &&
      !mini &&
      !captureStart &&
      !onboarding &&
      runtime?.dragCaptureEnabled !== false;
    document.body.style.cursor = active ? "crosshair" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [captureStart, mini, onboarding, runtime?.dragCaptureEnabled, show]);

  // 鼠标移出启动器对话框时，「拖拽截图」提示跟随十字光标下方显示（对齐 Kimi）。
  useEffect(() => {
    if (!show || mini || captureStart) return;
    let raf = 0;
    let latest: { x: number; y: number; over: boolean } | null = null;
    const flush = () => {
      raf = 0;
      if (!latest) return;
      setPointer({ x: latest.x, y: latest.y });
      setPointerOverInteractive(latest.over);
    };
    const onPointerMove = (event: PointerEvent) => {
      const target = event.target;
      const over =
        target instanceof Element &&
        Boolean(
          target.closest("[data-launcher-interactive='true'], [data-radix-popper-content-wrapper]"),
        );
      latest = { x: event.clientX, y: event.clientY, over };
      if (!raf) raf = requestAnimationFrame(flush);
    };
    window.addEventListener("pointermove", onPointerMove, true);
    return () => {
      window.removeEventListener("pointermove", onPointerMove, true);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [captureStart, mini, show]);

  // ---------------------------------------------------------------------------
  // 主进程事件订阅
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let disposed = false;
    void (async () => {
      try {
        const state = await api.getState();
        if (disposed) return;
        setRuntime(state);
        setWorkspacePath((current) => current || state.defaultWorkspacePath || state.projects?.[0]?.path || "");
      } catch {
        // 状态读取失败不阻塞唤起；后续点选项目/提交仍会用默认值尝试。
      }
    })();
    void api.rendererReady();
    void api.capture.rendererReady();

    const unsubSummon = api.onSummon((payload) => {
      clearHideTimer();
      setDragHintDismissed(false);
      const rect = payload.rect;
      const nextLayout: Layout = {
        left: Math.round(rect.x + (rect.width - LAUNCHER_CAPSULE_WIDTH) / 2),
        bottom: payload.windowSize.height - (rect.y + rect.height) + 120,
      };
      generationRef.current = payload.summonGeneration;
      setMini(false);
      setMiniTarget(null);
      setCaptureStart(null);
      setOnboarding(Boolean(payload.onboardingCard) && !viewedOnboardingRef.current);
      showLauncherFrame(nextLayout);
      focusTextarea();
      // 每次唤起都重新读取最新状态：默认选中最近一次的项目（没有则「不在项目中工作」）。
      void api
        .getState()
        .then((state) => {
          setRuntime(state);
          const nextWorkspace = state.defaultWorkspacePath ?? state.conversationWorkspacePath ?? "";
          setWorkspacePath(nextWorkspace);
          workspaceRef.current = nextWorkspace;
        })
        .catch(() => undefined);
    });
    const unsubWillHide = api.onWillHide((payload) => {
      clearHideTimer();
      generationRef.current = payload.generation;
      setShow(false);
      setMini(false);
      setTimeout(() => {
        void api.hide(payload.generation).catch(() => undefined);
        setText("");
        setAttachments([]);
      }, 180);
    });
    const unsubRelocate = api.onRelocate((payload: LauncherRelocatePayload) => {
      const rect = payload.rect;
      setLayout({
        left: Math.round(rect.x + (rect.width - LAUNCHER_CAPSULE_WIDTH) / 2),
        bottom: payload.windowSize.height - (rect.y + rect.height) + 120,
      });
    });
    const unsubResummon = api.onResummon(() => {
      clearHideTimer();
      setMini(false);
      setShow(true);
      focusTextarea();
    });
    const unsubToast = api.onToast((payload) => {
      showLauncherNotice(payload.message, {
        variant: payload.tone === "error" ? "warning" : payload.tone === "success" ? "success" : "info",
      });
    });
    const unsubDictation = api.onDictation((payload) => {
      if (payload.active) void startDictationRef.current();
      else stopDictationRef.current();
    });
    const unsubAttach = api.onAttach((payload) => {
      appendAttachment(payload.attachment);
    });
    const unsubCapture = api.capture.onCaptureStart((payload) => {
      setCaptureStart({
        displayId: payload.displayId,
        delaySeconds: payload.delaySeconds,
        soundEnabled: payload.soundEnabled,
      });
    });
    return () => {
      disposed = true;
      unsubSummon();
      unsubWillHide();
      unsubRelocate();
      unsubResummon();
      unsubToast();
      unsubDictation();
      unsubAttach();
      unsubCapture();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 事件订阅只在挂载时建立一次。
  }, []);

  useEffect(() => {
    return () => {
      clearHideTimer();
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (inlineNoticeTimerRef.current) clearTimeout(inlineNoticeTimerRef.current);
      const session = dictationSessionRef.current;
      dictationSessionRef.current = null;
      if (session) {
        try {
          session.recorder.stop();
        } catch {
          // 忽略停止异常。
        }
        session.stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // 拖拽文件 / 粘贴图片：在启动器可见时挂到窗口上（拖入任意位置都算）。
  useEffect(() => {
    if (!show || mini || captureStart) return;
    const appendFile = async (file: File) => {
      const path = api.pathForFile(file);
      if (path) {
        // 有真实本地路径的（资源管理器拖入/复制的文件）直接按文件引用，避免把大文件读成 base64。
        appendAttachment({
          kind: "file",
          path,
          name: file.name || path.split(/[\\/]/).filter(Boolean).pop() || path,
          ...(file.type ? { mimeType: file.type } : {}),
        });
        return;
      }
      if (!file.type.startsWith("image/")) return;
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      if (!dataUrl.startsWith("data:image/")) return;
      appendAttachment({
        kind: "image",
        dataUrl,
        name: file.name || `pasted-${Date.now()}.png`,
        mimeType: file.type || "image/png",
      });
    };
    const onDragOver = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    };
    const onDrop = (event: DragEvent) => {
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length === 0) return;
      event.preventDefault();
      for (const file of files) void appendFile(file);
    };
    const onPaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length === 0) return;
      event.preventDefault();
      for (const file of files) void appendFile(file);
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("paste", onPaste);
    };
  }, [api, appendAttachment, captureStart, mini, show]);

  useEffect(() => {
    if (show && !mini && !captureStart) focusTextarea();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只跟随可见/视图切换重新聚焦。
  }, [show, mini, captureStart, onboarding]);

  // 窗口真正获得系统焦点时（右 Alt 唤起、从后台切回），确保光标落在启动器输入框里，
  // 而不是停留在主窗口或其它输入框中。监听常驻：不能只在 show=true 时挂，
  // 否则系统焦点事件可能早于 React 提交 show 状态到达而漏掉。
  useEffect(() => {
    const onWindowFocus = () => {
      if (showRef.current && !miniRef.current && captureStartRef.current === null) {
        focusTextarea();
      }
    };
    window.addEventListener("focus", onWindowFocus);
    return () => window.removeEventListener("focus", onWindowFocus);
  }, [focusTextarea]);

  // 启动器内任意空白处拖拽即进入截图（对齐 Kimi 启动器）；由设置 › 启动器 › 拖动截图 开关控制。
  useEffect(() => {
    if (!show || mini || captureStart || onboarding) return;
    if (runtimeRef.current?.dragCaptureEnabled === false) return;
    let tracking: LauncherDragTracker | null = null;
    let started = false;
    const isInteractive = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest("[data-launcher-interactive='true'], [data-radix-popper-content-wrapper]"),
      );
    };
    const attachTracker = (tracker: LauncherDragTracker) => {
      const onTrackerMove = (event: PointerEvent) => {
        tracker.current = { x: event.clientX, y: event.clientY };
      };
      const onTrackerUp = (event: PointerEvent) => {
        tracker.current = { x: event.clientX, y: event.clientY };
        tracker.released = true;
        window.removeEventListener("pointermove", onTrackerMove, true);
        window.removeEventListener("pointerup", onTrackerUp, true);
      };
      window.addEventListener("pointermove", onTrackerMove, true);
      window.addEventListener("pointerup", onTrackerUp, true);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || isInteractive(event.target)) return;
      tracking = {
        anchor: { x: event.clientX, y: event.clientY },
        current: { x: event.clientX, y: event.clientY },
        released: false,
      };
      started = false;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!tracking) return;
      tracking.current = { x: event.clientX, y: event.clientY };
      if (started) return;
      if (
        Math.abs(event.clientX - tracking.anchor.x) < 3 &&
        Math.abs(event.clientY - tracking.anchor.y) < 3
      ) {
        return;
      }
      started = true;
      const tracker = tracking;
      attachTracker(tracker);
      setOnboarding(false);
      setCaptureStart({
        soundEnabled: runtimeRef.current?.soundEnabled !== false,
        dragTracker: tracker,
      });
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!tracking) return;
      tracking.current = { x: event.clientX, y: event.clientY };
      tracking.released = true;
      if (!started) {
        tracking = null;
        // 空白处单击未拖拽：收起启动器，让其它应用可继续操作。
        hideLauncher();
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerUp, true);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", onPointerUp, true);
    };
  }, [captureStart, hideLauncher, mini, onboarding, show]);

  // ---------------------------------------------------------------------------
  // 听写（长按热键或麦克风按钮）
  // ---------------------------------------------------------------------------
  const finishDictationTranscribe = useCallback(
    async (session: DictationSession) => {
      try {
        if (session.chunks.length === 0) return;
        const mimeType = session.recorder.mimeType || "audio/webm";
        const blob = new Blob(session.chunks, { type: mimeType });
        if (blob.size === 0) return;
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const extension = mimeType.includes("mp4") ? "m4a" : "webm";
        // 本地语音引擎走 16 kHz 单声道 Float32：用 OfflineAudioContext 解码并重采样。
        // 同时编码成 16-bit PCM WAV 作为远程上传载荷：DeepSeek ASR 只接受 WAV / Ogg Opus，
        // 浏览器录音默认的 WebM 会被拒（与主窗口语音输入同一条音频适配）。
        let samplesBase64: string | undefined;
        let sampleRate: number | undefined;
        let wavBase64: string | undefined;
        let wavByteLength: number | undefined;
        try {
          const context = new OfflineAudioContext(1, 1, 16_000);
          const decoded = await context.decodeAudioData(bytes.slice().buffer);
          const channel = decoded.getChannelData(0);
          const ratio = decoded.sampleRate / 16_000;
          const length = Math.max(1, Math.floor(channel.length / ratio));
          const resampled = new Float32Array(length);
          for (let index = 0; index < length; index += 1) {
            const position = index * ratio;
            const left = Math.floor(position);
            const right = Math.min(left + 1, channel.length - 1);
            const fraction = position - left;
            resampled[index] = (channel[left] ?? 0) * (1 - fraction) + (channel[right] ?? 0) * fraction;
          }
          samplesBase64 = bytesToBase64(new Uint8Array(resampled.buffer));
          sampleRate = 16_000;
          const wav = encodeMonoPcm16Wav(resampled, 16_000);
          wavBase64 = bytesToBase64(wav);
          wavByteLength = wav.byteLength;
        } catch {
          // 解码失败时仅走远程路径；本地引擎会提示未提供采样。
        }
        const result = await api.transcribeVoice({
          requestId: pageId("dict"),
          audioBase64: wavBase64 ?? bytesToBase64(bytes),
          byteLength: wavByteLength ?? bytes.byteLength,
          extension: wavBase64 !== undefined ? "wav" : extension,
          ...(samplesBase64 ? { samplesBase64, sampleRate } : {}),
          ...(session.micDeviceId ? { micDeviceId: session.micDeviceId } : {}),
          ...(session.micLabel ? { micLabel: session.micLabel } : {}),
        });
        if (result.ok) {
          const spoken = (result.text ?? "").trim();
          if (spoken) {
            setText((current) => {
              const next = current ? `${current}${current.endsWith(" ") ? "" : " "}${spoken}` : spoken;
              textRef.current = next;
              return next;
            });
          }
          // 无识别结果时与 Kimi 一致：静默忽略，不弹提示。
        } else {
          showLauncherNotice(result.error || t("launcher.dictation.failed"), {
            variant: "warning",
          });
        }
      } catch (error) {
        showLauncherNotice(error instanceof Error ? error.message : t("launcher.dictation.failed"), {
          variant: "warning",
        });
      }
    },
    [api, t],
  );

  const startDictation = useCallback(async () => {
    if (dictatingRef.current) return;
    dictationDesiredRef.current = true;
    const token = ++dictationTokenRef.current;
    try {
      const stream = await openLauncherMicrophone();
      if (token !== dictationTokenRef.current || !dictationDesiredRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(
        (candidate) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(candidate),
      );
      const recorder = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };
      const micTrack = stream.getAudioTracks()[0];
      const micSettings = micTrack?.getSettings();
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        void finishDictationTranscribe({
          stream,
          recorder,
          chunks,
          token,
          ...(micSettings?.deviceId ? { micDeviceId: micSettings.deviceId } : {}),
          ...(micTrack?.label ? { micLabel: micTrack.label } : {}),
        });
      };
      recorder.start();
      dictationSessionRef.current = {
        stream,
        recorder,
        chunks,
        token,
        ...(micSettings?.deviceId ? { micDeviceId: micSettings.deviceId } : {}),
        ...(micTrack?.label ? { micLabel: micTrack.label } : {}),
      };
      setDictating(true);
      playLauncherSound("dictation-start", runtimeRef.current?.soundEnabled !== false);
    } catch (error) {
      dictationDesiredRef.current = false;
      setDictating(false);
      showLauncherNotice(t("launcher.dictation.micError"), { variant: "warning" });
      void error;
    }
  }, [finishDictationTranscribe, t]);

  const stopDictation = useCallback(() => {
    dictationDesiredRef.current = false;
    dictationTokenRef.current += 1;
    const session = dictationSessionRef.current;
    dictationSessionRef.current = null;
    if (dictatingRef.current) {
      setDictating(false);
      playLauncherSound("dictation-stop", runtimeRef.current?.soundEnabled !== false);
    }
    if (!session) return;
    try {
      if (session.recorder.state !== "inactive") session.recorder.stop();
      else session.stream.getTracks().forEach((track) => track.stop());
    } catch {
      session.stream.getTracks().forEach((track) => track.stop());
    }
  }, []);

  const startDictationRef = useRef(startDictation);
  const stopDictationRef = useRef(stopDictation);
  startDictationRef.current = startDictation;
  stopDictationRef.current = stopDictation;

  const toggleDictation = useCallback(() => {
    if (dictatingRef.current || dictationDesiredRef.current) stopDictation();
    else void startDictation();
  }, [startDictation, stopDictation]);

  // ---------------------------------------------------------------------------
  // 附件 / 提交
  // ---------------------------------------------------------------------------
  const pickFiles = useCallback(async () => {
    try {
      const paths = await api.capture.pickFiles();
      if (!paths || paths.length === 0) return;
      setAttachments((current) => {
        const next = [...current];
        for (const path of paths) {
          const name = path.split(/[\\/]/).filter(Boolean).pop() ?? path;
          if (next.some((item) => item.kind === "file" && item.path === path)) continue;
          next.push({ kind: "file", path, name });
        }
        attachmentsRef.current = next;
        return next;
      });
    } catch (error) {
      showLauncherNotice(error instanceof Error ? error.message : t("launcher.pickFileFailed"), {
        variant: "warning",
      });
    }
  }, [api, t]);

  const submit = useCallback(async () => {
    if (submitting) return;
    const prompt = textRef.current.trim();
    const currentAttachments = attachmentsRef.current;
    if (!prompt && currentAttachments.length === 0) {
      showLauncherNotice(t("launcher.needContent"), { variant: "warning" });
      return;
    }
    if (!prompt) {
      // Host 侧首条消息要求非空文本，这里提示补充说明。
      showLauncherNotice(t("launcher.needPromptText"), { variant: "warning" });
      return;
    }
    const workspace =
      workspaceRef.current.trim() ||
      runtimeRef.current?.conversationWorkspacePath ||
      runtimeRef.current?.defaultWorkspacePath ||
      "";
    if (!workspace) {
      showLauncherNotice(t("launcher.needProject"), { variant: "warning" });
      return;
    }
    setSubmitting(true);
    try {
      const payload: LauncherSubmitTaskPayload = {
        requestId: pageId("launch"),
        prompt,
        attachments: currentAttachments,
        workspacePath: workspace,
      };
      const result = await api.submitTask(payload);
      if (result.ok && result.taskId) {
        playLauncherSound("task-complete", runtimeRef.current?.soundEnabled !== false);
        const target = {
          workspacePath: result.workspacePath || workspace,
          ...(result.workspaceIdentity ? { workspaceIdentity: result.workspaceIdentity } : {}),
          taskId: result.taskId,
        };
        setMiniTarget(target);
        // 发送成功后让主窗口打开并选中这次创建的任务，避免用户还得去左侧列表手动找。
        void api.openTask(target).catch(() => undefined);
        setMini(true);
        setText("");
        setAttachments([]);
        clearHideTimer();
        hideTimerRef.current = setTimeout(() => {
          hideTimerRef.current = null;
          hideLauncher();
        }, 5000);
      } else {
        showLauncherNotice(result.error || t("launcher.toast.submitFailed"), {
          variant: "warning",
        });
      }
    } catch (error) {
      showLauncherNotice(error instanceof Error ? error.message : t("launcher.toast.submitFailed"), {
        variant: "warning",
      });
    } finally {
      setSubmitting(false);
    }
  }, [api, hideLauncher, submitting, t]);

  const openTaskFromMini = useCallback(async () => {
    const target = miniTarget;
    clearHideTimer();
    if (target) {
      try {
        await api.openTask(target);
      } catch {
        // 导航失败不阻塞隐藏。
      }
    }
    hideLauncher();
  }, [api, hideLauncher, miniTarget]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault();
        void submit();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (dictatingRef.current) {
          stopDictation();
          return;
        }
        if (onboarding) {
          setOnboarding(false);
          void api.markOnboardingSeen().catch(() => undefined);
          return;
        }
        hideLauncher();
      }
    },
    [api, hideLauncher, onboarding, stopDictation, submit],
  );

  // ---------------------------------------------------------------------------
  // 内嵌截图
  // ---------------------------------------------------------------------------
  const launcherCaptureApi = useMemo<CaptureApi>(
    () => ({
      freeze: api.capture.freeze,
      save: api.capture.save,
      download: api.capture.download,
      copyText: api.capture.copyText,
      pin: api.capture.pin,
      ocr: api.capture.ocr,
      cancel: api.capture.cancel,
      scrollStart: api.capture.scrollStart,
      scrollStop: api.capture.scrollStop,
      onScrollState: api.capture.onScrollState,
      onScrollFrame: api.capture.onScrollFrame,
      historyList: api.capture.historyList,
      historyPin: api.capture.historyPin,
      historyDelete: api.capture.historyDelete,
    }),
    [api],
  );


  const handleAttachmentFromCapture = useCallback(
    (attachment: { dataUrl: string; name: string; mimeType: string }) => {
      setDragHintDismissed(true);
      setAttachments((current) => {
        const next: LauncherSubmitAttachment[] = [
          ...current,
          { kind: "image", dataUrl: attachment.dataUrl, name: attachment.name, mimeType: attachment.mimeType },
        ];
        attachmentsRef.current = next;
        return next;
      });
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // 视图
  // ---------------------------------------------------------------------------
  if (captureStart) {
    return (
      <div className="h-full w-full">
        <CaptureSurface
          api={launcherCaptureApi}
          t={t}
          source="launcher"
          displayId={captureStart.displayId}
          delaySeconds={captureStart.delaySeconds ?? 0}
          soundEnabled={captureStart.soundEnabled !== false}
          initialDrag={captureStart.dragTracker}
          onToast={showLauncherNotice}
          onAttachment={handleAttachmentFromCapture}
          onExit={() => setCaptureStart(null)}
        />
      </div>
    );
  }

  const positionStyle = {
    left: layout?.left ?? 0,
    bottom: layout?.bottom ?? 120,
    width: LAUNCHER_CAPSULE_WIDTH,
  };

  return (
    <div
      className="pointer-events-none fixed inset-0"
      style={{ width: "100vw", height: "100vh" }}
    >
      <div
        className={`pointer-events-auto absolute ${show ? "launcher-rise-in" : "launcher-rise-out"}`}
        style={{
          ...positionStyle,
          opacity: show ? 1 : 0,
          visibility: show ? "visible" : "hidden",
        }}
      >
        {onboarding && show && !mini ? (
          <LauncherOnboarding
            t={t}
            shortcut={runtime?.shortcut || "AltRight"}
            onStart={() => {
              viewedOnboardingRef.current = true;
              setOnboarding(false);
              void api.markOnboardingSeen().catch(() => undefined);
              focusTextarea();
            }}
          />
        ) : null}
        {mini ? (
          <MiniCapsule t={t} onOpenTask={() => void openTaskFromMini()} />
        ) : (
          <LauncherComposer
            t={t}
            projects={projects}
            slashCommands={slashCommands}
            workspacePath={workspacePath}
            onSelectWorkspace={(path) => {
              setWorkspacePath(path);
              workspaceRef.current = path;
            }}
            text={text}
            onTextChange={(value) => {
              setText(value);
              textRef.current = value;
            }}
            textareaRef={textareaRef}
            attachments={attachments}
            onRemoveAttachment={(index) => {
              setAttachments((current) => {
                const next = current.filter((_, i) => i !== index);
                attachmentsRef.current = next;
                return next;
              });
            }}
            dictating={dictating}
            submitting={submitting}
            mini={mini}
            onToggleDictation={toggleDictation}
            onPickFiles={() => void pickFiles()}
            onSubmit={() => void submit()}
            onKeyDown={onKeyDown}
            isMac={runtime?.platform === "darwin"}
            dictationShortcut={runtime?.shortcut || undefined}
            conversationWorkspacePath={runtime?.conversationWorkspacePath}
          />
        )}
        {inlineNotice && show && !mini ? (
          <div
            className={`pointer-events-none absolute left-1/2 top-full z-30 mt-3 max-w-[560px] -translate-x-1/2 whitespace-normal break-words rounded-xl border px-3 py-1 text-center text-ui-xs shadow-md ${
              inlineNotice.tone === "warning"
                ? "border-destructive/30 bg-popover text-destructive"
                : inlineNotice.tone === "success"
                  ? "border-brand/30 bg-popover text-brand"
                  : "border-border bg-popover text-popover-foreground"
            }`}
          >
            {inlineNotice.message}
          </div>
        ) : null}
      </div>
      {show &&
      !mini &&
      !onboarding &&
      !captureStart &&
      runtime?.dragCaptureEnabled !== false &&
      !dragHintDismissed &&
      pointer &&
      !pointerOverInteractive ? (
        <div
          className="pointer-events-none fixed z-10 text-ui-sm text-foreground-subtle"
          style={{ left: pointer.x + 18, top: pointer.y + 16 }}
        >
          {t("launcher.dragCaptureHint")}
        </div>
      ) : null}
    </div>
  );
}
