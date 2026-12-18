/* eslint-disable max-lines -- 截图服务集中处理冻结帧、保存、贴图、OCR 路由、历史与独立截图窗口的生命周期。 */
import {
  BrowserWindow,
  ClipboardItem,
  Menu,
  app,
  clipboard,
  desktopCapturer,
  dialog,
  ipcMain,
  nativeImage,
  screen,
  type IpcMainInvokeEvent,
  type NativeImage,
  type WebContents,
} from "electron";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  LAUNCHER_CAPTURE_MIN_SIZE,
  PIN_SCALE_STEP,
  PlatformChannels,
  SCREENSHOT_FREEZE_HIDE_MS,
  buildScreenshotFileName,
  clampPinScale,
  computeScrollAdvance,
  resolveOcrSettings,
  resolveScreenshotSettings,
  scaleRectToDevicePixels,
  stepPinScale,
  type AppSettings,
  type ScreenshotCaptureStartPayload,
  type ScreenshotFreezeResult,
  type ScreenshotHistoryEntry,
  type ScreenshotOCRRequest,
  type ScreenshotOcrRemoteRequest,
  type ScreenshotOcrResult,
  type ScreenshotPinActionRequest,
  type ScreenshotPinActionResult,
  type ScreenshotPinCommand,
  type ScreenshotPinManagerActionRequest,
  type ScreenshotPinManagerActionResult,
  type ScreenshotPinManagerItem,
  type ScreenshotPinRequest,
  type ScreenshotPinResult,
  type ScreenshotRegionPickResult,
  type ScreenshotRect,
  type ScreenshotSaveRequest,
  type ScreenshotSaveResult,
  type ScreenshotScrollCaptureStartRequest,
  type ScreenshotScrollFramePayload,
} from "@quin/shared";
import { createScrollInjector, type ScrollInjector } from "./desktopScrollInjector.js";
import { registerAuxiliaryWindow } from "./auxiliaryWindows.js";

export interface DesktopScreenshotLogger {
  info: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
}

export interface LocalOcrRunner {
  (png: Uint8Array, language?: string): Promise<{ text: string }>;
}

export interface DesktopScreenshotServiceOptions {
  logger: DesktopScreenshotLogger;
  preloadPath: string;
  getSettings: () => Promise<AppSettings>;
  /** 请求 Host 调用户配置的视觉模型做远程 OCR。 */
  requestOcrRemote: (input: ScreenshotOcrRemoteRequest) => Promise<ScreenshotOcrResult>;
  /** 平台本地 OCR 实现（没有时返回 null，由服务给出可读错误）。 */
  localOcr?: LocalOcrRunner;
  /** 冻结前需要临时隐藏的窗口（启动器 / 独立截图窗口自身）。 */
  getOverlayWindows: () => BrowserWindow[];
  /** 主窗（用于独立截图窗口的父级/默认屏幕选择；可空）。 */
  getMainWindow?: () => BrowserWindow | null;
  /** 额外允许调用截图通道的窗口（启动器窗口；与独立截图窗口共用一套引擎）。 */
  getLauncherWindows?: () => BrowserWindow[];
  /** 独立截图「复制后回到启动器」：唤起启动器并回填截图附件。 */
  openLauncherWithScreenshot?: (png: Uint8Array) => Promise<{ ok: boolean; error?: string }>;
  /** 独立截图首次引导已展示：写入 screenshotOnboardingSeen，只展示一次。 */
  markOnboardingSeen?: () => Promise<void>;
  /** 贴图窗口专用 preload（缺失时贴图窗口仍可打开，但没有滚轮缩放/菜单等增强）。 */
  pinPreloadPath?: string;
  /** 贴图管理窗口专用 preload。 */
  pinManagerPreloadPath?: string;
  /** 原生冻结帧采集（可选；返回 null 时回退 desktopCapturer）。 */
  captureScreenNative?: (
    display: Electron.Display,
  ) => Promise<ScreenshotFreezeResult | null>;
  /** 前景窗口选区建议（在截图窗口显示前查询，用于「前景窗口」快捷选区）。 */
  foregroundSelection?: (display: Electron.Display) => Promise<ScreenshotRect | null>;
}

export interface DesktopScreenshotService {
  /** 供启动器内截图使用：让当前启动器窗口进入截图态（发送 capture-start）。 */
  startLauncherCapture: (win: BrowserWindow, delaySeconds?: number) => void;
  /** 预热冻结帧：启动器唤起前抓一张干净的整屏缓存，首次拖拽截图可立即返回。 */
  prewarmFreeze: () => void;
  /** 区域录屏：弹出冻结帧窗口让用户框选区域；取消返回 null。 */
  pickRegion: () => Promise<ScreenshotRegionPickResult | null>;
  /** 恢复最近关闭的一张贴图（托盘入口）。 */
  restoreLastPin: () => void;
  /** 把剪贴板里的文本做成文字贴图（托盘入口）。 */
  pinClipboardText: () => void;
  /** 打开贴图管理窗口（批量选择/复制/保存/关闭/排序）。 */
  openPinManager: () => void;
  dispose: () => void;
}

const HISTORY_DIR_NAME = "screenshot-history";
const HISTORY_INDEX_FILE = "index.json";
const PIN_DIR_NAME = "screenshot-pins";
const MAX_SCROLL_FRAMES = 60;
/** 每次向下滚动的滚轮格数（负值 = 向下）。 */
const SCROLL_WHEEL_STEPS = 3;

interface ScrollCaptureSession {
  senderId: number;
  displayId: number;
  displayScale: number;
  deviceRect: { x: number; y: number; width: number; height: number };
  intervalMs: number;
  maxFrames: number;
  frames: number;
  prevBitmap: Uint8Array | null;
  frameHeight: number;
  noMotionCount: number;
  timer: NodeJS.Timeout | null;
  stopped: boolean;
  protectedWindows: BrowserWindow[];
}

/** 渲染层支持导出的编码格式上限：Electron nativeImage 没有 WebP 编码器。 */
const WEBP_UNSUPPORTED_ERROR = "当前版本尚未提供 WebP 编码器；请在设置 › 截图 中改用 PNG 或 JPEG 保存。";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** IPC 结构化克隆收到的图片字节可能呈 Buffer / Uint8Array / ArrayBuffer，统一成 Uint8Array。 */
function toBytes(value: unknown): Uint8Array {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  if (Array.isArray(value)) return Uint8Array.from(value as number[]);
  return new Uint8Array();
}

type SaveFormat = "png" | "jpeg" | "webp";

function formatFromPath(filePath: string): SaveFormat {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "jpeg";
  if (lower.endsWith(".webp")) return "webp";
  return "png";
}

/** 剪贴板写入：Electron 44 起只能用 ClipboardItem 的异步 write 通道。 */
async function writeImageToClipboard(png: Uint8Array): Promise<void> {
  await clipboard.write([
    new ClipboardItem({
      "image/png": new Blob([Uint8Array.from(png)], { type: "image/png" }),
    }),
  ]);
}

