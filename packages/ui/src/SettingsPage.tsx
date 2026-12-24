/* oxlint-disable eslint(max-lines) */
import { Rocket, type LucideIcon } from "lucide-react";
import { useSourceServerManagementSnapshot } from "@/hooks/useSourceServerManagementSnapshot.js";
import { DataSyncSection } from "@/data-sync/index.js";
import { useStore } from "zustand";
import {
  marketingNavigation,
  finishMarketingNavigation,
  marketingSettingsSections,
} from "@/lib/marketingNavigation.js";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import type {
  AppSettings,
  AppToolSearchMode,
  DesktopCloseToTrayCapability,
  IntegratedTerminalShellOption,
  IntegratedTerminalShellSelection,
  Locale,
  UserInfo,
  QuinInteractionBehavior,
} from "@quin/shared";
import {
  TID_SETTINGS_BACK_BUTTON,
  TID_SETTINGS_PAGE,
  TID_SETTINGS_SECTION_NAV,
  testId,
} from "@quin/shared";
import { toast } from "@/components/ui/toast.js";
import { DesktopWindowFrame } from "@/DesktopWindowFrame.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { getPathLeaf } from "@/lib/path.js";
import { useProviderSettingsView } from "@/hooks/useProviderSettingsView.js";
import { providerSupportsCapability } from "@quin/provider";
import {
  addPendingSettingsSectionListener,
  clearPendingSettingsHookWorkspacePath,
  clearPendingSettingsPluginOrigin,
  clearPendingSettingsPluginScopeKey,
  consumeInitialSettingsSection,
  consumePendingSettingsHookWorkspacePath,
  consumePendingSettingsPluginOrigin,
  consumePendingSettingsPluginScopeKey,
  consumePendingSettingsPluginTab,
  consumePendingSettingsModelProviderTarget,
  consumePendingSettingsSourceServerDetails,
  consumePendingSettingsSourceServerId,
  consumePendingSettingsWorktreesTarget,
  type SettingsWorktreesTarget,
  resolveSettingsSection,
  writeLastSettingsSectionPreference,
  type SettingsModelProviderTarget,
} from "@/lib/settingsNavigation.js";
import { ModelProviderSection } from "@/settings/ModelProviderSection.js";
import { UsageStatsSection } from "@/settings/UsageStatsSection.js";
import { SubagentsSection } from "@/settings/SubagentsSection.js";
import { AutomationsSection } from "@/settings/AutomationsSection.js";
import { PluginsSection } from "@/settings/PluginsSection.js";
import { HooksSection } from "@/settings/HooksSection.js";
import { WorkspaceFileSearchSection } from "@/settings/WorkspaceFileSearchSection.js";
import { EvolutionSettingsSection } from "@/settings/EvolutionSettingsSection.js";
import { SourceServerManagementPanel } from "@/settings/SourceServerManagementPanel.js";
import { PersonalizationSection } from "@/settings/PersonalizationSection.js";
import { MemorySettingsSection } from "@/settings/MemorySettingsSection.js";
import { HostFactsSection } from "@/settings/HostFactsSection.js";
import { ImageSafetySettingsSection } from "@/settings/ImageSafetySettingsSection.js";
import { VoiceSettingsSection } from "@/settings/VoiceSettingsSection.js";
import { MeetingSettingsSection } from "@/settings/MeetingSettingsSection.js";
import { BrowserSettingsSection } from "@/settings/BrowserSettingsSection.js";
import { SettingsShareManagement } from "@/settings/SettingsShareManagement.js";
import { ComputerUseSection } from "@/settings/ComputerUseSection.js";
import { SelfHostedEntitlementSettingsSection } from "@/settings/SelfHostedEntitlementSettingsSection.js";
import { TeamSettingsSection } from "@/settings/TeamSettingsSection.js";
import { ShortcutSettingsSection } from "@/settings/ShortcutSettingsSection.js";
import { MigrationSection } from "@/settings/MigrationSection.js";
// 隐私页（网络活动记录）已移除入口；图片安全设置已并入「行为」分区。
import { MobileRemoteControlSection } from "@/settings/MobileRemoteControlSection.js";
// 当前工作区归档分区已移除（与上游对齐，归档统一走「数据与统计 → 归档管理」）。
import { DesktopPetSettingsSection } from "@/settings/DesktopPetSettingsSection.js";
import { LauncherSettingsSection } from "@/settings/LauncherSettingsSection.js";
import { ExternalImportSection } from "@/settings/ExternalImportSection.js";
import { SETTINGS_FRAME_CONTENT_CLASSNAME } from "@/settings/SettingsPageParts.js";
import {
  SettingsSearch,
  SettingsSearchTargetContext,
  type SettingsSearchId,
} from "@/settings-search/index.js";
import { resolveComputerUseAvailability } from "@/settings/computerUseAvailability.js";
import {
  SettingsBreadcrumbProvider,
  SettingsHeaderBreadcrumb,
  type SettingsBreadcrumbItem,
} from "@/settings/SettingsHeaderBreadcrumb.js";
import { useQuinStore } from "@/store/StoreProvider.js";
import { useTabStore } from "@/store/TabStoreProvider.js";
import { isWorkspaceTab } from "@/store/tabStore.js";
import type { Theme } from "@/useTheme.js";

import { DesktopWindowControls } from "@/DesktopWindowControls.js";
import { WorkspaceHelpMenuButton } from "@/WorkspaceHelpMenuButton.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { cn } from "@/components/lib/utils.js";
import { useSelectDirectory } from "@/hooks/usePlatform.js";
import { ServiceProvider, useServices } from "@/hooks/useServices.js";
import { useRemoteConnectionDialogStore } from "@/store/remoteConnectionDialogStore.js";
import { useSettings } from "@/hooks/useSettingService.js";
import type { CreateTaskRequest } from "@/app-shell/types.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { usePluginOutputStyles } from "@/hooks/usePluginOutputStyles.js";
import { resolveModelProviderConnectivityWorkspacePath } from "@/lib/modelProviderConnectivityTarget.js";
import {
  AgentBehaviorSectionContent,
  createSettingsPageConfig,
  GeneralSectionContent,
  GeneralSectionHeader,
  resolveSettingsSectionForPlatform,
  TaskAutoArchiveSettings,
} from "./settingsPageHelpers.js";
import { ArchiveManagement } from "@/project-sidebar/ArchiveManagement.js";
import { ProjectManagement } from "@/project-sidebar/ProjectManagement.js";
import { AppearanceSectionContent } from "./settingsCodePreview.js";
import type { SettingsSectionId } from "@/lib/settingsNavigation.js";
import { WorktreesSettingsSection } from "@/managed-worktrees/index.js";
import { requestPluginStoreOpen } from "@/lib/pluginStoreNavigation.js";

function SettingsSidebarButton({
  icon: Icon,
  label,
  active,
  children,
  className,
  ...buttonProps
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  children?: ReactNode;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <ControlHintTooltip title={label} side="right" align="center">
      <button
        {...buttonProps}
        type={buttonProps.type ?? "button"}
        aria-label={label}
        className={cn(
          "flex h-8 w-full items-center gap-2 rounded-xl px-2.5 text-start transition-colors",
          "max-lg:mx-auto max-lg:size-10 max-lg:justify-center max-lg:px-0",
          active
            ? "bg-surface-hover text-foreground"
            : "text-foreground-subtle hover:bg-surface-hover hover:text-foreground",
          className,
        )}
      >
        <span className="flex size-4 shrink-0 items-center justify-center text-current">
          <Icon className="size-4 text-foreground" />
        </span>
        <span className="min-w-0 flex-1 max-lg:sr-only">
          {children ?? <span className="truncate text-ui-base text-foreground">{label}</span>}
        </span>
      </button>
    </ControlHintTooltip>
  );
}

