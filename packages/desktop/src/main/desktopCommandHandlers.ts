import { getPluginSandboxHost } from "./pluginSandbox/index.js";
/* eslint-disable max-lines -- 桌面命令分发需要共享窗口与平台上下文，集中维护更便于一致性 */
import { readQuinStdioTapDevState, setQuinStdioTapDevEnabled } from "@quin/services/node";
import {
  buildQuinEndpointUrls,
  DEFAULT_QUIN_ENDPOINT_ORIGIN,
  DesktopCommandIds,
  REWARDS_PARTITION,
  TEST_QUIN_ENDPOINT_ORIGIN,
  getCommunityUrlFromConfigs,
  getFeedbackUrlFromConfig,
  normalizeQuinEndpointOrigin,
  PlatformChannels,
  resolveHelpAppConfig,
  resolveQuinEndpointOrigin,
  QUIN_ENV,
  QUIN_PRODUCT_FLAVOR,
  type AppSettings,
  type DesktopCommandId,
  type Locale,
} from "@quin/shared";
import type { MessageBoxOptions } from "electron";
import { app, BrowserWindow, dialog, session, shell } from "electron";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { showAboutDialog } from "./about.js";
import { checkForUpdateMenuClick } from "./autoUpdater.js";
import { resolveCuaOsSupport } from "./cuaOsSupport.js";
import { syncWindowControlsOverlayForZoomLevel } from "./desktopWindowButtonPosition.js";
import {
  DEFAULT_DESKTOP_WINDOW_HEIGHT,
  DEFAULT_DESKTOP_WINDOW_WIDTH,
} from "./desktopWindowSize.js";
import {
  clampDesktopZoomLevel,
  resolveDesktopZoomFactorForLevel,
  resolveDesktopZoomLevelFromFactor,
} from "./desktopZoom.js";
import { exportLogs } from "./exportLogs.js";
import { openResourceManager } from "./resourceManagerWindow.js";

export const HELP_TOGGLE_DEV_TOOLS_MENU_ID = "help.toggle-dev-tools";
export const HELP_TOGGLE_QUIN_STDIO_TAP_MENU_ID = "help.toggle-quin-stdio-tap";
const QUIN_ENDPOINT_PROMPT_WIDTH = 460;
const QUIN_ENDPOINT_PROMPT_HEIGHT = 210;
const CODING_PLAN_WEBVIEW_PARTITION = "persist:quin-coding-plan";

/** 本次进程是否已经发出过紧急重启；只允许执行一次，重复点击不再排队。 */
let crashRestartRequested = false;
/** 原生恢复弹窗是否正在等待用户选择；全应用最多一个。 */
let crashRecoveryDialogOpen = false;

/** 主窗口 renderer 崩溃后的原生提示文案；跟随当前界面语言（docs/desktop/crash-restart.md）。 */
const CRASH_RECOVERY_MESSAGES: Record<
  Locale,
  { message: string; detail: string; restart: string; later: string }
