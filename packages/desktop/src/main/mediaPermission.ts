import type { WebContents } from "electron";

/**
 * 媒体权限策略（PRD-Luan-Work.md FR-14 语音输入）。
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
  readonly mediaTypes?: readonly string[];
  readonly webContentsType: string;
}): boolean {
  if (input.permission !== "media") {
    return false;
  }
  if (input.webContentsType !== "window") {
    return false;
  }
  const mediaTypes = input.mediaTypes ?? [];
  // 只请求音频时必须显式列出 audio；camcorder/未知类型都不放行。
  return mediaTypes.length > 0 && mediaTypes.every((type) => type === "audio");
}

/** 把策略装到该 webContents 所属的 session 上（同一个 session 的窗口共享这份口径）。 */
export function applyMediaPermissionPolicy(webContents: WebContents): void {
  const session = webContents.session;
  session.setPermissionRequestHandler((requesting, permission, callback, details) => {
    const allowed = shouldAllowPermissionRequest({
      mediaTypes: readMediaTypes(details),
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

/** Electron 只在 `media` 请求上带 `mediaTypes`，类型联合里取它要收窄。 */
function readMediaTypes(details: unknown): readonly string[] | undefined {
  const mediaTypes = (details as { mediaTypes?: unknown } | null | undefined)?.mediaTypes;
  if (!Array.isArray(mediaTypes)) {
    return undefined;
  }
  return mediaTypes.filter((type): type is string => typeof type === "string");
}
