/* eslint-disable max-lines -- 共享契约集中放设置字段、纯函数与 IPC 载荷类型，拆开会让三端引用来源分散。 */
/**
 * Quin Work 桌面启动器 / 独立截图 / 录屏的共享契约与纯函数。
 *
 * 这一层不依赖 Electron、node 或任何宿主能力：主进程、preload、渲染层与单测
 * 共用同一份设置默认值、文件名模板、坐标换算与载荷类型，避免三处各写一套。
 */
import { z } from "zod";
import {
  getDefaultShortcutBindings,
  LAUNCHER_SHORTCUT_COMMAND_ID,
  parseShortcutBinding,
  serializeShortcutBinding,
  type ShortcutPlatform,
} from "./shortcutCommands.js";

// ---------------------------------------------------------------------------
// 行为常量
// ---------------------------------------------------------------------------

/** 启动器热键「单击 / 长按听写」的判定阈值（毫秒）。 */
export const LAUNCHER_PRESS_LONG_MS = 400;
/** 胶囊宽度（像素）。 */
export const LAUNCHER_CAPSULE_WIDTH = 600;
/** 胶囊距离工作区底部的偏移（像素）。 */
export const LAUNCHER_BOTTOM_OFFSET = 120;
/** 小于该尺寸（CSS 像素）的选区视为点击空白。 */
export const LAUNCHER_CAPTURE_MIN_SIZE = 6;
/** 截取冻结帧时启动器窗口在此时间窗内不可见（毫秒）。 */
export const SCREENSHOT_FREEZE_HIDE_MS = 36;

/** Windows / macOS 默认启动器热键：右 Alt。 */
export const LAUNCHER_DEFAULT_SHORTCUT_DESKTOP = "AltRight";
/** Linux 默认启动器热键。 */
export const LAUNCHER_DEFAULT_SHORTCUT_LINUX = "Control+Shift+Space";
/** 独立截图默认全局快捷键。 */
export const SCREENSHOT_DEFAULT_SHORTCUT = "F1";
/** 默认截图文件名模板。 */
export const SCREENSHOT_DEFAULT_FILENAME_TEMPLATE = "QuinShot_YYYY-MM-DD_HH-mm-ss";
/** 远程 OCR 接口密钥在加密凭据服务中的键名（不进 setting.json）。 */
export const OCR_REMOTE_CREDENTIAL_KEY = "launcher-ocr-remote";

/** 默认录屏文件名模板。 */
export const RECORDING_DEFAULT_FILENAME_TEMPLATE = "QuinRecord_YYYY-MM-DD_HH-mm-ss";
export const SCREENSHOT_DELAY_SECONDS_DEFAULT = 3;
export const SCREENSHOT_DELAY_SECONDS_MAX = 60;
export const SCREENSHOT_SCROLL_INTERVAL_MS_DEFAULT = 200;
export const SCREENSHOT_SCROLL_INTERVAL_MS_MAX = 2000;
export const SCREENSHOT_DEFAULT_QUALITY = 95;
export const SCREENSHOT_HISTORY_DEFAULT = {
  maxItems: 100,
  maxDays: 7,
  maxBytes: 1024 * 1024 * 1024,
} as const;
export const RECORDING_DEFAULT_FRAME_RATE = 24;
export const RECORDING_DEFAULT_QUALITY = 80;
export const RECORDING_DEFAULT_COUNTDOWN_SECONDS = 0;
export const RECORDING_AUDIO_DEFAULTS = { system: true, microphone: false } as const;
export const RECORDING_FRAME_RATE_MIN = 5;
export const RECORDING_FRAME_RATE_MAX = 60;

// ---------------------------------------------------------------------------
// 设置枚举与字段
// ---------------------------------------------------------------------------

export const SCREENSHOT_AFTER_COPY_ACTIONS = ["exit", "pin", "save", "silent", "launcher"] as const;
export type ScreenshotAfterCopyAction = (typeof SCREENSHOT_AFTER_COPY_ACTIONS)[number];

export const SCREENSHOT_FORMATS = ["png", "jpeg", "webp"] as const;
export type ScreenshotFormat = (typeof SCREENSHOT_FORMATS)[number];

export const OCR_MODES = ["local", "remote"] as const;
export type OcrMode = (typeof OCR_MODES)[number];

export const RECORDING_FORMATS = ["webm", "mp4", "gif", "apng", "webp"] as const;
export type RecordingFormat = (typeof RECORDING_FORMATS)[number];

export const RECORDING_REGION_MODES = ["region", "display", "window"] as const;
export type RecordingRegionMode = (typeof RECORDING_REGION_MODES)[number];

export const RECORDING_RESOLUTIONS = ["720p", "1080p", "native"] as const;
export type RecordingResolution = (typeof RECORDING_RESOLUTIONS)[number];

export const screenshotAfterCopyActionSchema = z.enum(SCREENSHOT_AFTER_COPY_ACTIONS);
export const screenshotFormatSchema = z.enum(SCREENSHOT_FORMATS);
export const ocrModeSchema = z.enum(OCR_MODES);
export const recordingFormatSchema = z.enum(RECORDING_FORMATS);
export const recordingRegionModeSchema = z.enum(RECORDING_REGION_MODES);
export const recordingResolutionSchema = z.enum(RECORDING_RESOLUTIONS);

export const screenshotPinDefaultsSchema = z
  .object({
    scale: z.number().min(0.1).max(5).optional(),
    opacity: z.number().min(0.1).max(1).optional(),
    clickThrough: z.boolean().optional(),
    closeOnDoubleClick: z.boolean().optional(),
  })
  .strict();

export const screenshotHistoryRetentionSchema = z
  .object({
    maxItems: z.number().int().min(1).max(10000).optional(),
    maxDays: z.number().int().min(1).max(3650).optional(),
    maxBytes: z.number().int().min(1024).max(1024 ** 4).optional(),
  })
  .strict();

export const recordingAudioSettingsSchema = z
  .object({
    system: z.boolean().optional(),
    microphone: z.boolean().optional(),
  })
  .strict();