> = {
  "zh-CN": {
    message: "应用界面已崩溃",
    detail: "可以重启 Quin 继续使用。所有应用窗口将关闭，未保存的内容可能丢失。",
    restart: "重启应用",
    later: "稍后",
  },
  "en-US": {
    message: "The app window has crashed",
    detail: "Restart Quin to continue. All app windows will close. Unsaved changes may be lost.",
    restart: "Restart app",
    later: "Later",
  },
  "ja-JP": {
    message: "アプリ画面がクラッシュしました",
    detail:
      "Quin を再起動して続行できます。すべてのアプリウィンドウが閉じ、未保存の内容が失われる場合があります。",
    restart: "アプリを再起動",
    later: "後で",
  },
  "ru-RU": {
    message: "Окно приложения аварийно завершило работу",
    detail:
      "Перезапустите Quin, чтобы продолжить. Все окна приложения будут закрыты. Несохранённые изменения могут быть потеряны.",
    restart: "Перезапустить приложение",
    later: "Позже",
  },
  "ko-KR": {
    message: "앱 화면이 비정상 종료되었습니다",
    detail:
      "Quin를 다시 시작하여 계속할 수 있습니다. 모든 앱 창이 닫히며 저장하지 않은 내용이 손실될 수 있습니다.",
    restart: "앱 다시 시작",
    later: "나중에",
  },
  "es-ES": {
    message: "La ventana de la aplicación se ha bloqueado",
    detail:
      "Reinicia Quin para continuar. Se cerrarán todas las ventanas y podrías perder los cambios sin guardar.",
    restart: "Reiniciar aplicación",
    later: "Más tarde",
  },
  "pt-BR": {
    message: "A janela do aplicativo travou",
    detail:
      "Reinicie o Quin para continuar. Todas as janelas serão fechadas e alterações não salvas podem ser perdidas.",
    restart: "Reiniciar aplicativo",
    later: "Mais tarde",
  },
  "id-ID": {
    message: "Jendela aplikasi mengalami crash",
    detail:
      "Mulai ulang Quin untuk melanjutkan. Semua jendela akan ditutup dan perubahan yang belum disimpan mungkin hilang.",
    restart: "Mulai ulang aplikasi",
    later: "Nanti",
  },
  "hi-IN": {
    message: "ऐप विंडो क्रैश हो गई",
    detail:
      "जारी रखने के लिए Quin को पुनः प्रारंभ करें। सभी विंडो बंद हो जाएँगी और सहेजे न गए परिवर्तन खो सकते हैं।",
    restart: "ऐप पुनः प्रारंभ करें",
    later: "बाद में",
  },
  "tr-TR": {
    message: "Uygulama penceresi çöktü",
    detail:
      "Devam etmek için Quin'i yeniden başlatın. Tüm pencereler kapanır ve kaydedilmemiş değişiklikler kaybolabilir.",
    restart: "Uygulamayı yeniden başlat",
    later: "Daha sonra",
  },
};

/**
 * 崩溃后的紧急重启（docs/desktop/crash-restart.md）。
 *
 * 只执行一次 app.relaunch() 后 app.exit(0)；不等待 renderer、Host 清理屏障或退出确认。
 * renderer 已经崩溃时，普通 quit 的退出屏障可能永远等不到响应，走常规路径会让重启按钮同样卡住。
 */
export function restartAppAfterCrash(logger: { info: (...args: unknown[]) => void }) {
  if (crashRestartRequested) return;
  crashRestartRequested = true;
  try {
    logger.info("[crash-recovery] restarting application");
    app.relaunch();
    app.exit(0);
  } catch (error) {
    // 重启本身失败时回到未请求状态，用户还能再点一次。
    crashRestartRequested = false;
    throw error;
  }
}

/**
 * 主窗口 renderer 异常终止后的原生恢复弹窗。
 *
 * 只监听业务窗口（不监听网页 guest、资源管理器和录屏窗口）；正常退出、零退出码 killed
 * 与应用退出中一律不弹。弹窗等待期间窗口被关闭、刷新或应用开始退出时，旧响应不触发重启。
 */
export async function showRendererCrashDialog(options: {
  window: BrowserWindow;
  locale: Locale;
  isQuitting: () => boolean;
  logger: { info: (...args: unknown[]) => void; error: (...args: unknown[]) => void };
}): Promise<void> {
  const { window: win, logger } = options;
  if (crashRecoveryDialogOpen || crashRestartRequested || win.isDestroyed() || options.isQuitting())
    return;
  crashRecoveryDialogOpen = true;
  try {
    const messages = CRASH_RECOVERY_MESSAGES[options.locale];
    if (win.isMinimized()) win.restore();
    win.show();
    const result = await dialog.showMessageBox(win, {
      type: "error",
      title: "Quin",
      message: messages.message,
      detail: messages.detail,
      buttons: [messages.restart, messages.later],
      defaultId: 0,
      cancelId: 1,
      noLink: true,
    });
    // 弹窗等待期间用户可能已关窗、刷新或退出；旧响应不能再重启一个已恢复的实例。
    if (
      result.response === 0 &&
      !win.isDestroyed() &&
      win.webContents.isCrashed() &&
      !options.isQuitting()
    ) {
      restartAppAfterCrash(logger);
    }
  } catch (error) {
    logger.error("[crash-recovery] recovery dialog failed:", error);
  } finally {
    crashRecoveryDialogOpen = false;
  }
}

