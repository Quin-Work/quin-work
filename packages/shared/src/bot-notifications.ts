import { z } from "zod";

/**
 * 出站通知（PRD-Quin-Work.md FR-16.5）：完成通知与进度通知的开关与阈值。
 *
 * 为什么单独一层、且放在 shared：这条偏好的**取值范围**有四个消费方——设置 schema（读取回落）、
 * 设置页的阈值输入框、平台服务（写入校验）、运行时决策点（`botReplyDelivery` 的两条通知）。
 * 四处各写一遍边界，迟早出现"界面让填、运行时当没看见"这种只在设置页复现的不一致。
 *
 * 三条刻意的取舍：
 * - **缺省开**（开关缺省 `true`、阈值缺省 60 秒）：通知要兜的是"聊天里发起了一轮、
 *   用户却什么也没等到"这个场景，缺省关等于把最需要它的场景交给用户自己发现；
 * - **关掉只影响这两条**：失败通知在错误路径上，是一轮里唯一的消息，不归这个开关管——
 *   界面上必须把这句话写出来（见 `settings.chatBots.notifications.cost.failureSurvives`），
 *   否则用户会以为"关掉 = 什么都不发"；
 * - **读取回落、写入拒绝**：`setting.json` 可能被手改、被旧版本写过别的形状，
 *   读取路径逐字段回落（`.catch`）、写入路径明确拒绝（`checkBotNotificationSettings`）。
 *   回落是给历史数据用的，不是给新写入用的——否则设置页会显示一个运行时不认的值。
 */

/** 持久化形状（`AppSettings.botNotifications`）。 */
export interface BotNotificationSettings {
  /** 完成通知 + 进度通知的总开关；缺省 `true`。 */
  enabled?: boolean;
  /** 一轮超过这么久还没终态就补一条进度通知（毫秒）；缺省 60 秒。 */
  progressAfterMs?: number;
}

/** 缺省 60 秒：短于此的轮次多半还在正常思考，再早的"仍在运行"只会变成噪音。 */
export const BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT = 60_000;

/** 下限 5 秒：更短的阈值等于给每次正常回答都配一条"仍在运行"。 */
export const BOT_NOTIFICATION_PROGRESS_AFTER_MS_MIN = 5_000;

/** 上限 10 分钟：超过它的轮次基本等于"忘了关"，那时的进度通知已经没有价值。 */
export const BOT_NOTIFICATION_PROGRESS_AFTER_MS_MAX = 600_000;

/** 缺省开（理由见文件头）。 */
export const BOT_NOTIFICATIONS_ENABLED_DEFAULT = true;

/**
 * 设置里的 schema：逐字段 `.catch` 回落，对象整体坏掉时当"没配"。
 *
 * 为什么不是裸 schema：这个对象在 `appSettingsObjectSchema` 里，字段非法会让**整份设置**
 * 校验失败，而设置读取失败会退回默认设置——症状是"设置页看起来全丢了"，
 * 比丢掉一个通知偏好严重得多（与 `voice` 那几个字段同一条纪律）。
 *
 * 两层回落：字段级 `.catch(缺省)` 管单个值坏了，对象级 `.catch({})` 管整块被改成别的类型
 * （比如手改成 `"on"`）——那等于"没配过"，两个字段都回到缺省。
 */
export const botNotificationSettingsSchema = z
  .object({
    enabled: z.boolean().catch(BOT_NOTIFICATIONS_ENABLED_DEFAULT).optional(),
    progressAfterMs: z
      .number()
      .int()
      .min(BOT_NOTIFICATION_PROGRESS_AFTER_MS_MIN)
      .max(BOT_NOTIFICATION_PROGRESS_AFTER_MS_MAX)
      .catch(BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT)
      .optional(),
  })
  .catch({})
  .optional();

/** 运行时口径：两个字段都给得出确定值（缺省已填好），决策点不需要再判 `undefined`。 */
export interface ResolvedBotNotificationSettings {
  readonly enabled: boolean;
  readonly progressAfterMs: number;
}

/**
 * 任意输入（可能缺失、可能是手改的坏值）→ 可用的通知选项。**绝不抛出**。
 *
 * 与 schema 的关系：schema 管"从 setting.json 读出来的值"（那里的上下界就是给用户的边界：
 * 越界回落缺省），这里管"已经拿到手的值"——装配侧可以把一个读当前设置的函数交给宿主
 * （见 `BotNotificationSettingsSource`），函数返回什么都在这里收口：通知链路上不会出现
 * `NaN` 阈值或 `"false"` 这种真值。
 *
 * **这里不夹上下界**：范围是**设置项**的边界，由 schema（读取）与
 * `checkBotNotificationSettings`（写入）保证；宿主自己注入一个很短的阈值是合法用法
 * （既有用例就用 `progressAfterMs: 0` 让进度计时器立刻到点）。两层都管边界只会让
 * "到底以谁为准"变成一个新的问题。只排除真正无意义的值（非有限数、负数）。
 */