/** `AppSettings` 中与启动器 / 截图 / OCR / 录屏相关的字段。 */
export interface LauncherSettingsFields {
  launcherEnabled?: boolean;
  launcherShortcut?: string;
  launcherOnboardingSeen?: boolean;
  /** 启动器内是否允许拖拽/点击截图（默认开启）。 */
  launcherDragCaptureEnabled?: boolean;
  /** 启动器/截图/录屏的原创提示音总开关（默认开）。 */
  promptSoundEnabled?: boolean;
  screenshotEnabled?: boolean;
  /** 空串 = 不注册全局截图键。 */
  screenshotShortcut?: string;
  screenshotDelaySeconds?: number;
  screenshotSaveDir?: string;
  screenshotFileNameTemplate?: string;
  screenshotFormat?: ScreenshotFormat;
  screenshotQuality?: number;
  screenshotAutoCopy?: boolean;
  screenshotAfterCopyAction?: ScreenshotAfterCopyAction;
  screenshotPinDefaults?: {
    scale?: number;
    opacity?: number;
    clickThrough?: boolean;
    closeOnDoubleClick?: boolean;
  };
  screenshotScrollIntervalMs?: number;
  screenshotScrollIncludeToolbar?: boolean;
  screenshotHistoryRetention?: { maxItems?: number; maxDays?: number; maxBytes?: number };
  screenshotOnboardingSeen?: boolean;
  ocrMode?: OcrMode;
  ocrRemoteProviderId?: string;
  ocrRemoteModel?: string;
  /** 远程 OCR 的 OpenAI 兼容接口地址（如豆包/DeepSeek 的 chat/completions 根地址）；密钥存凭据服务。 */
  ocrRemoteBaseUrl?: string;
  ocrLanguage?: string;
  ocrCopyResult?: boolean;
  recordingEnabled?: boolean;
  /** 空串 = 不注册全局录屏键。 */
  recordingShortcut?: string;
  recordingRegionMode?: RecordingRegionMode;
  recordingAudio?: { system?: boolean; microphone?: boolean };
  recordingFrameRate?: number;
  recordingResolution?: RecordingResolution;
  recordingFormat?: RecordingFormat;
  recordingQuality?: number;
  recordingCountdownSeconds?: number;
  recordingSaveDir?: string;
  recordingFileNameTemplate?: string;
  recordingShowCursor?: boolean;
}

// ---------------------------------------------------------------------------
// 设置解析（任意脏值 → 合法值）
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(Math.max(Math.round(value), min), max);
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function normalizeString(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() : undefined;
}

/**
 * 启动器快捷键缺省解析：Windows/macOS 默认右 Alt，Linux 默认 Ctrl+Shift+Space。
 * 空串视为用户显式禁用启动器热键；未设置时用平台默认。
 */
export function resolveLauncherShortcut(
  value: unknown,
  platform: string = process.platform,
): string {
  if (typeof value === "string") return value.trim();
  return platform === "linux"
    ? LAUNCHER_DEFAULT_SHORTCUT_LINUX
    : LAUNCHER_DEFAULT_SHORTCUT_DESKTOP;
}

/** 设置里与「唤起 / 按住听写」快捷键相关的字段视图（AppSettings 子集）。 */
export interface LauncherShortcutSettingsView {
  shortcutBindings?: Readonly<Record<string, readonly string[]>>;
  launcherShortcut?: string;
}

/** 旧 launcherShortcut 的修饰键 token → 内核修饰键名（按平台）。非 mac 的 Super 不可表达 → 无映射。 */
const LEGACY_LAUNCHER_MODIFIER_TOKENS: Readonly<
  Record<"darwin" | "other", Readonly<Record<string, string>>>
> = {
  darwin: { Control: "Ctrl", Super: "CmdOrCtrl", Alt: "Alt", Shift: "Shift" },
  other: { Control: "CmdOrCtrl", Alt: "Alt", Shift: "Shift" },
};

/**
 * 旧 `launcherShortcut`（Electron 加速键风格：Control/Alt/Shift/Super/Space/大写字母）→
 * 快捷键内核规范串。无法表达（非 mac 的 Super、内核白名单外的命名键等）返回 null，
 * 调用方回退平台默认。
 */
export function migrateLegacyLauncherAccelerator(
  value: string,
  platform: ShortcutPlatform,
): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const tokens = trimmed.split("+");
  const rawKey = tokens.pop();
  if (rawKey === undefined || rawKey.length === 0) {
    return null;
  }
  const modifierMap =
    platform === "darwin"
      ? LEGACY_LAUNCHER_MODIFIER_TOKENS.darwin
      : LEGACY_LAUNCHER_MODIFIER_TOKENS.other;
  const modifiers: string[] = [];
  for (const token of tokens) {
    const mapped = modifierMap[token];
    if (mapped === undefined) {
      return null;
    }
    if (!modifiers.includes(mapped)) {
      modifiers.push(mapped);
    }
  }
  let key = rawKey;
  if (key === "Plus") {
    key = "=";
  } else if (key.length === 1) {
    key = key.toLowerCase();
  }
  const parsed = parseShortcutBinding([...modifiers, key].join("+"));
  return parsed === null ? null : serializeShortcutBinding(parsed);
}

/**
 * 「唤起 / 按住听写」生效绑定解析（主进程与渲染层共用的唯一优先级）：
 * shortcutBindings.openLauncher 覆盖 > 旧 settings.launcherShortcut 兼容 > 平台默认。
 * 覆盖语义与内核一致：显式空数组 = 未设置/禁用；全部非法回退平台默认；
 * 旧字段空串 = 用户显式禁用（[]）；旧值无法迁移回退平台默认。
 */
export function resolveLauncherShortcutBindings(
  settings: LauncherShortcutSettingsView | undefined,
  platform: ShortcutPlatform,
): readonly string[] {
  const defaultBindings = getDefaultShortcutBindings(LAUNCHER_SHORTCUT_COMMAND_ID, platform);
  const override = settings?.shortcutBindings?.[LAUNCHER_SHORTCUT_COMMAND_ID];
  if (override !== undefined) {
    if (override.length === 0) {
      return [];
    }
    const valid = override.filter((binding) => parseShortcutBinding(binding) !== null);
    return valid.length > 0 ? valid : defaultBindings;
  }
  if (typeof settings?.launcherShortcut === "string") {
    const legacy = settings.launcherShortcut.trim();
    if (legacy.length === 0) {
      return [];
    }
    const migrated = migrateLegacyLauncherAccelerator(legacy, platform);
    return migrated === null ? defaultBindings : [migrated];
  }
  return defaultBindings;
}

/**
 * 供快捷键内核使用的 overrides 视图：旧 `launcherShortcut` 存在且
 * `shortcutBindings.openLauncher` 未定义时，把迁移后的绑定折算成 openLauncher 覆盖，
 * 让设置页 / 冲突检测 / 生效表看到同一份真实绑定（不写盘、不改旧字段）。
 */