function resolveTargetWindow(senderWindow?: BrowserWindow | null) {
  if (senderWindow && !senderWindow.isDestroyed()) {
    return senderWindow;
  }

  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null;
}
export function updateDesktopZoomLevel(
  targetWindow: BrowserWindow | null | undefined,
  action: "reset" | "in" | "out",
) {
  if (!targetWindow || targetWindow.isDestroyed()) {
    return;
  }

  const currentLevel = resolveDesktopZoomLevelFromFactor(targetWindow.webContents.getZoomFactor());
  const nextLevel =
    action === "reset" ? 0 : clampDesktopZoomLevel(currentLevel + (action === "in" ? 1 : -1));

  // 系统缩放快捷键需要可用，但不能无限放大/缩小导致界面失控。
  // Electron zoomLevel 的真实比例是 1.2^level；这里改用 zoomFactor，保证每档统一为 1.1。
  targetWindow.webContents.setZoomFactor(resolveDesktopZoomFactorForLevel(nextLevel));
  syncWindowControlsOverlayForZoomLevel(targetWindow, nextLevel);
  targetWindow.webContents.send(PlatformChannels.DesktopZoomLevelChanged, { zoomLevel: nextLevel });
  return nextLevel;
}

function showMessageBoxWithOptionalParent(
  parentWindow: BrowserWindow | null | undefined,
  options: MessageBoxOptions,
) {
  return parentWindow
    ? dialog.showMessageBox(parentWindow, options)
    : dialog.showMessageBox(options);
}
async function clearAllDataAndRelaunch(options: {
  credentialsDir: string;
  logger: {
    info: (...args: unknown[]) => void;
    error: (...args: unknown[]) => void;
  };
}) {
  const { response } = await dialog.showMessageBox({
    type: "warning",
    buttons: ["Cancel", "Clear All"],
    defaultId: 0,
    cancelId: 0,
    title: "Clear All Data",
    message: "确定要清除所有数据吗？",
    detail:
      "将删除 ~/.quin/v2（配置、凭据、日志）和浏览器缓存（localStorage）。操作不可恢复，清除后应用将自动重启。",
  });
  if (response !== 1) {
    return;
  }

  await getPluginSandboxHost()?.clearBrowserData();
  const { rm } = await import("node:fs/promises");
  try {
    await rm(options.credentialsDir, { recursive: true, force: true });
    options.logger.info("[clear-all-data] deleted ~/.quin/v2");
  } catch (error) {
    options.logger.error("[clear-all-data] failed to delete ~/.quin/v2:", error);
  }

  for (const win of BrowserWindow.getAllWindows()) {
    try {
      await win.webContents.executeJavaScript("localStorage.clear()");
    } catch {
      // 窗口可能已经销毁，忽略
    }
  }

  try {
    const session = BrowserWindow.getAllWindows()[0]?.webContents.session;
    if (session) {
      await session.clearStorageData();
      options.logger.info("[clear-all-data] cleared session storage data");
    }
  } catch (error) {
    options.logger.error("[clear-all-data] failed to clear session data:", error);
  }

  app.relaunch();
  app.exit(0);
}

export async function clearCodingPlanWebviewStorage(options: {
  logger: {
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
  };
}) {
  try {
    // Coding Plan webview 使用独立持久 partition，默认窗口 session.clearStorageData()
    // 不会覆盖它；退出登录/清理数据时必须显式清除，避免旧账号 token 被下一次官网首屏读到。
    await session.fromPartition(CODING_PLAN_WEBVIEW_PARTITION).clearStorageData();
    await session.fromPartition(REWARDS_PARTITION).clearStorageData();
    options.logger.info("[coding-plan-webview] cleared persistent partition storage");
  } catch (error) {
    options.logger.warn(
      "[coding-plan-webview] failed to clear persistent partition storage:",
      error,
    );
  }
}

async function fetchRemoteAppConfig(fetchRemoteConfig?: () => Promise<unknown>): Promise<unknown> {
  if (!fetchRemoteConfig) throw new Error("Help config reader is unavailable");
  return fetchRemoteConfig();
}

