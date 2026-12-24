import {
  MEETING_SPEAKER_DISPLAY_MODES,
  MEETING_SUMMARY_TEMPLATE_IDS,
  type MeetingSpeakerDisplayMode,
  type MeetingSummaryTemplate,
} from "./meeting.js";

/**
 * 会议助手设置（设置 › 会议助手）。
 *
 * 纪律（与 voice 设置同源）：
 * - 检测只做**提示**，默认开启提示但**绝不自动录音**；
 * - 音频默认不落盘（`keepAudio` 字段暂留位，首版不启用）；
 * - 白名单为空 = 全部已知会议应用。
 */
export interface MeetingSettings {
  /** 是否提示「检测到会议应用正在使用麦克风」。 */
  detectEnabled: boolean;
  /** 同一应用的提示冷却（分钟）。检测在应用持续占用麦克风期间不会重复弹。 */
  detectCooldownMinutes: number;
  /** 额外允许提示的应用名（命中即提示；内置分组由 `enabledApps` 控制）。 */
  extraApps: string[];
  /**
   * 启用的内置会议应用分组 id（见 `MEETING_KNOWN_APP_GROUPS`）。
   * `undefined` = 全部启用；空数组 = 全部关闭。用户不再需要手填进程名。
   */
  enabledApps?: string[];
  /** 是否采集系统回放（远端参会人）。平台不支持时自动降级为仅麦克风。 */
  captureSystemAudio: boolean;
  /** 保留音频（首版不落盘；字段留位，读取方必须尊重 false）。 */
  keepAudio: boolean;
  /** 历史保留天数；0 = 永久。 */
  retentionDays: number;
  /** 默认纪要模板。 */
  summaryTemplate: MeetingSummaryTemplate;
  /** 是否用当前主模型从对话线索猜远端说话人姓名（只发文本；默认开）。 */
  speakerGuessEnabled: boolean;
  /** 说话人显示模式（默认 name）。 */
  speakerDisplayMode: MeetingSpeakerDisplayMode;
  /** 麦克风路回声去重（文本近似）：外放时丢弃重复的本机句（默认开）。 */
  echoDedupeEnabled: boolean;
  /** 录制中定时刷新纪要（默认关）。 */
  incrementalSummaryEnabled: boolean;
  /** 会议应用挂断 30 秒宽限后自动结束（默认开）。 */
  autoEndEnabled: boolean;
  /** 识别语言提示；缺省自动。 */
  language?: string;
  /** 首选麦克风设备 id；缺省 = 系统默认。 */
  micDeviceId?: string;
}

export const MEETING_DETECT_COOLDOWN_MINUTES_DEFAULT = 30;
export const MEETING_DETECT_COOLDOWN_MINUTES_MAX = 24 * 60;
export const MEETING_RETENTION_DAYS_MAX = 3650;

/**
 * 内置会议应用分组（设置页勾选用）。`matches` 是进程名/窗口名的匹配关键词
 * （大小写不敏感、包含匹配，以容纳打包后的可执行名）。
 */
export interface MeetingKnownApp {
  id: string;
  /** 展示名（品牌名不进 i18n：应用名本身跨语言一致）。 */
  label: string;
  matches: readonly string[];
}

export const MEETING_KNOWN_APP_GROUPS: readonly MeetingKnownApp[] = [
  { id: "zoom", label: "Zoom", matches: ["zoom"] },
  { id: "teams", label: "Microsoft Teams", matches: ["teams"] },
  { id: "tencent-meeting", label: "腾讯会议", matches: ["wemeetapp", "腾讯会议"] },
  { id: "feishu", label: "飞书 / Lark", matches: ["feishu", "lark", "飞书"] },
  { id: "dingtalk", label: "钉钉", matches: ["dingtalk", "钉钉"] },
  { id: "webex", label: "Webex", matches: ["webex"] },
  { id: "slack", label: "Slack", matches: ["slack"] },
  { id: "discord", label: "Discord", matches: ["discord"] },
  { id: "skype", label: "Skype", matches: ["skype"] },
  { id: "wechat", label: "微信", matches: ["wechat", "微信"] },
];

/** 全部内置关键词（兼容旧引用；分组是权威来源）。 */
export const MEETING_KNOWN_APPS = MEETING_KNOWN_APP_GROUPS.flatMap((group) => group.matches);

export function defaultMeetingSettings(): MeetingSettings {
  return {
    detectEnabled: true,
    detectCooldownMinutes: MEETING_DETECT_COOLDOWN_MINUTES_DEFAULT,
    extraApps: [],
    captureSystemAudio: true,
    keepAudio: false,
    retentionDays: 0,
    summaryTemplate: "general",
    speakerGuessEnabled: true,
    speakerDisplayMode: "name",
    echoDedupeEnabled: true,
    incrementalSummaryEnabled: false,
    autoEndEnabled: true,
  };
}

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

