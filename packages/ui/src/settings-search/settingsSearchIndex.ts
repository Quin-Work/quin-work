import type { SettingsSectionId } from "@/lib/settingsNavigation.js";

/**
 * 条目的可见条件。由 SettingsPage 按当前平台与能力位传入；
 * workflow 由组件内部读动态工作流灰度快照得出，调用方不需要传。
 */
export interface SettingsSearchAvailability {
  desktop: boolean;
  macDesktop: boolean;
  windowsHost: boolean;
  /** 有托盘驻留能力的桌面端（Windows / Linux）。 */
  tray: boolean;
  /** 非 Windows（macOS / Linux 桌面）专属条目。 */
  notWindows: boolean;
  /** 排除了 Linux 的桌面端：开机自启动依赖 darwin/win32 的登录项 API。 */
  desktopNotLinux: boolean;
  workflow: boolean;
  computerUse: boolean;
}

/*
 * 设置项索引。翻译 key 同时作为稳定定位 id：索引只描述「入口在哪、说明是什么、什么平台可见」，
 * 不持有任何配置值，也不负责渲染。新增固定设置行时在这里登记，并把同一个 id 传给 SettingsRow。
 *
 * 与上游索引的差异均为 Quin 分区结构不同所致，逐条标注：
 *   - 上游把自动归档放在独立的 archives 分区，Quin 的归档开关在「通用」；
 *   - 上游 settings.zcodeInteractionBehavior 在 Quin 对应 settings.quinInteractionBehavior（品牌归一）；
 *   - 上游 settings.mobilePush 在 Quin 没有对应设置行，剔除；settings.pluginAutoRecommendation 已随
 *     插件安装卡片链路补齐（插件发现工具面的开关）。
 */
