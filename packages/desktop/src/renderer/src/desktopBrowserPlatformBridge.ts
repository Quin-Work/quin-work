import type { IPlatformService } from "@quin/shared";

type DesktopBrowserPlatformBridge = Pick<
  IPlatformService,
  | "onBrowserViewReady"
  | "onBrowserViewOperation"
  | "onBrowserViewViewportChanged"
  | "onBrowserViewVisibility"
  | "onBrowserViewDownloadStarted"
  | "onBrowserViewCloseTab"
  | "onBrowserViewSuspend"
  | "onBrowserViewRestore"
  | "browserViewAttachGuest"
  | "browserViewDetachGuest"
  | "browserViewCloseTab"
  | "browserViewReportResidency"
  | "browserViewSuspendReady"
  | "browserViewEnsureResident"
  | "browserViewRestoreTabs"
  | "browserViewUpdateViewport"
  | "resolveBrowserPreviewSource"
  | "importChromeBrowserData"
  | "clearEmbeddedBrowserData"
  | "getPathForFile"
  | "saveFile"
  | "printPageToPdf"
  | "captureBrowserGuestPage"
>;

// Rebase 集成：browser bridge 若继续内联在 renderer 入口，会让入口越过 max-lines 门禁。
// 独立对象只做 preload 委托与旧 bridge 兼容兜底，不持有 Browser 业务状态。
export const desktopBrowserPlatformBridge = {
  // IPlatformService 为了让 Web/手机端共用，把入参声明成 unknown（见 platform.ts 的说明）；
  // 桌面端是唯一能拿到宿主路径的实现，这里才确定它来自拖拽的 File，故在边界处收窄。
  getPathForFile: (file) => window.quin.getPathForFile?.(file as File) ?? null,
  saveFile: (payload) =>
    window.quin.saveFile?.(payload) ?? Promise.resolve({ success: false, error: "not_supported" }),
  // 条件定义而非兜底返回失败：UI 靠方法是否存在做能力检测，旧 preload 下必须保持 undefined
  printPageToPdf: window.quin.printPageToPdf ? () => window.quin.printPageToPdf!() : undefined,
  // 条件定义而非兜底失败：UI 靠方法是否存在判断「能否导出」，旧 preload 下必须保持 undefined。
  captureBrowserGuestPage: window.quin.captureBrowserGuestPage
    ? (payload) => window.quin.captureBrowserGuestPage!(payload)
    : undefined,
  onBrowserViewReady: (handler) => window.quin.onBrowserViewReady?.(handler) ?? (() => {}),
  onBrowserViewOperation: (handler) => window.quin.onBrowserViewOperation?.(handler) ?? (() => {}),
  onBrowserViewViewportChanged: (handler) =>
    window.quin.onBrowserViewViewportChanged?.(handler) ?? (() => {}),
  onBrowserViewVisibility: (handler) =>
    window.quin.onBrowserViewVisibility?.(handler) ?? (() => {}),
  onBrowserViewDownloadStarted: (handler) =>
    window.quin.onBrowserViewDownloadStarted?.(handler) ?? (() => {}),
  onBrowserViewCloseTab: (handler) => window.quin.onBrowserViewCloseTab?.(handler) ?? (() => {}),
  onBrowserViewSuspend: (handler) => window.quin.onBrowserViewSuspend?.(handler) ?? (() => {}),
  onBrowserViewRestore: (handler) => window.quin.onBrowserViewRestore?.(handler) ?? (() => {}),
  browserViewAttachGuest: (payload) =>
    window.quin.browserViewAttachGuest?.(payload) ??
    Promise.resolve({ ok: false, reason: "not-found", recoveryRequested: false }),
  browserViewDetachGuest: (payload) =>
    window.quin.browserViewDetachGuest?.(payload) ?? Promise.resolve(false),
  browserViewCloseTab: (payload) => window.quin.browserViewCloseTab?.(payload) ?? Promise.resolve(),
  browserViewReportResidency: (payload) =>
    window.quin.browserViewReportResidency?.(payload) ?? Promise.resolve(),
  browserViewSuspendReady: (payload) =>
    window.quin.browserViewSuspendReady?.(payload) ?? Promise.resolve(),
  browserViewEnsureResident: (payload) =>
    window.quin.browserViewEnsureResident?.(payload) ?? Promise.resolve(),
  browserViewRestoreTabs: (payload) =>
    window.quin.browserViewRestoreTabs?.(payload) ?? Promise.resolve([]),
  browserViewUpdateViewport: (payload) =>
    window.quin.browserViewUpdateViewport?.(payload) ?? Promise.resolve(),
  // 条件定义：旧 preload 没有该方法时保持 undefined，UI 靠能力检测决定能否走验签还原。
  resolveBrowserPreviewSource: window.quin.resolveBrowserPreviewSource
    ? (url) => window.quin.resolveBrowserPreviewSource!(url)
    : undefined,
  importChromeBrowserData: (options) =>
    window.quin.importChromeBrowserData?.(options) ??
    Promise.resolve({
      success: false,
      cookies: { imported: 0, skipped: 0, failed: 0 },
      localStorage: {
        originsImported: 0,
        entriesImported: 0,
        originsSkipped: 0,
        originsFailed: 0,
      },
      error: "unsupported",
    }),
  clearEmbeddedBrowserData: (mode) =>
    window.quin.clearEmbeddedBrowserData?.(mode) ??
    Promise.resolve({ success: false, error: "unsupported" }),
} satisfies DesktopBrowserPlatformBridge;