export function resolveLocalAppConfigPath(options?: {
  appPath?: string;
  isPackaged?: boolean;
  resourcesPath?: string;
}): string {
  const isPackaged = options?.isPackaged ?? app.isPackaged;
  if (isPackaged) {
    // app.getAppPath() 在正式包中指向 resources/app.asar，向上两级后会误读
    // Contents/config。内置配置由 electron-builder 放在 resources/config，必须从 resourcesPath 解析。
    return join(options?.resourcesPath ?? process.resourcesPath, "config/default.json");
  }
  return join(options?.appPath ?? app.getAppPath(), "../../config/default.json");
}

async function readLocalAppConfig(readLocalConfig?: () => unknown): Promise<unknown> {
  const localConfigPath = resolveLocalAppConfigPath();
  return readLocalConfig?.() ?? JSON.parse(await readFile(localConfigPath, "utf-8"));
}

async function resolveRemoteAppConfigValue(options: {
  fetchRemoteConfig?: () => Promise<unknown>;
  readLocalConfig?: () => unknown;
  resolveFromConfig: (config: unknown) => string | undefined;
  logPrefix: "feedback" | "community";
  logger: {
    warn: (...args: unknown[]) => void;
  };
}): Promise<string | undefined> {
  try {
    const remoteConfig = await fetchRemoteAppConfig(options.fetchRemoteConfig);
    const remoteResolvedValue = options.resolveFromConfig(remoteConfig);
    if (remoteResolvedValue) {
      return remoteResolvedValue;
    }
  } catch (error) {
    options.logger.warn(`[${options.logPrefix}] failed to fetch remote config:`, error);
  }

  try {
    const localConfig = await readLocalAppConfig(options.readLocalConfig);
    const localResolvedValue = options.resolveFromConfig(localConfig);
    if (localResolvedValue) {
      return localResolvedValue;
    }
  } catch (error) {
    options.logger.warn(`[${options.logPrefix}] failed to read local config:`, error);
  }

  return undefined;
}

/**
 * 反馈外链域名白名单：只允许与当前 Quin endpoint 同源的地址。
 *
 * 本地配置曾残留上游 Zhipu/ZCode 的飞书反馈表单地址（zhipu-ai.feishu.cn 等）；
 * 即便远端/本地配置误把 external form 打开，也不能把用户带到上游反馈渠道。
 */
export function resolveTrustedFeedbackUrl(
  feedbackUrl: string | undefined,
  endpointOrigin: string | undefined,
): string | undefined {
  const candidateUrl = feedbackUrl?.trim();
  const originValue = endpointOrigin?.trim();
  if (!candidateUrl || !originValue) return undefined;
  try {
    const candidate = new URL(candidateUrl);
    const endpoint = new URL(originValue);
    if (candidate.protocol !== "https:" && candidate.protocol !== "http:") return undefined;
    return candidate.origin === endpoint.origin ? candidate.toString() : undefined;
  } catch {
    return undefined;
  }
}

export async function resolveFeedbackUrl(options: {
  fetchRemoteConfig?: () => Promise<unknown>;
  readLocalConfig?: () => unknown;
  logger: {
    warn: (...args: unknown[]) => void;
  };
}): Promise<string | undefined> {
  return resolveRemoteAppConfigValue({
    ...options,
    logPrefix: "feedback",
    resolveFromConfig: getFeedbackUrlFromConfig,
  });
}

export async function resolveCommunityUrl(options: {
  locale: Locale;
  fetchRemoteConfig?: () => Promise<unknown>;
  readLocalConfig?: () => unknown;
  logger: {
    warn: (...args: unknown[]) => void;
  };
}): Promise<string | undefined> {
  let remoteConfig: unknown;
  try {
    remoteConfig = await fetchRemoteAppConfig(options.fetchRemoteConfig);
  } catch (error) {
    options.logger.warn("[community] failed to fetch remote config:", error);
  }

  let localConfig: unknown;
  try {
    localConfig = await readLocalAppConfig(options.readLocalConfig);
  } catch (error) {
    options.logger.warn("[community] failed to read local config:", error);
  }

  return getCommunityUrlFromConfigs(remoteConfig, localConfig, options.locale);
}

