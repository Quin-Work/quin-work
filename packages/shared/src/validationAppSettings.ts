/* oxlint-disable eslint(max-lines) -- AppSettings schema 聚合历史迁移、默认值和 patch 校验，拆分会削弱设置迁移的单一入口。 */
import { z } from "zod";
import {
  DESKTOP_PET_SCALE_DEFAULT,
  DESKTOP_PET_SCALE_MAX,
  DESKTOP_PET_SCALE_MIN,
} from "./desktopPetScale.js";
import { REMOTE_ASSET_INSTALL_MODES } from "./remoteAssetInstallMode.js";
import { isKnownRemoteResourcePackageId } from "./remoteResourcePackages.js";
import { wslUserSchema } from "./wslUserValidation.js";
import {
  connectionProfileSchema,
  sourceServerRecordSchema,
  sourceServerWorkspaceHistoryEntrySchema,
} from "./source-server/index.js";
import { QUIN_ENABLED_AGENT_PROVIDERS } from "./quin-agent-policy.js";
import { DYNAMIC_WORKFLOW_MODES } from "./dynamic-workflow-feature.js";
import { normalizeQuinEndpointOrigin } from "./quinEndpoint.js";
import {
  DEFAULT_EMBEDDED_BROWSER_VIEWPORT_PREFERENCE,
  embeddedBrowserViewportPreferenceSchema,
} from "./browser-use/command-metadata.js";
import {
  DEFAULT_BROWSER_USE_DEFAULT_BROWSER,
  browserUseDefaultBrowserSchema,
} from "./browser-use/backend.js";
import { providerFamilyConnectionSelectionSettingsSchema } from "./provider-family-connection-selection.js";
import { skinSettingsSchema } from "./skin.js";
import {
  MEETING_DETECT_COOLDOWN_MINUTES_MAX,
  MEETING_RETENTION_DAYS_MAX,
} from "./meeting-settings.js";
import {
  MEETING_SPEAKER_DISPLAY_MODES,
  MEETING_SUMMARY_TEMPLATE_IDS,
} from "./meeting.js";
import { usageBudgetSettingsSchema } from "./usage-budget.js";
import { usageRoutingSettingsSchema } from "./usage-routing.js";
import { imageSafetySettingsSchema } from "./image-safety-settings.js";
import { botNotificationSettingsSchema } from "./bot-notifications.js";
import { appToolSearchModeSchema } from "./app-runtime-preferences.js";
import { sandboxSettingsSchema } from "./sandbox.js";
import {
  VOICE_AUTO_SEND_MODE_DEFAULT,
  VOICE_AUTO_SEND_MODES,
  VOICE_AUTO_SEND_UNDO_SECONDS_DEFAULT,
  VOICE_AUTO_SEND_UNDO_SECONDS_MAX,
  VOICE_AUTO_SEND_UNDO_SECONDS_MIN,
} from "./voice-settings.js";
import {
  VOICE_GLOBAL_HOTKEY_MAX_LENGTH,
  resolveVoiceGlobalHotkeyAccelerator,
} from "./voice-global-hotkey.js";
import {
  launcherSettingsPatchSchemaFields,
  launcherSettingsSchemaFields,
} from "./launcher.js";

/** 引导职业枚举；单独导出供 onboarding 记录回填 settings 时做窄化校验。 */
const appSettingsOccupationSchema = z.enum([
  "office",
  "developer",
  "independent",
  "infrastructure",
  "product",
  "design",
  "student",
  "creator",
  "operations",
  "marketing",
  "finance",
  "accounting",
  "legal",
  "other",
]);
export const appSettingsOccupationEnum = appSettingsOccupationSchema;

const nonEmptyStringSchema = z.string().trim().min(1);

export const localeSchema = z.enum([
  "zh-CN",
  "en-US",
  "ja-JP",
  "ru-RU",
  "ko-KR",
  "es-ES",
  "pt-BR",
  "id-ID",
  "hi-IN",
  "tr-TR",
]);
/** Agent 回复语言：用户自由输入的语言名，见 docs/i18n/agent-reply-language.md。 */
export const REPLY_LANGUAGE_MAX_LENGTH = 256;
export const replyLanguageSchema = z.string().trim().min(1).max(REPLY_LANGUAGE_MAX_LENGTH);
export const localePreferenceSchema = z.enum([
  "system",
  "zh-CN",
  "en-US",
  "ja-JP",
  "ru-RU",
  "ko-KR",
  "es-ES",
  "pt-BR",
  "id-ID",
  "hi-IN",
  "tr-TR",
]);
const quinInteractionBehaviorSchema = z.enum(["queue", "guide"]);
// launch.md「The user's choice」：读文件时未知取值（降级后读到新版本写的值）按「跟随」处理，
// 不能让一个偏好字段把整份设置读坏。
const dynamicWorkflowModeSettingSchema = z.enum(DYNAMIC_WORKFLOW_MODES).optional().catch(undefined);
const electronReleaseChannelSchema = z.enum(["stable", "preview"]);
const desktopZoomLevelSchema = z.number().int().min(-3).max(5);
/**
 * 桌宠悬浮大小倍率：1 = 当前基准大小（默认值），2/3 = 下限，4/3 = 上限。
 * 设置页滑块 75% 对应 1.0，两端围绕默认值对称；
 * 旧版本保存的 1.0~1.5 倍率会被下方 transform 钳制到 [2/3, 4/3]。
 */
export {
  DESKTOP_PET_SCALE_DEFAULT,
  DESKTOP_PET_SCALE_MAX,
  DESKTOP_PET_SCALE_MIN,
} from "./desktopPetScale.js";
// 外观偏好不值得拒绝整份设置：越界值钳制到范围内，非数字回落默认。
const desktopPetScaleSchema = z
  .number()
  .transform((value) =>
    Math.min(DESKTOP_PET_SCALE_MAX, Math.max(DESKTOP_PET_SCALE_MIN, value)),
  )
  .catch(DESKTOP_PET_SCALE_DEFAULT);