export function resolveShortcutBindingsOverrides(
  settings: LauncherShortcutSettingsView | undefined,
  platform: ShortcutPlatform,
): Record<string, string[]> | undefined {
  const base = settings?.shortcutBindings;
  const legacy = settings?.launcherShortcut;
  if (base === undefined && typeof legacy !== "string") {
    return undefined;
  }
  const merged: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(base ?? {})) {
    merged[key] = [...value];
  }
  if (merged[LAUNCHER_SHORTCUT_COMMAND_ID] === undefined && typeof legacy === "string") {
    const trimmed = legacy.trim();
    if (trimmed.length === 0) {
      merged[LAUNCHER_SHORTCUT_COMMAND_ID] = [];
    } else {
      const migrated = migrateLegacyLauncherAccelerator(trimmed, platform);
      if (migrated !== null) {
        merged[LAUNCHER_SHORTCUT_COMMAND_ID] = [migrated];
      }
    }
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}

export interface ResolvedLauncherSettings {
  enabled: boolean;
  shortcut: string;
  onboardingSeen: boolean;
  soundEnabled: boolean;
  dragCaptureEnabled: boolean;
}

export function resolveLauncherSettings(
  settings: LauncherSettingsFields | undefined,
  platform: string = process.platform,
): ResolvedLauncherSettings {
  return {
    enabled: settings?.launcherEnabled !== false,
    shortcut: resolveLauncherShortcut(settings?.launcherShortcut, platform),
    onboardingSeen: settings?.launcherOnboardingSeen === true,
    soundEnabled: settings?.promptSoundEnabled !== false,
    dragCaptureEnabled: settings?.launcherDragCaptureEnabled !== false,
  };
}

export interface ResolvedScreenshotSettings {
  enabled: boolean;
  shortcut: string;
  delaySeconds: number;
  saveDir?: string;
  fileNameTemplate: string;
  format: ScreenshotFormat;
  quality: number;
  autoCopy: boolean;
  afterCopyAction: ScreenshotAfterCopyAction;
  scrollIntervalMs: number;
  scrollIncludeToolbar: boolean;
  historyRetention: { maxItems: number; maxDays: number; maxBytes: number };
  onboardingSeen: boolean;
  pinDefaults: {
    scale: number;
    opacity: number;
    clickThrough: boolean;
    closeOnDoubleClick: boolean;
  };
}

export function resolveScreenshotSettings(
  settings: LauncherSettingsFields | undefined,
): ResolvedScreenshotSettings {
  const retention = isRecord(settings?.screenshotHistoryRetention)
    ? settings?.screenshotHistoryRetention
    : undefined;
  const pin = isRecord(settings?.screenshotPinDefaults)
    ? settings?.screenshotPinDefaults
    : undefined;
  const template = normalizeString(settings?.screenshotFileNameTemplate);
  return {
    enabled: settings?.screenshotEnabled !== false,
    shortcut:
      typeof settings?.screenshotShortcut === "string"
        ? settings.screenshotShortcut.trim()
        : SCREENSHOT_DEFAULT_SHORTCUT,
    delaySeconds: clampNumber(
      settings?.screenshotDelaySeconds,
      SCREENSHOT_DELAY_SECONDS_DEFAULT,
      0,
      SCREENSHOT_DELAY_SECONDS_MAX,
    ),
    saveDir: normalizeString(settings?.screenshotSaveDir) || undefined,
    fileNameTemplate: template || SCREENSHOT_DEFAULT_FILENAME_TEMPLATE,
    format: pickEnum(settings?.screenshotFormat, SCREENSHOT_FORMATS, "png"),
    quality: clampNumber(settings?.screenshotQuality, SCREENSHOT_DEFAULT_QUALITY, 1, 100),
    autoCopy: settings?.screenshotAutoCopy !== false,
    afterCopyAction: pickEnum(
      settings?.screenshotAfterCopyAction,
      SCREENSHOT_AFTER_COPY_ACTIONS,
      "exit",
    ),
    scrollIntervalMs: clampNumber(
      settings?.screenshotScrollIntervalMs,
      SCREENSHOT_SCROLL_INTERVAL_MS_DEFAULT,
      20,
      SCREENSHOT_SCROLL_INTERVAL_MS_MAX,
    ),
    scrollIncludeToolbar: settings?.screenshotScrollIncludeToolbar === true,
    historyRetention: {
      maxItems: clampNumber(retention?.maxItems, SCREENSHOT_HISTORY_DEFAULT.maxItems, 1, 10000),
      maxDays: clampNumber(retention?.maxDays, SCREENSHOT_HISTORY_DEFAULT.maxDays, 1, 3650),
      maxBytes: clampNumber(
        retention?.maxBytes,
        SCREENSHOT_HISTORY_DEFAULT.maxBytes,
        1024,
        1024 ** 4,
      ),
    },
    onboardingSeen: settings?.screenshotOnboardingSeen === true,
    pinDefaults: {
      scale: clampNumber(pin?.scale, 1, 0.1, 5),
      opacity: clampNumber(pin?.opacity, 1, 0.1, 1),
      clickThrough: pin?.clickThrough === true,
      closeOnDoubleClick: pin?.closeOnDoubleClick !== false,
    },
  };
}

export interface ResolvedOcrSettings {
  mode: OcrMode;
  remoteProviderId?: string;
  remoteModel?: string;
  remoteBaseUrl?: string;
  language?: string;
  copyResult: boolean;
}

export function resolveOcrSettings(
  settings: LauncherSettingsFields | undefined,
): ResolvedOcrSettings {
  return {
    mode: pickEnum(settings?.ocrMode, OCR_MODES, "local"),
    remoteProviderId: normalizeString(settings?.ocrRemoteProviderId) || undefined,
    remoteModel: normalizeString(settings?.ocrRemoteModel) || undefined,
    remoteBaseUrl: normalizeString(settings?.ocrRemoteBaseUrl) || undefined,
    language: normalizeString(settings?.ocrLanguage) || undefined,
    copyResult: settings?.ocrCopyResult === true,
  };
}

export interface ResolvedRecordingSettings {
  enabled: boolean;
  shortcut: string;
  regionMode: RecordingRegionMode;
  audio: { system: boolean; microphone: boolean };
  frameRate: number;
  resolution: RecordingResolution;
  format: RecordingFormat;
  quality: number;
  countdownSeconds: number;
  saveDir?: string;
  fileNameTemplate: string;
  showCursor: boolean;
}