async function openFeedback(
  logger: { warn: (...args: unknown[]) => void; error: (...args: unknown[]) => void },
  targetWindow?: BrowserWindow | null,
  fetchRemoteConfig?: () => Promise<unknown>,
  resolveEndpointOrigin?: () => Promise<string>,
) {
  let remoteConfig: unknown;
  let localConfig: unknown;
  try {
    remoteConfig = await fetchRemoteAppConfig(fetchRemoteConfig);
  } catch (error) {
    logger.warn("[feedback] failed to fetch remote config:", error);
  }
  try {
    localConfig = await readLocalAppConfig();
  } catch (error) {
    logger.warn("[feedback] failed to read local config:", error);
  }
  const config = resolveHelpAppConfig(remoteConfig, localConfig);
  if (config.feedback_use_external_form && config.feedback_url) {
    let endpointOrigin: string | undefined;
    try {
      endpointOrigin = await resolveEndpointOrigin?.();
    } catch (error) {
      logger.warn("[feedback] failed to resolve endpoint origin:", error);
    }
    const trustedUrl = resolveTrustedFeedbackUrl(config.feedback_url, endpointOrigin);
    if (trustedUrl) {
      await shell.openExternal(trustedUrl);
      return;
    }
    logger.warn("[feedback] blocked untrusted external feedback url", {
      feedbackUrl: config.feedback_url,
      endpointOrigin,
    });
  }
  // 未配置、非外链模式或被域名白名单拦下时一律回落到应用内反馈表单。
  resolveTargetWindow(targetWindow)?.webContents.send(PlatformChannels.OpenFeedbackDialog);
}

async function openCommunity(
  locale: Locale,
  logger: {
    warn: (...args: unknown[]) => void;
    error: (...args: unknown[]) => void;
  },
  fetchRemoteConfig?: () => Promise<unknown>,
) {
  const communityUrl = await resolveCommunityUrl({ locale, logger, fetchRemoteConfig });
  if (!communityUrl) {
    logger.warn("[community] community_urls is missing from both remote and local config");
    return;
  }
  await shell.openExternal(communityUrl);
}

async function promptCustomQuinEndpoint(
  targetWindow: BrowserWindow | null | undefined,
  currentValue: string,
): Promise<string | undefined> {
  return showQuinEndpointPromptWindow({
    currentValue,
    parentWindow: targetWindow && !targetWindow.isDestroyed() ? targetWindow : undefined,
  });
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildQuinEndpointPromptHtml(currentValue: string): string {
  const value = escapeHtmlAttribute(currentValue);
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Quin Endpoint</title>
    <style>
      :root { color-scheme: light dark; }
      body { margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      label { display: block; margin-bottom: 8px; font-size: 13px; font-weight: 600; }
      input { box-sizing: border-box; width: 100%; height: 34px; padding: 6px 8px; font: inherit; }
      .hint { margin-top: 8px; color: #6b7280; font-size: 12px; }
      .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
      button { min-width: 78px; height: 30px; font: inherit; }
    </style>
  </head>
  <body>
    <form id="form">
      <label for="endpoint">Quin endpoint origin</label>
      <input id="endpoint" value="${value}" placeholder="https://endpoint.example.com" spellcheck="false" />
      <div class="hint">Use an http or https origin, for example https://endpoint.example.com.</div>
      <div class="actions">
        <button id="cancel" type="button">Cancel</button>
        <button type="submit">Save</button>
      </div>
    </form>
    <script>
      const input = document.getElementById("endpoint");
      const submit = (value) => { document.title = "quin-endpoint-submit:" + encodeURIComponent(value); };
      document.getElementById("form").addEventListener("submit", (event) => {
        event.preventDefault();
        submit(input.value);
      });
      document.getElementById("cancel").addEventListener("click", () => {
        document.title = "quin-endpoint-cancel";
      });
      input.focus();
      input.select();
    </script>
  </body>
</html>`;
}

function showQuinEndpointPromptWindow(options: {
  currentValue: string;
  parentWindow?: BrowserWindow;
}): Promise<string | undefined> {
  return new Promise((resolve) => {
    let settled = false;
    const promptWindow = new BrowserWindow({
      width: QUIN_ENDPOINT_PROMPT_WIDTH,
      height: QUIN_ENDPOINT_PROMPT_HEIGHT,
      parent: options.parentWindow,
      modal: Boolean(options.parentWindow),
      resizable: false,
      minimizable: false,
      maximizable: false,
      title: "Quin Work Endpoint",
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    const finish = (value: string | undefined) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(value);
      if (!promptWindow.isDestroyed()) {
        promptWindow.close();
      }
    };

    promptWindow.on("closed", () => finish(undefined));
    promptWindow.on("page-title-updated", (event, title) => {
      if (title === "quin-endpoint-cancel") {
        event.preventDefault();
        finish(undefined);
        return;
      }
      if (!title.startsWith("quin-endpoint-submit:")) {
        return;
      }
      event.preventDefault();
      finish(decodeURIComponent(title.slice("quin-endpoint-submit:".length)));
    });

    // Electron 菜单命令在主进程触发，调用 renderer 的 window.prompt 可能被禁用或没有焦点，表现为点击无反应。
    // 这里改为主进程创建受控 modal 输入窗，确保 Custom... 始终有可见交互入口。
    void promptWindow.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(
        buildQuinEndpointPromptHtml(options.currentValue),
      )}`,
    );
  });
}

