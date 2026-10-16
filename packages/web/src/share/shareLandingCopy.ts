import type { WebLoginEntry } from "../auth/webQuinAuth.js";
import type { ConversationShareLandingLocale } from "./shareLandingTypes.js";

/**
 * 分享落地页的文案表（从 `ConversationShareLandingPage.tsx` 抽出来）。
 *
 * 为什么单独成文件：这一页有 780+ 行，而文案表占了将近六分之一——它是**数据**，
 * 改文案与改渲染逻辑是两件事，混在一起会让每次改一句话都在一个巨型组件里做 diff。
 * 类型与数据放在一起，页面只 import 这两个符号。
 *
 * 语言判定（`localeOf`）与日期格式化留在页面侧：它们与 `navigator`/`Intl` 绑定，
 * 属于渲染环境而不是文案数据。
 */

export interface Copy {
  brand: string;
  loading: string;
  loadingDescription: string;
  loginTitle: string;
  loginDescription: string;
  login: string;
  /** 每个登录入口的按钮文案与徽标；两个入口都给，只开 OIDC 或只开口令的部署都能登进来。 */
  loginWith: Record<WebLoginEntry, string>;
  loginRegion: Record<WebLoginEntry, string>;
  expiredTitle: string;
  expiredDescription: string;
  notFoundTitle: string;
  notFoundDescription: string;
  notFoundAccountHint: string;
  backToHome: string;
  networkTitle: string;
  networkDescription: string;
  invalidTitle: string;
  invalidDescription: string;
  outdatedTitle: string;
  outdatedDescription: string;
  unavailableTitle: string;
  unavailableDescription: string;
  retry: string;
  continueInQuin: string;
  switchToDarkTheme: string;
  switchToLightTheme: string;
  continueHelp: string;
  downloadQuin: string;
  retryOpen: string;
  /** 结果物计数；{count} 占位。中文无复数，英文分单复数。 */
  artifactCountOne: string;
  artifactCountOther: string;
}

// 站点首页本身就是下载入口，没有 /download 这个 path（单独的下载链接会 404）。
export const QUIN_DOWNLOAD_URL = "https://www.quinwork.com";

export const COPY: Record<ConversationShareLandingLocale, Copy> = {
  "zh-CN": {
    brand: "Quin Work 会话分享",
    loading: "正在加载分享内容",
    loadingDescription: "请稍候，我们正在验证分享链接。",
    loginTitle: "登录后查看分享",
    loginDescription: "请登录后确认你是否有权限查看这个分享。",
    login: "登录",
    loginWith: {
      account: "使用账号登录",
      sso: "使用企业 SSO 登录",
    },
    loginRegion: { account: "实例账号", sso: "OIDC" },
    expiredTitle: "分享已过期",
    expiredDescription: "这个分享链接已经过期，请让分享者重新生成链接。",
    notFoundTitle: "找不到分享内容",
    notFoundDescription: "链接可能无效、分享已被移除，或当前登录账号无法访问。",
    notFoundAccountHint:
      "这份分享属于托管它的实例：请确认登录的是有权访问的账号，企业 SSO 与实例账号可能是两个不同的身份。",
    backToHome: "回到首页",
    networkTitle: "暂时无法加载分享",
    networkDescription: "请检查网络后重试。",
    invalidTitle: "分享格式无效",
    invalidDescription: "服务返回的分享内容无法通过安全校验。",
    outdatedTitle: "需要更新 Quin",
    outdatedDescription: "这个分享由更新版本的 Quin 创建，请升级后再查看。",
    unavailableTitle: "分享不可访问",
    unavailableDescription: "当前账号没有权限，或者分享内容已不存在。",
    retry: "重试",
    continueInQuin: "去 Quin Work 继续",
    switchToDarkTheme: "切换到深色主题",
    switchToLightTheme: "切换到浅色主题",
    continueHelp: "如果没有自动打开 Quin，请先下载客户端，或再次尝试打开。",
    // 下载入口指向站点首页：链接文案说「客户端」，与 continueHelp 的措辞一致，
    // 复述品牌名在这里没有信息量（用户已经在 Quin Work 的分享页上）。
    downloadQuin: "下载客户端",
    artifactCountOne: "{count} 个结果物",
    artifactCountOther: "{count} 个结果物",
    retryOpen: "再次打开",
  },
  "en-US": {
    brand: "Quin Work Conversation Share",
    loading: "Loading shared conversation",
    loadingDescription: "Please wait while we verify this share link.",
    loginTitle: "Sign in to view this share",
    loginDescription: "Sign in to check whether you can view this shared conversation.",
    login: "Sign in",
    loginWith: {
      account: "Sign in with an account",
      sso: "Sign in with enterprise SSO",
    },
    loginRegion: { account: "Account", sso: "OIDC" },
    expiredTitle: "Share expired",
    expiredDescription: "This share link has expired. Ask the author to create a new one.",
    notFoundTitle: "Share not found",
    notFoundDescription:
      "The link may be invalid, the share may have been removed, or your current account may not have access.",
    notFoundAccountHint:
      "This share belongs to the instance hosting it: check that you signed in with an account that has access. Enterprise SSO and instance accounts can be two different identities.",
    backToHome: "Back to home",
    networkTitle: "Unable to load share",
    networkDescription: "Check your network connection and try again.",
    invalidTitle: "Invalid share content",
    invalidDescription: "The shared content failed the public safety contract.",
    outdatedTitle: "Update Quin to continue",
    outdatedDescription:
      "This share was created by a newer version of Quin. Please update to view it.",
    unavailableTitle: "Share unavailable",
    unavailableDescription:
      "This account is not allowed to view the share, or it no longer exists.",
    retry: "Try again",
    continueInQuin: "Continue in Quin Work",
    switchToDarkTheme: "Switch to dark theme",
    switchToLightTheme: "Switch to light theme",
    continueHelp: "If Quin did not open, download the app or try opening it again.",
    downloadQuin: "Download the app",
    artifactCountOne: "{count} artifact",
    artifactCountOther: "{count} artifacts",
    retryOpen: "Try again",
  },
};