export function resolveRecordingSettings(
  settings: LauncherSettingsFields | undefined,
): ResolvedRecordingSettings {
  const audio = isRecord(settings?.recordingAudio) ? settings?.recordingAudio : undefined;
  const template = normalizeString(settings?.recordingFileNameTemplate);
  return {
    enabled: settings?.recordingEnabled !== false,
    shortcut: typeof settings?.recordingShortcut === "string" ? settings.recordingShortcut.trim() : "",
    regionMode: pickEnum(settings?.recordingRegionMode, RECORDING_REGION_MODES, "display"),
    audio: {
      system: audio?.system !== false,
      microphone: audio?.microphone === true,
    },
    frameRate: clampNumber(
      settings?.recordingFrameRate,
      RECORDING_DEFAULT_FRAME_RATE,
      RECORDING_FRAME_RATE_MIN,
      RECORDING_FRAME_RATE_MAX,
    ),
    resolution: pickEnum(settings?.recordingResolution, RECORDING_RESOLUTIONS, "1080p"),
    format: pickEnum(settings?.recordingFormat, RECORDING_FORMATS, "webm"),
    quality: clampNumber(settings?.recordingQuality, RECORDING_DEFAULT_QUALITY, 1, 100),
    countdownSeconds: clampNumber(
      settings?.recordingCountdownSeconds,
      RECORDING_DEFAULT_COUNTDOWN_SECONDS,
      0,
      60,
    ),
    saveDir: normalizeString(settings?.recordingSaveDir) || undefined,
    fileNameTemplate: template || RECORDING_DEFAULT_FILENAME_TEMPLATE,
    showCursor: settings?.recordingShowCursor !== false,
  };
}

/** 当前平台支持的录屏导出格式：WebM 基线 + MP4（Chromium 内置）与 GIF/APNG/WebP（自研/浏览器编码封装，选型已通过）。 */
export function supportedRecordingFormats(platform: string = process.platform): RecordingFormat[] {
  void platform;
  return ["webm", "mp4", "gif", "apng", "webp"];
}

// ---------------------------------------------------------------------------
// 纯函数：文件名模板、窗口布局、坐标换算、截图选区
// ---------------------------------------------------------------------------

function pad(value: number, width = 2): string {
  return String(Math.max(0, Math.floor(value))).padStart(width, "0");
}

/**
 * 文件名模板替换：支持 `YYYY`、`MM`、`DD`、`HH`、`mm`、`ss`、`SSS`。
 * 不涉及本地时区的日期计算（直接读 Date 的本地字段）。
 */
export function formatFileNameTemplate(template: string, date: Date = new Date()): string {
  const tokens: Record<string, string> = {
    YYYY: String(date.getFullYear()).padStart(4, "0"),
    MM: pad(date.getMonth() + 1),
    DD: pad(date.getDate()),
    HH: pad(date.getHours()),
    mm: pad(date.getMinutes()),
    ss: pad(date.getSeconds()),
    SSS: pad(date.getMilliseconds(), 3),
  };
  return template.replace(/YYYY|MM|DD|HH|mm|ss|SSS/g, (token) => tokens[token] ?? token);
}

/** 把文件名中的路径分隔符与非法字符替换掉（仅文件名，不含目录）。 */
export function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "_").replace(/^\.+/, "_").slice(0, 200) || "QuinShot";
}

export function buildScreenshotFileName(
  template: string,
  format: ScreenshotFormat,
  date: Date = new Date(),
): string {
  const base = sanitizeFileName(formatFileNameTemplate(template, date));
  const extension = format === "jpeg" ? "jpg" : format;
  return base.toLowerCase().endsWith(`.${extension}`) ? base : `${base}.${extension}`;
}

export function buildRecordingFileName(
  template: string,
  format: RecordingFormat,
  date: Date = new Date(),
): string {
  const base = sanitizeFileName(formatFileNameTemplate(template, date));
  return base.toLowerCase().endsWith(`.${format}`) ? base : `${base}.${format}`;
}

export interface DisplayRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 胶囊定位公式（CSS 像素，相对窗口左上/底部）：
 * left = rect.x + (rect.width - 600) / 2；bottom = innerHeight - (rect.y + rect.height) + 120。
 */
export function resolveLauncherCapsuleStyle(
  display: { bounds: DisplayRect; workArea: DisplayRect },
  viewport: { width: number; height: number },
): { left: number; bottom: number; width: number } {
  const rect = display.workArea;
  const left = Math.round(rect.x - display.bounds.x + (rect.width - LAUNCHER_CAPSULE_WIDTH) / 2);
  const bottom = viewport.height - (rect.y - display.bounds.y + rect.height) + LAUNCHER_BOTTOM_OFFSET;
  return { left, bottom: Math.round(bottom), width: LAUNCHER_CAPSULE_WIDTH };
}

/** 启动器窗口需要覆盖的矩形（主进程侧用显示器 bounds）。 */
export function resolveLauncherWindowBounds(displayBounds: DisplayRect): DisplayRect {
  return {
    x: Math.round(displayBounds.x),
    y: Math.round(displayBounds.y),
    width: Math.round(displayBounds.width),
    height: Math.round(displayBounds.height),
  };
}

/** 冻结图像素宽 / 窗口 CSS 宽 → 设备像素倍率（异常输入回退 1）。 */
export function resolveFrameScale(frozenWidth: number, cssWidth: number): number {
  if (!Number.isFinite(frozenWidth) || !Number.isFinite(cssWidth) || cssWidth <= 0) return 1;
  return frozenWidth / cssWidth;
}

/** 选区（CSS 像素）→ 冻结帧设备像素矩形（裁剪与导出用）。 */
export function scaleRectToDevicePixels(
  rect: DisplayRect,
  scale: number,
  imageBounds?: { width: number; height: number },
): DisplayRect {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  let x = Math.round(rect.x * safeScale);
  let y = Math.round(rect.y * safeScale);
  let width = Math.round(rect.width * safeScale);
  let height = Math.round(rect.height * safeScale);
  if (imageBounds) {
    x = Math.min(Math.max(0, x), imageBounds.width);
    y = Math.min(Math.max(0, y), imageBounds.height);
    width = Math.min(width, imageBounds.width - x);
    height = Math.min(height, imageBounds.height - y);
  }
  return { x, y, width: Math.max(0, width), height: Math.max(0, height) };
}

/** 两个点生成矩形（拖拽方向任意）。 */
export function selectionFromPoints(
  start: { x: number; y: number },
  end: { x: number; y: number },
): DisplayRect {
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  return {
    x,
    y,
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  };
}

/** 拖拽选区是否小于阈值（视为点击空白）。 */
export function isSelectionTooSmall(
  rect: DisplayRect,
  minSize: number = LAUNCHER_CAPTURE_MIN_SIZE,
): boolean {
  return rect.width < minSize || rect.height < minSize;
}

/** 贴图滚轮缩放：以鼠标位置为中心、步进 10%，限制 10%–500%。 */
export const PIN_SCALE_MIN = 0.1;
export const PIN_SCALE_MAX = 5;
export const PIN_SCALE_STEP = 0.1;