async function setQuinEndpointOverride(options: {
  value: string | undefined;
  settingService: { update(patch: { quinEndpointOrigin?: string | undefined }): Promise<void> };
  onQuinEndpointChanged: () => Promise<void> | void;
  logger: { warn: (...args: unknown[]) => void };
}) {
  if (QUIN_ENV === "production") {
    return;
  }
  const normalized = options.value ? normalizeQuinEndpointOrigin(options.value) : undefined;
  await options.settingService.update({ quinEndpointOrigin: normalized });
  await options.onQuinEndpointChanged();
}

async function persistDesktopZoomLevel(options: {
  zoomLevel: number;
  logger: { warn: (...args: unknown[]) => void };
  settingService: { update(patch: Pick<AppSettings, "desktopZoomLevel">): Promise<void> };
}) {
  try {
    // 桌面缩放命令原本只改当前 BrowserWindow，重启后没有任何恢复来源。
    // 这里在命令成功后把夹取后的档位写入 setting.json，让快捷键、View 菜单和侧边栏菜单共享同一持久化事实源。
    await options.settingService.update({ desktopZoomLevel: options.zoomLevel });
  } catch (error) {
    options.logger.warn("[desktop-zoom] persist zoom level failed:", error);
  }
}

function toggleQuinStdioTapDevProxy(options: {
  logger: { info: (...args: unknown[]) => void };
  updateQuinStdioTapDevMenuState: () => void;
}) {
  const current = readQuinStdioTapDevState();
  const next = setQuinStdioTapDevEnabled(!current.enabled);
  options.updateQuinStdioTapDevMenuState();
  options.logger.info("[stdio-tap] dev proxy toggled", {
    enabled: next.enabled,
    visible: next.visible,
    logDir: next.logDir,
  });
}

function resolveChangelogUrl(
  locale: Locale,
  endpointOrigin = DEFAULT_QUIN_ENDPOINT_ORIGIN,
): string {
  // 帮助菜单里的外链以前只有固定英文地址，切到中文界面后仍会落到英文 changelog。
  // 这里统一收口到主进程按当前应用语言分流，避免菜单模板里手写分支后续再出现多处不一致。
  const origin = buildQuinEndpointUrls(endpointOrigin).origin;
  return locale === "zh-CN" ? `${origin}/cn/changelog` : `${origin}/en/changelog`;
}

export async function openChangelog(locale: Locale, endpointOrigin = DEFAULT_QUIN_ENDPOINT_ORIGIN) {
  await shell.openExternal(resolveChangelogUrl(locale, endpointOrigin));
}

async function resolveCurrentQuinEndpointOrigin(settingService: {
  get(): Promise<{ quinEndpointOrigin?: string }>;
  envBaseOrigin?: string | null;
}): Promise<string> {
  const settings = await settingService.get();
  return resolveQuinEndpointOrigin({
    env: QUIN_ENV,
    envBaseOrigin: settingService.envBaseOrigin,
    overrideOrigin: settings.quinEndpointOrigin,
  });
}

