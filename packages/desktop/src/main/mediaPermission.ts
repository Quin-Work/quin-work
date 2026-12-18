import type { WebContents } from "electron";
import { isMeetingSystemAudioArmed } from "./meetingSystemAudio.js";
import { logger } from "./logger.js";

/**
 * 媒体权限策略（PRD-Quin-Work.md FR-14 语音输入）。
 *
 * 桌面端的语音输入要在 renderer 里 `getUserMedia({audio:true})`，而 **Electron 默认不给
 * renderer 媒体权限**：不装这个处理器，录音会在真机上静默失败（拿不到流、只看得到一句
 * 笼统的 NotAllowedError），"功能没接线"和"权限没开"从日志上分辨不出来。
 *
 * 口径刻意收紧到**只需要的那一项**：
 *   · 只放行 `media` 权限，且只放行**音频**（摄像头请求一律拒绝——语音输入只要麦克风）；
 *   · 只认 `window` 类型的 webContents，内置浏览器的 `<webview>` guest（type = "webview"）
 *     与任何其它 frame 一律拒绝：那里面跑的是网页，不是我们的界面；
 *   · 其余权限一律拒绝。Electron 的默认行为随版本变化，显式拒绝比"依赖默认"更可审计。
 */

/** 判断一次权限请求是否该放行（纯判定，便于在日志里说清依据）。 */
export function shouldAllowPermissionRequest(input: {
  readonly permission: string;
  /** 请求处理器给的数组（`mediaTypes`）。 */
  readonly mediaTypes?: readonly string[];
  /** 检查处理器给的单数（`mediaType`）；两者至少给一个。 */
  readonly mediaType?: string;
  readonly webContentsType: string;
}): boolean {
  if (input.webContentsType !== "window") {
    return false;
  }
  // 会议助手的系统回放走 getDisplayMedia：Electron 用 display-capture（部分版本用 media+video）
  // 询问权限。只有 main 侧 arm 了 loopback handler 的会议采集期间才放行，其余一律拒绝。
  if (input.permission === "display-capture") {
    const allowed = isMeetingSystemAudioArmed();
    logger.info("[meeting] 屏幕捕获权限请求", { permission: input.permission, allowed });
    return allowed;
  }
  if (input.permission !== "media") {
    return false;
  }
  const mediaTypes =
    input.mediaTypes ?? (input.mediaType === undefined ? [] : [input.mediaType]);
  if (isMeetingSystemAudioArmed()) {
    // 会议采集期间：Chromium 对 getDisplayMedia 的权限形状随版本不同（display-capture /
    // media+video / 甚至不带 mediaTypes）。armed 窗口内统一放行，避免把系统回放误判为拒绝。
    if (mediaTypes.length === 0 || mediaTypes.includes("video")) return true;
  }
  // 只请求音频时必须显式列出 audio；camcorder/未知类型都不放行。
  return mediaTypes.length > 0 && mediaTypes.every((type) => type === "audio");
}

/** 把策略装到该 webContents 所属的 session 上（同一个 session 的窗口共享这份口径）。 */
export function applyMediaPermissionPolicy(webContents: WebContents): void {
  const session = webContents.session;
  session.setPermissionRequestHandler((requesting, permission, callback, details) => {
    const mediaTypes = readMediaTypes(details);
    if (
      isMeetingSystemAudioArmed() &&
      (permission === "media" || permission === "display-capture")
    ) {
      const record = details as { mediaType?: unknown } | null | undefined;
      logger.info("[meeting] 媒体权限请求", {
        permission,
        mediaTypes: mediaTypes ?? [],
        mediaType: typeof record?.mediaType === "string" ? record.mediaType : undefined,
        webContentsType: requesting.getType(),
      });
    }
    const allowed = shouldAllowPermissionRequest({
      mediaTypes,
      permission,
      webContentsType: requesting.getType(),
    });
    callback(allowed);
  });
  session.setPermissionCheckHandler((requesting, permission, _origin, details) =>
    shouldAllowPermissionRequest({
      mediaTypes: readMediaTypes(details),
      permission,
      webContentsType: requesting?.getType() ?? "unknown",
    }),
  );
}

/**
 * 从权限回调的 details 里取媒体类型。
 *
 * 两个回调的形状**不一样**（Electron 文档）：
 * - `setPermissionRequestHandler` → `details.mediaTypes: string[]`；
 * - `setPermissionCheckHandler`   → `details.mediaType: 'audio' | 'video' | 'unknown'`（单数）。
 *
 * 只读复数会让 check 判定永远为 false：Chromium 于是认为页面没有麦克风权限，
 * `enumerateDevices()` 只返回一个空 label 的占位设备（蓝牙耳机等全部消失）——
 * 这正是 2026-12-15 设置页「麦克风只有系统默认」的根因。
 */
function readMediaTypes(details: unknown): readonly string[] | undefined {
  const record = details as { mediaTypes?: unknown; mediaType?: unknown } | null | undefined;
  if (Array.isArray(record?.mediaTypes)) {
    return record.mediaTypes.filter((type): type is string => typeof type === "string");
  }
  if (typeof record?.mediaType === "string") {
    return [record.mediaType];
  }
  return undefined;
}