export const SETTINGS_SEARCH_ITEMS = [
  // ---- 会议助手 ----
  {
    id: "settings.meeting.detectEnabled",
    section: "meeting",
    description: "settings.meeting.detectEnabledHint",
    visibility: "all",
  },
  {
    id: "settings.meeting.systemAudio",
    section: "meeting",
    description: "settings.meeting.systemAudioHint",
    visibility: "all",
  },
  {
    id: "settings.meeting.retention",
    section: "meeting",
    description: "settings.meeting.retentionHint",
    visibility: "all",
  },
  // ---- 通用 ----
  {
    id: "settings.locale",
    section: "general",
    description: "settings.localeDescription",
    visibility: "all",
  },
  {
    id: "settings.interfaceMode",
    section: "general",
    description: "settings.interfaceMode.description",
    visibility: "all",
  },
  {
    id: "settings.terminalProfile",
    section: "general",
    description: "settings.terminalProfileDescription",
    visibility: "all",
  },
  {
    id: "settings.terminalFontFamily",
    section: "general",
    description: "settings.terminalFontFamilyDescription",
    visibility: "all",
  },
  {
    id: "settings.integratedTerminalShell",
    section: "general",
    description: "settings.integratedTerminalShellDescription",
    visibility: "windowsHost",
  },
  {
    id: "settings.httpProxy",
    section: "general",
    description: "settings.httpProxyDescription",
    visibility: "all",
  },
  {
    id: "settings.httpProxyNoProxy",
    section: "general",
    description: "settings.httpProxyNoProxyDescription",
    visibility: "all",
  },
  {
    id: "settings.httpProxyCaCertPath",
    section: "general",
    description: "settings.httpProxyCaCertPathDescription",
    visibility: "all",
  },
  {
    id: "settings.offlineMode",
    section: "general",
    description: "settings.offlineModeDescription",
    visibility: "all",
  },
  {
    id: "settings.networkAllowlist",
    section: "general",
    description: "settings.networkAllowlistDescription",
    visibility: "all",
  },
  {
    id: "settings.desktopChromiumHardwareAcceleration",
    section: "general",
    description: "settings.desktopChromiumHardwareAccelerationDescription",
    visibility: "desktop",
  },
  {
    id: "settings.receivePreviewUpdates",
    section: "general",
    description: "settings.receivePreviewUpdatesDescription",
    visibility: "desktop",
  },
  {
    id: "settings.autoDownloadAndInstallUpdates",
    section: "general",
    description: "settings.autoDownloadAndInstallUpdatesDescription",
    visibility: "desktop",
  },
  {
    id: "settings.notification",
    section: "general",
    description: "settings.notificationDescription",
    visibility: "all",
  },
  {
    id: "settings.notificationSound",
    section: "general",
    description: "settings.notificationSoundDescription",
    visibility: "all",
  },
  {
    id: "settings.closeToTrayOnWindows",
    section: "general",
    description: "settings.closeToTrayUnavailable",
    visibility: "tray",
  },
  {
    id: "settings.autoLaunchOnStartup",
    section: "general",
    description: "settings.autoLaunchOnStartupDescription",
    visibility: "desktopNotLinux",
  },
  {
    id: "settings.keepAwakeWhileRunning",
    section: "general",
    description: "settings.keepAwakeWhileRunningDescription",
    visibility: "desktop",
  },
  {
    id: "settings.taskAutoArchive",
    section: "general",
    description: "settings.taskAutoArchiveDescription",
    visibility: "all",
  },
  {
    id: "settings.taskAutoArchiveDays",
    section: "general",
    description: "settings.taskAutoArchiveDaysDescription",
    visibility: "all",
  },
  {
    id: "settings.dataBaseDir",
    section: "general",
    description: "settings.dataBaseDirDescription",
    visibility: "all",
  },
  {
    id: "settings.onboarding",
    section: "general",
    description: "settings.onboardingDescription",
    visibility: "all",
  },
  {
    id: "chat.officeSuggestions.setting",
    section: "general",
    description: "chat.officeSuggestions.settingDescription",
    visibility: "all",
  },
  // ---- Agent 行为与工具 ----
  {
    id: "settings.toolSearch",
    section: "agentBehavior",
    description: "settings.toolSearchDescription",
    visibility: "all",
  },
  {
    id: "settings.nativeSearchEnhancements",
    section: "agentBehavior",
    description: "settings.nativeSearchEnhancementsDescription",
    visibility: "all",
  },
  {
    id: "settings.totalTokensReminder",
    section: "agentBehavior",
    description: "settings.totalTokensReminderDescription",
    visibility: "all",
  },
  {
    id: "settings.agentAlwaysBackground",
    section: "agentBehavior",
    description: "settings.agentAlwaysBackgroundDescription",
    visibility: "all",
  },
  {
    // Web 远控也能搜到：该行在 Web 上显示本机提示。
    id: "settings.replyLanguage",
    section: "agentBehavior",
    description: "settings.replyLanguageDescription",
    visibility: "all",
  },
  {
    id: "settings.quinInteractionBehavior",
    section: "agentBehavior",
    description: "settings.quinInteractionBehaviorDescription",
    visibility: "all",
  },
  {
    id: "settings.askUserQuestionAutoResolution",
    section: "agentBehavior",
    description: "settings.askUserQuestionAutoResolutionDescription",
    visibility: "all",
  },
  {
    id: "settings.pluginAutoRecommendation",
    section: "agentBehavior",
    description: "settings.pluginAutoRecommendationDescription",
    visibility: "all",
  },
  {
    // 动态工作流行只在灰度快照就绪、且 Host 声明了可选模式时出现，故按能力位可见。
    id: "settings.dynamicWorkflow",
    section: "agentBehavior",
    description: "settings.dynamicWorkflowDescription",
    visibility: "workflow",
  },
  {
    id: "settings.modelIoPersist",
    section: "agentBehavior",
    description: "settings.modelIoPersistDescription",
    visibility: "all",
  },
  {
    id: "settings.modelIoFullRetention",
    section: "agentBehavior",
    description: "settings.modelIoFullRetentionDescription",
    visibility: "all",
  },
  {
    id: "settings.messageStreamShowReasoning",
    section: "agentBehavior",
    description: "settings.messageStreamShowReasoningDescription",
    visibility: "all",
  },
  {
    id: "settings.messageStreamShowTodos",
    section: "agentBehavior",
    description: "settings.messageStreamShowTodosDescription",
    visibility: "all",
  },
  // ---- 外观 ----
  {
    id: "settings.themeMode",
    section: "appearance",
    description: "settings.themeModeDescription",
    visibility: "all",
  },
  {
    // 灰度字体平滑只对本机 macOS 桌面渲染生效，其它平台不渲染该行。
    id: "settings.fontSmoothing",
    section: "appearance",
    description: "settings.fontSmoothingDescription",
    visibility: "macDesktop",
  },
  {
    id: "settings.uiFontSize",
    section: "appearance",
    description: "settings.uiFontSizeDescription",
    visibility: "all",
  },
  {
    id: "settings.lightTheme",
    section: "appearance",
    description: "settings.lightThemeDescription",
    visibility: "all",
  },
  {
    id: "settings.darkTheme",
    section: "appearance",
    description: "settings.darkThemeDescription",
    visibility: "all",
  },
  {
    id: "settings.showLineNumbers",
    section: "appearance",
    description: "settings.showLineNumbersDescription",
    visibility: "all",
  },
  {
    id: "settings.wrapLongLines",
    section: "appearance",
    description: "settings.wrapLongLinesDescription",
    visibility: "all",
  },
  {
    id: "settings.fontSize",
    section: "appearance",
    description: "settings.fontSizeDescription",
    visibility: "all",
  },
  // ---- 浏览器 ----
  {
    id: "settings.browser.control.title",
    section: "browser",
    description: "settings.browser.control.description",
    visibility: "all",
  },
  {
    id: "settings.browser.import.title",
    section: "browser",
    description: "settings.browser.import.description",
    visibility: "notWindows",
  },
  {
    id: "settings.embeddedBrowserAllowInsecureCertificates",
    section: "browser",
    description: "settings.embeddedBrowserAllowInsecureCertificatesDescription",
    visibility: "desktop",
  },
  {
    id: "settings.browser.htmlClickOpensBrowser",
    section: "browser",
    description: "settings.browser.htmlClickOpensBrowserDescription",
    visibility: "desktop",
  },
  {
    id: "settings.browser.otherBrowser.defaultBrowser",
    section: "browser",
    description: "settings.browser.otherBrowser.defaultBrowserDescription",
    visibility: "desktop",
  },
  {
    id: "settings.browser.clearCache.title",
    section: "browser",
    description: "settings.browser.clearCache.description",
    visibility: "all",
  },
  {
    id: "settings.browser.clearAll.title",
    section: "browser",
    description: "settings.browser.clearAll.description",
    visibility: "all",
  },
  // ---- 电脑控制 ----
  {
    id: "settings.computerUse.toggleLabel",
    section: "computerUse",
    description: "settings.computerUse.toggleDescription",
    visibility: "computerUse",
  },
  {
    id: "settings.computerUse.composerEntry.label",
    section: "computerUse",
    description: "settings.computerUse.composerEntry.description",
    visibility: "computerUse",
  },
  // ---- 记忆 ----
  {
    id: "settings.memory.workspaceMemory",
    section: "memory",
    description: "settings.memoryDescription",
    visibility: "all",
  },
] as const satisfies readonly {
  id: string;
  section: SettingsSectionId;
  description: string;
  visibility: "all" | keyof SettingsSearchAvailability;
}[];

export type SettingsSearchId = (typeof SETTINGS_SEARCH_ITEMS)[number]["id"];