export async function executeDesktopCommand(options: {
  command: DesktopCommandId;
  fetchHelpConfig?: () => Promise<unknown>;
  senderWindow?: BrowserWindow | null;
  logger: {
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
    error: (...args: unknown[]) => void;
  };
  updateQuinStdioTapDevMenuState: () => void;
  onDesktopZoomChanged?: (zoomLevel: number) => Promise<void> | void;
  onQuinEndpointChanged: () => Promise<void> | void;
  onRelaunchApp: () => Promise<void>;
  settingService: {
    get(): Promise<Pick<AppSettings, "quinEndpointOrigin" | "desktopZoomLevel">>;
    update(
      patch: Partial<Pick<AppSettings, "quinEndpointOrigin" | "desktopZoomLevel">>,
    ): Promise<void>;
  };
  quinEndpointEnvBaseOrigin?: string | null;
  credentialsDir: string;
  currentApplicationLocale: Locale;
}) {
  const targetWindow = resolveTargetWindow(options.senderWindow);
  options.logger.info(
    `[desktop-command] execute ${options.command} windowId=${targetWindow?.id ?? "<none>"}`,
  );

  switch (options.command) {
    case DesktopCommandIds.NewTask:
      targetWindow?.webContents.send(PlatformChannels.NewTask);
      return;
    case DesktopCommandIds.OpenWorkspace:
      targetWindow?.webContents.send(PlatformChannels.OpenWorkspace);
      return;
    case DesktopCommandIds.CloseActiveContext:
      targetWindow?.webContents.send(PlatformChannels.CloseActiveContextRequest);
      return;
    case DesktopCommandIds.CloseWindow:
      targetWindow?.close();
      return;
    case DesktopCommandIds.MinimizeWindow:
      targetWindow?.minimize();
      return;
    case DesktopCommandIds.ToggleMaximizeWindow:
      if (targetWindow?.isMaximized()) {
        targetWindow.unmaximize();
      } else {
        targetWindow?.maximize();
      }
      return;
    case DesktopCommandIds.ToggleFullScreen:
      if (targetWindow) {
        targetWindow.setFullScreen(!targetWindow.isFullScreen());
      }
      return;
    case DesktopCommandIds.ResetWindowSize:
      if (targetWindow) {
        if (targetWindow.isFullScreen()) targetWindow.setFullScreen(false);
        if (targetWindow.isMaximized()) targetWindow.unmaximize();
        targetWindow.setSize(DEFAULT_DESKTOP_WINDOW_WIDTH, DEFAULT_DESKTOP_WINDOW_HEIGHT, true);
      }
      return;
    case DesktopCommandIds.ResetZoom:
      {
        const nextZoomLevel = updateDesktopZoomLevel(targetWindow, "reset");
        if (nextZoomLevel !== undefined) {
          await persistDesktopZoomLevel({
            zoomLevel: nextZoomLevel,
            logger: options.logger,
            settingService: options.settingService,
          });
          await options.onDesktopZoomChanged?.(nextZoomLevel);
        }
      }
      return;
    case DesktopCommandIds.ZoomIn:
      {
        const nextZoomLevel = updateDesktopZoomLevel(targetWindow, "in");
        if (nextZoomLevel !== undefined) {
          await persistDesktopZoomLevel({
            zoomLevel: nextZoomLevel,
            logger: options.logger,
            settingService: options.settingService,
          });
          await options.onDesktopZoomChanged?.(nextZoomLevel);
        }
      }
      return;
    case DesktopCommandIds.ZoomOut:
      {
        const nextZoomLevel = updateDesktopZoomLevel(targetWindow, "out");
        if (nextZoomLevel !== undefined) {
          await persistDesktopZoomLevel({
            zoomLevel: nextZoomLevel,
            logger: options.logger,
            settingService: options.settingService,
          });
          await options.onDesktopZoomChanged?.(nextZoomLevel);
        }
      }
      return;
    case DesktopCommandIds.ShowAbout:
      await showAboutDialog(targetWindow ?? undefined, options.currentApplicationLocale);
      return;
    case DesktopCommandIds.OpenChangelog:
      await openChangelog(
        options.currentApplicationLocale,
        await resolveCurrentQuinEndpointOrigin({
          ...options.settingService,
          envBaseOrigin: options.quinEndpointEnvBaseOrigin,
        }),
      );
      return;
    case DesktopCommandIds.CheckForUpdates:
      // 按产品身份而不是后端环境放行：生产后端的 Preview 同样没有更新器。
      if (QUIN_PRODUCT_FLAVOR === "production") {
        checkForUpdateMenuClick(targetWindow);
      } else {
        options.logger.info("[auto-update] Preview 已禁用手动更新检查");
      }
      return;
    case DesktopCommandIds.RelaunchApp:
      await options.onRelaunchApp();
      return;
    case DesktopCommandIds.RestartAfterCrash:
      restartAppAfterCrash(options.logger);
      return;
    case DesktopCommandIds.OpenFeedback:
      await openFeedback(options.logger, targetWindow, options.fetchHelpConfig, () =>
        resolveCurrentQuinEndpointOrigin({
          get: () => options.settingService.get(),
          envBaseOrigin: options.quinEndpointEnvBaseOrigin,
        }),
      );
      return;
    case DesktopCommandIds.OpenCommunity:
      await openCommunity(
        options.currentApplicationLocale,
        options.logger,
        options.fetchHelpConfig,
      );
      return;
    case DesktopCommandIds.ExportLogs:
      await exportLogs();
      return;
    case DesktopCommandIds.ToggleDevTools:
      targetWindow?.webContents.toggleDevTools();
      return;
    case DesktopCommandIds.OpenResourceManager:
      openResourceManager();
      return;
    case DesktopCommandIds.ToggleQuinStdioTapDevProxy:
      toggleQuinStdioTapDevProxy({
        logger: options.logger,
        updateQuinStdioTapDevMenuState: options.updateQuinStdioTapDevMenuState,
      });
      return;
    case DesktopCommandIds.SetQuinEndpointProduction:
      await setQuinEndpointOverride({
        value: DEFAULT_QUIN_ENDPOINT_ORIGIN,
        settingService: options.settingService,
        onQuinEndpointChanged: options.onQuinEndpointChanged,
        logger: options.logger,
      });
      return;
    case DesktopCommandIds.SetQuinEndpointTest:
      await setQuinEndpointOverride({
        value: TEST_QUIN_ENDPOINT_ORIGIN,
        settingService: options.settingService,
        onQuinEndpointChanged: options.onQuinEndpointChanged,
        logger: options.logger,
      });
      return;
    case DesktopCommandIds.SetQuinEndpointCustom: {
      const current =
        (await options.settingService.get()).quinEndpointOrigin ?? DEFAULT_QUIN_ENDPOINT_ORIGIN;
      const value = await promptCustomQuinEndpoint(targetWindow, current);
      if (!value) {
        return;
      }
      try {
        await setQuinEndpointOverride({
          value,
          settingService: options.settingService,
          onQuinEndpointChanged: options.onQuinEndpointChanged,
          logger: options.logger,
        });
      } catch (error) {
        await showMessageBoxWithOptionalParent(targetWindow, {
          type: "error",
          title: "Quin Work Endpoint",
          message: "Endpoint 无效",
          detail: error instanceof Error ? error.message : String(error),
        });
      }
      return;
    }
    case DesktopCommandIds.ResetQuinEndpoint:
      await setQuinEndpointOverride({
        value: undefined,
        settingService: options.settingService,
        onQuinEndpointChanged: options.onQuinEndpointChanged,
        logger: options.logger,
      });
      return;
    case DesktopCommandIds.ClearAllData:
      await clearCodingPlanWebviewStorage({ logger: options.logger });
      await clearAllDataAndRelaunch({
        credentialsDir: options.credentialsDir,
        logger: options.logger,
      });
      return;
    case DesktopCommandIds.ClearCodingPlanWebviewStorage:
      await clearCodingPlanWebviewStorage({ logger: options.logger });
      return;
    case DesktopCommandIds.GetCuaOsSupport:
      return resolveCuaOsSupport();
  }
}