export function clampPinScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return Math.min(Math.max(Math.round(scale * 100) / 100, PIN_SCALE_MIN), PIN_SCALE_MAX);
}

export function stepPinScale(current: number, deltaY: number): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) return clampPinScale(current);
  const direction = deltaY < 0 ? 1 : -1;
  return clampPinScale(current + direction * PIN_SCALE_STEP);
}

// ---------------------------------------------------------------------------
// 远程 OCR 请求/响应纯函数（OpenAI 兼容视觉多模态模型）
// ---------------------------------------------------------------------------

export interface RemoteOcrRequestInput {
  model: string;
  imageBase64: string;
  prompt?: string;
  language?: string;
}

/** 构造 OpenAI 兼容 chat/completions 的视觉输入请求体（不包含鉴权头）。 */
export function buildRemoteOcrChatBody(input: RemoteOcrRequestInput): Record<string, unknown> {
  const instruction =
    input.prompt?.trim() ||
    (input.language
      ? `请识别图片中的所有文字，按自然阅读顺序输出纯文本，不要添加解释。语言提示：${input.language}`
      : "请识别图片中的所有文字，按自然阅读顺序输出纯文本，不要添加解释。");
  return {
    model: input.model,
    temperature: 0,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: instruction },
          {
            type: "image_url",
            image_url: { url: `data:image/png;base64,${input.imageBase64}` },
          },
        ],
      },
    ],
  };
}

