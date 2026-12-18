/* eslint-disable max-lines -- 截图请求、冻结帧、选区/放大镜/标注/OCR/动作共用一个交互状态机，拆开反而难以保持坐标一致性。 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  SlidersHorizontal,
  Circle,
  Copy,
  Download,
  Eraser,
  Grid2x2,
  Highlighter,
  Loader2,
  Minus,
  MousePointer2,
  Pencil,
  Pin,
  Redo2,
  ScanText,
  ScrollText,
  Square,
  Type,
  Undo2,
  X,
} from "lucide-react";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Textarea,
  playLauncherSound,
  toast,
  type StandaloneTranslate,
} from "@quin/ui";
import {
  LAUNCHER_CAPTURE_MIN_SIZE,
  isSelectionTooSmall,
  type ScreenshotCaptureStartPayload,
  type ScreenshotFreezeResult,
  type ScreenshotHistoryEntry,
  type ScreenshotOCRRequest,
  type ScreenshotOcrResult,
  type ScreenshotPinRequest,
  type ScreenshotPinResult,
  type ScreenshotRect,
  type ScreenshotSaveRequest,
  type ScreenshotSaveResult,
  type ScreenshotScrollCaptureStartRequest,
  type ScreenshotScrollFramePayload,
  type ScreenshotScrollStatePayload,
} from "@quin/shared";
import {
  ANNOTATION_COLORS,
  bytesToBase64,
  compositeSelectionToPng,
  drawAnnotation,
  normalizeAnnotationPoints,
  resolveAnnotationColor,
  type Annotation,
  type AnnotationTool,
  type Point,
} from "./annotations.js";

export interface CaptureApi {
  freeze: (request: { displayId?: number }) => Promise<ScreenshotFreezeResult>;
  save: (request: ScreenshotSaveRequest) => Promise<ScreenshotSaveResult>;
  download: (request: ScreenshotSaveRequest) => Promise<ScreenshotSaveResult>;
  copyText: (text: string) => Promise<void>;
  pin: (request: ScreenshotPinRequest) => Promise<ScreenshotPinResult>;
  ocr: (request: ScreenshotOCRRequest) => Promise<ScreenshotOcrResult>;
  cancel: () => Promise<void>;
  /** 区域录屏选区：把框选结果交给主进程（仅 source="region" 时提供）。 */
  selectRegion?: (request: { selection: ScreenshotRect }) => Promise<void>;
  scrollStart: (
    request: ScreenshotScrollCaptureStartRequest,
  ) => Promise<{ ok: boolean; error?: string }>;
  scrollStop: () => Promise<{ ok: boolean }>;
  onScrollState: (callback: (payload: ScreenshotScrollStatePayload) => void) => () => void;
  onScrollFrame: (callback: (payload: ScreenshotScrollFramePayload) => void) => () => void;
  /** 独立截图「复制后回到启动器」：把 PNG 交给主进程回填到启动器输入框。 */
  openLauncher?: (request: { png: Uint8Array }) => Promise<{ ok: boolean; error?: string }>;
  historyList: () => Promise<ScreenshotHistoryEntry[]>;
  historyPin: (id: string) => Promise<ScreenshotPinResult>;
  historyDelete: (id: string) => Promise<ScreenshotHistoryEntry[]>;
  /** 独立截图首次引导关闭后写入设置（仅独立截图入口提供）。 */
  markOnboardingSeen?: () => Promise<void>;
}