const desktopWindowSizeSchema = z.object({
  width: z.number().int().min(480),
  height: z.number().int().min(640),
  maximized: z.boolean(),
});
export const integratedTerminalShellSelectionSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("auto"),
  }),
  z.object({
    mode: z.literal("shell"),
    dialect: z.enum(["cmd", "git-bash"]),
    id: nonEmptyStringSchema,
    label: nonEmptyStringSchema,
    path: nonEmptyStringSchema,
  }),
]);
const enabledBuiltinAgentCliProvidersSchema = z
  // 兼容旧 settings：历史列表可能残留三方 CLI provider，解析后统一归一为 Quin Work Agent。
  .array(z.enum(["claude", "opencode", "gemini", "codex", "glm"]))
  .transform(() => [...QUIN_ENABLED_AGENT_PROVIDERS]);
const providerFamilyDomainSchema = z.enum(["zai", "bigmodel"]);

export const postUpdateReleaseNotesPayloadSchema = z.object({
  version: nonEmptyStringSchema,
  title: nonEmptyStringSchema,
  markdown: nonEmptyStringSchema,
  releaseDate: nonEmptyStringSchema.optional(),
  releaseNotesByLocale: z
    .partialRecord(
      localeSchema,
      z.object({ title: nonEmptyStringSchema, markdown: nonEmptyStringSchema }),
    )
    .optional(),
});

const skippedElectronUpdateVersionsSchema = z
  .partialRecord(electronReleaseChannelSchema, nonEmptyStringSchema)
  .default({});

const remoteWorkspaceTargetSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("ssh"),
    host: nonEmptyStringSchema,
    port: z.number().int().positive().max(65535).optional(),
    username: nonEmptyStringSchema,
    sshConfigAlias: nonEmptyStringSchema.optional(),
    privateKeyPath: z.string().optional(),
    assetInstallMode: z.enum(REMOTE_ASSET_INSTALL_MODES).optional(),
    resourcePackages: z
      .object({
        selectedPackageIds: z.array(z.string().refine(isKnownRemoteResourcePackageId)).optional(),
      })
      .optional(),
    passwordCredentialKey: nonEmptyStringSchema.optional(),
    privateKeyPassphraseCredentialKey: nonEmptyStringSchema.optional(),
  }),
  z.object({
    kind: z.literal("wsl"),
    distro: z.string().optional(),
    // 远程历史重连会直接使用 settings 中的 WSL user，必须和连接入口共用校验，避免绕过 UI 后污染 identity/日志。
    user: wslUserSchema.optional(),
  }),
  z.object({
    kind: z.literal("docker"),
    container: nonEmptyStringSchema,
  }),
  z.object({
    kind: z.literal("server"),
    url: z.string().url(),
    name: nonEmptyStringSchema.optional(),
    workspacePath: z.string().optional(),
    serverId: nonEmptyStringSchema.optional(),
    tokenCredentialKey: nonEmptyStringSchema.optional(),
  }),
]);

const appWorkspaceSessionEntrySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("local"),
    workspacePath: nonEmptyStringSchema,
    workspacePurpose: z.enum(["project", "conversation"]).default("project"),
  }),
  z.object({
    kind: z.literal("remote"),
    workspacePath: nonEmptyStringSchema,
    localWorkspacePath: nonEmptyStringSchema.optional(),
    workspaceIdentity: nonEmptyStringSchema.optional(),
    target: remoteWorkspaceTargetSchema,
    lastOpenedAt: z.number().int().nonnegative(),
    lastConnectionStatus: z.enum(["connected", "failed"]),
    lastConnectionError: z.string().optional(),
  }),
]);

const webRemoteControlExternalRelayDeviceSchema = z.object({
  deviceSid: nonEmptyStringSchema,
});
const webRemoteControlLastEnabledContextSchema = z.object({
  workspacePath: nonEmptyStringSchema,
  workspaceIdentity: nonEmptyStringSchema.optional(),
  initialTaskId: nonEmptyStringSchema.optional(),
});
const quinEndpointOriginSchema = z.preprocess((value) => {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  try {
    return normalizeQuinEndpointOrigin(trimmed);
  } catch {
    return undefined;
  }
}, z.string().optional());

function sanitizeQuinEndpointOrigin(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const raw = value as Record<string, unknown>;
  if (!("quinEndpointOrigin" in raw)) {
    return value;
  }
  const parsed = quinEndpointOriginSchema.safeParse(raw.quinEndpointOrigin);
  if (parsed.success && typeof parsed.data === "string") {
    return { ...raw, quinEndpointOrigin: parsed.data };
  }
  const { quinEndpointOrigin: _quinEndpointOrigin, ...next } = raw;
  // 非生产 endpoint override 是开发辅助字段，坏值只丢弃该字段，不能拖垮整个 settings 读取。
  return next;
}

function sanitizeDesktopWindowSize(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const raw = value as Record<string, unknown>;
  if (!("desktopWindowSize" in raw)) {
    return value;
  }
  const parsed = desktopWindowSizeSchema.safeParse(raw.desktopWindowSize);
  if (parsed.success) {
    return value;
  }
  const { desktopWindowSize: _desktopWindowSize, ...next } = raw;
  // 窗口尺寸是非关键偏好，坏值若参与整份 schema 校验，会让其他合法设置全部回退默认。
  // 读取历史设置时只丢弃损坏字段；写入 patch 仍保持严格校验，避免继续产生坏数据。
  return next;
}

function sanitizeEmbeddedBrowserViewportPreference(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const raw = value as Record<string, unknown>;
  if (!("embeddedBrowserViewportPreference" in raw)) {
    return value;
  }
  const parsed = embeddedBrowserViewportPreferenceSchema.safeParse(
    raw.embeddedBrowserViewportPreference,
  );
  if (parsed.success) {
    return value;
  }
  const { embeddedBrowserViewportPreference: _embeddedBrowserViewportPreference, ...next } = raw;
  // 显示偏好不是关键启动状态，单字段损坏不应让整份 setting.json 被隔离。
  // 读取时只丢弃坏偏好并回到默认值；patch 写入仍严格拒绝非法尺寸与缩放。
  return next;
}

function migrateCloseToTrayOnWindowsDefault(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const raw = value as Record<string, unknown>;
  if (raw.closeToTrayOnWindowsMigrationInitialized === true) {
    return value;
  }
  return {
    ...raw,
    // 初始化原因：旧版会把默认 false 和用户手动关闭都保存成同一个值，无法可靠区分。
    // 本版本统一开启一次；写入迁移标记后，后续再按用户明确选择保留 true/false。
    closeToTrayOnWindows: true,
    closeToTrayOnWindowsMigrationInitialized: true,
  };
}

