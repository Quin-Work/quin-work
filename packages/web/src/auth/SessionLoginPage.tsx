import { useEffect, useState } from "react";
import { Button } from "@quin/ui";
import {
  probeSessionLogin,
  readSsoStatus,
  ssoStartUrl,
  submitPasswordLogin,
  type SessionLoginClient,
} from "./sessionLogin.js";
import { getWebSessionLoginCopy, resolveWebAuthLocale } from "./webAuthLocale.js";

/**
 * 自托管部署的登录页（FR-4.2 / FR-9.8）。
 *
 * 只在**真的需要凭据**时才出现：探测顺序与判据见 `sessionLogin.ts`（先 server-info、再 session）。
 * 本机回环部署（不要求凭据）永远不会看到这一页——这也是它不会影响桌面端与本机 Web 的原因。
 *
 * 登录成功后**整页重载**而不是就地切状态：会话是 HttpOnly cookie，重载能让所有已建立的连接
 * （WebSocket、Service Worker、推送订阅）都带上新身份重新握手，避免"界面看起来登进去了、
 * 底层连接还是匿名的"这类半吊子状态。
 *
 * 输入框用原生 `<input>` 而不是 `@quin/ui` 的表单组件：那些组件没有从包入口导出
 * （`packages/ui/src/index.ts` 只导出 Button 等少数几个），Web 侧按其既有做法使用同一套
 * Tailwind token 手写，避免为了两个输入框去扩大公共导出面。
 */

/** 与 `components/ui/input.tsx` 的 default 尺寸保持同一套 token。 */
const INPUT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 py-1.5 text-ui-base text-foreground outline-none transition-colors placeholder:text-foreground-subtlest hover:border-input-border-hover focus-visible:border-input-border-focused focus-visible:bg-input-focused disabled:cursor-not-allowed disabled:opacity-50";

interface SessionLoginPageProps {
  client: SessionLoginClient;
  onAuthenticated: () => void;
  /** SSO 状态由调用方先探测（避免进来才发请求导致的表单跳动）；缺省时本页自己探测。 */
  sso?: { enabled: boolean } | undefined;
}

export function SessionLoginPage({ client, onAuthenticated, sso }: SessionLoginPageProps) {
  const copy = getWebSessionLoginCopy(resolveWebAuthLocale());
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ssoEnabled, setSsoEnabled] = useState(sso?.enabled ?? false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (sso !== undefined) {
      setSsoEnabled(sso.enabled);
      return;
    }
    let isMounted = true;
    void readSsoStatus(client).then((status) => {
      if (isMounted) setSsoEnabled(status.enabled);
    });
    return () => {
      isMounted = false;
    };
  }, [client, sso]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (submitting) return;
    if (usernameOrEmail.trim() === "" || password === "") {
      setError(copy.required);
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await submitPasswordLogin(client, { password, usernameOrEmail: usernameOrEmail.trim() });
    setSubmitting(false);
    setPassword("");
    switch (result.kind) {
      case "ok":
        onAuthenticated();
        return;
      case "invalid":
        setError(copy.invalid);
        return;
      case "rate_limited":
        setError(`${copy.rateLimited} (${result.retryAfterSeconds}s)`);
        return;
      case "unreachable":
        setError(copy.unreachable);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
      <section className="w-full max-w-sm rounded-lg border border-card-border bg-card p-5 shadow-sm">
        <h1 className="text-ui-lg font-medium text-foreground">{copy.title}</h1>
        <p className="mt-2 text-ui-xs leading-6 text-foreground-subtle">{copy.description}</p>

        <form className="mt-5 space-y-3" onSubmit={(event) => void onSubmit(event)}>
          <label className="block text-ui-xs text-foreground-subtle" htmlFor="quin-session-username">
            {copy.usernameLabel}
            <input
              autoComplete="username"
              className={`mt-1 ${INPUT_CLASS}`}
              id="quin-session-username"
              onChange={(event) => setUsernameOrEmail(event.target.value)}
              value={usernameOrEmail}
            />
          </label>
          <label className="block text-ui-xs text-foreground-subtle" htmlFor="quin-session-password">
            {copy.passwordLabel}
            <input
              autoComplete="current-password"
              className={`mt-1 ${INPUT_CLASS}`}
              id="quin-session-password"
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              value={password}
            />
          </label>
          {error === null ? undefined : (
            <p className="rounded-lg border border-border bg-surface px-3 py-2 text-ui-xs leading-5 text-foreground-subtle">
              {error}
            </p>
          )}
          <Button className="w-full" disabled={submitting} size="lg" type="submit">
            {copy.passwordAction}
          </Button>
        </form>

        {ssoEnabled ? (
          <div className="mt-4 border-t border-border pt-4">
            <Button
              className="w-full"
              size="lg"
              type="button"
              variant="outline"
              onClick={() => {
                // 整页跳转：`/start` 会 302 到 IdP，跨域重定向必须由浏览器发起（fetch 会被 CORS 挡住）。
                window.location.assign(ssoStartUrl(client));
              }}
            >
              {copy.ssoAction}
            </Button>
            <p className="mt-2 text-ui-xs leading-5 text-foreground-subtle">{copy.ssoHint}</p>
          </div>
        ) : undefined}
      </section>
    </main>
  );
}

/** 探测——调用方用它决定渲染登录页还是继续进应用。 */
export { probeSessionLogin };

