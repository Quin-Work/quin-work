import {
  Monitor,
  Moon,
  SlidersHorizontal,
  Settings,
  Settings2,
  Package,
  Bot,
  Palette,
  Sun,
  AudioLines,
  BarChart3,
  RefreshCw,
  Server,
  Terminal,
  AlarmClock,
  Anchor,
  Brain,
  Blocks,
  Globe,
  Globe2,
  HardDrive,
  Cable,
  Sparkles,
  WandSparkles,
  Keyboard,
  Smartphone,
  PawPrint,
  ArchiveRestore,
  Folders,
  FolderGit2,
  Share2,
  FileSearch,
  Import,
  UsersIcon,
  UserRoundPen,
  Mic,
} from "lucide-react";
import { isSettingsSectionEnabled, type SettingsSectionId } from "@/lib/settingsNavigation.js";
import type { Theme } from "@/useTheme.js";

export const THEME_MODES: Array<{
  mode: Theme;
  icon: typeof Sun;
}> = [
  { mode: "system", icon: Monitor },
  { mode: "zai-dark", icon: Moon },
  { mode: "zai-light", icon: Sun },
];

export type SettingsSectionGroupId = "basics" | "agentCapabilities" | "dataAndStats";

interface SettingsSectionDefinition {
  id: SettingsSectionId;
  icon: typeof Settings;
  titleId: string;
  contentTitleId?: string;
  titleBadgeId?: string;
  groupId: SettingsSectionGroupId;
}

const BASE_SETTINGS_SECTION_GROUPS: Array<{
  id: SettingsSectionGroupId;
  titleId: string;
}> = [
  { id: "basics", titleId: "settings.sidebar.group.basics" },
  {
    id: "agentCapabilities",
    titleId: "settings.sidebar.group.agentCapabilities",
  },
  { id: "dataAndStats", titleId: "settings.sidebar.group.dataAndStats" },
];

const BASE_SETTINGS_SECTIONS: SettingsSectionDefinition[] = [
  {
    id: "general",
    icon: Settings2,
    titleId: "settings.systemTitle",
    groupId: "basics",
  },
  {
    // 团队与成员（FR-5.1 / FR-5.2）：与「自托管实例」共用同一实例的地址与令牌，
    // 但它是协作面（人、邀请、项目），不是数据面，所以放在基础设置里紧邻「通用」。
    id: "teams",
    icon: UsersIcon,
    titleId: "settings.teams.title",
    groupId: "basics",
  },
  {
    id: "appearance",
    icon: Palette,
    titleId: "settings.appearanceTitle",
    groupId: "basics",
  },
  {
    id: "modelProvider",
    icon: Package,
    titleId: "settings.modelProviderTitle",
    groupId: "basics",
  },
  {
    // 语音（FR-14）：转写/朗读服务商、识别语言、全局热键与"转写完发不发送"。
    // 这些配置与「通用」的两项（语言、窗口体验）不是一类，独立成项才找得到；
    // 紧挨「模型服务商」是因为它列出的候选取自那里的「语音转写 / 语音合成」能力勾选。
    id: "voice",
    icon: AudioLines,
    titleId: "settings.voice.title",
    groupId: "basics",
  },
  {
    // 会议助手（P4）：检测提示 / 系统回放 / 保留策略与隐私说明。
    // 与语音同属「基础」；它依赖语音页下载的本地引擎出字幕。
    id: "meeting",
    icon: Mic,
    titleId: "settings.meeting.title",
    groupId: "basics",
  },
  {
    // 个性化（对齐 WorkBuddy）：回复风格 / 欢迎语 / 自定义指令 / 称呼与身份 / 人设 / 长期记忆。
    // 与 Agent 行为同属「Agent 能力」，排在行为与工具之前。
    id: "personalization",
    icon: UserRoundPen,
    titleId: "settings.personalization.title",
    groupId: "agentCapabilities",
  },
  {
    // Agent 行为与工具：工具搜索、回复语言、交互行为、待办/思考展示等。「通用」只留应用级
    // 配置（语言、窗口、网络、归档），行为类设置独立成节才好找（对齐上游 v4）。
    id: "agentBehavior",
    icon: SlidersHorizontal,
    titleId: "settings.agentBehavior.title",
    groupId: "agentCapabilities",
  },
  {
    id: "memory",
    icon: Brain,
    titleId: "settings.memory",
    groupId: "agentCapabilities",
  },
  {
    id: "subagents",
    icon: Bot,
    titleId: "settings.subagents.title",
    groupId: "agentCapabilities",
  },
  {
    id: "plugin",
    icon: Blocks,
    titleId: "settings.plugins.title",
    groupId: "agentCapabilities",
  },
  {
    id: "mcp",
    icon: Cable,
    titleId: "settings.mcpTitle",
    groupId: "agentCapabilities",
  },
  {
    id: "skill",
    icon: WandSparkles,
    titleId: "settings.skills.title",
    groupId: "agentCapabilities",
  },
  {
    id: "commands",
    icon: Terminal,
    titleId: "settings.commands.title",
    groupId: "agentCapabilities",
  },
  {
    id: "automations",
    icon: AlarmClock,
    titleId: "settings.automations.title",
    titleBadgeId: "settings.automations.betaBadge",
    groupId: "agentCapabilities",
  },
  {
    id: "hooks",
    icon: Anchor,
    titleId: "settings.hooks.title",
    groupId: "agentCapabilities",
  },
  {
    id: "browser",
    icon: Globe,
    titleId: "settings.browser.title",
    groupId: "basics",
  },
  // 电脑控制紧跟「浏览器」：两者都是给 Agent 用的本机操控入口，
  // 放在基础设置里让用户在同一处理解「控制浏览器 / 控制整台电脑」的关系。
  {
    id: "computerUse",
    icon: Monitor,
    titleId: "settings.computerUse.title",
    groupId: "basics",
  },
  // 远程设备放在电脑控制下方，保持浏览器与电脑控制两个本机操控入口相邻。
  {
    id: "remoteDevices",
    icon: HardDrive,
    titleId: "settings.remoteDevicesTitle",
    groupId: "basics",
  },
  // 键盘快捷键收纳在基础设置尾部，位于远程设备之后。
  {
    id: "shortcuts",
    icon: Keyboard,
    titleId: "settings.shortcuts.title",
    groupId: "basics",
  },
  // 桌面启动器：桌面工具设置，收在基础设置里快捷键之后。
  {
    id: "launcher",
    icon: Sparkles,
    titleId: "settings.launcher.title",
    groupId: "basics",
  },
  // 移动端（FR-8）：手机扫码 + Bot Channel 两个远控入口都从设置进入；侧栏 footer 不再放重复入口。
  // 桌面宠物：桌宠窗口的持久化显隐开关，收在基础设置尾部、归档之前。
  {
    id: "desktopPet",
    icon: PawPrint,
    titleId: "settings.desktopPet.title",
    groupId: "basics",
  },
  // 工作区搜索范围（.quinignore）：面向所有用户的基础工作区行为配置，收在基础设置末尾。
  {
    id: "workspaceFileSearch",
    icon: FileSearch,
    titleId: "settings.workspaceFileSearch.title",
    groupId: "basics",
  },
  // 数据同步是「数据与统计」的第一项，仅桌面端显示（与上游原型位置一致）。
  {
    id: "dataSync",
    icon: RefreshCw,
    titleId: "remoteSync.title",
    contentTitleId: "remoteSync.title",
    groupId: "dataAndStats",
  },
  {
    id: "usage",
    icon: BarChart3,
    titleId: "settings.usageTitle",
    groupId: "dataAndStats",
  },
  // 项目管理排在归档管理之前（对齐上游 v4）：跨项目的任务/会话归集与清理。
  {
    id: "projects",
    icon: Folders,
    titleId: "projectManagement.nav",
    groupId: "dataAndStats",
  },
  // 受管 worktree 按设备统一管理，紧跟项目管理（docs/git/worktree.md §3.10），仅桌面端。
  {
    id: "worktrees",
    icon: FolderGit2,
    titleId: "git.managedWorktree.manage.nav",
    groupId: "dataAndStats",
  },
  // 归档管理（跨项目）：自动归档偏好 + 已归档会话的批量取消归档/永久删除。
  // 与基础设置里的 `archived`（当前工作区，Quin 自有）作用域不同，两者都保留。
  {
    id: "archives",
    icon: ArchiveRestore,
    titleId: "archives.nav",
    groupId: "dataAndStats",
  },
  // 分享管理排在归档管理之后（对齐上游 v4）：本账号发布过的分享，撤销可恢复、删除不可逆。
  {
    id: "shares",
    icon: Share2,
    titleId: "conversationShare.manage.nav",
    groupId: "dataAndStats",
  },
  {
    // 自托管实例的接入设置（服务地址 / 令牌 / 浏览器登录）。团队分节与它共用同一份凭据，
    // 因此这里保留入口；套餐与额度看板已随计费面移除，本分节不再显示权益。
    id: "selfHostedEntitlement",
    icon: Server,
    titleId: "settings.selfHostedEntitlement.title",
    groupId: "dataAndStats",
  },
  {
    // PRD 3.8 入口②：设置页「数据」分节里的一次性导入，必须常驻可发现，
    // 不能只靠引导流程的分节意图跳转（那样用户无法「随时可再执行」）。
    id: "dataImport",
    icon: Import,
    titleId: "settings.dataImport.title",
    groupId: "dataAndStats",
  },
];