function migrateMessageStreamShowReasoningDefault(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const raw = value as Record<string, unknown>;
  if (raw.messageStreamShowReasoningMigrationInitialized === true) {
    return value;
  }
  return {
    ...raw,
    // 初始化原因：旧版会把默认 false 和用户手动关闭都保存成同一个值，无法可靠区分。
    // 本版本统一开启一次；写入迁移标记后，后续再按用户明确选择保留 true/false。
    messageStreamShowReasoning: true,
    messageStreamShowReasoningMigrationInitialized: true,
  };
}

function migrateLegacyLocalePreference(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const raw = value as Record<string, unknown>;
  if ("localePreference" in raw || !("locale" in raw)) {
    return value;
  }

  const parsedLocale = localeSchema.safeParse(raw.locale);
  if (!parsedLocale.success) {
    return value;
  }

  return {
    ...raw,
    // 旧 setting.json 只有 locale，无法区分“用户显式选择 zh-CN”和“默认值 zh-CN”。
    // 对已经落盘的旧配置保留原 locale 作为显式偏好，避免升级后误切到 system。
    localePreference: parsedLocale.data,
  };
}

const legacyRemoteWorkspaceHistoryEntrySchema = z.object({
  id: nonEmptyStringSchema,
  workspacePath: nonEmptyStringSchema,
  localWorkspacePath: nonEmptyStringSchema.optional(),
  workspaceIdentity: nonEmptyStringSchema.optional(),
  target: remoteWorkspaceTargetSchema,
  lastOpenedAt: z.number().int().nonnegative(),
  lastConnectionStatus: z.enum(["connected", "failed"]),
  lastConnectionError: z.string().optional(),
});

function migrateLegacyBuiltinAgentCliProviders(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const raw = value as {
    enabledBuiltinAgentCliProviders?: unknown;
  };

  // Bugfix: 单 Quin Work Agent 迁移后，旧 setting.json 可能还保存已移除的第三方 CLI provider
  // 的启用状态。若这些值继续进入 UI / bot 的 provider 选项，会和 server 侧唯一 glm 状态打架。
  // 这里在 schema 入口统一归一到 Quin Work Agent，让核心 provider 状态只有一个事实源。
  return {
    ...raw,
    enabledBuiltinAgentCliProviders: [...QUIN_ENABLED_AGENT_PROVIDERS],
  };
}

function stripHistoricalRemoteResourcePackages(target: unknown): unknown {
  if (!target || typeof target !== "object" || Array.isArray(target)) {
    return target;
  }

  const rawTarget = target as Record<string, unknown>;
  if (rawTarget.kind !== "ssh" || !("resourcePackages" in rawTarget)) {
    return target;
  }

  const { resourcePackages: _resourcePackages, ...nextTarget } = rawTarget;
  // SSH 部署固定使用完整 active 资源集；旧 setting.json 里的 resourcePackages 是历史裁剪，
  // 在配置入口清掉，避免后续重连或 tab 恢复继续读取。
  return nextTarget;
}

function migrateLegacyWorkspaceSession(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const raw = value as {
    lastOpenTabs?: unknown;
    lastWorkspaceSession?: unknown;
    remoteWorkspaceHistory?: unknown;
  };
  const migrated = { ...raw } as Record<string, unknown>;
  const lastWorkspaceSession = Array.isArray(raw.lastWorkspaceSession)
    ? raw.lastWorkspaceSession
    : [];

  const hasLegacyRemoteEntries = lastWorkspaceSession.some((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return false;
    }
    return "historyId" in (entry as Record<string, unknown>);
  });

  const legacyRemoteHistory = Array.isArray(raw.remoteWorkspaceHistory)
    ? raw.remoteWorkspaceHistory
    : [];
  const legacyRemoteHistoryById = new Map(
    legacyRemoteHistory.flatMap((entry) => {
      const sanitizedEntry =
        entry && typeof entry === "object" && !Array.isArray(entry)
          ? {
              ...(entry as Record<string, unknown>),
              // 更老的 remoteWorkspaceHistory 可能保存了已退役资源包 ID。
              // 先剥离历史选择再走 schema，避免迁移阶段误删整条远程历史。
              target: stripHistoricalRemoteResourcePackages(
                (entry as Record<string, unknown>).target,
              ),
            }
          : entry;
      const parsed = legacyRemoteWorkspaceHistoryEntrySchema.safeParse(sanitizedEntry);
      return parsed.success ? [[parsed.data.id, parsed.data] as const] : [];
    }),
  );

  const migratedWorkspaceSessionEntries: Record<string, unknown>[] =
    lastWorkspaceSession.length > 0
      ? lastWorkspaceSession.flatMap((entry): Record<string, unknown>[] => {
          if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            return [];
          }

          const rawEntry = entry as Record<string, unknown>;
          if (rawEntry.kind === "local" && typeof rawEntry.workspacePath === "string") {
            return [
              {
                kind: "local",
                workspacePath: rawEntry.workspacePath,
                workspacePurpose:
                  rawEntry.workspacePurpose === "conversation" ? "conversation" : "project",
              },
            ];
          }

          if (rawEntry.kind === "remote") {
            if (typeof rawEntry.workspacePath === "string" && rawEntry.target) {
              return [
                {
                  ...rawEntry,
                  target: stripHistoricalRemoteResourcePackages(rawEntry.target),
                },
              ];
            }

            if (typeof rawEntry.historyId === "string") {
              const legacyRemoteEntry = legacyRemoteHistoryById.get(rawEntry.historyId);
              return legacyRemoteEntry
                ? [
                    {
                      kind: "remote",
                      workspacePath: legacyRemoteEntry.workspacePath,
                      ...(legacyRemoteEntry.localWorkspacePath
                        ? { localWorkspacePath: legacyRemoteEntry.localWorkspacePath }
                        : {}),
                      ...(legacyRemoteEntry.workspaceIdentity
                        ? { workspaceIdentity: legacyRemoteEntry.workspaceIdentity }
                        : {}),
                      target: stripHistoricalRemoteResourcePackages(legacyRemoteEntry.target),
                      lastOpenedAt: legacyRemoteEntry.lastOpenedAt,
                      lastConnectionStatus: legacyRemoteEntry.lastConnectionStatus,
                      ...(legacyRemoteEntry.lastConnectionError
                        ? { lastConnectionError: legacyRemoteEntry.lastConnectionError }
                        : {}),
                    },
                  ]
                : [];
            }
          }

          return [];
        })
      : [];
  const migratedLegacyLocalEntries = Array.isArray(raw.lastOpenTabs)
    ? raw.lastOpenTabs.flatMap((workspacePath) =>
        typeof workspacePath === "string"
          ? [
              {
                kind: "local" as const,
                workspacePath,
                workspacePurpose: "project" as const,
              },
            ]
          : [],
      )
    : [];
  const existingLocalWorkspacePaths = new Set(
    migratedWorkspaceSessionEntries.flatMap((entry) =>
      entry.kind === "local" && typeof entry.workspacePath === "string"
        ? [entry.workspacePath]
        : [],
    ),
  );
  const nextWorkspaceSession = [
    ...migratedWorkspaceSessionEntries,
    ...migratedLegacyLocalEntries.filter(
      (entry) => !existingLocalWorkspacePaths.has(entry.workspacePath),
    ),
  ];

  // 旧 setting.json 把本地会话、远端历史、组合会话拆在三处存，
  // 一旦只删掉其中一处，启动恢复就会出现“列表还在但恢复不到”或“远端数据残留”的分叉状态。
  // 这里在 schema 解析阶段统一合并进 lastWorkspaceSession，并主动移除旧字段，
  // 保证后续所有读写都只围绕单一真相源展开。
  if (
    nextWorkspaceSession.length > 0 ||
    hasLegacyRemoteEntries ||
    Array.isArray(raw.lastOpenTabs)
  ) {
    migrated.lastWorkspaceSession = nextWorkspaceSession;
  }
  delete migrated.lastOpenTabs;
  delete migrated.remoteWorkspaceHistory;
  return migrated;
}