export interface CaptureSurfaceProps {
  api: CaptureApi;
  t: StandaloneTranslate;
  source: "launcher" | "standalone" | "region";
  displayId?: number;
  delaySeconds?: number;
  afterCopyAction?: ScreenshotCaptureStartPayload["afterCopyAction"];
  /** 独立截图首次引导（screenshotOnboardingSeen=false 时展示一次）。 */
  onboardingCard?: boolean;
  /** 主进程查询到的前景窗口建议选区（显示器 CSS 像素）。 */
  suggestedSelection?: ScreenshotRect;
  /** 启动器内任意空白处拖拽产生的初始轨迹（锚点、当前位置与是否已松开）。 */
  initialDrag?: {
    anchor: Point;
    current: Point;
    released: boolean;
  };
  soundEnabled?: boolean;
  /** 自定义 Toast 展示（启动器入口用于在启动器下方展示）；缺省走全局 toast。 */
  onToast?: (message: string, options?: Parameters<typeof toast>[1]) => void;
  /** 启动器入口：复制成功后回填附件。 */
  onAttachment?: (attachment: { dataUrl: string; name: string; mimeType: string }) => void;
  /** 退出截图态（渲染层替换视图）；standalone 场景由主进程销毁窗口。 */
  onExit: () => void;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type GuideHandle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const HANDLE_HIT_RADIUS = 8;
const TOOLBAR_ICON_BUTTON_SIZE = "size-7 rounded-md";

function pointInRect(point: Point, rect: Rect): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

function handlePositions(rect: Rect): Record<GuideHandle, Point> {
  const right = rect.x + rect.width;
  const bottom = rect.y + rect.height;
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  return {
    nw: { x: rect.x, y: rect.y },
    n: { x: cx, y: rect.y },
    ne: { x: right, y: rect.y },
    e: { x: right, y: cy },
    se: { x: right, y: bottom },
    s: { x: cx, y: bottom },
    sw: { x: rect.x, y: bottom },
    w: { x: rect.x, y: cy },
  };
}

function hitHandle(point: Point, rect: Rect): GuideHandle | null {
  const positions = handlePositions(rect);
  for (const [name, position] of Object.entries(positions) as [GuideHandle, Point][]) {
    if (Math.abs(point.x - position.x) <= HANDLE_HIT_RADIUS && Math.abs(point.y - position.y) <= HANDLE_HIT_RADIUS) {
      return name;
    }
  }
  return null;
}

function resizeSelection(origin: Rect, handle: GuideHandle, point: Point): Rect {
  let left = origin.x;
  let top = origin.y;
  let right = origin.x + origin.width;
  let bottom = origin.y + origin.height;
  if (handle.includes("w")) left = point.x;
  if (handle.includes("e")) right = point.x;
  if (handle.includes("n")) top = point.y;
  if (handle.includes("s")) bottom = point.y;
  return {
    x: Math.min(left, right),
    y: Math.min(top, bottom),
    width: Math.abs(right - left),
    height: Math.abs(bottom - top),
  };
}

function formatRect(selection: Rect, scale: number): string {
  return `${Math.round(selection.width * scale)} × ${Math.round(selection.height * scale)}`;
}

function formatColor(r: number, g: number, b: number, hex: boolean): string {
  if (hex) {
    const toHex = (value: number) => value.toString(16).padStart(2, "0").toUpperCase();
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

let annotationSeq = 0;
function nextAnnotationId(): number {
  annotationSeq += 1;
  return annotationSeq;
}

export function CaptureSurface(props: CaptureSurfaceProps) {
  const { api, t, source, displayId, delaySeconds = 0, afterCopyAction, onboardingCard, suggestedSelection, initialDrag, soundEnabled = true, onToast, onAttachment, onExit } =
    props;
  const [phase, setPhase] = useState<"countdown" | "freezing" | "ready" | "error">("countdown");
  const [countdown, setCountdown] = useState(Math.max(0, Math.round(delaySeconds)));
  const [errorMessage, setErrorMessage] = useState("");
  const [frame, setFrame] = useState<{ width: number; height: number; scale: number } | null>(null);
  const [selection, setSelection] = useState<Rect | null>(null);
  const [locked, setLocked] = useState(false);
  const [tool, setTool] = useState<AnnotationTool>("select");
  const [colorKey, setColorKey] = useState<string>("var-brand");
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [history, setHistory] = useState<{ past: Annotation[][]; present: Annotation[]; future: Annotation[][] }>({
    past: [],
    present: [],
    future: [],
  });
  const [draft, setDraft] = useState<Annotation | null>(null);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; value: string } | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [magnifierHex, setMagnifierHex] = useState(false);
  const [ocrState, setOcrState] = useState<{
    status: "idle" | "loading" | "ready" | "failed";
    text: string;
    mode?: string;
    error?: string;
  }>({ status: "idle", text: "" });
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toolbarSize, setToolbarSize] = useState({ width: 520, height: 40 });
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const [scrollState, setScrollState] = useState<{ active: boolean; frames: number } | null>(null);
  const [longImage, setLongImage] = useState<{ png: Uint8Array; width: number; height: number } | null>(null);
  const showOnboarding =
    source === "standalone" && onboardingCard === true && !onboardingDismissed && phase === "ready";

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const magnifierRef = useRef<HTMLCanvasElement | null>(null);
  const startedRef = useRef(false);
  const dragRef = useRef<
    | { kind: "select"; origin: Point }
    | { kind: "resize"; handle: GuideHandle; origin: Rect }
    | { kind: "draw"; start: Point; points: Point[] }
    | { kind: "erase" }
    | null
  >(null);
  const cursorRef = useRef<Point | null>(null);
  const frameRef = useRef<typeof frame>(null);
  const selectionRef = useRef<Rect | null>(null);
  const lockedRef = useRef(false);
  const toolRef = useRef<AnnotationTool>("select");
  const colorKeyRef = useRef(colorKey);
  const strokeWidthRef = useRef(strokeWidth);
  const historyRef = useRef(history);
  const draftRef = useRef<Annotation | null>(null);
  /** 滚动截图拼接中的长图画布（首帧建画布，后续按 advance 追加新行）。 */
  const scrollCanvasRef = useRef<HTMLCanvasElement | null>(null);

  frameRef.current = frame;
  selectionRef.current = selection;
  lockedRef.current = locked;
  toolRef.current = tool;
  colorKeyRef.current = colorKey;
  strokeWidthRef.current = strokeWidth;
  historyRef.current = history;
  draftRef.current = draft;

  const pushToast = useCallback(
    (message: string, options?: Parameters<typeof toast>[1]) => {
      if (onToast) onToast(message, options);
      else toast(message, options);
    },
    [onToast],
  );
  const brandColor = useMemo(() => resolveAnnotationColor("var-brand"), [frame]);
  const activeColor = useMemo(() => resolveAnnotationColor(colorKey), [colorKey]);

  // ---------------------------------------------------------------------------
  // 冻结帧采集
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (startedRef.current) return;
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
      return () => clearTimeout(timer);
    }
    startedRef.current = true;
    let cancelled = false;
    setPhase("freezing");
    void (async () => {
      try {
        const result = await api.freeze(displayId !== undefined ? { displayId } : {});
        if (cancelled) return;
        if (!result || !result.width || !result.height || !result.png || result.png.length === 0) {
          setErrorMessage(result?.error || t("launcher.capture.freezeFailed"));
          setPhase("error");
          return;
        }
        const bytes = result.png instanceof Uint8Array ? result.png : new Uint8Array(result.png);
        const blob = new Blob([Uint8Array.from(bytes)], { type: "image/png" });
        const bitmap = await createImageBitmap(blob);
        if (cancelled) return;
        const baseCanvas = document.createElement("canvas");
        baseCanvas.width = result.width;
        baseCanvas.height = result.height;
        const baseCtx = baseCanvas.getContext("2d");
        if (!baseCtx) throw new Error("无法创建冻结帧画布");
        baseCtx.drawImage(bitmap, 0, 0);
        bitmap.close?.();
        baseCanvasRef.current = baseCanvas;
        const scale = result.width / Math.max(1, window.innerWidth);
        setFrame({ width: result.width, height: result.height, scale });
        setPhase("ready");
        playLauncherSound("screenshot-shutter", soundEnabled);
      } catch (error) {
        if (cancelled) return;
        setErrorMessage(error instanceof Error ? error.message : String(error));
        setPhase("error");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在倒计时结束触发一次冻结。
  }, [countdown]);

  // 启动器内任意空白处拖拽：接管已在进行的拖拽轨迹并进入选区（对齐 Kimi 启动器）。
  useEffect(() => {
    if (!initialDrag || phase !== "ready" || !frame) return;
    if (selectionRef.current || lockedRef.current) return;
    const rectFrom = (point: Point): Rect => ({
      x: Math.min(initialDrag.anchor.x, point.x),
      y: Math.min(initialDrag.anchor.y, point.y),
      width: Math.abs(point.x - initialDrag.anchor.x),
      height: Math.abs(point.y - initialDrag.anchor.y),
    });
    const finalize = (point: Point) => {
      const rect = rectFrom(point);
      dragRef.current = null;
      if (isSelectionTooSmall(rect, LAUNCHER_CAPTURE_MIN_SIZE)) {
        setSelection(null);
        setLocked(false);
        return;
      }
      setSelection(rect);
      if (source === "region") {
        void api.selectRegion?.({ selection: rect }).catch(() => undefined);
        return;
      }
      setLocked(true);
      setTool("select");
    };
    if (initialDrag.released) {
      finalize(initialDrag.current);
      return;
    }
    dragRef.current = { kind: "select", origin: initialDrag.anchor };
    setSelection(rectFrom(initialDrag.current));
    const onMove = (event: PointerEvent) => {
      setSelection(rectFrom({ x: event.clientX, y: event.clientY }));
    };
    const onUp = (event: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      finalize({ x: event.clientX, y: event.clientY });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在冻结帧就绪时接管一次初始拖拽。
  }, [frame, initialDrag, phase, source]);

  // 工具条尺寸测量（用于贴近选区定位）。
  useEffect(() => {
    if (!locked) return;
    const element = toolbarRef.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      setToolbarSize((current) =>
        Math.abs(current.width - rect.width) > 1 || Math.abs(current.height - rect.height) > 1
          ? { width: rect.width, height: rect.height }
          : current,
      );
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [locked]);

  // ---------------------------------------------------------------------------
  // 滚动截图：接收主进程回传的帧并向下拼成长图
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const unsubFrame = api.onScrollFrame((frame) => {
      void (async () => {
        try {
          const blob = new Blob([Uint8Array.from(frame.png)], { type: "image/png" });
          const bitmap = await createImageBitmap(blob);
          const advance = Math.max(0, Math.min(frame.advance, frame.height));
          let canvas = scrollCanvasRef.current;
          if (!canvas) {
            canvas = document.createElement("canvas");
            canvas.width = frame.width;
            canvas.height = frame.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              bitmap.close?.();
              return;
            }
            ctx.drawImage(bitmap, 0, 0);
            scrollCanvasRef.current = canvas;
          } else if (advance > 0) {
            const previousHeight = canvas.height;
            const next = document.createElement("canvas");
            next.width = frame.width;
            next.height = previousHeight + advance;
            const ctx = next.getContext("2d");
            if (!ctx) {
              bitmap.close?.();
              return;
            }
            ctx.drawImage(canvas, 0, 0);
            ctx.drawImage(
              bitmap,
              0,
              frame.height - advance,
              frame.width,
              advance,
              0,
              previousHeight,
              frame.width,
              advance,
            );
            canvas = next;
            scrollCanvasRef.current = canvas;
          }
          bitmap.close?.();
          setScrollState({ active: true, frames: frame.index });
        } catch {
          // 单帧解码失败时跳过，主进程继续驱动滚动/停止。
        }
      })();
    });
    const unsubState = api.onScrollState((payload) => {
      setScrollState({ active: payload.active, frames: payload.frames });
      if (payload.active) return;
      if (payload.error) {
        pushToast(payload.error, { variant: "warning", position: "bottom-center" });
      }
      const canvas = scrollCanvasRef.current;
      if (!canvas) return;
      scrollCanvasRef.current = null;
      canvas.toBlob((blob) => {
        if (!blob) return;
        void blob.arrayBuffer().then((buffer) => {
          setLongImage({ png: new Uint8Array(buffer), width: canvas.width, height: canvas.height });
        });
      }, "image/png");
    });
    return () => {
      unsubFrame();
      unsubState();
    };
  }, [api]);

