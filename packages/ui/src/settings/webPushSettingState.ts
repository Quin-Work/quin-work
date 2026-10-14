import type { WebPushFailureReason, WebPushToggleResult } from "@quin/shared";

/**
 * 设置页「浏览器推送」开关的**决策逻辑**（与渲染分离，便于用 node:test 直接测）。
 *
 * 为什么抽出来：UI 包没有 DOM 渲染测试（也不打算为这一个开关引入测试库），而这里的两条规则
 * 恰恰是"错了会误导用户"的：
 *
 * 1. **失败必须回到浏览器的真实状态**。乐观显示"已开启"是最糟的一种：用户以为能收到通知，
 *    实际浏览器里没有订阅、服务端也没有记录。
 * 2. **每个失败原因都要有可读文案**。少映射一个，界面就会显示 i18n 的原始 key
 *    （`settings.webPushXxx`）——那比不显示更让人困惑。
 */

/** 失败原因 → i18n 文案 id。未列出的一律落到通用失败文案（宁少不编）。 */
export const WEB_PUSH_FAILURE_MESSAGE_IDS: Readonly<Record<WebPushFailureReason, string>> = {
  denied: "settings.webPushDenied",
  "invalid-subscription": "settings.webPushFailed",
  "invalid-vapid-key": "settings.webPushFailed",
  "public-key-unavailable": "settings.webPushServerUnavailable",
  "register-failed": "settings.webPushServerUnavailable",
  "subscribe-failed": "settings.webPushFailed",
  unsupported: "settings.webPushUnsupported",
  "unsubscribe-failed": "settings.webPushFailed",
};

export interface WebPushSettingState {
  /** 开关位置。 */
  readonly enabled: boolean;
  /** 已确定的失败原因；`undefined` = 描述文字用默认说明。 */
  readonly failure: WebPushFailureReason | undefined;
}

export interface ApplyToggleInput {
  /** 切换完成后浏览器里的**真实**状态（失败时由调用方查一次 `isEnabled()`）。 */
  readonly actualEnabled: boolean;
  /** 用户这一次想要的状态。 */
  readonly requested: boolean;
  readonly result: WebPushToggleResult;
}

/** 依据一次切换结果算出开关该显示什么。 */
export function applyWebPushToggle(input: ApplyToggleInput): WebPushSettingState {
  if (!input.result.ok) {
    // 失败：位置回到浏览器真实状态，并记下原因供文案分派。
    return { enabled: input.actualEnabled, failure: input.result.reason };
  }
  return { enabled: input.requested, failure: undefined };
}