/** Computer Use 逐应用授权（PRD FR-7.6）：用户允许过的应用（按可执行文件路径）。 */
const cuaAppGrantSchema = z
  .object({
    exePath: nonEmptyStringSchema,
    name: z.string().trim().max(120).optional(),
    allowedAtMs: z.number().int().nonnegative().optional(),
    /** 授权到期时间；缺省 = 不限期（由用户在设置里撤销）。 */
    expiresAtMs: z.number().int().nonnegative().optional(),
  })
  .strict();

const cuaAppGrantsSchema = z.array(cuaAppGrantSchema).max(200).optional();

/**
 * 自托管权益/额度的接入点（PRD FR-4.15 的"接口位"）。
 *
 * 未配置就是未配置：`baseUrl` 缺省时界面走空态 + 配置引导，而不是显示 0
 * （0 会被读成"额度用完"）。`token` 只用于回环之外的部署；回环部署可以留空。
 */
const selfHostedEntitlementSchema = z
  .object({
    baseUrl: z.string().trim().max(2048).optional(),
    token: z.string().trim().max(4096).optional(),
  })
  .strict()
  .optional();

/** 称呼与身份（N7）：两套 schema（带默认值 / 补丁）共用同一份形状。 */
const personaSettingsSchema = z
  .object({
    assistantName: nonEmptyStringSchema.optional(),
    userName: nonEmptyStringSchema.optional(),
    tone: z.enum(["concise", "formal", "neutral", "playful", "warm"]).optional(),
    autonomy: z.enum(["act-first", "ask-first", "balanced"]).optional(),
  })
  .strict()
  .optional();

/**
 * 远程 ASR 的字段形状（设置页与独立持久化文件共用）。
 *
 * 为什么单独抽出来：账号 provider 自动同步会以旧 `voice` 快照整体覆盖 setting.json，
 * 而写入方在账号/bundled 进程、不经过本仓库的设置服务。远程 ASR 是用户手填的端点配置，
 * 被旧快照连带清掉后没有任何提示。因此它另存一份 `voice-remote-asr.json`（见
 * `settingService` 的 override 读取），这个 schema 是该文件整体校验与 settings 内嵌共用的唯一形状。
 */
const voiceRemoteAsrObjectSchema = z
  .object({
    providerId: z.enum(["deepseek", "siliconflow", "groq", "openai", "custom"]).optional(),
    protocol: z.enum(["openai", "deepseek"]).optional(),
    baseUrl: z.string().trim().url().optional(),
    model: nonEmptyStringSchema.optional(),
    language: z.string().trim().min(2).max(16).optional(),
    timeoutSeconds: z.number().int().min(5).max(60).optional(),
    fallbackToLocal: z.boolean().optional(),
  })
  .strict();

/** `voice-remote-asr.json` 的文件级形状（`remoteAsr` 必填；清除即删除文件）。 */
export const voiceRemoteAsrPersistenceSchema = z
  .object({ remoteAsr: voiceRemoteAsrObjectSchema })
  .strict();

/** 会议助手设置（设置 › 会议助手）：检测提示 / 双流采集 / 保留策略。
 *
 * 与 voice 同一条纪律：整体 `.catch(undefined)`，字段非法只丢这一项，不拖垮整份设置。
 * 缺省值由 `normalizeMeetingSettings` 在读取侧补齐（schema 只管形状）。
 */
const meetingSettingsSchema = z
  .object({
    detectEnabled: z.boolean().optional(),
    detectCooldownMinutes: z
      .number()
      .int()
      .min(1)
      .max(MEETING_DETECT_COOLDOWN_MINUTES_MAX)
      .optional(),
    extraApps: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
    /** 启用的内置会议应用分组 id（缺省 = 全部）。 */
    enabledApps: z.array(z.string().trim().min(1).max(64)).max(64).optional(),
    captureSystemAudio: z.boolean().optional(),
    /** 首版不落盘；字段保留以兼容未来开启音频保留的版本。 */
    keepAudio: z.boolean().optional(),
    retentionDays: z.number().int().min(0).max(MEETING_RETENTION_DAYS_MAX).optional(),
    summaryTemplate: z.enum(MEETING_SUMMARY_TEMPLATE_IDS).optional(),
    /** 是否用主模型猜远端说话人姓名（默认开）。 */
    speakerGuessEnabled: z.boolean().optional(),
    /** 说话人显示模式（默认 name）；非法值使整个 meeting 回落缺省（见下方 catch）。 */
    speakerDisplayMode: z.enum(MEETING_SPEAKER_DISPLAY_MODES).optional(),
    /** 麦克风路回声去重（默认开）。 */
    echoDedupeEnabled: z.boolean().optional(),
    /** 录制中定时刷新纪要（默认关）。 */
    incrementalSummaryEnabled: z.boolean().optional(),
    /** 会议应用挂断后自动结束（默认开）。 */
    autoEndEnabled: z.boolean().optional(),
    /** 识别语言提示；缺省自动。口径同 voice.sttLanguage（2..16）。 */
    language: z.string().trim().min(2).max(16).optional(),
    micDeviceId: nonEmptyStringSchema.optional(),
  })
  .strict()
  .optional()
  .catch(undefined);

