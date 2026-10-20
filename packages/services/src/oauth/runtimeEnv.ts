/**
 * OAuth 运行时环境读取（PRD FR-4.14：原 `providers/configUtils.ts`）。
 *
 * 为什么留在这里而不是随官方适配器一起删掉：这一份里**没有一个字和官方服务有关**——
 * `readEnv`/`readBoolean` 是通用的环境读取，另两个拼的是**本平台**（Quin）的端点。
 * 官方 provider 适配器删掉之后，它们仍然是 oauthService 拼登录跳转地址的依据。
 */

import { QUIN_VERSION, buildRuntimeQuinApiUrl, buildRuntimeQuinEndpointUrls } from "@quin/shared";

const DESKTOP_OAUTH_CALLBACK_URI = "quin://oauth/callback";

export function readEnv(env: NodeJS.ProcessEnv, key: string): string | undefined {
  const value = env[key];
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function readBoolean(env: NodeJS.ProcessEnv, key: string, fallback: boolean): boolean {
  const raw = readEnv(env, key);
  if (raw == null) {
    return fallback;
  }

  return raw !== "0" && raw.toLowerCase() !== "false";
}

/**
 * 三态布尔读取：未设或空白 → `undefined`（调用方回落到用户设置），
 * 其余取值容差与 `readBoolean` 一致。用于「部署级覆盖 > 用户设置」这类开关。
 */
export function readOptionalBoolean(env: NodeJS.ProcessEnv, key: string): boolean | undefined {
  const raw = readEnv(env, key);
  if (raw == null) {
    return undefined;
  }

  return raw !== "0" && raw.toLowerCase() !== "false";
}

export function buildQuinApiUrlFromEnv(env: NodeJS.ProcessEnv, path: string): string {
  // OAuth provider 是运行时配置，必须跟随传入 env.QUIN_ENV；
  // 地址来自 .env 的通用变量，默认线上；登录与 token 交换必须使用同一配置来源。
  return buildRuntimeQuinApiUrl(env, path);
}

export function buildDesktopOAuthRedirectUriFromEnv(env: NodeJS.ProcessEnv): string {
  const url = new URL("/app/oauth/login", buildRuntimeQuinEndpointUrls(env).origin);
  url.searchParams.set("redirect", DESKTOP_OAUTH_CALLBACK_URI);
  // Website 需要按 App 版本决定是否关闭自动 deep link；缺少版本时必须兼容旧客户端行为。
  url.searchParams.set("app_version", QUIN_VERSION);
  return url.toString();
}