/** 从 OpenAI 兼容响应中提取文本（content 为字符串或分段数组）。 */
export function extractRemoteOcrText(responseJson: unknown): string {
  if (!isRecord(responseJson)) return "";
  const choices = responseJson.choices;
  if (!Array.isArray(choices) || choices.length === 0) return "";
  const choice = choices[0];
  if (!isRecord(choice)) return "";
  const message = choice.message ?? choice.delta;
  if (!isRecord(message)) return "";
  const content = message.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (isRecord(part) && typeof part.text === "string") return part.text;
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

// ---------------------------------------------------------------------------
// IPC 载荷类型
// ---------------------------------------------------------------------------

export interface LauncherCapsuleRectPayload {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LauncherSummonPayload {
  /** 当前显示器 workArea 相对于窗口 bounds 的位置（CSS 像素）。 */
  rect: LauncherCapsuleRectPayload;
  windowSize: { width: number; height: number };
  summonGeneration: number;
  onboardingCard?: boolean;
}

export interface LauncherRelocatePayload {
  rect: LauncherCapsuleRectPayload;
  windowSize: { width: number; height: number };
}

export interface LauncherWillHidePayload {
  generation: number;
}

export type LauncherSubmitAttachment =
  | { kind: "file"; path: string; name?: string; mimeType?: string }
  | { kind: "image"; dataUrl: string; name: string; mimeType?: string };

export interface LauncherSubmitTaskPayload {
  requestId: string;
  prompt: string;
  attachments?: LauncherSubmitAttachment[];
  workspacePath: string;
  workspaceIdentity?: string;
  model?: string;
  mode?: string;
  thoughtLevel?: string;
}

export interface LauncherSubmitTaskResult {
  requestId: string;
  ok: boolean;
  taskId?: string;
  sessionId?: string;
  workspacePath?: string;
  workspaceIdentity?: string;
  error?: string;
  errorCode?: string;
}

export interface LauncherTranscribeVoicePayload {
  requestId: string;
  audioBase64: string;
  byteLength: number;
  extension: string;
  language?: string;
  prompt?: string;
  providerId?: string;
  /** 本地语音引擎用：16 kHz 单声道 Float32 PCM 的 base64（小端）；主进程本地引擎直接消费。 */
  samplesBase64?: string;
  sampleRate?: number;
  /** 诊断：本次录音实际使用的麦克风（设备 id / 名称），仅用于主进程日志排查静音录音。 */
  micDeviceId?: string;
  micLabel?: string;
}

export interface LauncherTranscribeVoiceResult {
  requestId: string;
  ok: boolean;
  text?: string;
  providerId?: string;
  modelId?: string;
  error?: string;
}

/** main → host：查询语音识别（勾选了「语音识别（ASR）」能力的 provider）是否已配置可用。 */
export interface LauncherTranscriptionReadyPayload {
  requestId: string;
}

export interface LauncherTranscriptionReadyResult {
  requestId: string;
  ready: boolean;
  providerId?: string;
  error?: string;
}

export interface ScreenshotOcrRemoteRequest {
  requestId: string;
  pngBase64: string;
  language?: string;
  prompt?: string;
  providerId?: string;
  model?: string;
}

export interface ScreenshotOcrResult {
  ok: boolean;
  text?: string;
  mode: OcrMode;
  providerId?: string;
  modelId?: string;
  error?: string;
}

export interface ScreenshotOcrRemoteResult extends ScreenshotOcrResult {
  requestId: string;
}

/** 本地 OCR 请求（渲染层 → 主进程）。 */
export interface ScreenshotOCRRequest {
  png: Uint8Array;
  language?: string;
}

/** Main → 启动器/截图渲染层的 Toast。 */
export interface LauncherToastPayload {
  message: string;
  tone?: "info" | "success" | "error";
}

/** Main → 启动器渲染层：长按热键听写状态。 */
export interface LauncherDictationPayload {
  active: boolean;
}

/** Main → 主窗工作区：启动器热键在主窗聚焦时转发（down/up）。 */
export interface LauncherHotkeyForwardPayload {
  type: "down" | "up";
}

/** Main → 启动器渲染层：外部（独立截图「回到启动器」）附加的附件。 */
export interface LauncherAttachPayload {
  attachment: LauncherSubmitAttachment;
}

/** 启动器斜杠命令候选（来自工作区 Agent 推送的 slash commands）。 */
export interface LauncherSlashCommandOption {
  name: string;
  description: string;
  inputHint?: string;
}

export interface LauncherListSlashCommandsPayload {
  requestId: string;
  workspacePath: string;
  workspaceIdentity?: string;
}

export interface LauncherListSlashCommandsResult {
  requestId: string;
  ok: boolean;
  commands?: LauncherSlashCommandOption[];
  error?: string;
}

/** 启动器项目选择候选项（来自设置的已打开工作区快照）。 */
export interface LauncherProjectOption {
  path: string;
  name: string;
  workspaceIdentity?: string;
}

/** 启动器热键注册失败的细分原因：accessibility = macOS 缺少辅助功能授权。 */
export type LauncherHotkeyUnavailableReason =
  | "accessibility"
  | "conflict"
  | "invalid"
  | "unavailable";

/**
 * 热键按压能力：
 * - hold = 原生键盘钩子提供 down/up 两相（支持「按住听写」）；
 * - tap-only = Electron globalShortcut 降级路径，只有单击触发（按住听写不可用）。
 */
export type LauncherHotkeyPressMode = "hold" | "tap-only";

/** 启动器热键在系统层面的真实状态（给设置页/启动器展示引导与重试入口，不能把失败吞成成功）。 */
export type LauncherHotkeyStatus =
  | { state: "registered"; accelerator: string; mode?: LauncherHotkeyPressMode }
  | { state: "disabled" }
  | { state: "unavailable"; accelerator: string; reason: LauncherHotkeyUnavailableReason };

/** 启动器窗口初始化状态（快捷键、平台、能力、可选项目）。 */
export interface LauncherRuntimeState {
  shortcut: string;
  platform: string;
  /** 启动器热键的真实注册状态；缺省表示旧宿主未上报。 */
  hotkeyStatus?: LauncherHotkeyStatus;
  launcherEnabled: boolean;
  screenshotEnabled: boolean;
  screenshotShortcut: string;
  recordingEnabled: boolean;
  recordingShortcut: string;
  ocrMode: OcrMode;
  onboardingSeen: boolean;
  /** 启动器内是否允许截图（拖动/点击截图入口）；默认开启。 */
  dragCaptureEnabled?: boolean;
  /** 最近打开过的本地项目（默认第一个为当前项目）。 */
  projects?: LauncherProjectOption[];
  defaultWorkspacePath?: string;
  /** 「不在项目中工作」使用的默认会话工作区路径。 */
  conversationWorkspacePath?: string;
  /** 提示音开关。 */
  soundEnabled?: boolean;
}

/** Main → 截图渲染层：开始一次截图/编辑。 */
export interface ScreenshotCaptureStartPayload {
  source: "launcher" | "standalone" | "region";
  displayId?: number;
  delaySeconds?: number;
  /** 独立截图「复制后动作」预设（仅 source="standalone" 使用）。 */
  afterCopyAction?: ScreenshotAfterCopyAction;
  /** 提示音开关快照（来自设置）。 */
  soundEnabled?: boolean;
  /** 独立截图首次引导（screenshotOnboardingSeen=false 时展示一次）。 */
  onboardingCard?: boolean;
  /** 焦点窗口建议选区（主进程在弹出截图窗口前用原生 helper 查询前景窗口得到，显示器 CSS 像素）。 */
  suggestedSelection?: ScreenshotRect;
}

/** Main → 截图渲染层 / 独立截图窗口的滚动截图状态。 */
export interface ScreenshotScrollStatePayload {
  active: boolean;
  frames: number;
  stoppedBy?: "user" | "max-frames" | "error" | "no-motion";
  error?: string;
  width?: number;
  height?: number;
}

/** Main → 截图渲染层：滚动截图的一帧（选区设备像素裁剪后的 PNG + 本次新增行数）。 */
export interface ScreenshotScrollFramePayload {
  png: Uint8Array;
  width: number;
  height: number;
  /** 新增内容行数；首帧等于整帧高度。 */
  advance: number;
  index: number;
}

/** 截图历史条目（本地应用数据目录，不写项目目录）。 */
export interface ScreenshotHistoryEntry {
  id: string;
  fileName: string;
  filePath: string;
  createdAt: number;
  width: number;
  height: number;
  /** 主进程生成的缩略图 data URL（列表展示用；原图不存在时为空）。 */
  thumbnailDataUrl?: string;
}

const launcherAttachmentSchema = z.union([
  z
    .object({
      kind: z.literal("file"),
      path: z.string().min(1),
      name: z.string().optional(),
      mimeType: z.string().optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("image"),
      dataUrl: z.string().min(1),
      name: z.string().min(1),
      mimeType: z.string().optional(),
    })
    .strict(),
]);

export const hostLauncherListSlashCommandsMessageSchema = z
  .object({
    type: z.literal("launcher-list-slash-commands"),
    requestId: z.string().min(1),
    workspacePath: z.string().min(1),
    workspaceIdentity: z.string().optional(),
  })
  .strict();

export const hostLauncherListSlashCommandsResultSchema = z
  .object({
    type: z.literal("launcher-list-slash-commands-result"),
    requestId: z.string().min(1),
    ok: z.boolean(),
    commands: z
      .array(
        z
          .object({
            name: z.string(),
            description: z.string(),
            inputHint: z.string().optional(),
          })
          .strict(),
      )
      .optional(),
    error: z.string().optional(),
  })
  .strict();

export const hostLauncherSubmitTaskMessageSchema = z
  .object({
    type: z.literal("launcher-submit-task"),
    requestId: z.string().min(1),
    prompt: z.string().min(1),
    attachments: z.array(launcherAttachmentSchema).max(32).optional(),
    workspacePath: z.string().min(1),
    workspaceIdentity: z.string().optional(),
    model: z.string().optional(),
    mode: z.string().optional(),
    thoughtLevel: z.string().optional(),
  })
  .strict();

export const hostLauncherTranscribeVoiceMessageSchema = z
  .object({
    type: z.literal("launcher-transcribe-voice"),
    requestId: z.string().min(1),
    audioBase64: z.string().min(1),
    byteLength: z.number().int().positive().max(16 * 1024 * 1024),
    extension: z.string().min(1).max(16),
    language: z.string().optional(),
    prompt: z.string().optional(),
    providerId: z.string().optional(),
    samplesBase64: z.string().min(1).optional(),
    sampleRate: z.number().int().positive().max(192000).optional(),
  })
  .strict();

export const hostScreenshotOcrRemoteMessageSchema = z
  .object({
    type: z.literal("screenshot-ocr-remote"),
    requestId: z.string().min(1),
    pngBase64: z.string().min(1),
    language: z.string().optional(),
    prompt: z.string().optional(),
    providerId: z.string().optional(),
    model: z.string().optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// Host 回执 zod schema（hostResponseMessageSchema 校验用）
// ---------------------------------------------------------------------------

export const hostLauncherSubmitTaskResultSchema = z
  .object({
    type: z.literal("launcher-submit-task-result"),
    requestId: z.string().min(1),
    ok: z.boolean(),
    taskId: z.string().optional(),
    sessionId: z.string().optional(),
    workspacePath: z.string().optional(),
    workspaceIdentity: z.string().optional(),
    error: z.string().optional(),
    errorCode: z.string().optional(),
  })
  .strict();

export const hostLauncherTranscribeVoiceResultSchema = z
  .object({
    type: z.literal("launcher-transcribe-voice-result"),
    requestId: z.string().min(1),
    ok: z.boolean(),
    text: z.string().optional(),
    providerId: z.string().optional(),
    modelId: z.string().optional(),
    error: z.string().optional(),
  })
  .strict();

export const hostLauncherTranscriptionReadyMessageSchema = z
  .object({
    type: z.literal("launcher-transcription-ready"),
    requestId: z.string().min(1),
  })
  .strict();

export const hostLauncherTranscriptionReadyResultSchema = z
  .object({
    type: z.literal("launcher-transcription-ready-result"),
    requestId: z.string().min(1),
    ready: z.boolean(),
    providerId: z.string().optional(),
    error: z.string().optional(),
  })
  .strict();

export const hostScreenshotOcrRemoteResultSchema = z
  .object({
    type: z.literal("screenshot-ocr-remote-result"),
    requestId: z.string().min(1),
    ok: z.boolean(),
    text: z.string().optional(),
    mode: z.enum(OCR_MODES),
    providerId: z.string().optional(),
    modelId: z.string().optional(),
    error: z.string().optional(),
  })
  .strict();

/** 冻结帧结果：PNG 编码字节 + 设备像素尺寸。 */
export interface ScreenshotFreezeResult {
  width: number;
  height: number;
  png: Uint8Array;
  scaleFactor?: number;
  /** 冻结失败时的可读原因。 */
  error?: string;
}

export interface ScreenshotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScreenshotSaveRequest {
  png: Uint8Array;
  toClipboard?: boolean;
  /** 只写剪贴板、不落盘（启动器/独立截图「复制」动作）。 */
  copyOnly?: boolean;
  toComposer?: boolean;
  toLauncher?: boolean;
  saveAs?: boolean;
  fileNameHint?: string;
}

export interface ScreenshotSaveResult {
  ok: boolean;
  path?: string;
  error?: string;
}

export interface ScreenshotPinRequest {
  png: Uint8Array;
  /** 贴图窗口的屏幕坐标（不传则由主进程按当前光标定位）。 */
  rect?: ScreenshotRect;
  /** 可选初始缩放（0.1–5）。 */
  scale?: number;
  opacity?: number;
}

export interface ScreenshotPinResult {
  ok: boolean;
  pinId?: string;
  error?: string;
}

/** 贴图管理窗口的一项（当前打开的贴图）。 */
export interface ScreenshotPinManagerItem {
  id: string;
  width: number;
  height: number;
  scale: number;
  opacity: number;
  thumbnailDataUrl?: string;
}

export interface ScreenshotPinManagerActionRequest {
  action: "copy" | "save" | "close" | "reorder";
  ids?: string[];
  order?: string[];
}

export interface ScreenshotPinManagerActionResult {
  ok: boolean;
  savedPaths?: string[];
  error?: string;
}

/** 贴图窗口 → Main 的动作（滚轮缩放、不透明度、点击穿透、右键菜单等）。 */
export type ScreenshotPinActionRequest =
  | { action: "wheel"; deltaY: number }
  | { action: "setOpacity"; opacity: number }
  | { action: "setClickThrough"; enabled: boolean }
  | { action: "toggleClickThrough" }
  | { action: "resetScale" }
  | { action: "contextMenu" }
  | { action: "copy" }
  | { action: "save" }
  | { action: "close" }
  | { action: "dragStart"; screenX: number; screenY: number }
  | { action: "dragMove"; screenX: number; screenY: number }
  | { action: "dragEnd" };

export interface ScreenshotPinActionResult {
  ok: boolean;
  scale?: number;
  opacity?: number;
  clickThrough?: boolean;
  error?: string;
}

/** Main → 贴图窗口的命令（更新不透明度等视觉状态）。 */
export interface ScreenshotPinCommand {
  type: "opacity";
  opacity: number;
}

export interface ScreenshotScrollCaptureStartRequest {
  selection: ScreenshotRect;
  /** 选区所在显示器 id（launcher 窗口为多屏场景提供；缺省按截图窗口匹配）。 */
  displayId?: number;
  intervalMs?: number;
  maxFrames?: number;
  includeToolbar?: boolean;
}

export interface ScreenshotScrollCaptureState {
  active: boolean;
  frames: number;
  stoppedBy?: "user" | "max-frames" | "error";
  error?: string;
}

/** 录屏命令（渲染层/主进程 → 主进程服务）。 */
export type RecordingCommand =
  | {
      action: "start";
      mode: RecordingRegionMode;
      region?: ScreenshotRect;
      displayId?: number;
      /** 窗口录制：desktopCapturer window source id（由主进程窗口选择器给出）。 */
      windowSourceId?: string;
    }
  | { action: "pause" }
  | { action: "resume" }
  | { action: "stop" }
  | { action: "cancel" };

/** 录屏区域选择结果：选区（显示器 CSS 像素）+ 显示器 id 与尺寸（用于视频帧裁剪换算）。 */
export interface ScreenshotRegionPickResult {
  selection: ScreenshotRect;
  displayId: number;
  displayWidth: number;
  displayHeight: number;
}

/** Main → 录屏悬浮条的 start 命令附带解析后的录制参数（来自设置，渲染层只消费）。 */
export interface RecordingRendererStartOptions {
  countdownSeconds: number;
  frameRate: number;
  resolution: RecordingResolution;
  quality: number;
  /** 导出格式：webm 直接用 MediaRecorder；mp4 用 Chromium MP4 muxer；gif/apng/webp 录制后逐帧转码。 */
  format: RecordingFormat;
  audio: { system: boolean; microphone: boolean };
  showCursor: boolean;
  soundEnabled: boolean;
  /** 区域录制：选区（显示器 CSS 像素）与显示器尺寸（换算视频帧裁剪比例）。 */
  region?: ScreenshotRect;
  displayWidth?: number;
  displayHeight?: number;
}

export type RecordingRendererCommand =
  | (Extract<RecordingCommand, { action: "start" }> & RecordingRendererStartOptions)
  | Exclude<RecordingCommand, { action: "start" }>;

export type RecordingStatus = "idle" | "countdown" | "recording" | "paused" | "exporting" | "error";

export interface RecordingStatePayload {
  status: RecordingStatus;
  elapsedMs?: number;
  countdownSeconds?: number;
  error?: string;
  filePath?: string;
  format?: RecordingFormat;
}

export interface RecordingStopRequest {
  /** 录制导出的字节（WebM/MP4 为 MediaRecorder 输出；GIF/APNG/WebP 为转码后的文件字节）。 */
  data: Uint8Array;
  mimeType?: string;
  durationMs?: number;
  /** 最终导出格式（缺省按设置里的 recordingFormat）。 */
  format?: RecordingFormat;
}

export interface RecordingStopResult {
  ok: boolean;
  filePath?: string;
  error?: string;
  format?: RecordingFormat;
}

// ---------------------------------------------------------------------------
// 设置校验 schema（供 validationAppSettings 组合）
// ---------------------------------------------------------------------------

const trimmedStringSchema = z.string().trim();

/** AppSettings 中新增字段的校验定义（默认值用 `.default` 写入设置对象）。 */
export const launcherSettingsSchemaFields = {
  launcherEnabled: z.boolean().default(true),
  launcherShortcut: trimmedStringSchema.max(200).optional(),
  launcherOnboardingSeen: z.boolean().default(false),
  launcherDragCaptureEnabled: z.boolean().default(true),
  promptSoundEnabled: z.boolean().default(true),
  screenshotEnabled: z.boolean().default(true),
  screenshotShortcut: trimmedStringSchema.max(200).default(SCREENSHOT_DEFAULT_SHORTCUT),
  screenshotDelaySeconds: z
    .number()
    .int()
    .min(0)
    .max(SCREENSHOT_DELAY_SECONDS_MAX)
    .default(SCREENSHOT_DELAY_SECONDS_DEFAULT),
  screenshotSaveDir: trimmedStringSchema.max(4096).optional(),
  screenshotFileNameTemplate: trimmedStringSchema
    .max(200)
    .default(SCREENSHOT_DEFAULT_FILENAME_TEMPLATE),
  screenshotFormat: screenshotFormatSchema.default("png"),
  screenshotQuality: z.number().int().min(1).max(100).default(SCREENSHOT_DEFAULT_QUALITY),
  screenshotAutoCopy: z.boolean().default(true),
  screenshotAfterCopyAction: screenshotAfterCopyActionSchema.default("exit"),
  screenshotPinDefaults: screenshotPinDefaultsSchema.default({}),
  screenshotScrollIntervalMs: z
    .number()
    .int()
    .min(20)
    .max(SCREENSHOT_SCROLL_INTERVAL_MS_MAX)
    .default(SCREENSHOT_SCROLL_INTERVAL_MS_DEFAULT),
  screenshotScrollIncludeToolbar: z.boolean().default(false),
  screenshotHistoryRetention: screenshotHistoryRetentionSchema.default({}),
  screenshotOnboardingSeen: z.boolean().default(false),
  ocrMode: ocrModeSchema.default("local"),
  ocrRemoteProviderId: trimmedStringSchema.max(200).optional(),
  ocrRemoteModel: trimmedStringSchema.max(200).optional(),
  ocrRemoteBaseUrl: trimmedStringSchema.max(2048).optional(),
  ocrLanguage: trimmedStringSchema.max(32).optional(),
  ocrCopyResult: z.boolean().default(false),
  recordingEnabled: z.boolean().default(true),
  recordingShortcut: trimmedStringSchema.max(200).default(""),
  recordingRegionMode: recordingRegionModeSchema.default("display"),
  recordingAudio: recordingAudioSettingsSchema.default({}),
  recordingFrameRate: z
    .number()
    .int()
    .min(RECORDING_FRAME_RATE_MIN)
    .max(RECORDING_FRAME_RATE_MAX)
    .default(RECORDING_DEFAULT_FRAME_RATE),
  recordingResolution: recordingResolutionSchema.default("1080p"),
  recordingFormat: recordingFormatSchema.default("webm"),
  recordingQuality: z.number().int().min(1).max(100).default(RECORDING_DEFAULT_QUALITY),
  recordingCountdownSeconds: z.number().int().min(0).max(60).default(0),
  recordingSaveDir: trimmedStringSchema.max(4096).optional(),
  recordingFileNameTemplate: trimmedStringSchema
    .max(200)
    .default(RECORDING_DEFAULT_FILENAME_TEMPLATE),
  recordingShowCursor: z.boolean().default(true),
};

/** AppSettings patch 里对应字段的校验定义（全部 optional）。 */
export const launcherSettingsPatchSchemaFields = {
  launcherEnabled: z.boolean().optional(),
  launcherShortcut: trimmedStringSchema.max(200).optional(),
  launcherOnboardingSeen: z.boolean().optional(),
  launcherDragCaptureEnabled: z.boolean().optional(),
  promptSoundEnabled: z.boolean().optional(),
  screenshotEnabled: z.boolean().optional(),
  screenshotShortcut: trimmedStringSchema.max(200).optional(),
  screenshotDelaySeconds: z
    .number()
    .int()
    .min(0)
    .max(SCREENSHOT_DELAY_SECONDS_MAX)
    .optional(),
  screenshotSaveDir: trimmedStringSchema.max(4096).optional(),
  screenshotFileNameTemplate: trimmedStringSchema.max(200).optional(),
  screenshotFormat: screenshotFormatSchema.optional(),
  screenshotQuality: z.number().int().min(1).max(100).optional(),
  screenshotAutoCopy: z.boolean().optional(),
  screenshotAfterCopyAction: screenshotAfterCopyActionSchema.optional(),
  screenshotPinDefaults: screenshotPinDefaultsSchema.optional(),
  screenshotScrollIntervalMs: z
    .number()
    .int()
    .min(20)
    .max(SCREENSHOT_SCROLL_INTERVAL_MS_MAX)
    .optional(),
  screenshotScrollIncludeToolbar: z.boolean().optional(),
  screenshotHistoryRetention: screenshotHistoryRetentionSchema.optional(),
  screenshotOnboardingSeen: z.boolean().optional(),
  ocrMode: ocrModeSchema.optional(),
  ocrRemoteProviderId: trimmedStringSchema.max(200).optional(),
  ocrRemoteModel: trimmedStringSchema.max(200).optional(),
  ocrRemoteBaseUrl: trimmedStringSchema.max(2048).optional(),
  ocrLanguage: trimmedStringSchema.max(32).optional(),
  ocrCopyResult: z.boolean().optional(),
  recordingEnabled: z.boolean().optional(),
  recordingShortcut: trimmedStringSchema.max(200).optional(),
  recordingRegionMode: recordingRegionModeSchema.optional(),
  recordingAudio: recordingAudioSettingsSchema.optional(),
  recordingFrameRate: z
    .number()
    .int()
    .min(RECORDING_FRAME_RATE_MIN)
    .max(RECORDING_FRAME_RATE_MAX)
    .optional(),
  recordingResolution: recordingResolutionSchema.optional(),
  recordingFormat: recordingFormatSchema.optional(),
  recordingQuality: z.number().int().min(1).max(100).optional(),
  recordingCountdownSeconds: z.number().int().min(0).max(60).optional(),
  recordingSaveDir: trimmedStringSchema.max(4096).optional(),
  recordingFileNameTemplate: trimmedStringSchema.max(200).optional(),
  recordingShowCursor: z.boolean().optional(),
};