/** 语音设置（FR-14）：转写 / 朗读各自的服务商与参数；全部缺省时整体不存。 */
const voiceSettingsSchema = z
  .object({
    sttProviderId: nonEmptyStringSchema.optional(),
    // ISO-639-1；上限与协议侧的 language 字段一致（2..16）。
    sttLanguage: z.string().trim().min(2).max(16).optional(),
    ttsProviderId: nonEmptyStringSchema.optional(),
    ttsVoice: nonEmptyStringSchema.optional(),
    // 语速边界与 `v4SpeakTextPayloadSchema` 一致（0.25–4）。
    ttsSpeed: z.number().min(0.25).max(4).optional(),
    /**
     * 自动发送档位（FR-14.17 / FR-14.28）。
     *
     * `catch(confirm)` 是**必需的**：这个对象在顶层是 `.strict()`，字段非法会让整个
     * `voice` 校验失败，而设置读取失败会退回默认设置——症状是"设置页看起来全丢了"，
     * 比丢掉一个档位严重得多。认不出的档位一律回落"仅插入待确认"（把内容发出去的动作
     * 不能靠猜）。
     */
    autoSendMode: z.enum(VOICE_AUTO_SEND_MODES).catch(VOICE_AUTO_SEND_MODE_DEFAULT).optional(),
    // 撤销窗口秒数；上限 30 的取舍见 `voice-settings.ts`。同样 catch，不牵连整个设置。
    autoSendUndoSeconds: z
      .number()
      .int()
      .min(VOICE_AUTO_SEND_UNDO_SECONDS_MIN)
      .max(VOICE_AUTO_SEND_UNDO_SECONDS_MAX)
      .catch(VOICE_AUTO_SEND_UNDO_SECONDS_DEFAULT)
      .optional(),
    /**
     * 全局热键（FR-14.14 ③）：开关 + accelerator。
     *
     * 两个字段仍然 `catch` 而不是裸 schema——本对象是 `.strict()`，字段非法会让整个
     * `voice` 校验失败，症状是"设置页看起来全丢了"（与 autoSendMode 同一条纪律）。
     * 键位校验直接复用 shared 的解析器：**界面、设置读取、main 侧注册判定共用一份规则**，
     * 否则手改 setting.json 写入的"界面录不出来、main 也注册不了"的键位会一路静默。
     */
    globalHotkeyEnabled: z.boolean().catch(false).optional(),
    globalHotkey: z
      .string()
      .trim()
      .min(1)
      .max(VOICE_GLOBAL_HOTKEY_MAX_LENGTH)
      .refine((value) => resolveVoiceGlobalHotkeyAccelerator(value).kind === "ok")
      .optional()
      .catch(undefined),
    /**
     * 本地引擎转写（语音输入与会议助手共用）。
     *
     * 整个对象 `catch(undefined)`：字段非法只丢弃这一项，不让 `voice` 整体校验失败
     * （与 autoSendMode / 全局热键同一条纪律）。模型档位与 `voice-settings.ts` 的
     * `VOICE_LOCAL_TRANSCRIPTION_MODELS` 保持一致。
     */
    localTranscription: z
      .object({
        enabled: z.boolean(),
        model: z.enum(["sensevoice", "whisper-base", "whisper-small"]).optional(),
        enginePath: nonEmptyStringSchema.optional(),
      })
      .strict()
      .optional()
      .catch(undefined),
    /**
     * 远程 ASR（语音设置 › 远程 ASR）：协议 + 地址 + 模型 + 语言 + 超时。
     * **API Key 不在这里**（加密凭据服务单独保存）；整体 catch(undefined)，
     * 字段非法只丢这一项，不让 `voice` 整体校验失败。
     */
    remoteAsr: voiceRemoteAsrObjectSchema.optional().catch(undefined),
  })
  .strict()
  .optional();