export function createDesktopScreenshotService(
  options: DesktopScreenshotServiceOptions,
): DesktopScreenshotService {
  const { logger } = options;
  let captureWin: BrowserWindow | null = null;
  let managerWin: BrowserWindow | null = null;
  /** 等待渲染层就绪后再投递的 capture-start（独立截图窗口首帧）。 */
  let pendingStart: { win: BrowserWindow; payload: ScreenshotCaptureStartPayload } | null = null;
  /** 区域录屏的选区等待者（pickRegion 的 Promise resolve）。 */
  let pendingRegionPick: {
    resolve: (result: ScreenshotRegionPickResult | null) => void;
    displayId: number;
    displayWidth: number;
    displayHeight: number;
  } | null = null;
  /** 当前滚动截图的状态接收方（启动器或独立截图渲染进程）。 */
  let scrollTargetWebContentsId: number | null = null;
  interface PinEntry {
    win: BrowserWindow;
    dir: string;
    png: Uint8Array;
    baseWidth: number;
    baseHeight: number;
    scale: number;
    opacity: number;
    clickThrough: boolean;
    drag: { originX: number; originY: number; startX: number; startY: number } | null;
  }
  const pins = new Map<string, PinEntry>();
  /** 最近关闭的贴图（仅内存保留最近 5 张，供「恢复上次关闭的贴图」使用）。 */
  const pinHistory: Array<{ png: Uint8Array; scale: number; opacity: number }> = [];
  let pinSeq = 0;
  let scrollSession: ScrollCaptureSession | null = null;
  /** 启动器唤起前的整屏冻结帧缓存（按显示器与时间校验，过期或显示器不匹配则丢弃）。 */
  let prewarmedFreeze: { displayId: number; at: number; result: ScreenshotFreezeResult } | null = null;
  const PREWARM_FREEZE_MAX_AGE_MS = 20_000;

  const historyDir = () => join(app.getPath("userData"), HISTORY_DIR_NAME);
  const pinRootDir = () => join(app.getPath("userData"), PIN_DIR_NAME);

  const readHistory = async (): Promise<ScreenshotHistoryEntry[]> => {
    try {
      const raw = await readFile(join(historyDir(), HISTORY_INDEX_FILE), "utf8");
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (entry): entry is ScreenshotHistoryEntry =>
          typeof entry === "object" &&
          entry !== null &&
          typeof (entry as ScreenshotHistoryEntry).id === "string" &&
          typeof (entry as ScreenshotHistoryEntry).filePath === "string",
      );
    } catch {
      return [];
    }
  };

  const writeHistory = async (entries: ScreenshotHistoryEntry[]): Promise<void> => {
    await mkdir(historyDir(), { recursive: true });
    await writeFile(join(historyDir(), HISTORY_INDEX_FILE), JSON.stringify(entries, null, 2), "utf8");
  };

  /** 历史列表给渲染层的缩略图（96px 宽 data URL）；原图不可读时保持原条目不变。 */
  const withHistoryThumbnails = (entries: ScreenshotHistoryEntry[]): ScreenshotHistoryEntry[] =>
    entries.map((entry) => {
      try {
        const image = nativeImage.createFromPath(entry.filePath);
        if (image.isEmpty()) return entry;
        const size = image.getSize();
        const width = 96;
        const height = Math.max(1, Math.round((size.height / Math.max(1, size.width)) * width));
        return {
          ...entry,
          thumbnailDataUrl: image.resize({ width, height, quality: "good" }).toDataURL(),
        };
      } catch {
        return entry;
      }
    });

  const recordHistory = async (
    filePath: string,
    width: number,
    height: number,
    bytes: number,
  ): Promise<void> => {
    try {
      const settings = resolveScreenshotSettings(await options.getSettings());
      const entries = await readHistory();
      const entry: ScreenshotHistoryEntry = {
        id: `shot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        fileName: filePath.split(/[\\/]/).pop() ?? "screenshot.png",
        filePath,
        createdAt: Date.now(),
        width,
        height,
      };
      const cutoff = Date.now() - settings.historyRetention.maxDays * 24 * 60 * 60 * 1000;
      // 索引只保留保留期内、条数上限内的记录；不删除用户保存目录里的原文件。
      const next = [entry, ...entries]
        .filter((item) => item.createdAt >= cutoff)
        .slice(0, settings.historyRetention.maxItems);
      await writeHistory(next);
      void bytes;
    } catch (error) {
      logger.warn("[screenshot] history record failed", errorMessage(error));
    }
  };

  const resolveImage = (png: Uint8Array): NativeImage =>
    nativeImage.createFromBuffer(Buffer.from(png.buffer, png.byteOffset, png.byteLength));

  const defaultSaveDir = async (): Promise<string> => {
    const settings = resolveScreenshotSettings(await options.getSettings());
    return settings.saveDir || app.getPath("pictures");
  };

  /** 按目标扩展名编码图片字节；WebP 没有编码器时返回可读错误。 */
  const encodeImage = (
    image: NativeImage,
    format: SaveFormat,
    quality: number,
  ): { ok: true; bytes: Buffer } | { ok: false; error: string } => {
    if (format === "webp") return { ok: false, error: WEBP_UNSUPPORTED_ERROR };
    if (format === "jpeg") return { ok: true, bytes: image.toJPEG(quality) };
    return { ok: true, bytes: image.toPNG() };
  };

  /** 自动命名写入：同名文件追加 `_1`、`_2`… 不覆盖已有文件。 */
  const writeUniqueFile = async (dir: string, fileName: string, bytes: Buffer): Promise<string> => {
    await mkdir(dir, { recursive: true });
    let filePath = join(dir, fileName);
    const dot = fileName.lastIndexOf(".");
    const base = dot > 0 ? fileName.slice(0, dot) : fileName;
    const ext = dot > 0 ? fileName.slice(dot) : "";
    let suffix = 1;
    while (true) {
      try {
        await writeFile(filePath, bytes, { flag: "wx" });
        return filePath;
      } catch (writeError) {
        if ((writeError as NodeJS.ErrnoException).code !== "EEXIST" || suffix > 999) {
          throw writeError;
        }
        filePath = join(dir, `${base}_${suffix}${ext}`);
        suffix += 1;
      }
    }
  };

  const saveToDisk = async (
    request: ScreenshotSaveRequest,
    download: boolean,
  ): Promise<ScreenshotSaveResult> => {
    try {
      const png = toBytes(request.png);
      const image = resolveImage(png);
      if (image.isEmpty()) return { ok: false, error: "截图数据为空或无法解码" };
      const settings = resolveScreenshotSettings(await options.getSettings());
      const { width, height } = image.getSize();
      let filePath: string;
      if (request.saveAs && !download) {
        const dir = await defaultSaveDir();
        const defaultName =
          request.fileNameHint ||
          buildScreenshotFileName(settings.fileNameTemplate, settings.format, new Date());
        const result = await dialog.showSaveDialog({
          defaultPath: join(dir, defaultName),
          filters: [
            { name: "PNG", extensions: ["png"] },
            { name: "JPEG", extensions: ["jpg", "jpeg"] },
          ],
        });
        if (result.canceled || !result.filePath) return { ok: false, error: "已取消保存" };
        filePath = result.filePath;
        const encoded = encodeImage(image, formatFromPath(filePath), settings.quality);
        if (!encoded.ok) return { ok: false, error: encoded.error };
        await writeFile(filePath, encoded.bytes);
        await recordHistory(filePath, width, height, encoded.bytes.byteLength);
        return { ok: true, path: filePath };
      }
      const dir = download ? app.getPath("downloads") : await defaultSaveDir();
      const fileName =
        request.fileNameHint ||
        buildScreenshotFileName(settings.fileNameTemplate, settings.format, new Date());
      const encoded = encodeImage(image, formatFromPath(fileName), settings.quality);
      if (!encoded.ok) return { ok: false, error: encoded.error };
      filePath = await writeUniqueFile(dir, fileName, encoded.bytes);
      await recordHistory(filePath, width, height, encoded.bytes.byteLength);
      return { ok: true, path: filePath };
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  };

  const applyPinOpacity = (pin: PinEntry, opacity: number): number => {
    const next = Math.min(Math.max(Math.round(opacity * 100) / 100, 0.1), 1);
    pin.opacity = next;
    if (!pin.win.isDestroyed()) {
      pin.win.webContents.send(PlatformChannels.ScreenshotPinCommand, {
        type: "opacity",
        opacity: next,
      } satisfies ScreenshotPinCommand);
    }
    return next;
  };

  /** 以锚点（默认窗口中心）为中心缩放贴图窗口，保持锚点下的内容不动。 */
  const applyPinScale = (
    pin: PinEntry,
    scale: number,
    anchor?: { x: number; y: number },
  ): number => {
    const next = clampPinScale(scale);
    if (next === pin.scale || pin.win.isDestroyed()) return pin.scale;
    const bounds = pin.win.getBounds();
    const ratio = next / pin.scale;
    const point = anchor ?? {
      x: bounds.x + bounds.width / 2,
      y: bounds.y + bounds.height / 2,
    };
    const width = Math.max(60, Math.round(pin.baseWidth * next));
    const height = Math.max(40, Math.round(pin.baseHeight * next));
    const x = Math.round(point.x - (point.x - bounds.x) * ratio);
    const y = Math.round(point.y - (point.y - bounds.y) * ratio);
    pin.scale = next;
    pin.win.setBounds({ x, y, width, height });
    return next;
  };

  const setPinClickThrough = (pin: PinEntry, enabled: boolean): boolean => {
    pin.clickThrough = enabled;
    if (!pin.win.isDestroyed()) pin.win.setIgnoreMouseEvents(enabled, { forward: true });
    return enabled;
  };

  const savePinAs = async (pin: PinEntry): Promise<{ ok: boolean; error?: string }> => {
    try {
      const result = await dialog.showSaveDialog({
        defaultPath: join(app.getPath("pictures"), `QuinPin_${Date.now()}.png`),
        filters: [{ name: "PNG", extensions: ["png"] }],
      });
      if (result.canceled || !result.filePath) return { ok: false, error: "已取消保存" };
      await writeFile(result.filePath, pin.png);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  };

  const handlePinAction = async (
    pin: PinEntry,
    request: ScreenshotPinActionRequest | undefined,
  ): Promise<ScreenshotPinActionResult> => {
    if (!request || typeof request !== "object") return { ok: false, error: "无效的贴图动作" };
    try {
      switch (request.action) {
        case "wheel":
          return {
            ok: true,
            scale: applyPinScale(pin, stepPinScale(pin.scale, request.deltaY), screen.getCursorScreenPoint()),
          };
        case "setOpacity":
          return { ok: true, opacity: applyPinOpacity(pin, request.opacity) };
        case "setClickThrough":
          return { ok: true, clickThrough: setPinClickThrough(pin, request.enabled === true) };
        case "toggleClickThrough":
          return { ok: true, clickThrough: setPinClickThrough(pin, !pin.clickThrough) };
        case "resetScale":
          return { ok: true, scale: applyPinScale(pin, 1) };
        case "copy":
          await writeImageToClipboard(pin.png);
          return { ok: true };
        case "save":
          return await savePinAs(pin);
        case "close":
          if (!pin.win.isDestroyed()) pin.win.close();
          return { ok: true };
        case "dragStart": {
          const bounds = pin.win.getBounds();
          pin.drag = {
            originX: bounds.x,
            originY: bounds.y,
            startX: request.screenX,
            startY: request.screenY,
          };
          return { ok: true };
        }
        case "dragMove": {
          if (!pin.drag || pin.win.isDestroyed()) return { ok: true };
          const bounds = pin.win.getBounds();
          pin.win.setBounds({
            x: Math.round(pin.drag.originX + (request.screenX - pin.drag.startX)),
            y: Math.round(pin.drag.originY + (request.screenY - pin.drag.startY)),
            width: bounds.width,
            height: bounds.height,
          });
          return { ok: true };
        }
        case "dragEnd":
          pin.drag = null;
          return { ok: true };
        case "contextMenu": {
          const menu = Menu.buildFromTemplate([
            {
              label: "放大",
              click: () =>
                applyPinScale(pin, pin.scale + PIN_SCALE_STEP, screen.getCursorScreenPoint()),
            },
            {
              label: "缩小",
              click: () =>
                applyPinScale(pin, pin.scale - PIN_SCALE_STEP, screen.getCursorScreenPoint()),
            },
            { label: "复位缩放", click: () => applyPinScale(pin, 1) },
            { type: "separator" },
            { label: "不透明度 +10%", click: () => applyPinOpacity(pin, pin.opacity + 0.1) },
            { label: "不透明度 -10%", click: () => applyPinOpacity(pin, pin.opacity - 0.1) },
            { type: "separator" },
            {
              label: pin.clickThrough ? "关闭点击穿透（或按住 Alt 移入）" : "开启点击穿透",
              click: () => setPinClickThrough(pin, !pin.clickThrough),
            },
            {
              label: "复制图片",
              click: () => {
                void writeImageToClipboard(pin.png).catch((error: unknown) =>
                  logger.warn("[screenshot] pin copy failed", errorMessage(error)),
                );
              },
            },
            { label: "另存为 PNG…", click: () => void savePinAs(pin) },
            { type: "separator" },
            { label: "关闭", click: () => !pin.win.isDestroyed() && pin.win.close() },
          ]);
          menu.popup({ window: pin.win });
          return { ok: true };
        }
        default:
          return { ok: false, error: "不支持的贴图动作" };
      }
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  };

  const createPinWindow = async (request: ScreenshotPinRequest): Promise<ScreenshotPinResult> => {
    try {
      const png = toBytes(request.png);
      const image = resolveImage(png);
      if (image.isEmpty()) return { ok: false, error: "贴图图片无效" };
      const size = image.getSize();
      const pinSettings = resolveScreenshotSettings(await options.getSettings()).pinDefaults;
      const scale = Math.min(Math.max(request.scale ?? pinSettings.scale ?? 1, 0.1), 5);
      const width = Math.max(60, Math.round(size.width * scale));
      const height = Math.max(40, Math.round(size.height * scale));
      const cursor = screen.getCursorScreenPoint();
      const x = Math.round(request.rect?.x ?? cursor.x);
      const y = Math.round(request.rect?.y ?? cursor.y);
      // 用本地临时文件承载图片，避免把整张图塞进 data: URL 触发长度上限。
      const pinId = `pin_${Date.now()}_${++pinSeq}`;
      const dir = join(pinRootDir(), pinId);
      await mkdir(dir, { recursive: true });
      const imageName = "image.png";
      const htmlName = "pin.html";
      await writeFile(join(dir, imageName), png);
      const opacity = Math.min(Math.max(request.opacity ?? pinSettings.opacity ?? 1, 0.1), 1);
      const closeOnDoubleClick = pinSettings.closeOnDoubleClick !== false;
      // 拖动由渲染层经 pinAPI 发 dragStart/dragMove/dragEnd 实现（不用 -webkit-app-region，
      // 否则 Windows 上拖拽区域会吞掉滚轮/右键菜单事件）。
      const html = `<!doctype html><html><head><meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'" />
<style>html,body{margin:0;height:100%;background:transparent;overflow:hidden;user-select:none}
#wrap{width:100%;height:100%;display:flex;align-items:center;justify-content:center;opacity:${opacity}}
img{max-width:100%;max-height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
</style></head><body><div id="wrap"><img src="${imageName}" draggable="false" /></div>
<script>
(function(){
  var api = window.pinAPI;
  if (!api) return;
  var closeOnDoubleClick = ${closeOnDoubleClick ? "true" : "false"};
  var dragging = false;
  var altCleared = false;
  function send(req){ void api.send(req); }
  window.addEventListener('keydown', function(e){ if (e.key === 'Escape') send({ action: 'close' }); });
  window.addEventListener('dblclick', function(){ if (closeOnDoubleClick) send({ action: 'close' }); });
  window.addEventListener('wheel', function(e){ e.preventDefault(); send({ action: 'wheel', deltaY: e.deltaY }); }, { passive: false });
  window.addEventListener('contextmenu', function(e){ e.preventDefault(); send({ action: 'contextMenu' }); });
  window.addEventListener('pointerdown', function(e){
    if (e.button !== 0) return;
    dragging = true;
    try { document.body.setPointerCapture(e.pointerId); } catch (err) {}
    send({ action: 'dragStart', screenX: e.screenX, screenY: e.screenY });
  });
  window.addEventListener('pointermove', function(e){
    if (!dragging) return;
    send({ action: 'dragMove', screenX: e.screenX, screenY: e.screenY });
  });
  function endDrag(){ if (!dragging) return; dragging = false; send({ action: 'dragEnd' }); }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', endDrag);
  window.addEventListener('mousemove', function(e){
    if (e.altKey) {
      if (!altCleared) { altCleared = true; send({ action: 'setClickThrough', enabled: false }); }
    } else { altCleared = false; }
  });
  if (api.onCommand) {
    api.onCommand(function(cmd){
      if (cmd && cmd.type === 'opacity') {
        var wrap = document.getElementById('wrap');
        if (wrap) wrap.style.opacity = String(cmd.opacity);
      }
    });
  }
})();
</script>
</body></html>`;
      await writeFile(join(dir, htmlName), html, "utf8");
      const pinWin = new BrowserWindow({
        x,
        y,
        width,
        height,
        frame: false,
        transparent: true,
        skipTaskbar: true,
        alwaysOnTop: true,
        hasShadow: false,
        resizable: true,
        backgroundColor: "#00000000",
        webPreferences: {
          ...(options.pinPreloadPath ? { preload: options.pinPreloadPath } : {}),
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
        },
      });
      registerAuxiliaryWindow(pinWin);
      pinWin.setAlwaysOnTop(true, "floating");
      const clickThrough = pinSettings.clickThrough === true;
      if (clickThrough) {
        pinWin.setIgnoreMouseEvents(true, { forward: true });
      }
      pins.set(pinId, {
        win: pinWin,
        dir,
        png: new Uint8Array(png),
        baseWidth: size.width,
        baseHeight: size.height,
        scale,
        opacity,
        clickThrough,
        drag: null,
      });
      pinWin.on("closed", () => {
        const closedEntry = pins.get(pinId);
        if (closedEntry) {
          pinHistory.push({
            png: closedEntry.png,
            scale: closedEntry.scale,
            opacity: closedEntry.opacity,
          });
          if (pinHistory.length > 5) pinHistory.shift();
        }
        pins.delete(pinId);
        void rm(dir, { recursive: true, force: true }).catch(() => undefined);
      });
      await pinWin.loadFile(join(dir, htmlName));
      return { ok: true, pinId };
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  };

  const captureDisplayDirect = async (
    display: Electron.Display,
  ): Promise<ScreenshotFreezeResult> => {
    try {
      const native = await options.captureScreenNative?.(display);
      if (native) return native;
      const scale = display.scaleFactor || 1;
      const thumbnailSize = {
        width: Math.max(1, Math.round(display.bounds.width * scale)),
        height: Math.max(1, Math.round(display.bounds.height * scale)),
      };
      const sources = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize });
      const source = sources.find((item) => item.display_id === String(display.id)) ?? sources[0];
      if (!source) return { width: 0, height: 0, png: new Uint8Array(), error: "没有可用的屏幕采集源" };
      const image = source.thumbnail;
      if (!image || image.isEmpty()) {
        return { width: 0, height: 0, png: new Uint8Array(), error: "抓到空帧，请检查屏幕录制权限" };
      }
      const size = image.getSize();
      const png = image.toPNG();
      return {
        width: size.width,
        height: size.height,
        png: new Uint8Array(png.buffer, png.byteOffset, png.byteLength),
        scaleFactor: scale,
      };
    } catch (error) {
      return { width: 0, height: 0, png: new Uint8Array(), error: errorMessage(error) };
    }
  };

  const prewarmFreeze = (): void => {
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    // 启动器窗口仍处于隐藏态时才抓，避免把启动器胶囊拍进缓存。
    if (options.getOverlayWindows().some((win) => !win.isDestroyed() && win.isVisible())) {
      return;
    }
    if (
      prewarmedFreeze &&
      prewarmedFreeze.displayId === display.id &&
      Date.now() - prewarmedFreeze.at < PREWARM_FREEZE_MAX_AGE_MS
    ) {
      return;
    }
    void captureDisplayDirect(display).then((result) => {
      if (result.width > 0 && result.height > 0 && result.png.length > 0 && !result.error) {
        prewarmedFreeze = { displayId: display.id, at: Date.now(), result };
      }
    });
  };

  const freezeScreen = async (displayId?: number): Promise<ScreenshotFreezeResult> => {
    const displays = screen.getAllDisplays();
    const display =
      (displayId !== undefined ? displays.find((item) => item.id === displayId) : undefined) ??
      screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    // 启动器唤起前预热的冻结帧：同一显示器且未过期时直接返回（首次拖拽截图无需等待采集）。
    if (
      prewarmedFreeze &&
      prewarmedFreeze.displayId === display.id &&
      Date.now() - prewarmedFreeze.at < PREWARM_FREEZE_MAX_AGE_MS
    ) {
      const cached = prewarmedFreeze;
      prewarmedFreeze = null;
      return cached.result;
    }
    prewarmedFreeze = null;
    const overlaySet = new Set(options.getOverlayWindows());
    if (captureWin && !captureWin.isDestroyed()) overlaySet.add(captureWin);
    const overlays = [...overlaySet].filter((item) => !item.isDestroyed());
    const previousOpacity = overlays.map((item) => item.getOpacity());
    try {
      // 冻结前短暂把截图 UI（启动器胶囊 / 独立截图窗口）透明化，避免拍入画面。
      for (const item of overlays) item.setOpacity(0);
      await new Promise((resolve) => setTimeout(resolve, SCREENSHOT_FREEZE_HIDE_MS));
      return await captureDisplayDirect(display);
    } catch (error) {
      return { width: 0, height: 0, png: new Uint8Array(), error: errorMessage(error) };
    } finally {
      overlays.forEach((item, index) => {
        if (!item.isDestroyed()) item.setOpacity(previousOpacity[index] ?? 1);
      });
    }
  };

  const extractText = async (request: ScreenshotOCRRequest): Promise<ScreenshotOcrResult> => {
    const settings = await options.getSettings();
    const ocr = resolveOcrSettings(settings);
    const png = toBytes(request.png);
    if (ocr.mode === "remote") {
      try {
        const result = await options.requestOcrRemote({
          requestId: `ocr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          pngBase64: Buffer.from(png).toString("base64"),
          language: request.language ?? ocr.language,
          providerId: ocr.remoteProviderId,
          model: ocr.remoteModel,
        });
        const remoteResult = { ...result, mode: "remote" } as ScreenshotOcrResult;
        if (remoteResult.ok && remoteResult.text && ocr.copyResult) {
          await clipboard.writeText(remoteResult.text).catch(() => undefined);
        }
        return remoteResult;
      } catch (error) {
        return { ok: false, mode: "remote", error: errorMessage(error) };
      }
    }
    if (!options.localOcr) {
      return {
        ok: false,
        mode: "local",
        error: "本地离线 OCR 在当前平台不可用；可在设置 › OCR 切换为远程模式。",
      };
    }
    try {
      const result = await options.localOcr(png, request.language ?? ocr.language);
      if (result.text && ocr.copyResult) {
        await clipboard.writeText(result.text).catch(() => undefined);
      }
      return { ok: true, mode: "local", text: result.text };
    } catch (error) {
      return { ok: false, mode: "local", error: errorMessage(error) };
    }
  };

  const scrollTargetWebContents = (): WebContents | null => {
    const targetId = scrollTargetWebContentsId;
    if (targetId === null) return null;
    const wc =
      captureWin && !captureWin.isDestroyed() && captureWin.webContents.id === targetId
        ? captureWin.webContents
        : null;
    if (wc) return wc;
    for (const launcher of options.getLauncherWindows?.() ?? []) {
      if (!launcher.isDestroyed() && launcher.webContents.id === targetId) {
        return launcher.webContents;
      }
    }
    return null;
  };

  const sendScrollState = (payload: Record<string, unknown>): void => {
    scrollTargetWebContents()?.send(PlatformChannels.ScreenshotScrollState, payload);
  };

  const finishScroll = (
    session: ScrollCaptureSession,
    payload: { stoppedBy: "user" | "max-frames" | "error" | "no-motion"; error?: string },
  ): void => {
    if (session.timer) {
      clearTimeout(session.timer);
      session.timer = null;
    }
    session.stopped = true;
    if (scrollSession === session) scrollSession = null;
    for (const win of session.protectedWindows) {
      if (win.isDestroyed()) continue;
      try {
        win.setContentProtection(false);
      } catch {
        // 忽略恢复失败（窗口即将销毁）。
      }
    }
    session.protectedWindows = [];
    if (scrollTargetWebContentsId === session.senderId) {
      sendScrollState({
        active: false,
        frames: session.frames,
        stoppedBy: payload.stoppedBy,
        ...(payload.error ? { error: payload.error } : {}),
      });
    }
  };

  const stopScroll = (payload?: {
    stoppedBy?: "user" | "max-frames" | "error" | "no-motion";
    error?: string;
  }): void => {
    if (scrollSession) {
      finishScroll(scrollSession, {
        stoppedBy: payload?.stoppedBy ?? "user",
        ...(payload?.error ? { error: payload.error } : {}),
      });
      return;
    }
    sendScrollState({
      active: false,
      frames: 0,
      stoppedBy: payload?.stoppedBy ?? "user",
      ...(payload?.error ? { error: payload.error } : {}),
    });
  };

  /**
   * 滚动截图主循环：采集选区 → 与上一帧做重叠匹配（计算新增行数）→ 发帧给渲染层拼接 →
   * 注入滚轮向下滚动 → 等一个间隔后再采集，直到达到帧数上限 / 无新内容 / 对齐失败 / 用户停止。
   */
  const runScrollStep = async (
    session: ScrollCaptureSession,
    injector: ScrollInjector,
  ): Promise<void> => {
    if (session.stopped) return;
    try {
      const display = screen.getAllDisplays().find((item) => item.id === session.displayId);
      if (!display) {
        finishScroll(session, { stoppedBy: "error", error: "选区所在显示器已断开" });
        return;
      }
      const thumbnailSize = {
        width: Math.max(1, Math.round(display.bounds.width * session.displayScale)),
        height: Math.max(1, Math.round(display.bounds.height * session.displayScale)),
      };
      const sources = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize });
      if (session.stopped) return;
      const source = sources.find((item) => item.display_id === String(display.id)) ?? sources[0];
      if (!source?.thumbnail || source.thumbnail.isEmpty()) {
        finishScroll(session, { stoppedBy: "error", error: "无法捕获滚动画面，请检查屏幕录制权限" });
        return;
      }
      const image = source.thumbnail;
      const size = image.getSize();
      const cropWidth = Math.min(session.deviceRect.width, Math.max(0, size.width - session.deviceRect.x));
      const cropHeight = Math.min(session.deviceRect.height, Math.max(0, size.height - session.deviceRect.y));
      if (cropWidth <= 0 || cropHeight <= 0) {
        finishScroll(session, { stoppedBy: "error", error: "选区超出可采集的显示器范围" });
        return;
      }
      const crop = image.crop({
        x: session.deviceRect.x,
        y: session.deviceRect.y,
        width: cropWidth,
        height: cropHeight,
      });
      const bitmapBuffer = crop.toBitmap();
      const pixels = new Uint8Array(
        bitmapBuffer.buffer,
        bitmapBuffer.byteOffset,
        bitmapBuffer.byteLength,
      );
      let advance = cropHeight;
      if (session.prevBitmap) {
        const match = computeScrollAdvance(session.prevBitmap, pixels, cropWidth, cropHeight);
        if (!match.matched) {
          finishScroll(session, {
            stoppedBy: "error",
            error: "未能对齐滚动后的画面：请确认选区内页面可以向下滚动，或放慢滚动速度。",
          });
          return;
        }
        advance = match.advance;
        if (advance === 0) {
          session.noMotionCount += 1;
          if (session.noMotionCount >= 2) {
            finishScroll(session, { stoppedBy: "no-motion" });
            return;
          }
        } else {
          session.noMotionCount = 0;
        }
      }
      session.prevBitmap = new Uint8Array(pixels);
      session.frameHeight = cropHeight;
      session.frames += 1;
      const png = crop.toPNG();
      const frame: ScreenshotScrollFramePayload = {
        png: new Uint8Array(png.buffer, png.byteOffset, png.byteLength),
        width: cropWidth,
        height: cropHeight,
        advance,
        index: session.frames,
      };
      scrollTargetWebContents()?.send(PlatformChannels.ScreenshotScrollFrame, frame);
      sendScrollState({ active: true, frames: session.frames });
      if (session.frames >= session.maxFrames) {
        finishScroll(session, { stoppedBy: "max-frames" });
        return;
      }
      const injected = await injector.scroll(-SCROLL_WHEEL_STEPS);
      if (session.stopped) return;
      if (!injected.ok) {
        finishScroll(session, {
          stoppedBy: "error",
          error: injected.error ?? "滚轮注入失败",
        });
        return;
      }
      session.timer = setTimeout(() => {
        session.timer = null;
        void runScrollStep(session, injector);
      }, session.intervalMs);
      if (typeof session.timer === "object" && "unref" in session.timer) session.timer.unref();
    } catch (error) {
      finishScroll(session, { stoppedBy: "error", error: errorMessage(error) });
    }
  };

  const startScrollCapture = async (
    request: ScreenshotScrollCaptureStartRequest,
    sender: WebContents,
  ): Promise<{ ok: boolean; error?: string }> => {
    scrollTargetWebContentsId = sender.id;
    if (scrollSession) finishScroll(scrollSession, { stoppedBy: "user" });
    const injector = createScrollInjector(logger);
    if (!injector) {
      return {
        ok: false,
        error: "当前系统无法注入滚轮（Wayland 或缺少原生 helper）；滚动截图不可用，请手动分段截图。",
      };
    }
    const selection = request?.selection;
    if (
      !selection ||
      selection.width < LAUNCHER_CAPTURE_MIN_SIZE ||
      selection.height < LAUNCHER_CAPTURE_MIN_SIZE
    ) {
      return { ok: false, error: "选区太小，无法滚动截图" };
    }
    const displays = screen.getAllDisplays();
    const senderWindow = BrowserWindow.fromWebContents(sender);
    const display =
      (request.displayId !== undefined
        ? displays.find((item) => item.id === request.displayId)
        : undefined) ??
      (senderWindow && !senderWindow.isDestroyed()
        ? screen.getDisplayMatching(senderWindow.getBounds())
        : undefined) ??
      screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    const scale = display.scaleFactor || 1;
    const settings = resolveScreenshotSettings(await options.getSettings());
    const intervalMs = Math.min(Math.max(request.intervalMs ?? settings.scrollIntervalMs, 60), 2000);
    const maxFrames = Math.min(Math.max(request.maxFrames ?? MAX_SCROLL_FRAMES, 2), MAX_SCROLL_FRAMES);
    const deviceRect = scaleRectToDevicePixels(selection, scale);
    // 用内容保护把截图 UI 从每帧采集中排除（Windows WDA_EXCLUDEFROMCAPTURE / macOS）；结束时恢复。
    const protectedWindows: BrowserWindow[] = [];
    const candidates = new Set<BrowserWindow>([
      ...(captureWin && !captureWin.isDestroyed() ? [captureWin] : []),
      ...options.getOverlayWindows(),
    ]);
    for (const win of candidates) {
      if (win.isDestroyed()) continue;
      try {
        win.setContentProtection(true);
        protectedWindows.push(win);
      } catch {
        // 平台不支持内容保护时仍可尝试采集（动态画面可能被拍入）。
      }
    }
    const session: ScrollCaptureSession = {
      senderId: sender.id,
      displayId: display.id,
      displayScale: scale,
      deviceRect,
      intervalMs,
      maxFrames,
      frames: 0,
      prevBitmap: null,
      frameHeight: 0,
      noMotionCount: 0,
      timer: null,
      stopped: false,
      protectedWindows,
    };
    scrollSession = session;
    sendScrollState({ active: true, frames: 0 });
    void runScrollStep(session, injector);
    return { ok: true };
  };

  const sendCaptureStart = (win: BrowserWindow, payload: ScreenshotCaptureStartPayload): void => {
    const send = () => {
      if (!win.isDestroyed()) win.webContents.send(PlatformChannels.ScreenshotCaptureStart, payload);
    };
    if (win.webContents.isLoading()) {
      pendingStart = { win, payload };
      win.webContents.once("did-finish-load", () => {
        if (pendingStart && pendingStart.win === win) {
          pendingStart = null;
          send();
        }
      });
    } else {
      send();
    }
  };

  const createStandaloneWindow = (
    delaySeconds: number | undefined,
    extras: Pick<
      ScreenshotCaptureStartPayload,
      "afterCopyAction" | "soundEnabled" | "onboardingCard" | "suggestedSelection"
    >,
    source: "standalone" | "region" = "standalone",
  ): void => {
    if (captureWin && !captureWin.isDestroyed()) return;
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    const win = new BrowserWindow({
      x: display.bounds.x,
      y: display.bounds.y,
      width: display.bounds.width,
      height: display.bounds.height,
      show: false,
      frame: false,
      resizable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      transparent: true,
      movable: false,
      focusable: true,
      hasShadow: false,
      backgroundColor: "#00000000",
      enableLargerThanScreen: true,
      webPreferences: {
        preload: options.preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        spellcheck: false,
      },
    });
    registerAuxiliaryWindow(win);
    win.setMenuBarVisibility(false);
    win.setAlwaysOnTop(true, "floating");
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    captureWin = win;
    const pendingPayload: ScreenshotCaptureStartPayload = {
      source,
      displayId: display.id,
      delaySeconds,
      ...extras,
    };
    pendingStart = { win, payload: pendingPayload };
    win.on("closed", () => {
      if (captureWin === win) captureWin = null;
      if (pendingStart?.win === win) pendingStart = null;
      if (scrollTargetWebContentsId === win.webContents.id) stopScroll();
      if (pendingRegionPick) {
        const pick = pendingRegionPick;
        pendingRegionPick = null;
        pick.resolve(null);
      }
    });
    const devUrl = process.env["ELECTRON_RENDERER_URL"];
    const load = devUrl
      ? win.loadURL(`${devUrl}/capture-surface.html?theme=system`)
      : win.loadFile(join(import.meta.dirname, "../renderer/capture-surface.html"), {
          query: { theme: "system" },
        });
    void load
      .then(() => {
        if (win.isDestroyed()) return;
        win.show();
        win.focus();
        // capture-start 等渲染层 ScreenshotRendererReady 后再投递（React effect 订阅之前发会丢）。
      })
      .catch((error) => {
        logger.warn("[screenshot] capture window load failed", errorMessage(error));
        if (!win.isDestroyed()) win.destroy();
      });
  };

  /** 区域录屏：打开冻结帧选区窗口，等待用户框选区域（Esc/取消返回 null）。 */
  const pickRegion = (): Promise<ScreenshotRegionPickResult | null> =>
    new Promise((resolve) => {
      if (pendingRegionPick || (captureWin && !captureWin.isDestroyed())) {
        resolve(null);
        return;
      }
      const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
      pendingRegionPick = {
        resolve,
        displayId: display.id,
        displayWidth: display.bounds.width,
        displayHeight: display.bounds.height,
      };
      createStandaloneWindow(undefined, { soundEnabled: false }, "region");
      if (!captureWin || captureWin.isDestroyed()) {
        pendingRegionPick = null;
        resolve(null);
      }
    });

  const escapePinText = (text: string): string =>
    text.replace(/[&<>"']/g, (ch) => {
      if (ch === "&") return "&amp;";
      if (ch === "<") return "&lt;";
      if (ch === ">") return "&gt;";
      if (ch === '"') return "&quot;";
      return "&#39;";
    });

  /** 剪贴板文字贴图：轻量文字卡片窗口（拖动、双击/Esc 关闭）。 */
  const pinClipboardText = async (): Promise<void> => {
    let text = "";
    try {
      text = (await clipboard.readText()).trim();
    } catch {
      return;
    }
    if (!text) return;
    const clipped = text.slice(0, 4000);
    const lines = clipped.split(/\r?\n/).length;
    const width = 360;
    const height = Math.min(520, Math.max(96, 48 + Math.min(lines, 20) * 22));
    const cursor = screen.getCursorScreenPoint();
    const body = escapePinText(clipped).replace(/\r?\n/g, "<br />");
    const html = `<!doctype html><html><head><meta charset="utf-8" /><style>html,body{margin:0;height:100%;background:transparent;overflow:hidden;user-select:none}
body{font:13px/1.55 system-ui,sans-serif;color:#111827}
#card{box-sizing:border-box;width:100%;height:100%;padding:10px 12px;background:#ffffff;border-radius:10px;border:1px solid rgba(15,13,12,.16);overflow:hidden;-webkit-app-region:drag}
</style></head><body><div id="card">${body}</div><script>window.addEventListener('keydown',function(e){if(e.key==='Escape')window.close()});window.addEventListener('dblclick',function(){window.close()});</script></body></html>`;
    const win = new BrowserWindow({
      x: cursor.x,
      y: cursor.y,
      width,
      height,
      frame: false,
      transparent: true,
      skipTaskbar: true,
      alwaysOnTop: true,
      hasShadow: false,
      resizable: false,
      backgroundColor: "#00000000",
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    registerAuxiliaryWindow(win);
    win.setAlwaysOnTop(true, "floating");
    void win
      .loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
      .catch(() => {
        if (!win.isDestroyed()) win.destroy();
      });
  };

  const isPinManagerRenderer = (event: IpcMainInvokeEvent): boolean => {
    if (!managerWin || managerWin.isDestroyed()) return false;
    return event.sender === managerWin.webContents;
  };

  const buildPinManagerItems = (): ScreenshotPinManagerItem[] => {
    const items: ScreenshotPinManagerItem[] = [];
    for (const [id, entry] of pins) {
      if (entry.win.isDestroyed()) continue;
      let thumbnailDataUrl: string | undefined;
      try {
        const image = nativeImage.createFromBuffer(Buffer.from(entry.png));
        if (!image.isEmpty()) {
          const size = image.getSize();
          const width = 96;
          const height = Math.max(1, Math.round((size.height / Math.max(1, size.width)) * width));
          thumbnailDataUrl = image.resize({ width, height, quality: "good" }).toDataURL();
        }
      } catch {
        thumbnailDataUrl = undefined;
      }
      items.push({
        id,
        width: entry.baseWidth,
        height: entry.baseHeight,
        scale: entry.scale,
        opacity: entry.opacity,
        ...(thumbnailDataUrl ? { thumbnailDataUrl } : {}),
      });
    }
    return items;
  };

  const handlePinManagerAction = async (
    request: ScreenshotPinManagerActionRequest | undefined,
  ): Promise<ScreenshotPinManagerActionResult> => {
    if (!request || typeof request !== "object") return { ok: false, error: "无效的贴图管理动作" };
    try {
      if (request.action === "reorder") {
        const order = Array.isArray(request.order) ? request.order : [];
        const entries = [...pins.entries()];
        const ordered: Array<[string, PinEntry]> = [];
        for (const id of order) {
          const entry = pins.get(id);
          if (entry) ordered.push([id, entry]);
        }
        for (const pair of entries) {
          if (!order.includes(pair[0])) ordered.push(pair);
        }
        pins.clear();
        for (const pair of ordered) pins.set(pair[0], pair[1]);
        // 列表越靠前 = 贴图窗口层级越高：从底向上 raise。
        for (const [, entry] of [...ordered].reverse()) {
          if (!entry.win.isDestroyed()) entry.win.moveTop();
        }
        return { ok: true };
      }
      const ids = (Array.isArray(request.ids) ? request.ids : []).filter((id) => pins.has(id));
      if (ids.length === 0) return { ok: true, ...(request.action === "save" ? { savedPaths: [] } : {}) };
      if (request.action === "copy") {
        for (const id of ids) {
          const entry = pins.get(id);
          if (entry) await writeImageToClipboard(entry.png);
        }
        return { ok: true };
      }
      if (request.action === "save") {
        const dir = app.getPath("pictures");
        const stamp = Date.now();
        const savedPaths: string[] = [];
        let index = 1;
        for (const id of ids) {
          const entry = pins.get(id);
          if (!entry) continue;
          const filePath = await writeUniqueFile(
            dir,
            `QuinPin_${stamp}_${index}.png`,
            Buffer.from(entry.png),
          );
          savedPaths.push(filePath);
          index += 1;
        }
        return { ok: true, savedPaths };
      }
      if (request.action === "close") {
        for (const id of ids) {
          const entry = pins.get(id);
          if (entry && !entry.win.isDestroyed()) entry.win.close();
        }
        return { ok: true };
      }
      return { ok: false, error: "不支持的贴图管理动作" };
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  };

  const openPinManager = (): void => {
    if (managerWin && !managerWin.isDestroyed()) {
      managerWin.show();
      managerWin.focus();
      return;
    }
    const win = new BrowserWindow({
      width: 560,
      height: 640,
      minWidth: 460,
      minHeight: 360,
      show: false,
      title: "贴图管理",
      autoHideMenuBar: true,
      webPreferences: {
        ...(options.pinManagerPreloadPath ? { preload: options.pinManagerPreloadPath } : {}),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
      },
    });
    registerAuxiliaryWindow(win);
    managerWin = win;
    win.on("closed", () => {
      if (managerWin === win) managerWin = null;
    });
    const devUrl = process.env["ELECTRON_RENDERER_URL"];
    const load = devUrl
      ? win.loadURL(`${devUrl}/pin-manager.html?theme=system`)
      : win.loadFile(join(import.meta.dirname, "../renderer/pin-manager.html"), {
          query: { theme: "system" },
        });
    void load
      .then(() => {
        if (win.isDestroyed()) return;
        win.show();
        win.focus();
      })
      .catch((error) => {
        logger.warn("[screenshot] pin manager load failed", errorMessage(error));
        if (!win.isDestroyed()) win.destroy();
      });
  };

  const isCaptureRenderer = (event: IpcMainInvokeEvent): boolean => {
    if (!captureWin || captureWin.isDestroyed()) return false;
    return event.sender === captureWin.webContents;
  };
  /** 启动器窗口与独立截图窗口共用截图通道；其它 webContents 一律拒绝。 */
  const isAuthorizedRenderer = (event: IpcMainInvokeEvent): boolean => {
    if (isCaptureRenderer(event)) return true;
    const launchers = options.getLauncherWindows?.() ?? [];
    return launchers.some(
      (win) => Boolean(win) && !win.isDestroyed() && win.webContents.id === event.sender.id,
    );
  };

  const registerIpc = (): void => {
    ipcMain.handle(PlatformChannels.ScreenshotRendererReady, (event) => {
      if (!isAuthorizedRenderer(event)) return;
      scrollTargetWebContentsId = event.sender.id;
      const pending = pendingStart;
      if (pending && pending.win.webContents.id === event.sender.id) {
        pendingStart = null;
        pending.win.webContents.send(PlatformChannels.ScreenshotCaptureStart, pending.payload);
      }
    });
    ipcMain.handle(
      PlatformChannels.ScreenshotCaptureFreeze,
      async (event, request: { displayId?: number } | undefined) => {
        if (!isAuthorizedRenderer(event)) {
          return { width: 0, height: 0, png: new Uint8Array(), error: "unauthorized" };
        }
        return freezeScreen(request?.displayId);
      },
    );
    ipcMain.handle(PlatformChannels.ScreenshotSave, async (event, request: ScreenshotSaveRequest) => {
      if (!isAuthorizedRenderer(event)) return { ok: false, error: "unauthorized" };
      if (request?.copyOnly) {
        try {
          const png = toBytes(request.png);
          if (resolveImage(png).isEmpty()) return { ok: false, error: "截图数据为空或无法解码" };
          await writeImageToClipboard(png);
          return { ok: true };
        } catch (error) {
          return { ok: false, error: errorMessage(error) };
        }
      }
      const result = await saveToDisk(request, false);
      if (result.ok && request?.toClipboard) {
        try {
          await writeImageToClipboard(toBytes(request.png));
        } catch (error) {
          logger.warn("[screenshot] clipboard write failed", errorMessage(error));
        }
      }
      return result;
    });
    ipcMain.handle(PlatformChannels.ScreenshotDownload, async (event, request: ScreenshotSaveRequest) => {
      if (!isAuthorizedRenderer(event)) return { ok: false, error: "unauthorized" };
      return saveToDisk(request, true);
    });
    ipcMain.handle(PlatformChannels.ScreenshotPin, async (event, request: ScreenshotPinRequest) => {
      if (!isAuthorizedRenderer(event)) return { ok: false, error: "unauthorized" };
      return createPinWindow(request);
    });
    ipcMain.handle(
      PlatformChannels.ScreenshotPinAction,
      async (event, request: ScreenshotPinActionRequest) => {
        const senderId = event.sender.id;
        for (const pin of pins.values()) {
          if (!pin.win.isDestroyed() && pin.win.webContents.id === senderId) {
            return handlePinAction(pin, request);
          }
        }
        return { ok: false, error: "unauthorized" };
      },
    );
    ipcMain.handle(PlatformChannels.ScreenshotPinManagerList, (event) => {
      if (!isPinManagerRenderer(event)) return [];
      return buildPinManagerItems();
    });
    ipcMain.handle(
      PlatformChannels.ScreenshotPinManagerAction,
      async (event, request: ScreenshotPinManagerActionRequest) => {
        if (!isPinManagerRenderer(event)) return { ok: false, error: "unauthorized" };
        return handlePinManagerAction(request);
      },
    );
    ipcMain.handle(PlatformChannels.ScreenshotOcr, async (event, request: ScreenshotOCRRequest) => {
      if (!isAuthorizedRenderer(event)) return { ok: false, mode: "local", error: "unauthorized" };
      return extractText(request);
    });
    ipcMain.handle(PlatformChannels.ScreenshotCancel, (event) => {
      if (!isAuthorizedRenderer(event)) return;
      scrollTargetWebContentsId = event.sender.id;
      stopScroll();
      if (pendingRegionPick) {
        const pick = pendingRegionPick;
        pendingRegionPick = null;
        pick.resolve(null);
      }
      // 只有独立截图窗口需要销毁；启动器窗口由渲染层自行回到胶囊态。
      if (captureWin && !captureWin.isDestroyed() && event.sender === captureWin.webContents) {
        captureWin.destroy();
        captureWin = null;
      }
    });
    ipcMain.handle(
      PlatformChannels.ScreenshotRegionSelected,
      (
        event,
        request: { selection?: { x: number; y: number; width: number; height: number } } | undefined,
      ) => {
        if (!isAuthorizedRenderer(event)) return;
        const pick = pendingRegionPick;
        if (!pick) return;
        const selection = request?.selection;
        pendingRegionPick = null;
        if (captureWin && !captureWin.isDestroyed() && event.sender === captureWin.webContents) {
          captureWin.destroy();
          captureWin = null;
        }
        if (
          selection &&
          Number.isFinite(selection.x) &&
          Number.isFinite(selection.y) &&
          Number.isFinite(selection.width) &&
          Number.isFinite(selection.height) &&
          selection.width >= LAUNCHER_CAPTURE_MIN_SIZE &&
          selection.height >= LAUNCHER_CAPTURE_MIN_SIZE
        ) {
          pick.resolve({
            selection: {
              x: selection.x,
              y: selection.y,
              width: selection.width,
              height: selection.height,
            },
            displayId: pick.displayId,
            displayWidth: pick.displayWidth,
            displayHeight: pick.displayHeight,
          });
        } else {
          pick.resolve(null);
        }
      },
    );
    ipcMain.handle(
      PlatformChannels.ScreenshotScrollStart,
      async (event, request: ScreenshotScrollCaptureStartRequest) => {
        if (!isAuthorizedRenderer(event)) return { ok: false, error: "unauthorized" };
        return startScrollCapture(request, event.sender);
      },
    );
    ipcMain.handle(PlatformChannels.ScreenshotScrollStop, (event) => {
      if (!isAuthorizedRenderer(event)) return { ok: false };
      stopScroll({ stoppedBy: "user" });
      return { ok: true };
    });
    ipcMain.handle(PlatformChannels.ScreenshotHistoryList, async (event) => {
      if (!isAuthorizedRenderer(event)) return [];
      return withHistoryThumbnails(await readHistory());
    });
    ipcMain.handle(
      PlatformChannels.ScreenshotHistoryPin,
      async (event, request: { id?: string } | undefined) => {
        if (!isAuthorizedRenderer(event)) return { ok: false, error: "unauthorized" };
        try {
          const entries = await readHistory();
          const target = entries.find((item) => item.id === request?.id);
          if (!target) return { ok: false, error: "未找到该截图历史记录" };
          const bytes = new Uint8Array(await readFile(target.filePath));
          return await createPinWindow({ png: bytes });
        } catch (error) {
          return { ok: false, error: errorMessage(error) };
        }
      },
    );
    ipcMain.handle(
      PlatformChannels.ScreenshotHistoryDelete,
      async (event, request: { id?: string } | undefined) => {
        if (!isAuthorizedRenderer(event)) return [];
        const entries = await readHistory();
        const next = entries.filter((item) => item.id !== request?.id);
        try {
          await writeHistory(next);
        } catch (error) {
          logger.warn("[screenshot] history delete failed", errorMessage(error));
          return withHistoryThumbnails(entries);
        }
        return withHistoryThumbnails(next);
      },
    );
    ipcMain.handle(PlatformChannels.ScreenshotOnboardingSeen, async (event) => {
      if (!isAuthorizedRenderer(event)) return;
      try {
        await options.markOnboardingSeen?.();
      } catch (error) {
        logger.warn("[screenshot] mark onboarding seen failed", errorMessage(error));
      }
    });
    ipcMain.handle(
      PlatformChannels.ScreenshotOpenLauncher,
      async (event, request: { png?: Uint8Array } | undefined) => {
        if (!isAuthorizedRenderer(event)) return { ok: false, error: "unauthorized" };
        try {
          const png = toBytes(request?.png);
          if (resolveImage(png).isEmpty()) return { ok: false, error: "截图数据为空或无法解码" };
          const result = (await options.openLauncherWithScreenshot?.(png)) ?? {
            ok: false,
            error: "当前版本暂不支持回到启动器",
          };
          if (result.ok && captureWin && !captureWin.isDestroyed() && event.sender === captureWin.webContents) {
            captureWin.destroy();
            captureWin = null;
          }
          return result;
        } catch (error) {
          return { ok: false, error: errorMessage(error) };
        }
      },
    );
  };

  registerIpc();
  // 预热屏幕采集管线（首次 desktopCapturer 较慢，启动后先做一次极小尺寸采集）。
  void desktopCapturer
    .getSources({ types: ["screen"], thumbnailSize: { width: 1, height: 1 } })
    .catch(() => undefined);

  return {
    pickRegion,
    restoreLastPin() {
      const last = pinHistory.pop();
      if (!last) return;
      void createPinWindow({ png: last.png, scale: last.scale, opacity: last.opacity });
    },
    pinClipboardText: () => {
      void pinClipboardText();
    },
    openPinManager,
    prewarmFreeze,
    startLauncherCapture(win, delaySeconds) {
      const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
      scrollTargetWebContentsId = win.webContents.id;
      void options
        .getSettings()
        .then((settings) => {
          sendCaptureStart(win, {
            source: "launcher",
            displayId: display.id,
            delaySeconds,
            soundEnabled: settings.promptSoundEnabled !== false,
          });
        })
        .catch(() => {
          sendCaptureStart(win, { source: "launcher", displayId: display.id, delaySeconds });
        });
    },
    dispose() {
      stopScroll();
      ipcMain.removeHandler(PlatformChannels.ScreenshotRendererReady);
      ipcMain.removeHandler(PlatformChannels.ScreenshotCaptureFreeze);
      ipcMain.removeHandler(PlatformChannels.ScreenshotSave);
      ipcMain.removeHandler(PlatformChannels.ScreenshotDownload);
      ipcMain.removeHandler(PlatformChannels.ScreenshotPin);
      ipcMain.removeHandler(PlatformChannels.ScreenshotPinAction);
      ipcMain.removeHandler(PlatformChannels.ScreenshotPinManagerList);
      ipcMain.removeHandler(PlatformChannels.ScreenshotPinManagerAction);
      ipcMain.removeHandler(PlatformChannels.ScreenshotOcr);
      ipcMain.removeHandler(PlatformChannels.ScreenshotCancel);
      ipcMain.removeHandler(PlatformChannels.ScreenshotRegionSelected);
      if (pendingRegionPick) {
        const pick = pendingRegionPick;
        pendingRegionPick = null;
        pick.resolve(null);
      }
      ipcMain.removeHandler(PlatformChannels.ScreenshotScrollStart);
      ipcMain.removeHandler(PlatformChannels.ScreenshotScrollStop);
      ipcMain.removeHandler(PlatformChannels.ScreenshotHistoryList);
      ipcMain.removeHandler(PlatformChannels.ScreenshotHistoryPin);
      ipcMain.removeHandler(PlatformChannels.ScreenshotHistoryDelete);
      ipcMain.removeHandler(PlatformChannels.ScreenshotOnboardingSeen);
      ipcMain.removeHandler(PlatformChannels.ScreenshotOpenLauncher);
      for (const pin of pins.values()) {
        if (!pin.win.isDestroyed()) pin.win.destroy();
      }
      pins.clear();
      if (captureWin && !captureWin.isDestroyed()) captureWin.destroy();
      captureWin = null;
      if (managerWin && !managerWin.isDestroyed()) managerWin.destroy();
      managerWin = null;
      pendingStart = null;
      scrollTargetWebContentsId = null;
    },
  };
}

export { MAX_SCROLL_FRAMES };
