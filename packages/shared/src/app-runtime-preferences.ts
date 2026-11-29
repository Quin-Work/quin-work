import { z } from "zod";

/**
 * 工具搜索模式：auto 在 Quin 解析为 local（支持工具调用的 provider），native 不可用。
 * 默认 off —— 不改变既有会话的完整工具目录行为。
 */
export const appToolSearchModeSchema = z.enum(["auto", "local", "off"]);
export type AppToolSearchMode = z.infer<typeof appToolSearchModeSchema>;

export const APP_RUNTIME_PREFERENCES_CHANGED_BROADCAST_CHANNEL = "settings:app-runtime-preferences";
export const ASK_USER_QUESTION_E2E_CLOCK_SCALE_ENV = "QUIN_E2E_ASK_USER_QUESTION_CLOCK_SCALE";

export const appRuntimePreferencesChangedBroadcastPayloadSchema = z
  .object({
    askUserQuestionAutoResolutionEnabled: z.boolean(),
    // FR-3.7：落盘总开关默认关闭；full 只在总开关打开时才有意义。
    modelIoPersistEnabled: z.boolean().default(false),
    modelIoFullRetentionEnabled: z.boolean().default(false),
    // 插件自动推荐默认关闭：关闭时本轮输入不开放插件发现工具面，已展示的安装卡片仍可完成或跳过。
    pluginAutoRecommendationEnabled: z.boolean().default(false),
  })
  .strict();

export type AppRuntimePreferencesChangedBroadcastPayload = z.infer<
  typeof appRuntimePreferencesChangedBroadcastPayloadSchema
>;