const appSettingsObjectSchema = z.object({
  recentProjects: z.array(z.string()).default([]),
  lastActiveWorkspace: appWorkspaceSessionEntrySchema.nullable().optional(),
  /** 每个 Source Server 已解析的 canonical conversation backing workspace（R3）。 */
  remoteConversationWorkspaceBySourceServerId: z
    .record(
      nonEmptyStringSchema,
      z
        .object({
          workspacePath: nonEmptyStringSchema,
          lastResolvedAt: z.number().int().nonnegative(),
        })
        .strict(),
    )
    .optional(),
  sourceServers: z.array(sourceServerRecordSchema).default([]),
  connectionProfiles: z.array(connectionProfileSchema).default([]),
  /** R3 workspace 打开历史；连接线路与 workspace 实体分离。 */
  sourceServerWorkspaceHistory: z.array(sourceServerWorkspaceHistoryEntrySchema).default([]),
  sourceServerDirectoryMigrationVersion: z.literal(1).optional(),
  // 该开关必须同时出现在完整 schema：patch 合并后再走完整 schema 时，缺失会把显式 false 剥离，
  // 导致重启后恢复为默认开启。
  remoteStartupAutoReconnectEnabled: z.boolean().optional(),
  locale: localeSchema.default("zh-CN"),
  // 快捷键用户覆盖（语义校验在 ui/src/shortcuts 生效表阶段容错，schema 只管形状）
  shortcutBindings: z.record(z.string(), z.array(z.string())).optional(),
  localePreference: localePreferenceSchema.default("system"),
  terminalInheritSystemProfile: z.boolean().default(true),
  terminalFontFamily: nonEmptyStringSchema.optional(),
  integratedTerminalShell: integratedTerminalShellSelectionSchema.optional(),
  httpProxy: nonEmptyStringSchema.optional(),
  httpProxyNoProxy: nonEmptyStringSchema.optional(),
  httpProxyCaCertPath: nonEmptyStringSchema.optional(),
  preinstalledToolsAutoInstall: z.boolean().optional(),
  preinstalledToolsAgentDisabled: z.array(z.string().min(1)).optional(),
  // FR-3.5：离线模式默认关闭；打开后只允许本机与白名单出网。
  offlineMode: z.boolean().default(false),
  networkAllowlist: nonEmptyStringSchema.optional(),
  // 称呼与身份（N7）：缺省没有配置。
  persona: personaSettingsSchema,
  /** 皮肤设置（外观-皮肤设置）：壁纸/14 区透明度/毛玻璃/动态特效。缺省 = 关闭。 */
  skin: skinSettingsSchema.optional(),
  /** Computer Use 逐应用授权（FR-7.6）：缺省 = 没有任何应用被允许（写动作会被拒）。 */
  cuaAppGrants: cuaAppGrantsSchema,
  selfHostedEntitlement: selfHostedEntitlementSchema,
  /**
   * 选中的插件人设（FR-19.18）：`<pluginId>:<名字>`；空串表示跟随身份文件。
   *
   * 必须出现在**两处** schema 里（完整设置与 patch）：zod 会剥掉未声明的键，
   * 漏一处就是"选了没用"或"存不住"。
   */
  outputStyleRef: nonEmptyStringSchema.optional(),
  // 语音设置（FR-14）：缺省没有配置 = 自动选 provider、自动判语言。
  voice: voiceSettingsSchema,
  meeting: meetingSettingsSchema,
  /**
   * 聊天 Bot 出站通知（FR-16.5）：完成通知与进度通知的开关与阈值。
   *
   * 两个 schema 引用**同一个** `botNotificationSettingsSchema`（不是抄两份）：
   * 它自带逐字段 `.catch` 回落，抄一份就等于把回落纪律抄漏一次，
   * 那种漏法表现为"改了不生效"或"存不住"，且只在某个入口下复现。
   */
  botNotifications: botNotificationSettingsSchema,
  /** 用量预算与告警（FR-10.6）：同样必须出现在两处 schema 里，否则"设了不生效"。 */
  usageBudget: usageBudgetSettingsSchema.optional(),
  /** 路由策略（FR-10.7）：与预算同一条搬运路径，同样必须两处都有。 */
  usageRouting: usageRoutingSettingsSchema.optional(),
  /** 本地生成内容过滤（FR-15.10）：同样必须两处都有。 */
  imageSafety: imageSafetySettingsSchema.optional(),
  /**
   * 沙箱档位（FR-6.5）：设置与 agent 配置同样分属两个文件，靠 personaSync 搬运。
   * 名字取自 `@quin/shared` 的同一份词典——两处各写一遍名字的后果是
   * "设置里能选、agent 侧不认识 → 静默忽略"，用户以为设了其实没设。
   */
  sandbox: sandboxSettingsSchema.optional(),
  embeddedBrowserAllowInsecureCertificates: z.boolean().default(false),
  fileTreeHtmlClickOpensBrowser: z.boolean().default(false),
  // 无法识别的取值（如回滚后读到更新版本新增的浏览器）按默认处理，不让整份设置校验失败回到默认值。
  browserUseDefaultBrowser: browserUseDefaultBrowserSchema.catch(
    DEFAULT_BROWSER_USE_DEFAULT_BROWSER,
  ),
  embeddedBrowserViewportPreference: embeddedBrowserViewportPreferenceSchema.default(
    DEFAULT_EMBEDDED_BROWSER_VIEWPORT_PREFERENCE,
  ),
  // 输入框电脑操作入口改为默认不展示，设置项保留、默认关闭。
  // default 只对缺省字段生效，显式存过 false 的用户仍保持展示。
  computerUseComposerEntryHidden: z.boolean().default(true),
  taskAutoArchiveEnabled: z.boolean().default(false),
  taskAutoArchiveOlderThanDays: z.number().int().positive().max(365).default(30),
  // 用量明细保留天数：null = 永久保留（默认，保持升级前的全历史行为）。
  usageDataRetentionDays: z.number().int().positive().max(3650).nullable().default(null),
  closeToTrayOnWindows: z.boolean().default(true),
  desktopPetEnabled: z.boolean().default(true),
  // 桌宠大小倍率：缺失/非法回落默认 1，越界值由 schema 内 transform 钳制。
  desktopPetScale: desktopPetScaleSchema,
  // 允许宠物四处走动；缺省开启，关闭后宠物只停在当前位置。
  desktopPetWalkEnabled: z.boolean().default(true),
  // 项目侧栏（左侧任务列表本体）默认开启：与上游一致，任务列表就是项目侧栏；
  // 显式关闭时回退旧的 WorkspaceSidebar 任务区（应急开关）。
  projectSidebarEnabled: z.boolean().default(true),
  closeToTrayOnWindowsMigrationInitialized: z.boolean().default(true),
  // default(false)：新装与存量用户首次启动都视为未归位，由 main 进程按平台决定是否迁移。
  closeToTrayLinuxMigrationInitialized: z.boolean().default(false),
  keepAwakeWhileRunning: z.boolean().default(false),
  // 开机自启动：用户明确要求默认关闭，不跟随任何平台默认值。
  autoLaunchOnStartup: z.boolean().default(false),
  desktopZoomLevel: desktopZoomLevelSchema.optional(),
  desktopWindowSize: desktopWindowSizeSchema.optional(),
  desktopChromiumHardwareAccelerationEnabled: z.boolean().default(true),
  messageStreamShowReasoning: z.boolean().default(true),
  messageStreamShowReasoningMigrationInitialized: z.boolean().default(true),
  messageStreamShowTodos: z.boolean().default(false),
  quinInteractionBehavior: quinInteractionBehaviorSchema.default("queue"),
  askUserQuestionAutoResolutionEnabled: z.boolean().default(true),
  modelIoPersistEnabled: z.boolean().default(false),
  modelIoFullRetentionEnabled: z.boolean().default(false),
  // 插件自动推荐默认关闭：打开后本轮输入才开放插件发现工具面。
  pluginAutoRecommendationEnabled: z.boolean().default(false),
  dynamicWorkflowMode: dynamicWorkflowModeSettingSchema,
  offPeakTasksEnabled: z.boolean().default(false),
  enabledBuiltinAgentCliProviders: enabledBuiltinAgentCliProvidersSchema.default([
    ...QUIN_ENABLED_AGENT_PROVIDERS,
  ]),
  startPlanRecommendationDismissed: z.boolean().default(false),
  providerFamilyConnectionSelections: providerFamilyConnectionSelectionSettingsSchema.default({}),
  providerFamilyDomain: providerFamilyDomainSchema.optional(),
  providerFamilyDomainUpdatedAt: z.number().int().nonnegative().optional(),
  providerFamilyDomainMigrated: z.boolean().default(false),
  nativeSearchEnhancementsEnabled: z.boolean().default(true),
  toolSearchMode: appToolSearchModeSchema.default("off"),
  totalTokensReminderEnabled: z.boolean().default(false),
  agentAlwaysBackgroundEnabled: z.boolean().default(true),
  onboardingOccupation: appSettingsOccupationSchema.nullish(),
  proactiveSuggestionsEnabled: z.boolean().optional(),
  // FR-18.M7：与 CLI 统一为默认开启（CLI 侧 `features.memory ?? true`）。
  // 用户仍可在设置里关掉；引导页会先问一次并解释成本。
  memoryEnabled: z.boolean().default(true),
  // 手改出的非法值（空串、超长）按未设置处理，不能让这一项把整份设置读坏。
  replyLanguage: replyLanguageSchema.optional().catch(undefined),
  /**
   * 记忆生命周期巡检的间隔（小时）。`0` = 关闭。
   *
   * 默认 24 小时：巡检**只写报告与留痕、绝不删除**（N3 默认人工审批），
   * 所以默认开着是可接受的；不想让它跑的人把这里设成 0。
   */
  memorySweepIntervalHours: z.number().int().min(0).max(720).default(24),
  /**
   * 自动进化周期（小时，FR-18.E9/E11）：0 = 关闭。默认每周——
   * 进化的产物是资产修订，日更只会把审批队列变成负担；用户随时能关。
   */
  evolutionAutoCycleIntervalHours: z.number().int().min(0).max(720).default(168),
  lastWorkspaceSession: z.array(appWorkspaceSessionEntrySchema).default([]),
  lastActiveTabIndex: z.number().int().nonnegative().default(0),
  lastActiveTaskByWorkspace: z.record(z.string(), z.string()).optional(),
  dataBaseDir: z.string().trim().min(1).optional(),
  pendingPostUpdateReleaseNotes: postUpdateReleaseNotesPayloadSchema.optional(),
  receivePreviewUpdates: z.boolean().default(false),
  autoDownloadAndInstallUpdates: z.boolean().default(false),
  skippedElectronUpdateVersions: skippedElectronUpdateVersionsSchema,
  settingsSyncFirstRunPromptHandled: z.boolean().optional(),
  webRemoteControlExternalRelayDevice: webRemoteControlExternalRelayDeviceSchema.optional(),
  webRemoteControlLastEnabledContext: webRemoteControlLastEnabledContextSchema.optional(),
  quinEndpointOrigin: quinEndpointOriginSchema.optional(),
  ...launcherSettingsSchemaFields,
});