/** 任意输入 → 规范化设置（缺省值兜底；非法值只丢该项）。 */
export function normalizeMeetingSettings(input: unknown): MeetingSettings {
  const defaults = defaultMeetingSettings();
  if (typeof input !== "object" || input === null) return defaults;
  const raw = input as Record<string, unknown>;
  const cooldown =
    typeof raw["detectCooldownMinutes"] === "number" && Number.isFinite(raw["detectCooldownMinutes"])
      ? Math.min(
          MEETING_DETECT_COOLDOWN_MINUTES_MAX,
          Math.max(1, Math.round(raw["detectCooldownMinutes"])),
        )
      : defaults.detectCooldownMinutes;
  const retention =
    typeof raw["retentionDays"] === "number" && Number.isFinite(raw["retentionDays"])
      ? Math.min(MEETING_RETENTION_DAYS_MAX, Math.max(0, Math.round(raw["retentionDays"])))
      : defaults.retentionDays;
  const template = (MEETING_SUMMARY_TEMPLATE_IDS as readonly string[]).includes(
    raw["summaryTemplate"] as string,
  )
    ? (raw["summaryTemplate"] as MeetingSummaryTemplate)
    : defaults.summaryTemplate;
  const extraApps = Array.isArray(raw["extraApps"])
    ? [...new Set(raw["extraApps"].flatMap((entry) => nonEmpty(String(entry)) ?? []))]
    : defaults.extraApps;
  const enabledApps = Array.isArray(raw["enabledApps"])
    ? [
        ...new Set(
          raw["enabledApps"].flatMap((entry) => {
            const id = typeof entry === "string" ? entry.trim() : "";
            return MEETING_KNOWN_APP_GROUPS.some((group) => group.id === id) ? [id] : [];
          }),
        ),
      ]
    : undefined;
  return {
    detectEnabled:
      typeof raw["detectEnabled"] === "boolean" ? raw["detectEnabled"] : defaults.detectEnabled,
    detectCooldownMinutes: cooldown,
    extraApps,
    ...(enabledApps === undefined ? {} : { enabledApps }),
    captureSystemAudio:
      typeof raw["captureSystemAudio"] === "boolean"
        ? raw["captureSystemAudio"]
        : defaults.captureSystemAudio,
    // 首版不落盘：任何输入都归一到 false，避免旧配置/手改配置把音频写到磁盘。
    keepAudio: false,
    retentionDays: retention,
    summaryTemplate: template,
    speakerGuessEnabled:
      typeof raw["speakerGuessEnabled"] === "boolean"
        ? raw["speakerGuessEnabled"]
        : defaults.speakerGuessEnabled,
    speakerDisplayMode: (MEETING_SPEAKER_DISPLAY_MODES as readonly string[]).includes(
      raw["speakerDisplayMode"] as string,
    )
      ? (raw["speakerDisplayMode"] as MeetingSpeakerDisplayMode)
      : defaults.speakerDisplayMode,
    echoDedupeEnabled:
      typeof raw["echoDedupeEnabled"] === "boolean"
        ? raw["echoDedupeEnabled"]
        : defaults.echoDedupeEnabled,
    incrementalSummaryEnabled:
      typeof raw["incrementalSummaryEnabled"] === "boolean"
        ? raw["incrementalSummaryEnabled"]
        : defaults.incrementalSummaryEnabled,
    autoEndEnabled:
      typeof raw["autoEndEnabled"] === "boolean" ? raw["autoEndEnabled"] : defaults.autoEndEnabled,
    ...(nonEmpty(typeof raw["language"] === "string" ? raw["language"] : undefined)
      ? { language: nonEmpty(raw["language"] as string)! }
      : {}),
    ...(nonEmpty(typeof raw["micDeviceId"] === "string" ? raw["micDeviceId"] : undefined)
      ? { micDeviceId: nonEmpty(raw["micDeviceId"] as string)! }
      : {}),
  };
}

/** 命中已启用的内置分组或用户追加的自定义进程名（大小写不敏感、包含匹配）。 */
export function isKnownMeetingApp(name: string, settings: MeetingSettings): boolean {
  const target = name.trim().toLowerCase();
  if (target.length === 0) return false;
  const groups =
    settings.enabledApps === undefined
      ? MEETING_KNOWN_APP_GROUPS
      : MEETING_KNOWN_APP_GROUPS.filter((group) => settings.enabledApps!.includes(group.id));
  const keywords = [...groups.flatMap((group) => group.matches), ...settings.extraApps];
  return keywords.some((entry) => target.includes(entry.toLowerCase()));
}