// 兼容既有只读消费者：默认配置代表不带桌面平台能力的 Web 视图；
// macOS/Windows/Linux 必须继续通过 createSettingsPageConfig 动态加入 Computer Use。
export const SETTINGS_SECTIONS = BASE_SETTINGS_SECTIONS.filter(
  (section) =>
    section.id !== "computerUse" &&
    section.id !== "worktrees" &&
    isSettingsSectionEnabled(section.id),
);

export interface SettingsPageConfigOptions {
  isDesktop?: boolean;
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
}

export function createSettingsPageConfig({
  isDesktop = false,
  isMacDesktop = false,
  isWindowsDesktop = false,
}: SettingsPageConfigOptions = {}) {
  const showComputerUse = isDesktop || isMacDesktop || isWindowsDesktop;
  const settingsSections = BASE_SETTINGS_SECTIONS.filter((section) => {
    if (section.id === "computerUse" && !showComputerUse) return false;
    // Worktrees 只属于桌面本机/远端设备；Web 视图没有设备 Scope。
    if (section.id === "worktrees" && !isDesktop) return false;
    return isSettingsSectionEnabled(section.id);
  });
  const settingsSectionGroups = BASE_SETTINGS_SECTION_GROUPS.map((group) => ({
    ...group,
    sections: settingsSections.filter((section) => section.groupId === group.id),
  })).filter((group) => group.sections.length > 0);

  return { settingsSectionGroups, settingsSections };
}

export function resolveSettingsSectionForPlatform(
  section: SettingsSectionId,
  visibleSections: ReadonlyArray<Pick<SettingsSectionDefinition, "id">>,
  fallbackSection: SettingsSectionId = "general",
): SettingsSectionId {
  if (visibleSections.some((candidate) => candidate.id === section)) return section;
  if (visibleSections.some((candidate) => candidate.id === fallbackSection)) {
    return fallbackSection;
  }
  return visibleSections[0]?.id ?? "general";
}

export type { SettingsSectionId };