export function resolveBotNotificationSettings(
  value: BotNotificationSettings | undefined,
): ResolvedBotNotificationSettings {
  const enabled =
    typeof value?.enabled === "boolean" ? value.enabled : BOT_NOTIFICATIONS_ENABLED_DEFAULT;
  const raw = value?.progressAfterMs;
  return {
    enabled,
    progressAfterMs:
      typeof raw === "number" && Number.isFinite(raw) && raw >= 0
        ? Math.round(raw)
        : BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT,
  };
}

/** 写入时提交的字段（开关与阈值是两个独立控件，各自只交自己那一个）。 */
export interface BotNotificationSettingsPatch {
  readonly enabled?: unknown;
  readonly progressAfterMs?: unknown;
}

/**
 * 落盘前归一：与缺省等价的字段不写。
 *
 * 与 `normalizeVoiceSettings` 同一条纪律：存一个"和缺省一样"的值，只会在 setting.json 里
 * 制造"配过"的假象，并且把**当前缺省钉死在用户身上**——以后调缺省，这些人拿不到新值。
 * 两个字段都等价于缺省时返回 `undefined`（= 没配过，这个键整个不写）。
 */
export function normalizeBotNotificationSettings(
  value: BotNotificationSettings,
): BotNotificationSettings | undefined {
  const enabled = value.enabled === BOT_NOTIFICATIONS_ENABLED_DEFAULT ? undefined : value.enabled;
  const progressAfterMs =
    value.progressAfterMs === BOT_NOTIFICATION_PROGRESS_AFTER_MS_DEFAULT
      ? undefined
      : value.progressAfterMs;
  if (enabled === undefined && progressAfterMs === undefined) return undefined;
  return {
    ...(enabled === undefined ? {} : { enabled }),
    ...(progressAfterMs === undefined ? {} : { progressAfterMs }),
  };
}

export type BotNotificationSettingsCheck =
  | { readonly kind: "ok"; readonly value: BotNotificationSettings }
  | { readonly kind: "invalid"; readonly reason: string };

/** 认不出来的值原样引述一句，用户才看得懂"我填的到底是什么"。 */
function describeValue(value: unknown): string {
  if (typeof value === "string") return `「${value}」`;
  return String(value);
}

/**
 * 写入校验：**只校验给出的字段**，没给的不动。
 *
 * 为什么不复用 schema：schema 的职责是"坏值回落"，这里必须"坏值拒绝"——
 * 堵在入口才能保证落盘的每一份值都是运行时会照做的；回落留给历史数据。
 * 拒绝理由直接给用户看（设置页会原样显示），所以写成一句能照着改的话。
 */
export function checkBotNotificationSettings(
  patch: BotNotificationSettingsPatch,
): BotNotificationSettingsCheck {
  const value: BotNotificationSettings = {};
  if (patch.enabled !== undefined) {
    if (typeof patch.enabled !== "boolean") {
      return {
        kind: "invalid",
        reason: `通知开关只能是 true / false（收到：${describeValue(patch.enabled)}）。`,
      };
    }
    value.enabled = patch.enabled;
  }
  if (patch.progressAfterMs !== undefined) {
    const ms = patch.progressAfterMs;
    if (typeof ms !== "number" || !Number.isInteger(ms)) {
      return {
        kind: "invalid",
        reason: `进度通知阈值要填整数毫秒（收到：${describeValue(ms)}）。`,
      };
    }
    if (
      ms < BOT_NOTIFICATION_PROGRESS_AFTER_MS_MIN ||
      ms > BOT_NOTIFICATION_PROGRESS_AFTER_MS_MAX
    ) {
      return {
        kind: "invalid",
        reason: `进度通知阈值要在 ${BOT_NOTIFICATION_PROGRESS_AFTER_MS_MIN / 1000}–${
          BOT_NOTIFICATION_PROGRESS_AFTER_MS_MAX / 1000
        } 秒之间（收到：${ms / 1000} 秒）。`,
      };
    }
    value.progressAfterMs = ms;
  }
  return { kind: "ok", value };
}

/**
 * 通知偏好的两种给法：直接给值（一次性快照，测试与 CLI 用），
 * 或给一个**读当前值**的函数（装配侧每问一次就读一次真实现状）。
 *
 * 生产必须用函数形态：设置改了之后，下一次通知决策就按新值，不需要重启
 * （见 `packages/services/src/bots/botReplyDelivery.ts` 的读取点）。
 */
export type BotNotificationSettingsSource =
  | BotNotificationSettings
  | (() => BotNotificationSettings | undefined);