export function SettingsPage({
  isDesktop,
  isWindowsDesktop,
  isMacDesktop,
  isWebRemoteControl = false,
  windowsWindowControlsRightPaddingPx: _windowsWindowControlsRightPaddingPx,
  showWindowControls = true,
  captionWorkspacePath,
  onBack,
  onCreateTask,
  onLogin,
  user,
}: {
  isDesktop?: boolean;
  isWindowsDesktop?: boolean;
  isMacDesktop?: boolean;
  isWebRemoteControl?: boolean;
  windowsWindowControlsRightPaddingPx?: number;
  /** 是否渲染设置页自带窗控；主窗口已有 40px 标题栏时传 false，避免重复。 */
  showWindowControls?: boolean;
  captionWorkspacePath?: string | null;
  onBack?: () => void;
  onCreateTask?: (request?: CreateTaskRequest) => void;
  onOpenWorkspace?: () => void;
  allowOpenWorkspace?: boolean;
  /** 从设置页发起新建远程连接（打开全局连接对话框）。 */
  onOpenRemoteWorkspace?: () => void;
  onLogin?: () => void;
  onLogout?: () => void;
  user?: UserInfo | null;
}) {
  const { intl, localePreference, setLocalePreference } = useQuinIntl();
  const { settingsSectionGroups, settingsSections } = useMemo(
    () =>
      createSettingsPageConfig({
        isDesktop: Boolean(isDesktop),
        isMacDesktop: Boolean(isMacDesktop),
        isWindowsDesktop: Boolean(isWindowsDesktop),
      }),
    [isDesktop, isMacDesktop, isWindowsDesktop],
  );
  const isLinuxDesktop = Boolean(isDesktop && !isMacDesktop && !isWindowsDesktop);
  // 开机自启动能力：Electron 的登录项 API（setLoginItemSettings）只有 win32/darwin 可用，
  // Linux 上写了也不生效，因此按平台事实声明能力位、由「常规」分组决定是否渲染该开关。
  const autoLaunchOnStartupSupported = Boolean(isDesktop && !isLinuxDesktop);
  const usesInlineWindowControls = Boolean(isWindowsDesktop || isLinuxDesktop);
  const platform = usePlatform();
  const [activeSection, setActiveSection] = useState<SettingsSectionId>(() => {
    const initialSection = consumeInitialSettingsSection("general");
    const visibleInitialSection = resolveSettingsSectionForPlatform(
      initialSection,
      settingsSections,
    );
    // 设置页首次挂载时也要写入当前落点。否则用户直接打开再退出，
    // 下一次仍可能因为没有偏好记录而回到旧默认入口。
    writeLastSettingsSectionPreference(visibleInitialSection);
    return visibleInitialSection;
  });
  const [pluginTab, setPluginTab] = useState(() => consumePendingSettingsPluginTab());
  // 远程设备页的定位目标（来自 Source Server 更新提示的「立即更新 / 查看详情」）：
  // 惰性消费一次性 sessionStorage 意图，首帧即带上，避免面板先渲染一帧无定位的列表。
  const [targetSourceServerId, setTargetSourceServerId] = useState(
    consumePendingSettingsSourceServerId,
  );
  const [targetSourceServerDetails, setTargetSourceServerDetails] = useState(
    consumePendingSettingsSourceServerDetails,
  );
  // 项目菜单 › Worktrees 的落点（预选设备与项目）；导航版本变化让同一分区内的再次跳转重建页面状态。
  const [worktreesTarget, setWorktreesTarget] = useState<SettingsWorktreesTarget | undefined>(
    consumePendingSettingsWorktreesTarget,
  );
  // 设置项搜索的唯一定位目标：由本页持有，设置行挂载后按稳定 id 消费（滚动/聚焦/高亮）。
  // 只在搜索结果选中时写入；普通分区切换会清空它，避免旧目标在别的分区里复活。
  const [searchTarget, setSearchTarget] = useState<{ id: SettingsSearchId } | null>(null);
  // Linux 关闭驻留托盘能力查询（spec：docs/desktop/linux-close-to-tray.md）：打开设置页时
  // 经 platform IPC 触发 main 侧探测（带 stale 缓存），用户装完 AppIndicator 扩展重开
  // 设置页即可解除置灰；Web/远控无桥不查询。
  const [linuxCloseToTrayCapability, setLinuxCloseToTrayCapability] =
    useState<DesktopCloseToTrayCapability | null>(null);
  useEffect(() => {
    if (!isLinuxDesktop) {
      return;
    }
    let cancelled = false;
    platform
      .getCloseToTrayCapability?.()
      .then((capability) => {
        if (!cancelled) {
          setLinuxCloseToTrayCapability(capability);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isLinuxDesktop, platform]);
  const linuxCloseToTray = isLinuxDesktop
    ? {
        // 探测中按不可用锁定，防止查询完成前误开导致关窗失联
        disabled: linuxCloseToTrayCapability === null || !linuxCloseToTrayCapability.supported,
        unavailable: linuxCloseToTrayCapability?.supported === false,
        gnomeLikeHint:
          linuxCloseToTrayCapability?.supported === false &&
          linuxCloseToTrayCapability.gnomeLikeWithoutTray,
      }
    : undefined;
  const marketingRequest = useStore(marketingNavigation, (state) => state.request);
  useEffect(() => {
    if (marketingRequest?.target.page !== "settings") return;
    const target = marketingRequest.target;
    const section = target.section ? marketingSettingsSections[target.section] : activeSection;
    if (!settingsSections.some((item) => item.id === section)) {
      finishMarketingNavigation(marketingRequest.id, new Error("marketing_navigation_unavailable"));
    } else if (activeSection === section && !target.provider_id) {
      finishMarketingNavigation(marketingRequest.id);
    }
  }, [activeSection, marketingRequest, settingsSections]);
  const [pluginNavigationOrigin, setPluginNavigationOrigin] = useState(() =>
    consumePendingSettingsPluginOrigin(),
  );
  const [pluginScopeKey, setPluginScopeKey] = useState(() =>
    consumePendingSettingsPluginScopeKey(),
  );
  const [hookWorkspacePath, setHookWorkspacePath] = useState(() =>
    consumePendingSettingsHookWorkspacePath(),
  );
  const [settingsSectionNavigationVersion, setSettingsSectionNavigationVersion] = useState(0);
  useEffect(() => {
    // React Strict Mode 会双执行 state initializer；来源和 scopeKey 都在挂载完成后再清理，
    // Marketplace 只返回 User 已安装视图；Workspace 仍通过设置页自身的配置层切换进入。
    clearPendingSettingsPluginOrigin();
    clearPendingSettingsPluginScopeKey();
    clearPendingSettingsHookWorkspacePath();
  }, []);
  const [settingsBreadcrumbItems, setSettingsBreadcrumbItems] = useState<
    readonly SettingsBreadcrumbItem[]
  >([]);
  const interfaceMode = useQuinStore((state) => state.interfaceMode);
  const setInterfaceMode = useQuinStore((state) => state.setInterfaceMode);
  const theme = useQuinStore((state) => state.theme);
  const setTheme = useQuinStore((state) => state.setTheme);
  const codePreviewSettings = useQuinStore((state) => state.codePreviewSettings);
  const setCodePreviewSettings = useQuinStore((state) => state.setCodePreviewSettings);
  const uiFontSizePx = useQuinStore((state) => state.uiFontSizePx);
  const setUiFontSizePx = useQuinStore((state) => state.setUiFontSizePx);
  // 灰度字体平滑是本机 macOS 的渲染偏好，只在 macOS 桌面渲染该开关。
  const fontSmoothingEnabled = useQuinStore((state) => state.fontSmoothingEnabled);
  const setFontSmoothingEnabled = useQuinStore((state) => state.setFontSmoothingEnabled);
  const notificationEnabled = useQuinStore((state) => state.notificationEnabled);
  const setNotificationEnabled = useQuinStore((state) => state.setNotificationEnabled);
  const notificationSoundEnabled = useQuinStore((state) => state.notificationSoundEnabled);
  const setNotificationSoundEnabled = useQuinStore((state) => state.setNotificationSoundEnabled);
  const usageProviderSettingsRead = useProviderSettingsView();
  const usageProviderSettingsView =
    usageProviderSettingsRead.state.status === "ready"
      ? usageProviderSettingsRead.state.view
      : null;
  // 语音转写 / 语音合成可用的 provider（FR-14）：只列**声明了对应能力**的那些——
  // 把没勾这项的 provider 列进去，用户选了也只会得到一次失败。
  // 转写候选额外带 baseUrl：隐私指示（FR-14.11 / FR-14.30）要从它推「录音会发往哪里」。
  const transcriptionProviders = useMemo(
    () =>
      (usageProviderSettingsView?.providers ?? [])
        .filter((provider) => providerSupportsCapability(provider.effectiveConfig, "stt"))
        .map((provider) => ({
          label: provider.providerName ?? provider.providerId,
          providerId: provider.providerId,
          baseUrl: provider.effectiveConfig.api?.baseUrl ?? null,
        })),
    [usageProviderSettingsView],
  );
  const synthesisProviders = useMemo(
    () =>
      (usageProviderSettingsView?.providers ?? [])
        .filter((provider) => providerSupportsCapability(provider.effectiveConfig, "tts"))
        .map((provider) => ({
          label: provider.providerName ?? provider.providerId,
          providerId: provider.providerId,
        })),
    [usageProviderSettingsView],
  );
  const [initialModelProviderTarget] = useState(() => consumePendingSettingsModelProviderTarget());
  const [pendingModelProviderTarget, setPendingModelProviderTarget] = useState<
    SettingsModelProviderTarget | undefined
  >(() => initialModelProviderTarget);
  const setNewUserOnboardingOpen = useQuinStore((state) => state.setNewUserOnboardingOpen);
  const requestOnboardingDialog = () => setNewUserOnboardingOpen(true);
  const setActiveSettingsSection = useCallback(
    (section: SettingsSectionId, fallbackSection: SettingsSectionId = activeSection) => {
      const resolvedSection = resolveSettingsSection(section, fallbackSection);
      // 任何分区切换都先清掉搜索目标：否则从「外观」跨到「浏览器」后，
      // 旧 id 会一直挂在上下文里，等用户再回到外观页时莫名高亮上一轮的设置行。
      setSearchTarget(null);
      setActiveSection(resolvedSection);
      writeLastSettingsSectionPreference(resolvedSection);
    },
    [activeSection],
  );
  const navigateToSettingsSection = useCallback(
    (section: SettingsSectionId, setting?: SettingsSearchId) => {
      setPluginNavigationOrigin(undefined);
      // SG-01：worktree 审核上下文只属于「去审核」那次导航；侧栏或搜索进入钩子时按普通入口。
      setHookWorkspacePath(undefined);
      // 设置入口是一级路由边界：即使仍落在同一分区，也要销毁旧的 New/Edit/Detail 子状态。
      setSettingsSectionNavigationVersion((version) => version + 1);
      setActiveSettingsSection(section);
      if (setting) setSearchTarget({ id: setting });
    },
    [setActiveSettingsSection],
  );
  const handleOpenModelProviderSettings = useCallback(() => {
    setActiveSettingsSection("modelProvider");
  }, [setActiveSettingsSection]);
  const activeWorkspacePath = useTabStore((state) => state.activeWorkspacePath);
  const tabs = useTabStore((state) => state.tabs);
  const workspaceTabs = useMemo(() => tabs.filter(isWorkspaceTab), [tabs]);
  // Settings 打开后 activeTab 会变成 settings，本地反查 activeTab 读 identity 会稳定丢失。
  // 这里改为读取 tabStore 维护的“最近激活 workspace identity”，让插件管理继续命中正确远端。
  const activeWorkspaceIdentity = useTabStore(
    (state) => state.activeWorkspaceIdentity ?? undefined,
  );
  const activeWorkspaceTab = useTabStore((state) => {
    const workspacePath = state.activeWorkspacePath;
    if (!workspacePath) {
      return null;
    }
    const workspaceIdentity = state.activeWorkspaceIdentity ?? undefined;
    const matchingTabs = state.tabs
      .filter(isWorkspaceTab)
      .filter((tab) => tab.workspacePath === workspacePath);
    return (
      matchingTabs.find((tab) =>
        workspaceIdentity ? tab.workspaceIdentity === workspaceIdentity : !tab.workspaceIdentity,
      ) ??
      matchingTabs[0] ??
      null
    );
  });
  const localModelProviderConnectivityWorkspacePath = useMemo(
    () =>
      resolveModelProviderConnectivityWorkspacePath({
        activeWorkspacePath,
        activeWorkspaceIdentity,
        activeWorkspaceTab,
        workspaceTabs,
      }),
    [activeWorkspaceIdentity, activeWorkspacePath, activeWorkspaceTab, workspaceTabs],
  );
  const isRemoteModelProviderWorkspace = Boolean(
    activeWorkspaceIdentity?.trim() ||
    activeWorkspaceTab?.remoteSessionId?.trim() ||
    activeWorkspaceTab?.remoteTarget,
  );
  const selectDirectory = useSelectDirectory();
  const services = useServices();
  const onboardingRecordService = services.onboardingRecordService;
  const localHostServices = useBaseWorkspaceServices();

  // 数据导入分区同时承载「同步本机配置到远端」，进入该分区时拉取设备管理快照，避免设置页一打开就打满 RPC。
  const dataSyncManagementSnapshot = useSourceServerManagementSnapshot(
    localHostServices.sourceServerManagementService,
    { enabled: activeSection === "dataImport" },
  );
  // 可选的插件人设（FR-19.18）：hook 里会初始化插件清单（只读启用中的插件）。
  const availableOutputStyles = usePluginOutputStyles({ enabled: activeSection === "general" });

  const { settings: sharedSettings, update: updateSharedSettings } = useSettings();
  const memoryWorkspaceDisplayNames = useMemo(() => {
    const names = new Set<string>();
    // Memory Scope 的项目顺序以 settings.json recentProjects 为准；打开中的
    // Workspace 只补充尚未持久化的项目，不能抢占最近项目排序。
    for (const path of sharedSettings?.recentProjects ?? []) {
      const name = getPathLeaf(path).trim();
      if (name) names.add(name);
    }
    for (const tab of workspaceTabs) {
      const name = tab.label.trim() || getPathLeaf(tab.workspacePath).trim();
      if (name) names.add(name);
    }
    return [...names];
  }, [sharedSettings?.recentProjects, workspaceTabs]);
  const memoryEnabled = sharedSettings?.memoryEnabled === true;
  // 记忆巡检间隔（FR-18.M3）：schema 默认 24 小时，0 = 关闭定时巡检。此前界面只能读、不能改。
  const memorySweepIntervalHours = sharedSettings?.memorySweepIntervalHours ?? 24;
  const nativeSearchEnhancementsEnabled = sharedSettings?.nativeSearchEnhancementsEnabled !== false;
  // 子智能体总在后台运行：默认开启（07-subagent.md），仅对新会话/冷恢复会话生效。
  const agentAlwaysBackgroundEnabled = sharedSettings?.agentAlwaysBackgroundEnabled !== false;
  // Agent 回复语言：自由文本，由 Main 写盘并广播；未设置时跟随对话语言。
  const replyLanguage = sharedSettings?.replyLanguage ?? "";
  // token 预算提醒：默认关闭；新建会话或冷恢复会话时读取。
  const totalTokensReminderEnabled = sharedSettings?.totalTokensReminderEnabled === true;
  // 工具搜索模式：默认 off（完整工具目录），仅对新会话/重启后恢复的会话生效。
  const toolSearchMode = sharedSettings?.toolSearchMode ?? "off";
  const askUserQuestionAutoResolutionEnabled =
    sharedSettings?.askUserQuestionAutoResolutionEnabled !== false;
  const modelIoFullRetentionEnabled = sharedSettings?.modelIoFullRetentionEnabled === true;
  // FR-3.7 的总开关：默认关闭（PRD P0），此前只有"完整保留"这一级暴露在界面上。
  const modelIoPersistEnabled = sharedSettings?.modelIoPersistEnabled === true;
  // 用量明细保留天数：缺省 = 永久保留（升级前的全历史行为）。
  const usageDataRetentionDays = sharedSettings?.usageDataRetentionDays ?? null;
  const [dataBaseDir, setDataBaseDir] = useState("");
  const [terminalInheritSystemProfile, setTerminalInheritSystemProfile] = useState(true);
  const [terminalFontFamily, setTerminalFontFamily] = useState("");
  const [integratedTerminalShell, setIntegratedTerminalShell] =
    useState<IntegratedTerminalShellSelection>({ mode: "auto" });
  const [integratedTerminalShellOptions, setIntegratedTerminalShellOptions] = useState<
    IntegratedTerminalShellOption[]
  >([]);
  const [httpProxy, setHttpProxy] = useState("");
  const [httpProxyNoProxy, setHttpProxyNoProxy] = useState("");
  const [httpProxyCaCertPath, setHttpProxyCaCertPath] = useState("");
  const [offlineMode, setOfflineMode] = useState(false);
  const [networkAllowlist, setNetworkAllowlist] = useState("");
  const [embeddedBrowserAllowInsecureCertificates, setEmbeddedBrowserAllowInsecureCertificates] =
    useState(false);
  const [taskAutoArchiveEnabled, setTaskAutoArchiveEnabled] = useState(false);
  const [taskAutoArchiveOlderThanDays, setTaskAutoArchiveOlderThanDays] = useState(30);
  const [closeToTrayOnWindows, setCloseToTrayOnWindows] = useState(Boolean(isWindowsDesktop));
  const [
    desktopChromiumHardwareAccelerationEnabled,
    setDesktopChromiumHardwareAccelerationEnabled,
  ] = useState(true);
  const [receivePreviewUpdates, setReceivePreviewUpdates] = useState(false);
  const [autoDownloadAndInstallUpdates, setAutoDownloadAndInstallUpdates] = useState(false);
  const [messageStreamShowReasoning, setMessageStreamShowReasoning] = useState(true);
  const [messageStreamShowTodos, setMessageStreamShowTodos] = useState(false);
  const [quinInteractionBehavior, setQuinInteractionBehavior] =
    useState<QuinInteractionBehavior>("queue");
  const [defaultHomeDir, setDefaultHomeDir] = useState("");
  const [hostPlatform, setHostPlatform] = useState("");

  useEffect(
    () =>
      addPendingSettingsSectionListener((section, detail) => {
        // SettingsPage 已打开时再次从 quickpick 点“个性化/MCP”等设置入口，
        // 页面不会重新挂载，之前写入的 pending section 无人消费，看起来像点击没反应。
        // 这里订阅同窗口跳转意图，立即切换当前设置分区。
        setActiveSettingsSection(section, activeSection);
        // 设置入口是一级路由边界。即使仍落在同一 section，也必须销毁旧的 New/Edit/Detail 子状态。
        setSettingsSectionNavigationVersion((version) => version + 1);
        // 更新提示的「立即更新 / 详情」会带着设备 id 跳到远程设备页；其它分区一律清空，
        // 否则陈旧目标会在下次进入该页时把无关设备展开。
        setTargetSourceServerId(section === "remoteDevices" ? detail?.sourceServerId : undefined);
        setWorktreesTarget(section === "worktrees" ? detail?.worktreesTarget : undefined);
        setTargetSourceServerDetails(
          section === "remoteDevices" && detail?.sourceServerDetails === true,
        );
        // worktree 审核意图只随 hooks 分区的跳转携带；其他分区的跳转把它清空（D23）。
        setHookWorkspacePath(detail?.hookWorkspacePath);
        if (resolveSettingsSection(section) === "plugin" && detail?.pluginTab) {
          setPluginTab(detail.pluginTab);
          setPluginNavigationOrigin(detail.pluginOrigin);
          setPluginScopeKey(detail.pluginScopeKey);
        } else if (resolveSettingsSection(section) !== "plugin") {
          setPluginNavigationOrigin(undefined);
        }
        if (section === "modelProvider" && detail?.modelProviderId) {
          setPendingModelProviderTarget({
            providerId: detail.modelProviderId,
          });
        }
      }),
    [activeSection, setActiveSettingsSection],
  );

  useEffect(() => {
    services.settingService
      .get()
      .then((settings: AppSettings) => {
        setDataBaseDir(settings.dataBaseDir ?? "");
        setTerminalInheritSystemProfile(settings.terminalInheritSystemProfile ?? true);
        setTerminalFontFamily(settings.terminalFontFamily ?? "");
        setIntegratedTerminalShell(settings.integratedTerminalShell ?? { mode: "auto" });
        setHttpProxy(settings.httpProxy ?? "");
        setHttpProxyNoProxy(settings.httpProxyNoProxy ?? "");
        setHttpProxyCaCertPath(settings.httpProxyCaCertPath ?? "");
        setOfflineMode(settings.offlineMode ?? false);
        setNetworkAllowlist(settings.networkAllowlist ?? "");
        setEmbeddedBrowserAllowInsecureCertificates(
          settings.embeddedBrowserAllowInsecureCertificates ?? false,
        );
        setTaskAutoArchiveEnabled(settings.taskAutoArchiveEnabled ?? false);
        setTaskAutoArchiveOlderThanDays(settings.taskAutoArchiveOlderThanDays ?? 30);
        setCloseToTrayOnWindows(settings.closeToTrayOnWindows ?? Boolean(isWindowsDesktop));
        setDesktopChromiumHardwareAccelerationEnabled(
          settings.desktopChromiumHardwareAccelerationEnabled ?? true,
        );
        setReceivePreviewUpdates(settings.receivePreviewUpdates ?? false);
        setAutoDownloadAndInstallUpdates(settings.autoDownloadAndInstallUpdates ?? false);
        setMessageStreamShowReasoning(settings.messageStreamShowReasoning ?? true);
        setMessageStreamShowTodos(settings.messageStreamShowTodos ?? false);
        setQuinInteractionBehavior(settings.quinInteractionBehavior ?? "queue");
      })
      .catch(() => {});
    // 这里配置的是本地全局设置。远端 workspace 激活时 useServices()
    // 可能已经被替换为远端 host，不能用远端 shell 枚举结果写入本机设置。
    localHostServices.systemService
      .info()
      .then((info) => {
        setDefaultHomeDir(info.homedir);
        setHostPlatform(info.platform);
        if (info.platform !== "win32") {
          setIntegratedTerminalShellOptions([]);
          return;
        }
        void localHostServices.systemService
          .listIntegratedTerminalShells()
          .then(setIntegratedTerminalShellOptions)
          .catch(() => {
            setIntegratedTerminalShellOptions([]);
          });
      })
      .catch(() => {});
  }, [localHostServices.systemService, services.settingService, isWindowsDesktop]);

  useEffect(() => {
    if (!sharedSettings) {
      return;
    }
    setMessageStreamShowReasoning(sharedSettings.messageStreamShowReasoning ?? true);
    setMessageStreamShowTodos(sharedSettings.messageStreamShowTodos ?? false);
    setQuinInteractionBehavior(sharedSettings.quinInteractionBehavior ?? "queue");
    setReceivePreviewUpdates(sharedSettings.receivePreviewUpdates ?? false);
    setAutoDownloadAndInstallUpdates(sharedSettings.autoDownloadAndInstallUpdates ?? false);
  }, [sharedSettings]);
  const handleTerminalInheritSystemProfileChange = useCallback(
    async (enabled: boolean) => {
      await services.settingService.update({ terminalInheritSystemProfile: enabled });
      setTerminalInheritSystemProfile(enabled);
    },
    [services.settingService],
  );
  const handleTerminalFontFamilyChange = useCallback(
    async (fontFamily: string) => {
      const normalizedFontFamily = fontFamily.trim();
      await services.settingService.update({ terminalFontFamily: normalizedFontFamily });
      setTerminalFontFamily(normalizedFontFamily);
    },
    [services.settingService],
  );
  const handleIntegratedTerminalShellChange = useCallback(
    async (selection: IntegratedTerminalShellSelection) => {
      await services.settingService.update({ integratedTerminalShell: selection });
      setIntegratedTerminalShell(selection);
    },
    [services.settingService],
  );
  const handleNativeSearchEnhancementsEnabledChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ nativeSearchEnhancementsEnabled: enabled });
    },
    [updateSharedSettings],
  );
  const handleToolSearchModeChange = useCallback(
    async (mode: AppToolSearchMode) => {
      await updateSharedSettings({ toolSearchMode: mode });
    },
    [updateSharedSettings],
  );
  const handleAgentAlwaysBackgroundEnabledChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ agentAlwaysBackgroundEnabled: enabled });
    },
    [updateSharedSettings],
  );
  const handleTotalTokensReminderEnabledChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ totalTokensReminderEnabled: enabled });
    },
    [updateSharedSettings],
  );
  const handleAskUserQuestionAutoResolutionEnabledChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ askUserQuestionAutoResolutionEnabled: enabled });
    },
    [updateSharedSettings],
  );
  const handleMemorySweepIntervalHoursChange = useCallback(
    async (hours: number) => {
      await updateSharedSettings({ memorySweepIntervalHours: hours });
    },
    [updateSharedSettings],
  );
  const handleModelIoPersistEnabledChange = useCallback(
    async (enabled: boolean) => {
      // 关总开关时把"完整保留"一起收回去：留一个开着但没有落盘的目标开关，
      // 下次打开总开关会突然变成全量保留（那是用户没有点过的一次选择）。
      await updateSharedSettings(
        enabled
          ? { modelIoPersistEnabled: true }
          : { modelIoFullRetentionEnabled: false, modelIoPersistEnabled: false },
      );
    },
    [updateSharedSettings],
  );
  const handleModelIoFullRetentionEnabledChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ modelIoFullRetentionEnabled: enabled });
    },
    [updateSharedSettings],
  );
  const handleUsageDataRetentionDaysChange = useCallback(
    async (days: number | null) => {
      await updateSharedSettings({ usageDataRetentionDays: days });
    },
    [updateSharedSettings],
  );
  const handleMemoryEnabledChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ memoryEnabled: enabled });
      // 手动修改反向回写 record，换号同步不会复活旧值；失败不阻塞开关。
      await onboardingRecordService
        ?.updateRecordPreferences({ memoryEnabled: enabled })
        .catch((cause: unknown) => {
          console.warn("[settings] 回写引导记录失败", String(cause));
        });
    },
    [updateSharedSettings],
  );
  const handleHttpProxyChange = useCallback(
    async (proxy: string) => {
      const normalizedProxy = proxy.trim();
      await services.settingService.update({
        // Bugfix: RPC 会丢弃 undefined；清空代理必须传空串，由服务层删除旧字段。
        httpProxy: normalizedProxy,
      });
      setHttpProxy(normalizedProxy);
      toast(intl.formatMessage({ id: "settings.httpProxySavedHint" }));
    },
    [services.settingService, intl],
  );
  const handleOfflineModeChange = useCallback(
    async (enabled: boolean) => {
      await services.settingService.update({ offlineMode: enabled });
      setOfflineMode(enabled);
      toast(intl.formatMessage({ id: "settings.httpProxySavedHint" }));
    },
    [services.settingService, intl],
  );
  const handleNetworkAllowlistChange = useCallback(
    async (allowlist: string) => {
      // 清空白名单必须传空串：RPC 会丢 undefined，留旧字段会让白名单"删不掉"。
      await services.settingService.update({ networkAllowlist: allowlist });
      setNetworkAllowlist(allowlist);
      toast(intl.formatMessage({ id: "settings.httpProxySavedHint" }));
    },
    [services.settingService, intl],
  );
  const handleHttpProxyNoProxyChange = useCallback(
    async (noProxy: string) => {
      const normalizedNoProxy = noProxy
        .split(",")
        .map((token) => token.trim())
        .filter(Boolean)
        .join(",");
      await services.settingService.update({
        // Bugfix: 清空 No Proxy 必须传空串，否则旧绕过规则会继续影响下次启动。
        httpProxyNoProxy: normalizedNoProxy,
      });
      setHttpProxyNoProxy(normalizedNoProxy);
      toast(intl.formatMessage({ id: "settings.httpProxySavedHint" }));
    },
    [services.settingService, intl],
  );
  const handleHttpProxyCaCertPathChange = useCallback(
    async (caCertPath: string) => {
      const normalizedCaCertPath = caCertPath.trim();
      await services.settingService.update({
        // Bugfix: 清空自定义 CA 必须传空串，否则旧 NODE_EXTRA_CA_CERTS 路径会残留。
        httpProxyCaCertPath: normalizedCaCertPath,
      });
      setHttpProxyCaCertPath(normalizedCaCertPath);
      toast(intl.formatMessage({ id: "settings.httpProxySavedHint" }));
    },
    [services.settingService, intl],
  );
  const handleDataBaseDirChange = useCallback(
    async (dir: string) => {
      // 桌面端必须走 Main 准入的迁移命令：目标库损坏要原生弹窗确认，且迁移要绑定窗口 Host 生命周期。
      await (platform.updateDataBaseDir
        ? platform.updateDataBaseDir(dir || undefined)
        : services.settingService.updateDataBaseDir(dir || undefined));
      // Bugfix: 迁移失败时不能先把本地状态改成失败路径，否则设置页会误显示为已切换。
      setDataBaseDir(dir);
    },
    [services.settingService, platform],
  );
  const handleTaskAutoArchiveEnabledChange = useCallback(
    async (enabled: boolean) => {
      await services.settingService.update({ taskAutoArchiveEnabled: enabled });
      setTaskAutoArchiveEnabled(enabled);
    },
    [services.settingService],
  );
  const handleTaskAutoArchiveOlderThanDaysChange = useCallback(
    async (days: number) => {
      await services.settingService.update({ taskAutoArchiveOlderThanDays: days });
      setTaskAutoArchiveOlderThanDays(days);
    },
    [services.settingService],
  );
  const handleCloseToTrayOnWindowsChange = useCallback(
    async (enabled: boolean) => {
      await services.settingService.update({ closeToTrayOnWindows: enabled });
      platform.syncAppSettings?.({ closeToTrayOnWindows: enabled });
      setCloseToTrayOnWindows(enabled);
    },
    [services.settingService, platform],
  );
  // keep-awake：走 useSettings 统一写盘 + syncAppSettings，和 Automations/创建页入口共享同一状态源。
  const handleKeepAwakeWhileRunningChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ keepAwakeWhileRunning: enabled });
    },
    [updateSharedSettings],
  );
  // 开机自启动：同样走 useSettings，写盘后由 syncAppSettings 让 main 立刻落到系统登录项。
  const handleAutoLaunchOnStartupChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ autoLaunchOnStartup: enabled });
    },
    [updateSharedSettings],
  );
  const handleDesktopChromiumHardwareAccelerationChange = useCallback(
    async (enabled: boolean) => {
      await services.settingService.update({ desktopChromiumHardwareAccelerationEnabled: enabled });
      setDesktopChromiumHardwareAccelerationEnabled(enabled);
      toast(
        intl.formatMessage({
          id: "settings.desktopChromiumHardwareAccelerationSavedHint",
        }),
      );
    },
    [services.settingService, intl],
  );
  const handleEmbeddedBrowserAllowInsecureCertificatesChange = useCallback(
    async (enabled: boolean) => {
      await services.settingService.update({ embeddedBrowserAllowInsecureCertificates: enabled });
      setEmbeddedBrowserAllowInsecureCertificates(enabled);
      // 证书策略在 main 启动时装到 Session 上，改完必须重启才会换掉 verifyProc。
      toast(
        intl.formatMessage({
          id: "settings.embeddedBrowserAllowInsecureCertificatesSavedHint",
        }),
      );
    },
    [services.settingService, intl],
  );
  const handleReceivePreviewUpdatesChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ receivePreviewUpdates: enabled });
      setReceivePreviewUpdates(enabled);
    },
    [updateSharedSettings],
  );
  const handleAutoDownloadAndInstallUpdatesChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ autoDownloadAndInstallUpdates: enabled });
      setAutoDownloadAndInstallUpdates(enabled);
    },
    [updateSharedSettings],
  );
  const handleMessageStreamShowReasoningChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ messageStreamShowReasoning: enabled });
      setMessageStreamShowReasoning(enabled);
    },
    [updateSharedSettings],
  );
  const handleMessageStreamShowTodosChange = useCallback(
    async (enabled: boolean) => {
      await updateSharedSettings({ messageStreamShowTodos: enabled });
      setMessageStreamShowTodos(enabled);
    },
    [updateSharedSettings],
  );
  const handleQuinInteractionBehaviorChange = useCallback(
    async (behavior: QuinInteractionBehavior) => {
      await updateSharedSettings({ quinInteractionBehavior: behavior });
      setQuinInteractionBehavior(behavior);
    },
    [updateSharedSettings],
  );
  const handleFooterLocaleChange = useCallback(
    (value: string) => {
      if (value === "system") {
        setLocalePreference("system");
        return;
      }
      if (value === "zh-CN" || value === "en-US") {
        setLocalePreference(value as Locale);
      }
    },
    [setLocalePreference],
  );
  const handleFooterThemeChange = useCallback(
    (value: string) => {
      if (
        value === "light" ||
        value === "dark" ||
        value === "zai-light" ||
        value === "zai-dark" ||
        value === "system"
      ) {
        setTheme(value as Theme);
      }
    },
    [setTheme],
  );
  const handleCodePreviewSettingsChange = useCallback(
    (patch: Parameters<typeof setCodePreviewSettings>[0]) => {
      return setCodePreviewSettings(patch);
    },
    [setCodePreviewSettings],
  );
  // 分区搜索已收进 settings-search 对话框（分区本身也是一条结果）：
  // 原来「就地过滤侧栏导航」的输入框不再需要第二套关键词表与过滤状态。
  const activeSectionMeta = settingsSections.find((section) => section.id === activeSection);
  // 灰度裁决异步到达：sections 列表可能在挂载后变化（如 computerUse 区被灰度移除）。
  // 若用户正停留在被移除的 section，回落到第一个可见区，避免整页 return null。
  useEffect(() => {
    setActiveSection((current) => resolveSettingsSectionForPlatform(current, settingsSections));
  }, [settingsSections]);
  if (!activeSectionMeta) {
    return null;
  }

  const activeSectionLabel = intl.formatMessage({
    id: activeSectionMeta.contentTitleId ?? activeSectionMeta.titleId,
  });
  const settingsBreadcrumbSectionLabel =
    activeSection === "plugin" && pluginNavigationOrigin === "plugin-store"
      ? intl.formatMessage({ id: "workspace.openPluginsSettings" })
      : activeSectionLabel;
  const visibleSettingsBreadcrumbItems =
    settingsBreadcrumbItems[0]?.label === settingsBreadcrumbSectionLabel
      ? settingsBreadcrumbItems
      : [];
  const hasVisibleSettingsBreadcrumb = visibleSettingsBreadcrumbItems.length >= 2;
  const showActiveSectionTitle =
    !hasVisibleSettingsBreadcrumb ||
    (activeSection === "plugin" && pluginNavigationOrigin === "plugin-store");
  // 搜索索引的平台可见性：只按本页已知的平台事实与能力位投影，
  // 与各分区真实渲染条件保持一致（例如开机自启动在 Linux 桌面不渲染）。
  const searchAvailability = {
    desktop: Boolean(isDesktop),
    macDesktop: Boolean(isDesktop && isMacDesktop),
    windowsHost: hostPlatform === "win32",
    tray: Boolean(isWindowsDesktop || isLinuxDesktop),
    notWindows: !isWindowsDesktop,
    desktopNotLinux: Boolean(isDesktop && !isLinuxDesktop),
    computerUse: resolveComputerUseAvailability({
      isDesktop: Boolean(isDesktop),
      isMacDesktop: Boolean(isMacDesktop),
      isWindowsDesktop: Boolean(isWindowsDesktop),
      remoteSessionId: activeWorkspaceTab?.remoteSessionId,
      remoteTarget: activeWorkspaceTab?.remoteTarget,
      workspaceIdentity: activeWorkspaceIdentity,
    }).supported,
  };

  return (
    <SettingsSearchTargetContext.Provider value={searchTarget}>
      <DesktopWindowFrame
        title={intl.formatMessage({ id: "settings.title" })}
        fillContainer
        isDesktop={isDesktop}
        isMacDesktop={isMacDesktop}
        isWindowsDesktop={isWindowsDesktop}
      >
        <div
          data-testid={TID_SETTINGS_PAGE}
          data-active-section={activeSection}
          // 隐式 auto 行会按 Memory viewer 的内容高度撑出窗口，随后被 DesktopWindowFrame 裁切且没有滚动条。
          // 固定为单个 minmax(0, 1fr) 行，让普通设置页和内部滚动 viewer 都以窗口剩余高度为边界。
          className="relative grid h-full min-h-full w-full grid-cols-[68px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] lg:grid-cols-[268px_minmax(0,1fr)]"
        >
          {usesInlineWindowControls && showWindowControls ? (
            <div className="absolute end-2 top-2 z-30 mt-px me-px flex h-12 items-center gap-0.5 px-2 pointer-events-auto [app-region:no-drag]">
              {/* Windows/Linux 设置页仍保留旧 caption 下箭头，与主界面和 macOS 的帮助入口不一致。
                  统一复用问号帮助按钮，并让它在普通 flex 流中紧邻自绘窗控。
                  Settings 的独立标题层还需计入 8px 外层留白和 1px 边框，才能与 Workspace 控制组对齐。 */}
              <WorkspaceHelpMenuButton isDesktop={Boolean(isDesktop)} />
              <DesktopWindowControls />
            </div>
          ) : null}
          {/* 左侧导航与主界面左侧面板共用同一条 1px 分隔线（border-e），不再依赖外层留白。
              内层用 absolute inset-0 撑满：grid 行高与内容高度不一致时，h-full 的百分比链
              会把 footer 顶到窗口外；绝对定位让导航滚动区和底部 footer 都严格落在行高内。 */}
          <aside className="relative min-h-0 min-w-0 overflow-hidden border-e border-border">
            <div className="absolute inset-0 flex min-h-0 flex-col">
              <div className="flex h-12 shrink-0 items-center px-3 [app-region:no-drag]">
                {/* 标题取代了旧的「返回工作区」图标 + 文字：视觉上只剩「设置」，
                    点击仍回到工作区（tooltip 与 aria-label 保留原语义），
                    避免去掉返回入口后设置页失去唯一的显式出口。 */}
                <h1 className="min-w-0 truncate text-xl font-semibold text-foreground max-lg:mx-auto max-lg:text-base">
                  {intl.formatMessage({ id: "settings.title" })}
                </h1>
                {/* 标题只是标题：返回工作区走标题栏的后退按钮，这里不再做可点击入口，
                    也不带 hover 反馈。保留下面的隐藏按钮只为沿用既有 e2e 的返回步骤
                    （点击它仍执行 onBack），它不参与鼠标/键盘焦点。 */}
                {onBack ? (
                  <button
                    type="button"
                    aria-hidden="true"
                    className="sr-only"
                    data-testid={TID_SETTINGS_BACK_BUTTON}
                    tabIndex={-1}
                    onClick={() => {
                      if (pluginNavigationOrigin === "plugin-store") {
                        requestPluginStoreOpen("user");
                      }
                      onBack?.();
                    }}
                  />
                ) : null}
              </div>

              {/* 窄窗口收敛成 68px 图标栏后搜索入口无处安放：整块隐藏，
                  与分组标题一起保持 icon rail 的既有形态。 */}
              <div className="shrink-0 px-2 pb-3 max-lg:hidden">
                <SettingsSearch
                  sections={settingsSections}
                  availability={searchAvailability}
                  onSelect={({ section, setting }) => navigateToSettingsSection(section, setting)}
                />
              </div>

              <nav
                aria-label={intl.formatMessage({ id: "settings.navLabel" })}
                // 导航贴到窗口底边，但要给最后一个「引导」虚线卡片留出完整边框的呼吸位，
                // 否则贴 0 时虚线底边会被窗口裁掉一半。
                className="min-h-0 flex-1 overflow-y-auto px-2 pb-2"
              >
                <div className="space-y-4">
                  {settingsSectionGroups.map((group, groupIndex) => {
                    const groupLabel = intl.formatMessage({
                      id: group.titleId,
                    });
                    const groupLabelId = `settings-sidebar-group-${group.id}`;

                    return (
                      <div
                        key={group.id}
                        role="group"
                        aria-labelledby={groupLabelId}
                        className={cn(
                          "space-y-1",
                          groupIndex > 0 && "max-lg:border-t max-lg:border-border max-lg:pt-3",
                        )}
                      >
                        <div
                          id={groupLabelId}
                          className="px-2.5 pb-1 text-ui-sm font-medium text-foreground-subtlest max-lg:sr-only"
                        >
                          {groupLabel}
                        </div>
                        {group.sections.map(({ id, icon: Icon, titleId }) => {
                          const isActive = activeSection === id;
                          const label = intl.formatMessage({ id: titleId });

                          return (
                            <SettingsSidebarButton
                              key={id}
                              icon={Icon}
                              label={label}
                              active={isActive}
                              aria-current={isActive ? "page" : undefined}
                              data-testid={testId(TID_SETTINGS_SECTION_NAV, id)}
                              onClick={() => {
                                setPluginNavigationOrigin(undefined);
                                setSettingsSectionNavigationVersion((version) => version + 1);
                                setActiveSettingsSection(id);
                              }}
                            >
                              <span className="truncate text-ui-base text-foreground">{label}</span>
                            </SettingsSidebarButton>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* 引导入口不是设置分区，也不参与设置项搜索：永远作为侧栏底部的虚线卡片。 */}
                <SettingsSidebarButton
                  icon={Rocket}
                  label={intl.formatMessage({ id: "settings.onboarding" })}
                  className="mt-4 border border-dashed border-border hover:border-border-hover"
                  onClick={() => {
                    requestOnboardingDialog();
                  }}
                >
                  <span className="text-ui-base text-foreground">
                    {intl.formatMessage({ id: "settings.onboarding" })}
                  </span>
                </SettingsSidebarButton>
              </nav>
            </div>
          </aside>

          <section
            data-settings-content-frame="true"
            // 内容表面贴满窗口剩余区域：左/上/右/下都不留缩进，只靠左侧 1px 分隔线分区。
            // 旧的 8px 顶/右/下缩进与圆角卡片会让设置页像浮在画布上的浮层，和其它面板的直角表面不一致。
            className="flex min-h-0 flex-col p-0"
          >
            <div
              data-settings-panel-frame="true"
              className="relative flex flex-col min-h-0 h-full bg-workspace-surface"
            >
              {!usesInlineWindowControls ? (
                <div
                  className={cn(
                    // Settings 使用和 new task 一致的问号定位：在内容面板内定位，外层让出自绘窗口按钮区，内层保持 top-2.5/right-2.5。
                    "absolute top-0 z-50 h-10 w-10 pointer-events-auto [app-region:no-drag]",
                    "end-0",
                  )}
                >
                  <div className="absolute end-2.5 top-2.5 pointer-events-auto [app-region:no-drag]">
                    <WorkspaceHelpMenuButton
                      className="relative z-50 [app-region:no-drag]"
                      isDesktop={Boolean(isDesktop)}
                    />
                  </div>
                </div>
              ) : null}
              <SettingsBreadcrumbProvider
                onItemsChange={setSettingsBreadcrumbItems}
                sectionLabel={settingsBreadcrumbSectionLabel}
              >
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex h-8 shrink-0">
                    <div
                      // Settings 窄布局会像左侧导航一样在 max-lg 收成 icon rail。
                      // 此时外层已经提供 max-lg:h-16 的顶部拖拽/避让区，内层 h-10 再保留会把内容额外压低。
                      // Electron 的 drag 区不能和右上角帮助/窗口按钮命中区域重叠；
                      // 这里把右侧按钮区域从拖拽条里让出来，避免真实鼠标点击被标题栏拖拽吞掉。
                      // Windows/Linux 设置页共同避开右上角菜单与内联窗控组。

                      className={cn(
                        "min-w-0 flex-1 [app-region:drag]",
                        // 四个 28px 按钮、组内 2px 间距和左右 8px padding，共 134px。
                        usesInlineWindowControls ? "me-[134px]" : "me-12",
                      )}
                    >
                      <SettingsHeaderBreadcrumb
                        ariaLabel={intl.formatMessage({
                          id: "settings.breadcrumbLabel",
                        })}
                        items={visibleSettingsBreadcrumbItems}
                      />
                    </div>
                  </div>
                  <main className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
                    <div
                      className={cn(
                        SETTINGS_FRAME_CONTENT_CLASSNAME,
                        "flex flex-col gap-8",
                        isMacDesktop && "pt-0",
                        // isWindowsDesktop && "pt-12",
                      )}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex min-w-0 flex-wrap items-center gap-3">
                            {showActiveSectionTitle ? (
                              <h2 className="text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                                {activeSectionLabel}
                              </h2>
                            ) : null}
                            {!hasVisibleSettingsBreadcrumb && activeSectionMeta.titleBadgeId ? (
                              <span className="inline-flex h-6 items-center rounded-full border border-sky-500 px-2 text-ui-xs font-semibold tracking-normal text-sky-500 dark:border-sky-400 dark:text-sky-400">
                                {intl.formatMessage({
                                  id: activeSectionMeta.titleBadgeId,
                                })}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        {activeSection === "projects" ? (
                          <p className="mt-2 max-w-2xl text-ui-base text-foreground-subtle">
                            {intl.formatMessage({ id: "projectManagement.intro" })}
                          </p>
                        ) : null}
                        {activeSection === "voice" ? (
                          <VoiceSettingsSection
                            showTitle={false}
                            initialVoice={sharedSettings?.voice}
                            transcriptionProviders={transcriptionProviders}
                            synthesisProviders={synthesisProviders}
                            shortcutOverrides={sharedSettings?.shortcutBindings}
                            onSave={() => { /* 精简版语音设置不再写入 sharedSettings */ }}
                          />
                        ) : null}
                        {activeSection === "meeting" ? <MeetingSettingsSection /> : null}
                        {activeSection === "general" ? <HostFactsSection /> : null}
                        {activeSection === "remoteDevices" && localHostServices.sourceServerManagementService ? (
                          <SourceServerManagementPanel
                            management={localHostServices.sourceServerManagementService}
                            targetSourceServerId={targetSourceServerId}
                            targetSourceServerDetails={targetSourceServerDetails}
                            // 面板定位后回传：清空一次性目标，用户后续手动展开不再被高亮复位。
                            onTargetSourceServerFocused={() => {
                              setTargetSourceServerId(undefined);
                              setTargetSourceServerDetails(false);
                            }}
                            onCreateConnection={() =>
                              useRemoteConnectionDialogStore.getState().requestOpen("device-management")
                            }
                            // 上游在没有 remoteWorkspaceController 时同样走「打开设备管理弹窗并预选 profile」；
                            // Quin 也没有该 controller，因此复用同一个弹窗入口。
                            onConnectProfile={(profileId) =>
                              useRemoteConnectionDialogStore
                                .getState()
                                .requestOpen({ completion: "device-management", preferredProfileId: profileId })
                            }
                            onDisconnectSource={async (sourceServerId) => {
                              await localHostServices.sourceServerManagementService?.disconnectSource(
                                sourceServerId,
                              );
                            }}
                            workspaceTabs={workspaceTabs}
                            settings={sharedSettings ?? null}
                            onUpdateSettings={updateSharedSettings}
                          />
                        ) : null}
                        {activeSection === "general" ? (
                          <GeneralSectionHeader localePreference={localePreference} />
                        ) : null}
                      </div>
                      <div className="space-y-8">
                        {activeSection === "general" ? (
                          <GeneralSectionContent
                            localePreference={localePreference}
                            interfaceMode={interfaceMode}
                            setInterfaceMode={setInterfaceMode}
                            isDesktop={isDesktop}
                            isWindowsDesktop={isWindowsDesktop}
                            isLinuxDesktop={isLinuxDesktop}
                            linuxCloseToTray={linuxCloseToTray}
                            platform={platform}
                            notificationEnabled={notificationEnabled}
                            notificationSoundEnabled={notificationSoundEnabled}
                            closeToTrayOnWindows={closeToTrayOnWindows}
                            keepAwakeWhileRunning={sharedSettings?.keepAwakeWhileRunning ?? false}
                            autoLaunchOnStartup={sharedSettings?.autoLaunchOnStartup ?? false}
                            autoLaunchOnStartupSupported={autoLaunchOnStartupSupported}
                            desktopChromiumHardwareAccelerationEnabled={
                              desktopChromiumHardwareAccelerationEnabled
                            }
                            receivePreviewUpdates={receivePreviewUpdates}
                            autoDownloadAndInstallUpdates={autoDownloadAndInstallUpdates}
                            dataBaseDir={dataBaseDir}
                            terminalInheritSystemProfile={terminalInheritSystemProfile}
                            terminalFontFamily={terminalFontFamily}
                            integratedTerminalShell={integratedTerminalShell}
                            integratedTerminalShellOptions={integratedTerminalShellOptions}
                            httpProxy={httpProxy}
                            httpProxyNoProxy={httpProxyNoProxy}
                            httpProxyCaCertPath={httpProxyCaCertPath}
                            defaultHomeDir={defaultHomeDir}
                            showIntegratedTerminalShell={hostPlatform === "win32"}
                            setLocalePreference={handleFooterLocaleChange}
                            setNotificationEnabled={(enabled) =>
                              setNotificationEnabled(enabled)
                            }
                            setNotificationSoundEnabled={(enabled) =>
                              setNotificationSoundEnabled(enabled)
                            }
                            usageDataRetentionDays={usageDataRetentionDays}
                            onUsageDataRetentionDaysChange={handleUsageDataRetentionDaysChange}
                            onDataBaseDirChange={handleDataBaseDirChange}
                            onSelectDataBaseDir={selectDirectory}
                            onTerminalInheritSystemProfileChange={
                              handleTerminalInheritSystemProfileChange
                            }
                            onTerminalFontFamilyChange={handleTerminalFontFamilyChange}
                            onIntegratedTerminalShellChange={handleIntegratedTerminalShellChange}
                            onHttpProxyChange={handleHttpProxyChange}
                            onHttpProxyNoProxyChange={handleHttpProxyNoProxyChange}
                            onHttpProxyCaCertPathChange={handleHttpProxyCaCertPathChange}
                            offlineMode={offlineMode}
                            networkAllowlist={networkAllowlist}
                            onOfflineModeChange={handleOfflineModeChange}
                            onNetworkAllowlistChange={handleNetworkAllowlistChange}
                            onCloseToTrayOnWindowsChange={handleCloseToTrayOnWindowsChange}
                            onKeepAwakeWhileRunningChange={handleKeepAwakeWhileRunningChange}
                            onAutoLaunchOnStartupChange={handleAutoLaunchOnStartupChange}
                            onDesktopChromiumHardwareAccelerationChange={
                              handleDesktopChromiumHardwareAccelerationChange
                            }
                            onReceivePreviewUpdatesChange={handleReceivePreviewUpdatesChange}
                            onAutoDownloadAndInstallUpdatesChange={
                              handleAutoDownloadAndInstallUpdatesChange
                            }
                            onOpenOnboardingDialog={() =>
                              requestOnboardingDialog()
                            }
                          />
                        ) : activeSection === "agentBehavior" ? (
                          <>
                          <AgentBehaviorSectionContent
                            toolSearchMode={toolSearchMode}
                            onToolSearchModeChange={handleToolSearchModeChange}
                            nativeSearchEnhancementsEnabled={nativeSearchEnhancementsEnabled}
                            onNativeSearchEnhancementsEnabledChange={
                              handleNativeSearchEnhancementsEnabledChange
                            }
                            totalTokensReminderEnabled={totalTokensReminderEnabled}
                            onTotalTokensReminderEnabledChange={
                              handleTotalTokensReminderEnabledChange
                            }
                            agentAlwaysBackgroundEnabled={agentAlwaysBackgroundEnabled}
                            onAgentAlwaysBackgroundEnabledChange={
                              handleAgentAlwaysBackgroundEnabledChange
                            }
                            replyLanguage={replyLanguage}
                            quinInteractionBehavior={quinInteractionBehavior}
                            onQuinInteractionBehaviorChange={handleQuinInteractionBehaviorChange}
                            askUserQuestionAutoResolutionEnabled={
                              askUserQuestionAutoResolutionEnabled
                            }
                            onAskUserQuestionAutoResolutionEnabledChange={
                              handleAskUserQuestionAutoResolutionEnabledChange
                            }
                            modelIoPersistEnabled={modelIoPersistEnabled}
                            onModelIoPersistEnabledChange={handleModelIoPersistEnabledChange}
                            modelIoFullRetentionEnabled={modelIoFullRetentionEnabled}
                            onModelIoFullRetentionEnabledChange={
                              handleModelIoFullRetentionEnabledChange
                            }
                            messageStreamShowReasoning={messageStreamShowReasoning}
                            onMessageStreamShowReasoningChange={
                              handleMessageStreamShowReasoningChange
                            }
                            messageStreamShowTodos={messageStreamShowTodos}
                            onMessageStreamShowTodosChange={handleMessageStreamShowTodosChange}
                          />
                          {/* 图片安全设置原挂在隐私页；隐私页移除后归入行为设置。 */}
                          <ImageSafetySettingsSection
                            initialSettings={sharedSettings?.imageSafety}
                            onSave={(imageSafety) => updateSharedSettings({ imageSafety })}
                          />
                          </>
                        ) : activeSection === "appearance" ? (
                          <AppearanceSectionContent
                            codePreviewSettings={codePreviewSettings}
                            setCodePreviewSettings={handleCodePreviewSettingsChange}
                            theme={theme}
                            setTheme={(nextTheme) => handleFooterThemeChange(nextTheme)}
                            uiFontSizePx={uiFontSizePx}
                            setUiFontSizePx={(fontSizePx) =>
                              setUiFontSizePx(fontSizePx)
                            }
                            isMacDesktop={Boolean(isMacDesktop)}
                            fontSmoothingEnabled={fontSmoothingEnabled}
                            setFontSmoothingEnabled={setFontSmoothingEnabled}
                          />
                        ) : activeSection === "shortcuts" ? (
                          <ShortcutSettingsSection isDesktop={Boolean(isDesktop)} />
                        ) : activeSection === "modelProvider" ? (
                          <ServiceProvider services={localHostServices}>
                            {/* 模型配置属于本机全局事实源；激活远端 workspace 时也不能注入远端 Host。 */}
                            <ModelProviderSection
                              workspacePath={activeWorkspacePath ?? captionWorkspacePath ?? ""}
                              connectivityWorkspacePath={
                                localModelProviderConnectivityWorkspacePath
                              }
                              connectivityWorkspaceRequired={isRemoteModelProviderWorkspace}
                              pendingModelProviderTarget={pendingModelProviderTarget}
                              onConsumePendingModelProviderTarget={() =>
                                setPendingModelProviderTarget(undefined)
                              }
                            />
                          </ServiceProvider>
                        ) : activeSection === "personalization" ? (
                          <PersonalizationSection
                            identityService={localHostServices.identityService}
                            settingService={localHostServices.settingService}
                            isDesktop={isDesktop}
                            pluginOutputStyles={availableOutputStyles}
                            settingsPersona={sharedSettings?.persona}
                            outputStyleRef={sharedSettings?.outputStyleRef}
                            onOutputStyleRefChange={(next) =>
                              updateSharedSettings({ outputStyleRef: next })
                            }
                          />
                        ) : activeSection === "memory" ? (
                        <>
                          <ServiceProvider services={localHostServices}>
                            {/* Memory catalog 始终使用本地 Host，避免远程 workspace 误读本机数据。 */}
                            <MemorySettingsSection
                              activeWorkspaceIdentity={activeWorkspaceIdentity}
                              activeWorkspacePath={activeWorkspacePath ?? undefined}
                              memoryEnabled={memoryEnabled}
                              memoryService={localHostServices.memoryService}
                              onCloseSettings={onBack}
                              onMemoryEnabledChange={handleMemoryEnabledChange}
                              onSweepIntervalHoursChange={handleMemorySweepIntervalHoursChange}
                              projectMemoryViewerAvailable={Boolean(isDesktop)}
                              sweepIntervalHours={memorySweepIntervalHours}
                              workspaceDisplayNames={memoryWorkspaceDisplayNames}
                            />
                          </ServiceProvider>
                          {localHostServices.evolutionService ? (
                            <EvolutionSettingsSection
                              autoCycleIntervalHours={
                                sharedSettings?.evolutionAutoCycleIntervalHours
                              }
                              initialWorkspacePath={
                                activeWorkspacePath ?? captionWorkspacePath ?? ""
                              }
                              onAutoCycleIntervalHoursChange={(hours) => {
                                void updateSharedSettings({
                                  evolutionAutoCycleIntervalHours: hours,
                                });
                              }}
                              service={localHostServices.evolutionService}
                            />
                          ) : (
                            <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-ui-base text-foreground-subtle">
                              {intl.formatMessage({ id: "settings.evolution.unavailable" })}
                            </div>
                          )}
                        </>
                        ) : activeSection === "plugin" ? (
                          <PluginsSection
                            key={`plugin:${settingsSectionNavigationVersion}`}
                            isDesktop={Boolean(isDesktop)}
                            isMacDesktop={Boolean(isMacDesktop)}
                            isWindowsDesktop={Boolean(isWindowsDesktop)}
                            isWebRemoteControl={isWebRemoteControl}
                            initialTab={pluginTab}
                            initialScopeKey={pluginScopeKey}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            showMarketplaceBreadcrumb={pluginNavigationOrigin === "plugin-store"}
                            onCreateTask={onCreateTask}
                            onOpenPluginStore={(_returnScopeKey, intent) => {
                              // 添加市场与浏览插件都先离开设置层，再显示商店。
                              requestPluginStoreOpen({ returnScopeKey: "user", intent });
                              onBack?.();
                            }}
                          />
                        ) : activeSection === "mcp" ? (
                          <PluginsSection
                            key={`mcp:${settingsSectionNavigationVersion}`}
                            mode="mcp"
                            isWebRemoteControl={isWebRemoteControl}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            onCreateTask={onCreateTask}
                            onOpenPluginStore={(_returnScopeKey, intent) => {
                              // 添加市场与浏览插件都先离开设置层，再显示商店。
                              requestPluginStoreOpen({ returnScopeKey: "user", intent });
                              onBack?.();
                            }}
                          />
                        ) : activeSection === "skill" ? (
                          <PluginsSection
                            key={`skill:${settingsSectionNavigationVersion}`}
                            mode="skill"
                            isWebRemoteControl={isWebRemoteControl}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            onCreateTask={onCreateTask}
                            onOpenPluginStore={(_returnScopeKey, intent) => {
                              // 添加市场与浏览插件都先离开设置层，再显示商店。
                              requestPluginStoreOpen({ returnScopeKey: "user", intent });
                              onBack?.();
                            }}
                          />
                        ) : activeSection === "migration" ? (
                          <MigrationSection
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            isDesktop={isDesktop}
                          />
                        ) : activeSection === "dataImport" ? (
                          <>
                            <ExternalImportSection
                              workspacePath={activeWorkspacePath}
                              workspaceIdentity={activeWorkspaceIdentity}
                            />
                            {/* 「同步本机配置到远端」区块并入数据导入页，紧跟应用面板下方。 */}
                            {localHostServices.sourceServerManagementService ? (
                              <div className="mt-6">
                                <DataSyncSection
                                  snapshot={dataSyncManagementSnapshot.snapshot}
                                  sourceServices={localHostServices}
                                  deviceSyncStateService={localHostServices.deviceSyncStateService}
                                  requestSourceSettingsAttachment={
                                    platform.requestSourceSettingsAttachment
                                  }
                                  onOpenRemoteConnection={() =>
                                    useRemoteConnectionDialogStore
                                      .getState()
                                      .requestOpen("device-management")
                                  }
                                />
                              </div>
                            ) : null}
                          </>
                        ) : activeSection === "usage" ? (
                          <UsageStatsSection />
                        ) : activeSection === "selfHostedEntitlement" ? (
                          <SelfHostedEntitlementSettingsSection />
                        ) : activeSection === "teams" ? (
                          <TeamSettingsSection />
                        ) : activeSection === "subagents" ? (
                          <SubagentsSection
                            onManageModels={handleOpenModelProviderSettings}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                          />
                        ) : activeSection === "automations" ? (
                          <AutomationsSection
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                          />
                        ) : activeSection === "commands" ? (
                          <PluginsSection
                            mode="command"
                            isWebRemoteControl={isWebRemoteControl}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            onCreateTask={onCreateTask}
                            onOpenPluginStore={(_returnScopeKey, intent) => {
                              // 添加市场与浏览插件都先离开设置层，再显示商店。
                              requestPluginStoreOpen({ returnScopeKey: "user", intent });
                              onBack?.();
                            }}
                          />
                        ) : activeSection === "hooks" ? (
                          <HooksSection
                            key={`hooks:${settingsSectionNavigationVersion}`}
                            // 只有 worktree 审核意图才固定范围；其他入口保持原有默认范围。
                            initialScopeKey={hookWorkspacePath ? pluginScopeKey : undefined}
                            reviewWorkspacePath={hookWorkspacePath}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            isWebRemoteControl={isWebRemoteControl}
                          />
                        ) : activeSection === "launcher" ? (
                          <LauncherSettingsSection />
                        ) : activeSection === "desktopPet" ? (
                          <DesktopPetSettingsSection />
                        ) : activeSection === "worktrees" ? (
                          <WorktreesSettingsSection
                            key={`worktrees:${settingsSectionNavigationVersion}`}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            {...(worktreesTarget ? { initialTarget: worktreesTarget } : {})}
                          />
                        ) : activeSection === "projects" ? (
                          <ProjectManagement />
                        ) : activeSection === "archives" ? (
                          <div className="min-w-0 space-y-6">
                            <TaskAutoArchiveSettings
                              taskAutoArchiveEnabled={taskAutoArchiveEnabled}
                              taskAutoArchiveOlderThanDays={taskAutoArchiveOlderThanDays}
                              onTaskAutoArchiveEnabledChange={handleTaskAutoArchiveEnabledChange}
                              onTaskAutoArchiveOlderThanDaysChange={
                                handleTaskAutoArchiveOlderThanDaysChange
                              }
                            />
                            <ArchiveManagement />
                          </div>
                        ) : activeSection === "mobile" ? (
                          <MobileRemoteControlSection
                            workspacePath={activeWorkspacePath ?? undefined}
                            workspaceIdentity={activeWorkspaceIdentity}
                          />
                        ) : activeSection === "workspaceFileSearch" ? (
                          <WorkspaceFileSearchSection
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                          />
                        ) : activeSection === "shares" ? (
                          <SettingsShareManagement
                            signedIn={Boolean(user)}
                            onLogin={onLogin}
                          />
                        ) : activeSection === "browser" ? (
                          <BrowserSettingsSection
                            isDesktop={Boolean(isDesktop)}
                            isWindowsDesktop={isWindowsDesktop}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            embeddedBrowserAllowInsecureCertificates={
                              embeddedBrowserAllowInsecureCertificates
                            }
                            onEmbeddedBrowserAllowInsecureCertificatesChange={
                              handleEmbeddedBrowserAllowInsecureCertificatesChange
                            }
                          />
                        ) : activeSection === "computerUse" ? (
                          <ComputerUseSection
                            appGrants={sharedSettings?.cuaAppGrants}
                            sandboxPresets={sharedSettings?.sandbox?.presets}
                            onAppGrantsChange={(grants) => {
                              void updateSharedSettings({ cuaAppGrants: [...grants] });
                            }}
                            isDesktop={Boolean(isDesktop)}
                            isMacDesktop={Boolean(isMacDesktop)}
                            isWindowsDesktop={Boolean(isWindowsDesktop)}
                            workspacePath={activeWorkspacePath}
                            workspaceIdentity={activeWorkspaceIdentity}
                            remoteSessionId={activeWorkspaceTab?.remoteSessionId}
                            remoteTarget={activeWorkspaceTab?.remoteTarget}
                            localWorkspacePath={activeWorkspaceTab?.localWorkspacePath}
                          />
                        ) : null}
                      </div>
                    </div>
                  </main>
                </div>
              </SettingsBreadcrumbProvider>
            </div>
          </section>
        </div>
      </DesktopWindowFrame>
    </SettingsSearchTargetContext.Provider>
  );
}