export const appSettingsSchema = z.preprocess(
  (value) =>
    sanitizeEmbeddedBrowserViewportPreference(
      sanitizeDesktopWindowSize(
        migrateMessageStreamShowReasoningDefault(
          migrateCloseToTrayOnWindowsDefault(
            migrateLegacyLocalePreference(
              sanitizeQuinEndpointOrigin(
                migrateLegacyWorkspaceSession(migrateLegacyBuiltinAgentCliProviders(value)),
              ),
            ),
          ),
        ),
      ),
    ),
  appSettingsObjectSchema,
);

export const appSettingsPatchSchema = z.object({
  recentProjects: z.array(z.string()).optional(),
  lastActiveWorkspace: appWorkspaceSessionEntrySchema.nullable().optional(),
  remoteConversationWorkspaceBySourceServerId: z
    .record(
      nonEmptyStringSchema,
      z
        .object({
          workspacePath: nonEmptyStringSchema,
          lastResolvedAt: z.number().int().nonnegative(),
        })
        .strict(),
    )
    .optional(),
  sourceServers: z.array(sourceServerRecordSchema).optional(),
  connectionProfiles: z.array(connectionProfileSchema).optional(),
  sourceServerWorkspaceHistory: z.array(sourceServerWorkspaceHistoryEntrySchema).optional(),
  sourceServerDirectoryMigrationVersion: z.literal(1).optional(),
  remoteStartupAutoReconnectEnabled: z.boolean().optional(),
  locale: localeSchema.optional(),
  shortcutBindings: z.record(z.string(), z.array(z.string())).optional(),
  localePreference: localePreferenceSchema.optional(),
  terminalInheritSystemProfile: z.boolean().optional(),
  terminalFontFamily: nonEmptyStringSchema.optional(),
  integratedTerminalShell: integratedTerminalShellSelectionSchema.optional(),
  httpProxy: nonEmptyStringSchema.optional(),
  httpProxyNoProxy: nonEmptyStringSchema.optional(),
  httpProxyCaCertPath: nonEmptyStringSchema.optional(),
  preinstalledToolsAutoInstall: z.boolean().optional(),
  preinstalledToolsAgentDisabled: z.array(z.string().min(1)).optional(),
  offlineMode: z.boolean().optional(),
  networkAllowlist: nonEmptyStringSchema.optional(),
  /** 称呼与身份（N7）：用户本人级别，同步进 agent 配置的 `persona`。 */
  persona: personaSettingsSchema,
  /** 皮肤设置（外观-皮肤设置）：壁纸/14 区透明度/毛玻璃/动态特效。 */
  skin: skinSettingsSchema.optional(),
  /** Computer Use 逐应用授权（FR-7.6）：同样必须两处都有，否则"允许了不生效"。 */
  cuaAppGrants: cuaAppGrantsSchema,
  selfHostedEntitlement: selfHostedEntitlementSchema,
  /**
   * 选中的插件人设（FR-19.18）：`<pluginId>:<名字>`；空串表示跟随身份文件。
   *
   * 必须出现在**两处** schema 里（完整设置与 patch）：zod 会剥掉未声明的键，
   * 漏一处就是"选了没用"或"存不住"。
   */
  outputStyleRef: nonEmptyStringSchema.optional(),
  /** 语音设置（FR-14）：转写 provider 与语言提示，随下一个 `transcribeVoice` 生效。 */
  voice: voiceSettingsSchema,
  meeting: meetingSettingsSchema,
  /** 聊天 Bot 出站通知（FR-16.5）：与完整设置引用同一份 schema（见上面的说明）。 */
  botNotifications: botNotificationSettingsSchema,
  usageBudget: usageBudgetSettingsSchema.optional(),
  /** 路由策略（FR-10.7）：能力链排序，随下一次应用配置重建 port 生效。 */
  usageRouting: usageRoutingSettingsSchema.optional(),
  /** 本地生成内容过滤（FR-15.10）。 */
  imageSafety: imageSafetySettingsSchema.optional(),
  /** 沙箱档位（FR-6.5）：只收紧不放松，随下一次 agent 启动生效。 */
  sandbox: sandboxSettingsSchema.optional(),
  embeddedBrowserAllowInsecureCertificates: z.boolean().optional(),
  fileTreeHtmlClickOpensBrowser: z.boolean().optional(),
  browserUseDefaultBrowser: browserUseDefaultBrowserSchema.optional(),
  embeddedBrowserViewportPreference: embeddedBrowserViewportPreferenceSchema.optional(),
  computerUseComposerEntryHidden: z.boolean().optional(),
  taskAutoArchiveEnabled: z.boolean().optional(),
  taskAutoArchiveOlderThanDays: z.number().int().positive().max(365).optional(),
  usageDataRetentionDays: z.number().int().positive().max(3650).nullable().optional(),
  closeToTrayOnWindows: z.boolean().optional(),
  desktopPetEnabled: z.boolean().optional(),
  desktopPetScale: desktopPetScaleSchema.optional(),
  desktopPetWalkEnabled: z.boolean().optional(),
  projectSidebarEnabled: z.boolean().optional(),
  keepAwakeWhileRunning: z.boolean().optional(),
  autoLaunchOnStartup: z.boolean().optional(),
  closeToTrayOnWindowsMigrationInitialized: z.boolean().optional(),
  closeToTrayLinuxMigrationInitialized: z.boolean().optional(),
  desktopZoomLevel: desktopZoomLevelSchema.optional(),
  desktopWindowSize: desktopWindowSizeSchema.optional(),
  desktopChromiumHardwareAccelerationEnabled: z.boolean().optional(),
  messageStreamShowReasoning: z.boolean().optional(),
  messageStreamShowReasoningMigrationInitialized: z.boolean().optional(),
  messageStreamShowTodos: z.boolean().optional(),
  quinInteractionBehavior: quinInteractionBehaviorSchema.optional(),
  askUserQuestionAutoResolutionEnabled: z.boolean().optional(),
  modelIoPersistEnabled: z.boolean().optional(),
  modelIoFullRetentionEnabled: z.boolean().optional(),
  pluginAutoRecommendationEnabled: z.boolean().optional(),
  // 空串是「删除选择、回到跟随」的哨兵：RPC 会吞掉 undefined，normalizeSettingsPatch 把它归一成删除。
  dynamicWorkflowMode: z.union([z.enum(DYNAMIC_WORKFLOW_MODES), z.literal("")]).optional(),
  offPeakTasksEnabled: z.boolean().optional(),
  enabledBuiltinAgentCliProviders: enabledBuiltinAgentCliProvidersSchema.optional(),
  startPlanRecommendationDismissed: z.boolean().optional(),
  providerFamilyConnectionSelections: providerFamilyConnectionSelectionSettingsSchema.optional(),
  providerFamilyDomain: z.union([providerFamilyDomainSchema, z.literal("")]).optional(),
  providerFamilyDomainUpdatedAt: z.number().int().nonnegative().optional(),
  providerFamilyDomainMigrated: z.boolean().optional(),
  nativeSearchEnhancementsEnabled: z.boolean().optional(),
  toolSearchMode: appToolSearchModeSchema.optional(),
  totalTokensReminderEnabled: z.boolean().optional(),
  agentAlwaysBackgroundEnabled: z.boolean().optional(),
  replyLanguage: replyLanguageSchema.optional(),
  onboardingOccupation: z
    .enum([
      "office",
      "developer",
      "independent",
      "infrastructure",
      "product",
      "design",
      "student",
      "creator",
      "operations",
      "marketing",
      "finance",
      "accounting",
      "legal",
      "other",
    ])
    .nullish(),
  proactiveSuggestionsEnabled: z.boolean().optional(),
  memoryEnabled: z.boolean().optional(),
  memorySweepIntervalHours: z.number().int().min(0).max(720).optional(),
  evolutionAutoCycleIntervalHours: z.number().int().min(0).max(720).optional(),
  lastWorkspaceSession: z.array(appWorkspaceSessionEntrySchema).optional(),
  lastActiveTabIndex: z.number().int().nonnegative().optional(),
  lastActiveTaskByWorkspace: z.record(z.string(), z.string()).optional(),
  dataBaseDir: z.string().trim().min(1).optional(),
  pendingPostUpdateReleaseNotes: postUpdateReleaseNotesPayloadSchema.optional(),
  receivePreviewUpdates: z.boolean().optional(),
  autoDownloadAndInstallUpdates: z.boolean().optional(),
  skippedElectronUpdateVersions: z
    .partialRecord(electronReleaseChannelSchema, nonEmptyStringSchema)
    .optional(),
  settingsSyncFirstRunPromptHandled: z.boolean().optional(),
  webRemoteControlExternalRelayDevice: webRemoteControlExternalRelayDeviceSchema.optional(),
  webRemoteControlLastEnabledContext: webRemoteControlLastEnabledContextSchema.optional(),
  quinEndpointOrigin: quinEndpointOriginSchema.optional(),
  ...launcherSettingsPatchSchemaFields,
});

/** SyncAppSettings 的 IPC 载荷类型；main 侧用它替代原来的 unknown 契约。 */
export type AppSettingsPatch = z.infer<typeof appSettingsPatchSchema>;
