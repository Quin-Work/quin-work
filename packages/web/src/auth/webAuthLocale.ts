import { resolveBilingualLocale } from "@quin/shared";
import { resolveLocaleFromLanguageTags } from "@quin/shared";

type WebAuthLocale = "zh-CN" | "en-US";

interface WebAuthPageCopy {
  brand: string;
  loginTitle: string;
  loginDescription: string;
  loginAction: string;
  callbackTitle: string;
  callbackDescription: string;
  callbackErrorTitle: string;
  callbackErrorDescription: string;
  retryAction: string;
  waitingTitle: string;
  waitingDescription: string;
  signedInAs: string;
  logoutAction: string;
}

const WEB_AUTH_COPY = {
  "zh-CN": {
    brand: "Quin",
    loginTitle: "登录后继续使用 Web 远程控制",
    loginDescription: "使用与桌面端一致的 Z.AI 账号身份访问当前远控入口。",
    loginAction: "用 Z.AI 登录",
    callbackTitle: "正在完成登录",
    callbackDescription: "请稍候，正在校验账号身份。",
    callbackErrorTitle: "登录失败",
    callbackErrorDescription: "授权流程未完成，请重新登录。",
    retryAction: "重新登录",
    waitingTitle: "已登录",
    waitingDescription: "设备列表能力即将接入，当前账号暂未选择远控目标。",
    signedInAs: "当前账号",
    logoutAction: "断开连接",
  },
  "en-US": {
    brand: "Quin",
    loginTitle: "Sign In To Continue",
    loginDescription: "Use the same Z.AI account identity as desktop for Web remote control.",
    loginAction: "Sign in with Z.AI",
    callbackTitle: "Finishing Sign-In",
    callbackDescription: "Verifying your account identity.",
    callbackErrorTitle: "Sign-In Failed",
    callbackErrorDescription: "The authorization flow did not complete. Sign in again.",
    retryAction: "Sign In Again",
    waitingTitle: "Signed In",
    waitingDescription:
      "Device selection is coming next. No remote target is selected for this account yet.",
    signedInAs: "Signed in as",
    logoutAction: "Disconnect",
  },
} satisfies Record<WebAuthLocale, WebAuthPageCopy>;

export function resolveWebAuthLocale(language?: string): WebAuthLocale {
  // 顺序：显式传入 → 文档语言（应用启动后会写成当前 UI 语言）→ 系统语言。
  // 必须用「取第一个非空」而不是 `??`：`document.documentElement.lang` 未设置时是**空字符串**，
  // `??` 不会跳过它，结果是把 navigator 彻底丢掉——登录页曾因此在中文机器上也显示英文。
  return resolveBilingualLocale(
    resolveLocaleFromLanguageTags([
    language,
    typeof document === "undefined" ? undefined : document.documentElement.lang,
    typeof navigator === "undefined" ? undefined : navigator.language,
    typeof navigator === "undefined" ? undefined : navigator.languages?.[0],
    ]),
  );
}

export function getWebAuthCopy(locale: WebAuthLocale = resolveWebAuthLocale()): WebAuthPageCopy {
  return WEB_AUTH_COPY[locale];
}

/**
 * 自托管部署的登录页文案（FR-4.2 / FR-9.8）。
 *
 * 与上面那份分开是因为它们服务于**两件不同的事**：那份是模型供应商的 Z.AI 授权（拿凭据去调模型），
 * 这份是**本实例的账号身份**（谁能用这个自托管服务）。混在一起会让"用 Z.AI 登录"与
 * "用你的账号登录"在界面上长得一样，而它们换到的东西完全不同。
 */
interface WebSessionLoginCopy {
  brand: string;
  title: string;
  description: string;
  passwordLabel: string;
  passwordAction: string;
  ssoAction: string;
  ssoHint: string;
  invalid: string;
  rateLimited: string;
  unreachable: string;
  required: string;
  usernameLabel: string;
}

const WEB_SESSION_LOGIN_COPY = {
  "zh-CN": {
    brand: "Quin Work",
    title: "登录以继续",
    description: "这是一个自托管实例，请用你的账号登录。",
    usernameLabel: "用户名或邮箱",
    passwordLabel: "口令",
    passwordAction: "登录",
    ssoAction: "用单点登录（SSO）继续",
    ssoHint: "将由身份提供方核验你的身份。",
    invalid: "用户名或口令不正确。",
    rateLimited: "尝试过于频繁，请稍后再试。",
    unreachable: "无法连接到服务，请检查网络或稍后重试。",
    required: "请填写用户名与口令。",
  },
  "en-US": {
    brand: "Quin Work",
    title: "Sign in to continue",
    description: "This is a self-hosted instance. Sign in with your account.",
    usernameLabel: "Username or email",
    passwordLabel: "Password",
    passwordAction: "Sign in",
    ssoAction: "Continue with single sign-on (SSO)",
    ssoHint: "Your identity provider will verify who you are.",
    invalid: "Incorrect username or password.",
    rateLimited: "Too many attempts. Please try again later.",
    unreachable: "Cannot reach the server. Check your connection and try again.",
    required: "Enter your username and password.",
  },
} satisfies Record<WebAuthLocale, WebSessionLoginCopy>;

export function getWebSessionLoginCopy(locale: WebAuthLocale = resolveWebAuthLocale()): WebSessionLoginCopy {
  return WEB_SESSION_LOGIN_COPY[locale];
}
