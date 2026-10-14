import { useCallback, useState } from "react";
import {
  buildSelfHostedDesktopStartUrl,
  exchangeSelfHostedCode,
  resolveSelfHostedHandoff,
  type SelfHostedAccountFetch,
} from "@luan/services";
import { useSelfHostedEntitlement } from "@/hooks/useSelfHostedEntitlement.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import {
  clearPendingSelfHostedLogin,
  readPendingSelfHostedLogin,
  rememberPendingSelfHostedLogin,
} from "@/selfHostedAccount/pendingSelfHostedLogin.js";

/**
 * 「连接自托管实例」的发起与完成（FR-4.15）。
 *
 * 链路：应用打开系统浏览器到 `{baseUrl}/api/auth/oidc/start?client=desktop&state=…`
 * → 用户在 IdP 那边完成授权 → 服务端 302 到 `luan://oauth/callback?code=…`（带 `flow=self-hosted`）
 * → 主进程把深链接投给本窗口 → 这里拿码换令牌，并把 `baseUrl` + 令牌写进设置。
 *
 * 为什么把"发起"和"完成"放在同一个 hook：两者共用那一份 pending 状态，
 * 而这份状态必须**同时**被两个不同子树看到（发起方在设置页，完成方在 Root 的常驻监听）。
 * 状态本身落在 `pendingSelfHostedLogin`（sessionStorage），这里只负责调用与 UI 状态。
 *
 * 为什么令牌写进 `selfHostedEntitlement.token`：那是"这台实例"的凭据位，
 * 与额度面共用——同一个实例的账号就一套凭据。**两个字段一起写**：设置项按整体覆盖，
 * 只写令牌会把用户刚填的地址抹掉。
 */

export type SelfHostedLoginStatus = "idle" | "waiting" | "error" | "success";

export interface SelfHostedAccountLogin {
  readonly beginLogin: () => Promise<void>;
  readonly canBegin: boolean;
  readonly completeIfPending: (url: string) => Promise<boolean>;
  readonly error: string | null;
  readonly status: SelfHostedLoginStatus;
}

function createState(): string {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  return `desktop-${random}`;
}

export function useSelfHostedAccountLogin(
  fetchImpl: SelfHostedAccountFetch | undefined = undefined,
): SelfHostedAccountLogin {
  const { intl } = useLuanIntl();
  const platform = usePlatform();
  const { settings, update } = useSettings();
  const { refresh: refreshEntitlement } = useSelfHostedEntitlement();
  const [status, setStatus] = useState<SelfHostedLoginStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const baseUrl = settings?.selfHostedEntitlement?.baseUrl?.trim() ?? "";

  const beginLogin = useCallback(async () => {
    if (!baseUrl) {
      setStatus("error");
      setError(intl.formatMessage({ id: "settings.selfHostedEntitlement.connect.needsBaseUrl" }));
      return;
    }

    // 用时间戳而不是序号作路由键的一部分：`registerOAuthState` 生效期间用户可能连点两次，
    // 序号会撞，时间戳不会；而 state 的唯一性正是"这次回调是不是我等的"的判据。
    const state = createState();
    rememberPendingSelfHostedLogin({ baseUrl, state });
    platform.registerOAuthState({ state });
    setStatus("waiting");
    setError(null);
    platform.openExternal(buildSelfHostedDesktopStartUrl({ baseUrl, state }));
    logger.info("[self-hosted-login] 已打开浏览器等待授权");
  }, [baseUrl, intl, platform]);

  const completeIfPending = useCallback(
    async (url: string): Promise<boolean> => {
      const pending = readPendingSelfHostedLogin();
      if (!pending) return false;

      const handoff = resolveSelfHostedHandoff(url, pending.state);
      if (!handoff) return false;

      const fetchFn = fetchImpl ?? (globalThis.fetch as unknown as SelfHostedAccountFetch);
      const result = await exchangeSelfHostedCode({
        baseUrl: pending.baseUrl,
        code: handoff.code,
        fetch: fetchFn,
      });
      // 无论成败都清掉：码是一次性的，同一次登录不该被处理第二次。
      clearPendingSelfHostedLogin();

      if (!result.ok) {
        logger.warn("[self-hosted-login] 换码失败", { error: result.error });
        setStatus("error");
        setError(
          intl.formatMessage(
            { id: "settings.selfHostedEntitlement.connect.failed" },
            { reason: result.error },
          ),
        );
        return true;
      }

      await update({
        selfHostedEntitlement: { baseUrl: pending.baseUrl, token: result.token },
      });
      await refreshEntitlement();
      setStatus("success");
      setError(null);
      logger.info("[self-hosted-login] 已连接自托管实例");
      return true;
    },
    [fetchImpl, intl, refreshEntitlement, update],
  );

  return { beginLogin, canBegin: baseUrl.length > 0, completeIfPending, error, status };
}