  // ---------------------------------------------------------------------------
  // 预览画布绘制（冻结帧 + 暗幕 + 选区手柄 + 标注 + 草稿）
  // ---------------------------------------------------------------------------
  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const baseCanvas = baseCanvasRef.current;
    const currentFrame = frameRef.current;
    if (!canvas || !baseCanvas || !currentFrame) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = currentFrame.width / Math.max(1, window.innerWidth);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(baseCanvas, 0, 0);
    const sel = selectionRef.current;
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    if (sel) {
      ctx.beginPath();
      ctx.rect(0, 0, canvas.width, canvas.height);
      ctx.rect(sel.x * s, sel.y * s, sel.width * s, sel.height * s);
      ctx.fill("evenodd");
      ctx.save();
      ctx.strokeStyle = brandColor;
      ctx.lineWidth = Math.max(2, 2 * s);
      ctx.strokeRect(sel.x * s, sel.y * s, sel.width * s, sel.height * s);
      ctx.restore();
      if (lockedRef.current) {
        const handleSize = 8 * s;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = brandColor;
        ctx.lineWidth = Math.max(1, 1.5 * s);
        for (const position of Object.values(handlePositions(sel))) {
          ctx.beginPath();
          ctx.rect(position.x * s - handleSize / 2, position.y * s - handleSize / 2, handleSize, handleSize);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else {
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.save();
    ctx.scale(s, s);
    for (const annotation of historyRef.current.present) drawAnnotation(ctx, annotation);
    if (draftRef.current) drawAnnotation(ctx, draftRef.current);
    ctx.restore();
  }, [brandColor]);

  useEffect(() => {
    paint();
  }, [paint, frame, selection, locked, history, draft]);

  // 指针移动时重画（放大镜十字与草稿依赖它）。
  useEffect(() => {
    paint();
  }, [paint, cursor]);

  // ---------------------------------------------------------------------------
  // 放大镜
  // ---------------------------------------------------------------------------
  const sampledColor = useMemo(() => {
    const baseCanvas = baseCanvasRef.current;
    const currentFrame = frameRef.current;
    if (!cursor || !baseCanvas || !currentFrame) return null;
    const s = currentFrame.width / Math.max(1, window.innerWidth);
    const dx = Math.min(currentFrame.width - 1, Math.max(0, Math.round(cursor.x * s)));
    const dy = Math.min(currentFrame.height - 1, Math.max(0, Math.round(cursor.y * s)));
    const ctx = baseCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    const data = ctx.getImageData(dx, dy, 1, 1).data;
    const r = data[0] ?? 0;
    const g = data[1] ?? 0;
    const b = data[2] ?? 0;
    return { r, g, b, label: formatColor(r, g, b, magnifierHex) };
  }, [cursor, magnifierHex, frame]);

  useEffect(() => {
    const canvas = magnifierRef.current;
    const baseCanvas = baseCanvasRef.current;
    const currentFrame = frameRef.current;
    if (!canvas || !baseCanvas || !currentFrame || !cursor) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = currentFrame.width / Math.max(1, window.innerWidth);
    const dx = cursor.x * s;
    const dy = cursor.y * s;
    const sample = 14;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      baseCanvas,
      dx - sample / 2,
      dy - sample / 2,
      sample,
      sample,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    ctx.strokeStyle = brandColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 8, canvas.height / 2);
    ctx.lineTo(canvas.width / 2 + 8, canvas.height / 2);
    ctx.moveTo(canvas.width / 2, canvas.height / 2 - 8);
    ctx.lineTo(canvas.width / 2, canvas.height / 2 + 8);
    ctx.stroke();
  }, [cursor, magnifierHex, brandColor, frame]);

  // ---------------------------------------------------------------------------
  // 标注历史
  // ---------------------------------------------------------------------------
  const commitAnnotation = useCallback((annotation: Annotation) => {
    setHistory((current) => ({
      past: [...current.past, current.present],
      present: [...current.present, annotation],
      future: [],
    }));
  }, []);

  const undo = useCallback(() => {
    setHistory((current) => {
      if (current.past.length === 0) return current;
      const previous = current.past[current.past.length - 1] ?? [];
      return {
        past: current.past.slice(0, -1),
        present: previous,
        future: [current.present, ...current.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((current) => {
      if (current.future.length === 0) return current;
      const next = current.future[0] ?? [];
      return { past: [...current.past, current.present], present: next, future: current.future.slice(1) };
    });
  }, []);

  // ---------------------------------------------------------------------------
  // 导出选区 PNG
  // ---------------------------------------------------------------------------
  const buildPng = useCallback(async (): Promise<Uint8Array | null> => {
    const baseCanvas = baseCanvasRef.current;
    const currentFrame = frameRef.current;
    const sel = selectionRef.current;
    if (!baseCanvas || !currentFrame || !sel) return null;
    return compositeSelectionToPng({
      baseCanvas,
      selection: sel,
      scale: currentFrame.scale,
      annotations: historyRef.current.present,
    });
  }, []);

  // ---------------------------------------------------------------------------
  // 动作：复制 / 保存 / 下载 / 贴图 / OCR / 滚动
  // ---------------------------------------------------------------------------
  const finishStandalone = useCallback(() => {
    if (source === "standalone") {
      void api.cancel().catch(() => undefined);
    }
    onExit();
  }, [api, onExit, source]);

  const performCopy = useCallback(async () => {
    if (busyAction) return;
    setBusyAction("copy");
    try {
      const png = await buildPng();
      if (!png) return;
      const result = await api.save({ png, copyOnly: true });
      if (!result.ok) {
        pushToast(result.error || t("launcher.capture.copyFailed"), { variant: "warning", position: "bottom-center" });
        return;
      }
      playLauncherSound("copy-success", soundEnabled);
      if (source === "launcher") {
        onAttachment?.({
          dataUrl: `data:image/png;base64,${bytesToBase64(png)}`,
          name: `screenshot-${Date.now()}.png`,
          mimeType: "image/png",
        });
        finishStandalone();
        return;
      }
      const action = afterCopyAction ?? "exit";
      if (action === "pin") {
        const pinned = await api.pin({ png });
        if (!pinned.ok) pushToast(pinned.error || t("launcher.capture.pinFailed"), { variant: "warning", position: "bottom-center" });
      } else if (action === "save") {
        const saved = await api.save({ png });
        if (!saved.ok) pushToast(saved.error || t("launcher.capture.saveFailed"), { variant: "warning", position: "bottom-center" });
      } else if (action === "launcher") {
        const opened = await api.openLauncher?.({ png });
        if (!opened?.ok) {
          pushToast(opened?.error || t("launcher.capture.copyFailed"), {
            variant: "warning",
            position: "bottom-center",
          });
        }
      } else if (action !== "silent") {
        pushToast(t("launcher.capture.copied"), { variant: "success", position: "bottom-center" });
      }
      finishStandalone();
    } finally {
      setBusyAction(null);
    }
  }, [afterCopyAction, api, buildPng, busyAction, finishStandalone, onAttachment, soundEnabled, source, t]);

  const performPin = useCallback(async () => {
    if (busyAction) return;
    setBusyAction("pin");
    try {
      const png = await buildPng();
      if (!png) return;
      const result = await api.pin({ png });
      if (result.ok) {
        pushToast(t("launcher.capture.pinned"), { variant: "success", position: "bottom-center" });
        finishStandalone();
      } else {
        pushToast(result.error || t("launcher.capture.pinFailed"), { variant: "warning", position: "bottom-center" });
      }
    } finally {
      setBusyAction(null);
    }
  }, [api, buildPng, busyAction, finishStandalone, t]);

  const performDownload = useCallback(async () => {
    if (busyAction) return;
    setBusyAction("download");
    try {
      const png = await buildPng();
      if (!png) return;
      const result = await api.download({ png });
      if (result.ok) {
        pushToast(t("launcher.capture.saved"), { variant: "success", position: "bottom-center" });
        finishStandalone();
      } else {
        pushToast(result.error || t("launcher.capture.saveFailed"), { variant: "warning", position: "bottom-center" });
      }
    } finally {
      setBusyAction(null);
    }
  }, [api, buildPng, busyAction, finishStandalone, t]);

  const dismissOnboarding = useCallback(() => {
    if (onboardingDismissed) return;
    setOnboardingDismissed(true);
    void api.markOnboardingSeen?.().catch(() => undefined);
  }, [api, onboardingDismissed]);

  const runOcr = useCallback(async () => {
    if (ocrState.status === "loading") return;
    setOcrState({ status: "loading", text: "", mode: ocrState.mode });
    try {
      const png = await buildPng();
      if (!png) {
        setOcrState({ status: "failed", text: "", error: t("launcher.capture.ocrFailed") });
        return;
      }
      const result = await api.ocr({ png });
      if (result.ok) {
        const text = result.text ?? "";
        setOcrState({ status: text.trim() ? "ready" : "ready", text, mode: result.mode });
      } else {
        setOcrState({ status: "failed", text: "", mode: result.mode, error: result.error || t("launcher.capture.ocrFailed") });
      }
    } catch (error) {
      setOcrState({
        status: "failed",
        text: "",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }, [api, buildPng, ocrState.mode, ocrState.status, t]);

  const runScrollCapture = useCallback(async () => {
    const sel = selectionRef.current;
    if (!sel) return;
    scrollCanvasRef.current = null;
    setLongImage(null);
    const result = await api.scrollStart({
      selection: sel,
      ...(displayId !== undefined ? { displayId } : {}),
    });
    if (!result.ok) {
      pushToast(result.error || t("launcher.capture.scrollUnsupported"), { variant: "warning", position: "bottom-center" });
      return;
    }
    setScrollState({ active: true, frames: 0 });
  }, [api, displayId, t]);

  const stopScrollCapture = useCallback(() => {
    void api.scrollStop().catch(() => undefined);
  }, [api]);

  const longImageAction = useCallback(
    async (kind: "copy" | "save" | "pin") => {
      const image = longImage;
      if (!image) return;
      try {
        if (kind === "pin") {
          const result = await api.pin({ png: image.png });
          if (result.ok) {
            pushToast(t("launcher.capture.pinned"), { variant: "success", position: "bottom-center" });
          } else {
            pushToast(result.error || t("launcher.capture.pinFailed"), {
              variant: "warning",
              position: "bottom-center",
            });
          }
          return;
        }
        const result = await api.save({
          png: image.png,
          ...(kind === "copy" ? { copyOnly: true } : {}),
        });
        if (!result.ok) {
          pushToast(result.error || t("launcher.capture.saveFailed"), {
            variant: "warning",
            position: "bottom-center",
          });
          return;
        }
        pushToast(kind === "copy" ? t("launcher.capture.copied") : t("launcher.capture.saved"), {
          variant: "success",
          position: "bottom-center",
        });
      } catch (error) {
        pushToast(error instanceof Error ? error.message : t("launcher.capture.saveFailed"), {
          variant: "warning",
          position: "bottom-center",
        });
      }
    },
    [api, longImage, t],
  );

  const cancelCapture = useCallback(() => {
    void api.cancel().catch(() => undefined);
    onExit();
  }, [api, onExit]);

  // ---------------------------------------------------------------------------
  // 指针交互
  // ---------------------------------------------------------------------------
  const cssPointFromEvent = (event: { clientX: number; clientY: number }): Point => ({
    x: event.clientX,
    y: event.clientY,
  });

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== "ready") return;
    if (showOnboarding) dismissOnboarding();
    const point = cssPointFromEvent(event);
    const currentSelection = selectionRef.current;
    if (lockedRef.current && currentSelection) {
      const handle = hitHandle(point, currentSelection);
      if (handle) {
        dragRef.current = { kind: "resize", handle, origin: currentSelection };
        event.currentTarget.setPointerCapture(event.pointerId);
        return;
      }
      if (!pointInRect(point, currentSelection)) {
        // 点击选区外：取消选区回到框选。
        setLocked(false);
        setSelection(null);
        setHistory({ past: [], present: [], future: [] });
        return;
      }
      const activeTool = toolRef.current;
      if (activeTool === "select") return;
      if (activeTool === "text") {
        setTextDraft({ x: point.x, y: point.y, value: "" });
        return;
      }
      if (activeTool === "number") {
        const count = historyRef.current.present.filter((item) => item.type === "number").length + 1;
        commitAnnotation(
          normalizeAnnotationPoints(
            { id: nextAnnotationId(), type: "number", color: activeColor, x: point.x, y: point.y, index: count },
            currentSelection,
          ),
        );
        return;
      }
      if (activeTool === "eraser") {
        dragRef.current = { kind: "erase" };
        event.currentTarget.setPointerCapture(event.pointerId);
        eraseAt(point);
        return;
      }
      dragRef.current = { kind: "draw", start: point, points: [point] };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    // 未锁定：开始框选；已有选区（未锁）重新拖拽。
    dragRef.current = { kind: "select", origin: point };
    setLocked(false);
    setSelection({ x: point.x, y: point.y, width: 0, height: 0 });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  function eraseAt(point: Point): void {
    setHistory((current) => {
      const index = [...current.present]
        .reverse()
        .findIndex((item) => {
          if (item.type === "text" || item.type === "number") {
            return Math.abs(item.x - point.x) < 24 && Math.abs(item.y - point.y) < 20;
          }
          const left = Math.min(item.start.x, item.end.x) - 8;
          const right = Math.max(item.start.x, item.end.x) + 8;
          const top = Math.min(item.start.y, item.end.y) - 8;
          const bottom = Math.max(item.start.y, item.end.y) + 8;
          return point.x >= left && point.x <= right && point.y >= top && point.y <= bottom;
        });
      if (index === -1) return current;
      const realIndex = current.present.length - 1 - index;
      return {
        past: [...current.past, current.present],
        present: current.present.filter((_, i) => i !== realIndex),
        future: [],
      };
    });
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const point = cssPointFromEvent(event);
    setCursor(point);
    cursorRef.current = point;
    const drag = dragRef.current;
    if (!drag) {
      if (!lockedRef.current && event.buttons === 0) return;
      return;
    }
    if (drag.kind === "select") {
      const x = Math.min(drag.origin.x, point.x);
      const y = Math.min(drag.origin.y, point.y);
      setSelection({
        x,
        y,
        width: Math.abs(point.x - drag.origin.x),
        height: Math.abs(point.y - drag.origin.y),
      });
      return;
    }
    if (drag.kind === "resize") {
      setSelection(resizeSelection(drag.origin, drag.handle, point));
      return;
    }
    if (drag.kind === "erase") {
      eraseAt(point);
      return;
    }
    if (drag.kind === "draw") {
      const sel = selectionRef.current;
      const activeTool = toolRef.current;
      const nextPoints =
        activeTool === "pen" || activeTool === "highlight"
          ? [...drag.points, point]
          : drag.points;
      drag.points = nextPoints;
      const baseAnnotation = {
        id: nextAnnotationId(),
        type: activeTool as "rect" | "ellipse" | "arrow" | "line" | "pen" | "highlight" | "mosaic",
        color: activeColor,
        width: strokeWidthRef.current,
        start: drag.start,
        end: point,
        points: nextPoints,
      };
      setDraft(sel ? (normalizeAnnotationPoints(baseAnnotation, sel) as typeof baseAnnotation) : baseAnnotation);
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const point = cssPointFromEvent(event);
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (drag.kind === "select") {
      const rect: Rect = {
        x: Math.min(drag.origin.x, point.x),
        y: Math.min(drag.origin.y, point.y),
        width: Math.abs(point.x - drag.origin.x),
        height: Math.abs(point.y - drag.origin.y),
      };
      if (isSelectionTooSmall(rect, LAUNCHER_CAPTURE_MIN_SIZE)) {
        setSelection(null);
        setLocked(false);
        return;
      }
      if (source === "region") {
        // 区域录屏：框选完成即把区域交回主进程，不进入标注编辑。
        setSelection(rect);
        void api.selectRegion?.({ selection: rect }).catch(() => undefined);
        return;
      }
      setSelection(rect);
      setLocked(true);
      setTool("select");
      return;
    }
    if (drag.kind === "resize") {
      const sel = selectionRef.current;
      if (sel && !isSelectionTooSmall(sel, LAUNCHER_CAPTURE_MIN_SIZE)) setLocked(true);
      return;
    }
    if (drag.kind === "draw") {
      const draftAnnotation = draftRef.current;
      setDraft(null);
      if (draftAnnotation) {
        const sel = selectionRef.current;
        commitAnnotation(sel ? normalizeAnnotationPoints(draftAnnotation, sel) : draftAnnotation);
      }
      return;
    }
    if (drag.kind === "erase") return;
  };

  const commitTextDraft = useCallback(() => {
    if (!textDraft) return;
    const value = textDraft.value.trim();
    const sel = selectionRef.current;
    if (value && sel) {
      commitAnnotation(
        normalizeAnnotationPoints(
          {
            id: nextAnnotationId(),
            type: "text",
            color: resolveAnnotationColor(colorKeyRef.current),
            x: textDraft.x,
            y: textDraft.y,
            text: value,
            fontSize: 16,
          },
          sel,
        ),
      );
    }
    setTextDraft(null);
  }, [commitAnnotation, textDraft]);

  // ---------------------------------------------------------------------------
  // 键盘：Esc 逐级退出、Shift 切取色格式、Ctrl/Cmd+C 复制色值
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Shift") setMagnifierHex((value) => !value);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c" && sampledColor) {
        event.preventDefault();
        void api.copyText(sampledColor.label).then(() => {
          pushToast(t("launcher.capture.colorCopied", { color: sampledColor.label }), {
            variant: "success",
            position: "bottom-center",
          });
          cancelCapture();
        });
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (textDraft) {
          setTextDraft(null);
          return;
        }
        if (ocrState.status !== "idle") {
          setOcrState({ status: "idle", text: "" });
          return;
        }
        if (selectionRef.current && lockedRef.current) {
          setLocked(false);
          setSelection(null);
          setHistory({ past: [], present: [], future: [] });
          return;
        }
        cancelCapture();
      }
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && lockedRef.current) {
        event.preventDefault();
        void performCopy();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [api, cancelCapture, ocrState.status, performCopy, redo, sampledColor, t, textDraft, undo]);

  // ---------------------------------------------------------------------------
  // 视图
  // ---------------------------------------------------------------------------
  if (phase === "countdown") {
    return (
      <div className="flex h-full w-full items-center justify-center bg-black/35">
        <div className="flex flex-col items-center gap-2 rounded-[34px] border border-border bg-popover/95 px-10 py-6 text-popover-foreground shadow-lg">
          <div className="text-5xl font-semibold tabular-nums" style={{ color: brandColor }}>
            {Math.max(countdown, 1)}
          </div>
          <div className="text-ui-sm text-foreground-subtle">{t("launcher.capture.countdownHint")}</div>
        </div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="flex w-[420px] flex-col gap-3 rounded-[24px] border border-border bg-popover p-5 text-popover-foreground shadow-lg">
          <div className="text-ui-base font-medium">{t("launcher.capture.freezeFailed")}</div>
          <div className="text-ui-sm text-foreground-subtle">{errorMessage}</div>
          <div className="flex justify-end">
            <Button size="sm" onClick={cancelCapture}>
              {t("common.close")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const cursorClass =
    locked && tool === "select"
      ? "cursor-default"
      : tool === "text"
        ? "cursor-text"
        : tool === "select"
          ? "cursor-crosshair"
          : "cursor-crosshair";

  const toolbarHeight = toolbarSize.height || 40;
  const toolbarTop = selection
    ? selection.y + selection.height + 12 + toolbarHeight <= window.innerHeight - 8
      ? selection.y + selection.height + 12
      : Math.max(8, selection.y - 12 - toolbarHeight)
    : 0;
  const halfWidth = toolbarSize.width / 2;
  const toolbarLeft = selection
    ? Math.min(
        Math.max(halfWidth + 8, selection.x + selection.width / 2),
        Math.max(halfWidth + 8, window.innerWidth - halfWidth - 8),
      )
    : window.innerWidth / 2;

  return (
    <div
      className={`relative h-full w-full select-none overflow-hidden ${cursorClass}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      tabIndex={-1}
    >
      <canvas
        ref={canvasRef}
        width={frame?.width ?? 1}
        height={frame?.height ?? 1}
        className="absolute inset-0 h-full w-full"
      />

      {/* 尺寸徽标 */}
      {locked && selection && frame ? (
        <div
          className="pointer-events-none absolute rounded-md bg-popover/95 px-2 py-0.5 text-ui-xs font-medium tabular-nums text-popover-foreground shadow-sm border border-border"
          style={{
            left: Math.max(8, Math.min(selection.x, window.innerWidth - 120)),
            top: Math.max(8, selection.y - 28),
          }}
        >
          {formatRect(selection, frame.scale)}
        </div>
      ) : null}

      {/* 放大镜 */}
      {cursor && phase === "ready" && !locked ? (
        <div
          className="pointer-events-none absolute z-20 flex w-[148px] flex-col gap-1 rounded-xl border border-border bg-popover/95 p-2 shadow-lg"
          style={{
            left: Math.min(Math.max(8, cursor.x + 18), window.innerWidth - 164),
            top: Math.min(Math.max(8, cursor.y + 18), window.innerHeight - 220),
          }}
        >
          <canvas ref={magnifierRef} width={132} height={96} className="h-[96px] w-full rounded-md" />
          <div className="flex items-center justify-between gap-2 text-ui-xs tabular-nums text-popover-foreground">
            <span>
              {Math.round(cursor.x * (frame?.scale ?? 1))}, {Math.round(cursor.y * (frame?.scale ?? 1))}
            </span>
            {sampledColor ? (
              <span className="flex items-center gap-1">
                <span
                  className="inline-block size-3 rounded-sm border border-border"
                  style={{ backgroundColor: `rgb(${sampledColor.r}, ${sampledColor.g}, ${sampledColor.b})` }}
                />
                {sampledColor.label}
              </span>
            ) : null}
          </div>
          <div className="text-ui-xs text-foreground-subtle">{t("launcher.capture.magnifierHint")}</div>
        </div>
      ) : null}

      {/* 文字输入（标注文字工具） */}
      {textDraft ? (
        <div
          className="absolute z-30 w-[220px]"
          style={{ left: Math.min(textDraft.x, window.innerWidth - 232), top: Math.min(textDraft.y, window.innerHeight - 96) }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <Textarea
            autoFocus
            rows={2}
            value={textDraft.value}
            placeholder={t("launcher.capture.textPlaceholder")}
            className="min-h-[56px] rounded-lg bg-popover text-popover-foreground shadow-lg"
            onChange={(event) => setTextDraft({ ...textDraft, value: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                commitTextDraft();
              }
              if (event.key === "Escape") {
                event.stopPropagation();
                setTextDraft(null);
              }
            }}
            onBlur={commitTextDraft}
          />
        </div>
      ) : null}

      {/* 工具栏：单行紧凑工具条，形状/线条/画笔与线宽、颜色合并为下拉组合（对齐 Kimi 启动器截图工具条） */}
      {locked ? (
        <div
          ref={toolbarRef}
          className="absolute z-20 flex items-center gap-0.5 whitespace-nowrap rounded-2xl border border-border bg-popover/95 px-1.5 py-1 text-popover-foreground shadow-lg"
          style={{ left: toolbarLeft, top: toolbarTop, transform: "translateX(-50%)" }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <Button
            variant={tool === "select" ? "secondary" : "ghost"}
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.tool.select")}
            aria-label={t("launcher.capture.tool.select")}
            onClick={() => setTool("select")}
          >
            <MousePointer2 className="size-3.5" />
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={tool === "pen" || tool === "highlight" ? "secondary" : "ghost"}
                size="icon-sm"
                className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
                title={t("launcher.capture.tool.pen")}
                aria-label={t("launcher.capture.tool.pen")}
                onClick={() => {
                  if (tool !== "pen" && tool !== "highlight") setTool("pen");
                }}
              >
                {tool === "highlight" ? (
                  <Highlighter className="size-3.5" />
                ) : (
                  <Pencil className="size-3.5" />
                )}
                <ChevronDown className="absolute end-0.5 bottom-0.5 size-2" />
              </Button>
            </PopoverTrigger>
            <PopoverContent side="top" align="center" className="flex w-auto gap-1 p-1.5">
              <Button
                size="sm"
                variant={tool === "pen" ? "secondary" : "ghost"}
                onClick={() => setTool("pen")}
              >
                <Pencil className="size-3.5" />
                {t("launcher.capture.tool.pen")}
              </Button>
              <Button
                size="sm"
                variant={tool === "highlight" ? "secondary" : "ghost"}
                onClick={() => setTool("highlight")}
              >
                <Highlighter className="size-3.5" />
                {t("launcher.capture.tool.highlight")}
              </Button>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={tool === "arrow" || tool === "line" ? "secondary" : "ghost"}
                size="icon-sm"
                className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
                title={t("launcher.capture.tool.arrow")}
                aria-label={t("launcher.capture.tool.arrow")}
                onClick={() => {
                  if (tool !== "arrow" && tool !== "line") setTool("arrow");
                }}
              >
                {tool === "line" ? (
                  <Minus className="size-3.5" />
                ) : (
                  <ArrowUpRight className="size-3.5" />
                )}
                <ChevronDown className="absolute end-0.5 bottom-0.5 size-2" />
              </Button>
            </PopoverTrigger>
            <PopoverContent side="top" align="center" className="flex w-auto gap-1 p-1.5">
              <Button
                size="sm"
                variant={tool === "arrow" ? "secondary" : "ghost"}
                onClick={() => setTool("arrow")}
              >
                <ArrowUpRight className="size-3.5" />
                {t("launcher.capture.tool.arrow")}
              </Button>
              <Button
                size="sm"
                variant={tool === "line" ? "secondary" : "ghost"}
                onClick={() => setTool("line")}
              >
                <Minus className="size-3.5" />
                {t("launcher.capture.tool.line")}
              </Button>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={tool === "rect" || tool === "ellipse" ? "secondary" : "ghost"}
                size="icon-sm"
                className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
                title={t("launcher.capture.tool.rect")}
                aria-label={t("launcher.capture.tool.rect")}
                onClick={() => {
                  if (tool !== "rect" && tool !== "ellipse") setTool("rect");
                }}
              >
                {tool === "ellipse" ? (
                  <Circle className="size-3.5" />
                ) : (
                  <Square className="size-3.5" />
                )}
                <ChevronDown className="absolute end-0.5 bottom-0.5 size-2" />
              </Button>
            </PopoverTrigger>
            <PopoverContent side="top" align="center" className="flex w-auto gap-1 p-1.5">
              <Button
                size="sm"
                variant={tool === "rect" ? "secondary" : "ghost"}
                onClick={() => setTool("rect")}
              >
                <Square className="size-3.5" />
                {t("launcher.capture.tool.rect")}
              </Button>
              <Button
                size="sm"
                variant={tool === "ellipse" ? "secondary" : "ghost"}
                onClick={() => setTool("ellipse")}
              >
                <Circle className="size-3.5" />
                {t("launcher.capture.tool.ellipse")}
              </Button>
            </PopoverContent>
          </Popover>
          <Button
            variant={tool === "text" ? "secondary" : "ghost"}
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.tool.text")}
            aria-label={t("launcher.capture.tool.text")}
            onClick={() => setTool("text")}
          >
            <Type className="size-3.5" />
          </Button>
          <Button
            variant={tool === "number" ? "secondary" : "ghost"}
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.tool.number")}
            aria-label={t("launcher.capture.tool.number")}
            onClick={() => setTool("number")}
          >
            <Check className="size-3.5" />
          </Button>
          <Button
            variant={tool === "mosaic" ? "secondary" : "ghost"}
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.tool.mosaic")}
            aria-label={t("launcher.capture.tool.mosaic")}
            onClick={() => setTool("mosaic")}
          >
            <Grid2x2 className="size-3.5" />
          </Button>
          <span className="mx-1 h-5 w-px bg-border" />
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
                title={t("launcher.capture.strokeWidth", { width: strokeWidth })}
                aria-label={t("launcher.capture.strokeWidth", { width: strokeWidth })}
              >
                <SlidersHorizontal className="size-3.5" />
                <ChevronDown className="absolute end-0.5 bottom-0.5 size-2" />
              </Button>
            </PopoverTrigger>
            <PopoverContent side="top" align="center" className="flex w-auto items-center gap-1 p-2">
              {[2, 3, 5].map((width) => (
                <Button
                  key={width}
                  variant={strokeWidth === width ? "secondary" : "ghost"}
                  size="icon-sm"
                  className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
                  title={t("launcher.capture.strokeWidth", { width })}
                  aria-label={t("launcher.capture.strokeWidth", { width })}
                  onClick={() => setStrokeWidth(width)}
                >
                  <span
                    className="rounded-full bg-current"
                    style={{ width: 10 + width, height: width }}
                  />
                </Button>
              ))}
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 gap-1 px-1.5"
                title={t("launcher.capture.color")}
                aria-label={t("launcher.capture.color")}
              >
                <span
                  className="size-[18px] rounded-full border border-border"
                  style={{ backgroundColor: resolveAnnotationColor(colorKey) }}
                />
                <ChevronDown className="size-3 text-foreground-subtle" />
              </Button>
            </PopoverTrigger>
            <PopoverContent side="top" align="center" className="flex w-auto gap-1.5 p-2">
              {ANNOTATION_COLORS.map((key) => {
                const color = resolveAnnotationColor(key);
                const active = colorKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    title={key}
                    className={
                      active
                        ? "size-5 rounded-full border border-foreground ring-2 ring-brand/50"
                        : "size-5 rounded-full border border-border"
                    }
                    style={{ backgroundColor: color }}
                    onClick={() => setColorKey(key)}
                  />
                );
              })}
            </PopoverContent>
          </Popover>
          <Button
            variant="ghost"
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.undo")}
            aria-label={t("launcher.capture.undo")}
            disabled={history.past.length === 0}
            onClick={undo}
          >
            <Undo2 className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.redo")}
            aria-label={t("launcher.capture.redo")}
            disabled={history.future.length === 0}
            onClick={redo}
          >
            <Redo2 className="size-3.5" />
          </Button>
          <span className="mx-1 h-5 w-px bg-border" />
          <Button
            variant="ghost"
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.pin")}
            aria-label={t("launcher.capture.pin")}
            disabled={busyAction !== null}
            onClick={() => void performPin()}
          >
            <Pin className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.scroll")}
            aria-label={t("launcher.capture.scroll")}
            disabled={busyAction !== null}
            onClick={() => void runScrollCapture()}
          >
            <ScrollText className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.ocr")}
            aria-label={t("launcher.capture.ocr")}
            disabled={ocrState.status === "loading"}
            onClick={() => void runOcr()}
          >
            {ocrState.status === "loading" ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ScanText className="size-3.5" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.download")}
            aria-label={t("launcher.capture.download")}
            disabled={busyAction !== null}
            onClick={() => void performDownload()}
          >
            <Download className="size-3.5" />
          </Button>
          <span className="mx-1 h-5 w-px bg-border" />
          <Button
            variant="ghost"
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE + " text-destructive hover:text-destructive"}
            title={t("common.cancel")}
            aria-label={t("common.cancel")}
            onClick={cancelCapture}
          >
            <X className="size-3.5" />
          </Button>
          <Button
            variant="default"
            size="icon-sm"
            className={"relative " + TOOLBAR_ICON_BUTTON_SIZE}
            title={t("launcher.capture.copy")}
            aria-label={t("launcher.capture.copy")}
            disabled={busyAction !== null}
            onClick={() => void performCopy()}
          >
            <Copy className="size-3.5" />
          </Button>
        </div>
      ) : (
        <div
          className="pointer-events-auto absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-border bg-popover/90 px-4 py-1.5 text-ui-sm text-popover-foreground shadow-md"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <span>{t("launcher.capture.dragHint")}</span>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-ui-xs"
            onClick={() => {
              setSelection({
                x: 0,
                y: 0,
                width: window.innerWidth,
                height: window.innerHeight,
              });
              setLocked(true);
              setTool("select");
            }}
          >
            {t("launcher.capture.fullscreen")}
          </Button>
          {suggestedSelection ? (
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-ui-xs"
              onClick={() => {
                setSelection(suggestedSelection);
                setLocked(true);
                setTool("select");
              }}
            >
              {t("launcher.capture.foregroundWindow")}
            </Button>
          ) : null}
        </div>
      )}

      {/* OCR 文本面板 */}
      {ocrState.status !== "idle" ? (
        <div
          className="absolute bottom-24 left-1/2 z-30 w-[360px] max-w-[92vw] -translate-x-1/2 rounded-2xl border border-border bg-popover/95 p-3 text-popover-foreground shadow-lg"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-ui-sm font-medium">
              <span>{t("launcher.capture.ocrResult")}</span>
              {ocrState.mode ? (
                <span className="rounded-full bg-brand/10 px-2 py-0.5 text-ui-xs text-brand">
                  {ocrState.mode === "remote" ? t("launcher.ocr.modeRemote") : t("launcher.ocr.modeLocal")}
                </span>
              ) : null}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              className={TOOLBAR_ICON_BUTTON_SIZE}
              aria-label={t("common.close")}
              onClick={() => setOcrState({ status: "idle", text: "" })}
            >
              <X className="size-3.5" />
            </Button>
          </div>
          {ocrState.status === "loading" ? (
            <div className="flex items-center gap-2 py-4 text-ui-sm text-foreground-subtle">
              <Loader2 className="size-4 animate-spin" />
              {t("launcher.capture.ocrLoading")}
            </div>
          ) : ocrState.status === "failed" ? (
            <div className="flex flex-col gap-2">
              <div className="rounded-lg bg-destructive/10 px-3 py-2 text-ui-sm text-destructive">
                {ocrState.error || t("launcher.capture.ocrFailed")}
              </div>
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => void runOcr()}>
                  {t("launcher.capture.ocrRetry")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Textarea
                rows={5}
                value={ocrState.text}
                placeholder={t("launcher.capture.ocrEmpty")}
                className="min-h-[110px] bg-input/40 text-ui-sm"
                onChange={(event) => setOcrState({ ...ocrState, text: event.target.value })}
              />
              <div className="flex items-center justify-between">
                <Button size="sm" variant="ghost" onClick={() => void runOcr()}>
                  {t("launcher.capture.ocrRetry")}
                </Button>
                <Button
                  size="sm"
                  disabled={!ocrState.text.trim()}
                  onClick={() => {
                    void api.copyText(ocrState.text).then(() => {
                      pushToast(t("launcher.capture.ocrCopied"), { variant: "success", position: "bottom-center" });
                    });
                  }}
                >
                  <Copy className="size-3.5" />
                  <span>{t("launcher.capture.copy")}</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* 滚动截图进度条 */}
      {scrollState?.active ? (
        <div
          className="absolute left-1/2 top-6 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-border bg-popover/95 px-4 py-2 text-popover-foreground shadow-lg"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <Loader2 className="size-4 animate-spin text-brand" />
          <span className="text-ui-sm">
            {t("launcher.capture.scrollRunning", { frames: String(scrollState.frames) })}
          </span>
          <Button size="sm" variant="default" onClick={stopScrollCapture}>
            {t("launcher.capture.scrollStop")}
          </Button>
        </div>
      ) : null}

      {/* 长图结果 */}
      {longImage ? (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/40"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <div className="flex max-h-[88vh] w-[520px] max-w-[92vw] flex-col gap-3 rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-xl">
            <div className="text-ui-sm font-medium tabular-nums">
              {t("launcher.capture.scrollResult")} · {longImage.width} × {longImage.height}
            </div>
            <div className="max-h-[60vh] overflow-auto rounded-lg border border-border bg-input/30">
              <img
                src={`data:image/png;base64,${bytesToBase64(longImage.png)}`}
                alt={t("launcher.capture.scrollResult")}
                className="block w-full"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setLongImage(null)}>
                {t("launcher.capture.scrollDiscard")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void longImageAction("pin")}>
                {t("launcher.capture.pin")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void longImageAction("save")}>
                {t("common.save")}
              </Button>
              <Button size="sm" onClick={() => void longImageAction("copy")}>
                {t("launcher.capture.copy")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

    </div>
  );
}
