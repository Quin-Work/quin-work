import { Building2Icon, KeyRoundIcon } from "lucide-react";
import type { WebLoginEntry } from "../auth/webQuinAuth.js";
import type { ConversationShareLandingLocale } from "./shareLandingTypes.js";

/**
 * 分享落地页的几个共用小件（从 `ConversationShareLandingPage.tsx` 抽出来）。
 *
 * 页面与状态页都要用它们：**登录入口表**（两个入口，与桌面端登录卡片同形）、
 * **入口图标**（lucide，不自绘）与**语言判定**（`navigator.language` → 页面语言）。
 * 放在任一个组件文件里都会让另一方反向 import，从而形成循环依赖（架构门禁 forbidCycles 会红）。
 */

/** 登录入口的展示顺序（账号在上）。 */
export const SHARE_LOGIN_ENTRIES: readonly WebLoginEntry[] = ["account", "sso"];

export function renderShareLoginIcon(entry: WebLoginEntry) {
  const className = "size-4";
  return entry === "sso" ? (
    <Building2Icon aria-hidden="true" className={className} />
  ) : (
    <KeyRoundIcon aria-hidden="true" className={className} />
  );
}

export function localeOf(locale?: ConversationShareLandingLocale): ConversationShareLandingLocale {
  if (locale) return locale;
  return /^zh(?:-|$)/iu.test(globalThis.navigator?.language ?? "") ? "zh-CN" : "en-US";
}
