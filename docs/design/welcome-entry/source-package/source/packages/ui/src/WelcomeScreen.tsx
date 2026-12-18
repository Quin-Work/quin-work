/* oxlint-disable eslint(max-lines) */
/**
 * WelcomeScreen —— 个人使用 / 企业使用统一登录入口
 *
 * 个人使用保留既有 OAuth / API Key 能力；企业使用通过企业地址、账号和密码登录，
 * 同时保留自托管实例的浏览器 OIDC 授权入口。
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Building2,
  Eye,
  EyeOff,
  Laptop,
  Loader2Icon,
  LoaderIcon,
  Lock,
  ServerIcon,
  TriangleAlertIcon,
} from "lucide-react";
import {
  type OAuthProviderMeta,
  BIGMODEL_PROVIDER_ID,
  TID_LOGIN_SELF_HOSTED_CONNECT_BUTTON,
  TID_LOGIN_USE_API_KEY_BUTTON,
  TID_OAUTH_CANCEL,
  TID_OAUTH_ERROR,
  ZAI_PROVIDER_ID,
} from "@quin/shared";
import { Alert, AlertDescription } from "./components/ui/alert.js";
import { Button } from "./components/ui/button.js";
import { Input } from "./components/ui/input.js";
import { cn } from "./components/lib/utils.js";
import { QuinAboutLogo } from "@/components/ui/QuinAboutLogo.js";
import { useOAuth } from "./hooks/useOAuth.js";
import { useSelfHostedAccountLogin } from "./hooks/useSelfHostedAccountLogin.js";
import { useSettings } from "./hooks/useSettingService.js";
import { useQuinIntl } from "./i18n/IntlProvider.js";
import { LoginApiKeyForm } from "./login/LoginApiKeyForm.js";
import {
  normalizeEnterpriseBaseUrl,
  submitEnterprisePasswordLogin,
  type EnterprisePasswordLoginResult,
} from "./onboarding/onboardingEnterpriseLogin.js";
import { ThemeHeroVisual } from "./openWorkspacePageThemeHero.js";
import { useQuinStore } from "./store/StoreProvider.js";
import { DesktopOverlayWindowControls } from "@/DesktopOverlayWindowControls.js";

interface WelcomeScreenProps {
  onComplete: (reason: LoginCompleteReason) => void | Promise<void>;
}

export type LoginCompleteReason = "oauth" | "apiKey" | "enterprise" | "skip";

export type WelcomeEntryMode = "personal" | "enterprise";

function enterpriseErrorMessageId(
  kind: Exclude<EnterprisePasswordLoginResult, { ok: true }>["kind"],
): string {
  switch (kind) {
    case "invalid_url":
      return "onboarding.entry.invalidUrl";
    case "invalid_credentials":
      return "onboarding.entry.invalidCredentials";
    case "rate_limited":
      return "onboarding.entry.rateLimited";
    case "unreachable":
      return "onboarding.entry.unreachable";
  }
}

export function WelcomeScreen({ onComplete }: WelcomeScreenProps) {
  const [entryMode, setEntryMode] = useState<WelcomeEntryMode>("personal");

  return (
    <main className="relative flex h-full min-h-dvh items-center justify-center overflow-hidden bg-background px-4 py-6 text-foreground sm:px-6">
      <ThemeHeroVisual className="absolute inset-0" />
      {/* 原生拖拽命中不受 pointer-events/z-index 约束；拖拽层必须避开窗控，且先于 no-drag 区声明。 */}
      <div className="pointer-events-none absolute left-0 top-0 right-0 z-10 flex h-12 items-center [app-region:drag] platform-windows-desktop:right-[134px] platform-linux-desktop:right-[134px]" />
      <DesktopOverlayWindowControls />
      <section
        className={cn(
          "relative z-10 flex max-h-[calc(100dvh-3rem)] w-full flex-col gap-7 overflow-y-auto rounded-2xl border border-popover-border bg-background p-7 text-ui-base/relaxed shadow-md sm:p-9",
          entryMode === "enterprise" ? "max-w-md" : "max-w-sm",
        )}
      >
        <LoginPanel
          active
          entryMode={entryMode}
          onEntryModeChange={setEntryMode}
          onComplete={onComplete}
        />
      </section>
    </main>
  );
}

interface LoginPanelProps {
  active: boolean;
  entryMode?: WelcomeEntryMode | undefined;
  onEntryModeChange?: ((mode: WelcomeEntryMode) => void) | undefined;
  onComplete: (reason: LoginCompleteReason) => void | Promise<void>;
}

interface ActiveLoginEntryAttempt {
  id: number;
  providerId: OAuthProviderMeta["id"];
}

export function shouldCompleteProviderLoginAttempt(params: {
  attempt: ActiveLoginEntryAttempt | null;
  successProvider: OAuthProviderMeta["id"] | null;
}): boolean {
  return !params.attempt || params.successProvider === params.attempt.providerId;
}

export function shouldCompleteLoginFromExistingUser(params: {
  hasUser: boolean;
  attempt: ActiveLoginEntryAttempt | null;
}): boolean {
  return params.hasUser && !params.attempt;
}

export function LoginPanel({ active, entryMode, onEntryModeChange, onComplete }: LoginPanelProps) {
  const { intl } = useQuinIntl();
  const { startLogin, cancel, reset, status, error, providers, pendingProvider, refreshProviders } =
    useOAuth();
  const user = useQuinStore((s) => s.user);
  const oauthError = useQuinStore((s) => s.oauthError);
  const setOAuthError = useQuinStore((s) => s.setOAuthError);
  const oauthSuccessSeq = useQuinStore((s) => s.oauthSuccessSeq);
  const lastOAuthSuccessProvider = useQuinStore((s) => s.lastOAuthSuccessProvider);
  const loginEntryRequest = useQuinStore((s) => s.loginEntryRequest);
  const clearLoginEntryRequest = useQuinStore((s) => s.clearLoginEntryRequest);
  const markLoginEntryAttemptStatus = useQuinStore((s) => s.markLoginEntryAttemptStatus);
  const { settings, update } = useSettings();
  const [localEntryMode, setLocalEntryMode] = useState<WelcomeEntryMode>("personal");
  const [loginMode, setLoginMode] = useState<"providers" | "apiKey">("providers");
  const [enterpriseBaseUrl, setEnterpriseBaseUrl] = useState(
    settings?.selfHostedEntitlement?.baseUrl?.trim() ?? "",
  );
  const [enterpriseUsername, setEnterpriseUsername] = useState("");
  const [enterprisePassword, setEnterprisePassword] = useState("");
  const [showEnterprisePassword, setShowEnterprisePassword] = useState(false);
  const [enterpriseErrorId, setEnterpriseErrorId] = useState<string | null>(null);
  const [enterpriseSubmitting, setEnterpriseSubmitting] = useState(false);
  const {
    beginLogin: beginSelfHostedLogin,
    error: selfHostedConnectError,
    status: selfHostedConnectStatus,
  } = useSelfHostedAccountLogin();
  const wasActiveRef = useRef(active);
  const consumedLoginRequestRef = useRef<number | null>(null);
  const observedOAuthSuccessSeqRef = useRef(oauthSuccessSeq);
  const lastAttemptProviderRef = useRef<OAuthProviderMeta["id"] | null>(null);
  const activeLoginEntryAttemptRef = useRef<ActiveLoginEntryAttempt | null>(null);
  const resolvedEntryMode = entryMode ?? localEntryMode;
  const updateEntryMode = useCallback(
    (mode: WelcomeEntryMode) => {
      if (onEntryModeChange) {
        onEntryModeChange(mode);
      } else {
        setLocalEntryMode(mode);
      }
    },
    [onEntryModeChange],
  );

  const finishActiveLoginEntryAttempt = useCallback(
    (status: "succeeded" | "cancelled" | "failed") => {
      const attempt = activeLoginEntryAttemptRef.current;
      if (!attempt) {
        return;
      }
      activeLoginEntryAttemptRef.current = null;
      markLoginEntryAttemptStatus(attempt.id, status);
    },
    [markLoginEntryAttemptStatus],
  );

  const startTrackedLogin = useCallback(
    (
      provider: OAuthProviderMeta["id"],
      options?: Parameters<typeof startLogin>[1],
      loginEntryAttemptId?: number,
    ) => {
      const activeAttempt = activeLoginEntryAttemptRef.current;
      if (activeAttempt && activeAttempt.id !== loginEntryAttemptId) {
        // 用户在统一登录页开始另一条登录流程时，旧购买意图不能继续等待。
        finishActiveLoginEntryAttempt("cancelled");
      }
      // 上一次失败遗留的 store oauthError 若不清掉，新流程进入等待态后
      // 失败提示会和等待提示同屏（如失败后关闭登录入口，再从设置页自动续接登录）。
      setOAuthError(null);
      if (loginEntryAttemptId !== undefined) {
        activeLoginEntryAttemptRef.current = {
          id: loginEntryAttemptId,
          providerId: provider,
        };
        markLoginEntryAttemptStatus(loginEntryAttemptId, "waiting");
      }
      lastAttemptProviderRef.current = provider;
      return startLogin(provider, options);
    },
    [finishActiveLoginEntryAttempt, markLoginEntryAttemptStatus, setOAuthError, startLogin],
  );

  const providerNameMap = useMemo(
    () => new Map(providers.map((provider) => [provider.id, provider.displayName])),
    [providers],
  );

  const pendingProviderName = pendingProvider
    ? (providerNameMap.get(pendingProvider) ?? pendingProvider)
    : null;
  useEffect(() => {
    if (active) {
      void refreshProviders();
    }
  }, [active, refreshProviders]);

  useEffect(() => {
    if (
      !active ||
      !loginEntryRequest?.providerId ||
      consumedLoginRequestRef.current === loginEntryRequest.id
    ) {
      return;
    }

    consumedLoginRequestRef.current = loginEntryRequest.id;
    updateEntryMode("personal");
    setLoginMode("providers");
    clearLoginEntryRequest(loginEntryRequest.id);
    // Model Provider 的登录/连接入口以前绕过统一登录入口直接发起 OAuth，
    // 导致用户看不到统一的等待、取消和错误状态。这里在 WelcomeScreen 打开后自动启动指定 provider，
    // 复用登录入口的 loading 流程，同时用 request id 防止 React 严格模式下重复发起。
    void startTrackedLogin(
      loginEntryRequest.providerId,
      {
        purpose: loginEntryRequest.purpose,
      },
      loginEntryRequest.id,
    );
  }, [active, clearLoginEntryRequest, loginEntryRequest, startTrackedLogin, updateEntryMode]);

  // Root 层 OAuth 回调失败时写入 Zustand oauthError，统一登录入口负责显示错误。
  useEffect(() => {
    if (oauthError && active) {
      finishActiveLoginEntryAttempt("failed");
      reset(); // 重置 useOAuth 的 waiting 状态
      // oauthError 已在 store 中，下方 UI 会读取并显示
    }
  }, [active, finishActiveLoginEntryAttempt, oauthError, reset]);

  useEffect(() => {
    if (active && status === "error") {
      finishActiveLoginEntryAttempt("failed");
    }
  }, [active, finishActiveLoginEntryAttempt, status]);

  // OAuth 回调成功后 Root 层设置 user，统一登录入口自动关闭。
  useEffect(() => {
    if (
      active &&
      shouldCompleteLoginFromExistingUser({
        hasUser: Boolean(user),
        attempt: activeLoginEntryAttemptRef.current,
      })
    ) {
      // 全局 user 可能来自另一个 Provider，不能把刚发起的购买登录
      // 误判为成功；Provider-specific attempt 只由匹配的 OAuth success 完成。
      reset();
      setOAuthError(null);
      void onComplete("oauth");
    }
  }, [active, finishActiveLoginEntryAttempt, onComplete, reset, setOAuthError, user]);

  useEffect(() => {
    if (!active) {
      observedOAuthSuccessSeqRef.current = oauthSuccessSeq;
      return;
    }

    if (oauthSuccessSeq > observedOAuthSuccessSeqRef.current) {
      observedOAuthSuccessSeqRef.current = oauthSuccessSeq;
    } else {
      return;
    }

    if (
      status === "waiting" &&
      shouldCompleteProviderLoginAttempt({
        attempt: activeLoginEntryAttemptRef.current,
        successProvider: lastOAuthSuccessProvider,
      })
    ) {
      // provider connection 复用同一个登录入口视觉流程，
      // 但成功后不会写 App user；这里用 Root 的成功信号关闭登录入口，保持用户交互不变。
      finishActiveLoginEntryAttempt("succeeded");
      reset();
      setOAuthError(null);
      void onComplete("oauth");
    }
  }, [
    active,
    finishActiveLoginEntryAttempt,
    lastOAuthSuccessProvider,
    oauthSuccessSeq,
    onComplete,
    reset,
    setOAuthError,
    status,
  ]);

  useEffect(() => {
    const savedBaseUrl = settings?.selfHostedEntitlement?.baseUrl?.trim() ?? "";
    if (!savedBaseUrl) {
      return;
    }
    setEnterpriseBaseUrl((current) => (current.trim() ? current : savedBaseUrl));
  }, [settings?.selfHostedEntitlement?.baseUrl]);

  useEffect(() => {
    if (resolvedEntryMode === "enterprise") {
      return;
    }
    setEnterprisePassword("");
    setShowEnterprisePassword(false);
    setEnterpriseErrorId(null);
  }, [resolvedEntryMode]);

  const handleEntryModeChange = useCallback(
    (mode: WelcomeEntryMode) => {
      if (mode === "enterprise") {
        setLoginMode("providers");
      }
      setEnterpriseErrorId(null);
      updateEntryMode(mode);
    },
    [updateEntryMode],
  );

  const resetLoginFlow = useCallback(() => {
    setLoginMode("providers");
    setEnterprisePassword("");
    setShowEnterprisePassword(false);
    setEnterpriseErrorId(null);
    updateEntryMode("personal");
  }, [updateEntryMode]);

  useEffect(() => {
    if (active) {
      wasActiveRef.current = true;
      return;
    }

    if (!wasActiveRef.current) {
      return;
    }
    wasActiveRef.current = false;

    if (status === "waiting") {
      void cancel(pendingProvider ?? undefined);
    }
    finishActiveLoginEntryAttempt("cancelled");
    reset();
    setOAuthError(null);
    clearLoginEntryRequest();
    resetLoginFlow();
  }, [
    active,
    cancel,
    clearLoginEntryRequest,
    finishActiveLoginEntryAttempt,
    pendingProvider,
    reset,
    resetLoginFlow,
    setOAuthError,
    status,
  ]);

  const submitEnterpriseLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (enterpriseSubmitting) {
      return;
    }
    if (!enterpriseBaseUrl.trim() || !enterpriseUsername.trim() || !enterprisePassword) {
      setEnterpriseErrorId("onboarding.entry.required");
      return;
    }
    const normalized = normalizeEnterpriseBaseUrl(enterpriseBaseUrl);
    if (!normalized.ok) {
      setEnterpriseErrorId("onboarding.entry.invalidUrl");
      return;
    }

    setEnterpriseSubmitting(true);
    setEnterpriseErrorId(null);
    try {
      const result = await submitEnterprisePasswordLogin({
        baseUrl: normalized.baseUrl,
        fetch: globalThis.fetch.bind(globalThis),
        password: enterprisePassword,
        usernameOrEmail: enterpriseUsername,
      });
      if (!result.ok) {
        setEnterpriseErrorId(enterpriseErrorMessageId(result.kind));
        return;
      }
      await update({
        selfHostedEntitlement: {
          baseUrl: result.baseUrl,
          token: result.token,
        },
      });
      setEnterprisePassword("");
      await onComplete("enterprise");
    } catch {
      setEnterpriseErrorId("onboarding.entry.unreachable");
    } finally {
      setEnterpriseSubmitting(false);
    }
  };

  const startEnterpriseBrowserAuth = async () => {
    if (enterpriseSubmitting || selfHostedConnectStatus === "waiting") {
      return;
    }
    const rawBaseUrl = enterpriseBaseUrl.trim();
    if (!rawBaseUrl) {
      setEnterpriseErrorId(null);
      await beginSelfHostedLogin();
      return;
    }
    const normalized = normalizeEnterpriseBaseUrl(rawBaseUrl);
    if (!normalized.ok) {
      setEnterpriseErrorId("onboarding.entry.invalidUrl");
      return;
    }
    setEnterpriseErrorId(null);
    await beginSelfHostedLogin(normalized.baseUrl);
  };

  const isIdle = status === "idle" && !oauthError;
  const headerDescriptionId =
    isIdle && resolvedEntryMode === "enterprise"
      ? "onboarding.entry.enterpriseDescription"
      : "login.description";

  return (
    <>
      <LoginPanelHeader
        title={intl.formatMessage({ id: "login.title" })}
        description={intl.formatMessage({ id: headerDescriptionId })}
      >
        {null}
      </LoginPanelHeader>

      <div className="flex flex-col gap-5">
        {isIdle ? (
          <WelcomeEntryModeSwitch value={resolvedEntryMode} onChange={handleEntryModeChange} />
        ) : null}

        {isIdle && resolvedEntryMode === "personal" && loginMode === "providers" ? (
          <div className="space-y-4">
            <Button
              variant="default"
              className="h-10 w-full text-ui-base"
              size="lg"
              data-testid={TID_LOGIN_USE_API_KEY_BUTTON}
              onClick={() => {
                setLoginMode("apiKey");
              }}
            >
              {intl.formatMessage({ id: "login.useApiKey" })}
            </Button>
            <div className="flex items-start gap-2 text-ui-xs leading-relaxed text-foreground-subtle">
              <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.7} />
              <span>{intl.formatMessage({ id: "onboarding.entry.privacyHint" })}</span>
            </div>
          </div>
        ) : null}

        {isIdle && resolvedEntryMode === "personal" && loginMode === "apiKey" ? (
          <LoginApiKeyForm
            onCancel={() => setLoginMode("providers")}
            onSaved={() => {
              resetLoginFlow();
              return onComplete("apiKey");
            }}
            onSkipped={() => {
              resetLoginFlow();
              return onComplete("skip");
            }}
          />
        ) : null}

        {isIdle && resolvedEntryMode === "enterprise" ? (
          <EnterpriseLoginForm
            baseUrl={enterpriseBaseUrl}
            browserAuthError={selfHostedConnectError}
            browserAuthStatus={selfHostedConnectStatus}
            errorId={enterpriseErrorId}
            onBaseUrlChange={setEnterpriseBaseUrl}
            onBrowserAuth={() => void startEnterpriseBrowserAuth()}
            onPasswordChange={setEnterprisePassword}
            onSubmit={(event) => void submitEnterpriseLogin(event)}
            onTogglePassword={() => setShowEnterprisePassword((current) => !current)}
            onUsernameChange={setEnterpriseUsername}
            password={enterprisePassword}
            showPassword={showEnterprisePassword}
            submitting={enterpriseSubmitting}
            usernameOrEmail={enterpriseUsername}
          />
        ) : null}

        {status === "waiting" && (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 rounded-lg border border-border bg-surface p-2 text-ui-base text-foreground-subtle">
              <LoaderIcon className="size-4 animate-spin" />
              {intl.formatMessage(
                { id: "login.oauth.waiting" },
                { provider: pendingProviderName ?? "OAuth" },
              )}
            </div>
            <Button
              variant="outline"
              className="h-10 w-full text-ui-base"
              size="lg"
              data-testid={TID_OAUTH_CANCEL}
              onClick={() => {
                // OAuth 等待态里的“取消”只应取消浏览器授权等待，
                // 不能关闭整个登录入口，否则用户需要重新从入口打开才能换登录方式。
                finishActiveLoginEntryAttempt("cancelled");
                void cancel(pendingProvider ?? undefined);
              }}
            >
              {intl.formatMessage({ id: "login.oauth.cancel" })}
            </Button>
          </div>
        )}

        {(status === "error" || oauthError) && (
          <div className="space-y-4">
            <Alert
              variant="warning"
              className="flex items-center justify-center gap-2 text-center"
              data-testid={TID_OAUTH_ERROR}
            >
              <TriangleAlertIcon className="size-4" />
              <AlertDescription className="text-center">
                {/* Bugfix: 登录失败通常是可重试/可切换提供方的状态，不能用 destructive 红色误导为破坏性错误。
                    这里统一用 warning 语义，并居中文案以匹配登录面板的居中视觉节奏。 */}
                {oauthError || error}
              </AlertDescription>
            </Alert>
            <Button
              className="h-10 w-full text-ui-base"
              size="lg"
              onClick={() => {
                const retryProvider = resolveLoginRetryProvider({
                  pendingProvider,
                  lastAttemptProvider: lastAttemptProviderRef.current,
                  providers,
                });
                if (!retryProvider) {
                  return;
                }
                // OAuth 回调失败会触发 reset()，它会清空 pendingProvider。
                // 重新登录必须沿用刚才失败的渠道，不能因为 providers[0] 的原始顺序退回 BigModel。
                // store 残留错误由 startTrackedLogin 发起前统一清理。
                void startTrackedLogin(retryProvider);
              }}
            >
              {intl.formatMessage({ id: "login.oauth.retry" })}
            </Button>
            <Button
              variant="outline"
              className="h-10 w-full text-ui-base"
              size="lg"
              data-testid={TID_OAUTH_CANCEL}
              onClick={() => {
                // 失败态不能只有「重新登录」沿原渠道重试：想换渠道只能关闭
                // 登录入口重开，容易在同一条失败链路上反复失败。这里对齐等待态取消的
                // 语义：结束本次失败流程回到渠道列表，登录入口不关闭。
                finishActiveLoginEntryAttempt("cancelled");
                setOAuthError(null);
                void cancel(pendingProvider ?? undefined);
              }}
            >
              {intl.formatMessage({ id: "login.oauth.cancel" })}
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

interface WelcomeEntryModeSwitchProps {
  readonly onChange: (mode: WelcomeEntryMode) => void;
  readonly value: WelcomeEntryMode;
}

function WelcomeEntryModeSwitch({ onChange, value }: WelcomeEntryModeSwitchProps) {
  const { intl } = useQuinIntl();
  const options = [
    { icon: Laptop, labelId: "onboarding.entry.personal", mode: "personal" as const },
    { icon: Building2, labelId: "onboarding.entry.enterprise", mode: "enterprise" as const },
  ];

  return (
    <div
      role="tablist"
      aria-label={intl.formatMessage({ id: "onboarding.entry.title" })}
      className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1"
    >
      {options.map(({ icon: Icon, labelId, mode }) => {
        const active = value === mode;
        return (
          <button
            key={mode}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(
              "flex h-10 items-center justify-center gap-2 rounded-lg border px-3 text-ui-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
              active
                ? "border-card-border bg-card text-foreground shadow-sm"
                : "border-transparent text-foreground-subtle hover:bg-hover hover:text-foreground",
            )}
            onClick={() => onChange(mode)}
          >
            <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
            {intl.formatMessage({ id: labelId })}
          </button>
        );
      })}
    </div>
  );
}

interface EnterpriseLoginFormProps {
  readonly baseUrl: string;
  readonly browserAuthError: string | null;
  readonly browserAuthStatus: "error" | "idle" | "success" | "waiting";
  readonly errorId: string | null;
  readonly onBaseUrlChange: (value: string) => void;
  readonly onBrowserAuth: () => void;
  readonly onPasswordChange: (value: string) => void;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onTogglePassword: () => void;
  readonly onUsernameChange: (value: string) => void;
  readonly password: string;
  readonly showPassword: boolean;
  readonly submitting: boolean;
  readonly usernameOrEmail: string;
}

function EnterpriseLoginForm({
  baseUrl,
  browserAuthError,
  browserAuthStatus,
  errorId,
  onBaseUrlChange,
  onBrowserAuth,
  onPasswordChange,
  onSubmit,
  onTogglePassword,
  onUsernameChange,
  password,
  showPassword,
  submitting,
  usernameOrEmail,
}: EnterpriseLoginFormProps) {
  const { intl } = useQuinIntl();

  return (
    <div className="space-y-3.5">
      <form className="space-y-3.5" onSubmit={onSubmit}>
        <label
          className="block text-ui-sm font-medium text-foreground"
          htmlFor="welcome-enterprise-url"
        >
          {intl.formatMessage({ id: "onboarding.entry.baseUrl" })}
          <span className="relative mt-1.5 block">
            <ServerIcon
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle"
            />
            <Input
              autoComplete="url"
              className="h-10 rounded-xl ps-9"
              disabled={submitting}
              id="welcome-enterprise-url"
              onChange={(event) => onBaseUrlChange(event.target.value)}
              placeholder={intl.formatMessage({ id: "onboarding.entry.baseUrlPlaceholder" })}
              value={baseUrl}
            />
          </span>
        </label>

        <label
          className="block text-ui-sm font-medium text-foreground"
          htmlFor="welcome-enterprise-username"
        >
          {intl.formatMessage({ id: "onboarding.entry.username" })}
          <Input
            autoComplete="username"
            className="mt-1.5 h-10 rounded-xl"
            disabled={submitting}
            id="welcome-enterprise-username"
            onChange={(event) => onUsernameChange(event.target.value)}
            placeholder={intl.formatMessage({ id: "onboarding.entry.usernamePlaceholder" })}
            value={usernameOrEmail}
          />
        </label>

        <label
          className="block text-ui-sm font-medium text-foreground"
          htmlFor="welcome-enterprise-password"
        >
          {intl.formatMessage({ id: "onboarding.entry.password" })}
          <span className="relative mt-1.5 block">
            <Input
              autoComplete="current-password"
              className="h-10 rounded-xl pe-10"
              disabled={submitting}
              id="welcome-enterprise-password"
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder={intl.formatMessage({ id: "onboarding.entry.passwordPlaceholder" })}
              type={showPassword ? "text" : "password"}
              value={password}
            />
            <button
              type="button"
              aria-label={intl.formatMessage({
                id: showPassword
                  ? "onboarding.entry.hidePassword"
                  : "onboarding.entry.showPassword",
              })}
              className="absolute end-1 top-1 flex size-8 items-center justify-center rounded-lg text-foreground-subtle hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
              disabled={submitting}
              onClick={onTogglePassword}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </span>
        </label>

        {errorId ? (
          <Alert variant="warning" className="text-ui-sm">
            <TriangleAlertIcon className="size-4" />
            <AlertDescription>{intl.formatMessage({ id: errorId })}</AlertDescription>
          </Alert>
        ) : null}

        <Button
          className="h-10 w-full rounded-xl text-ui-base"
          disabled={submitting}
          size="lg"
          type="submit"
        >
          {submitting ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              {intl.formatMessage({ id: "onboarding.entry.loggingIn" })}
            </>
          ) : (
            intl.formatMessage({ id: "onboarding.entry.login" })
          )}
        </Button>
      </form>

      <Button
        variant="outline"
        className="h-10 w-full text-ui-base"
        size="lg"
        data-testid={TID_LOGIN_SELF_HOSTED_CONNECT_BUTTON}
        disabled={submitting || browserAuthStatus === "waiting"}
        onClick={onBrowserAuth}
      >
        {browserAuthStatus === "waiting" ? (
          <Loader2Icon className="size-4 animate-spin" />
        ) : (
          <ServerIcon aria-hidden="true" className="size-4" />
        )}
        {intl.formatMessage({ id: "login.selfHosted.connect" })}
      </Button>

      {browserAuthStatus === "waiting" ? (
        <p className="text-center text-ui-xs leading-5 text-foreground-subtle" role="status">
          {intl.formatMessage({ id: "login.selfHosted.waiting" })}
        </p>
      ) : null}

      {browserAuthStatus === "error" && browserAuthError ? (
        <Alert variant="warning" className="text-ui-sm">
          <TriangleAlertIcon className="size-4" />
          <AlertDescription>{browserAuthError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex items-start gap-2 text-ui-xs leading-relaxed text-foreground-subtle">
        <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.7} />
        <span>{intl.formatMessage({ id: "onboarding.entry.credentialHint" })}</span>
      </div>
    </div>
  );
}

function LoginPanelHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <header className="flex flex-col items-center gap-3 text-center">
      <LoginPanelLogo />
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="text-ui-base/relaxed text-balance text-foreground-subtle">{description}</p>
      </div>
      {children}
    </header>
  );
}

function LoginPanelLogo() {
  return (
    // 品牌图标自带墨黑底板与圆角，这里不再垫浅色底壳（垫了会套成「墨黑方块外套一层白底」）。
    <div
      className="mb-1 flex size-16 items-center justify-center"
      aria-label="Quin Work"
      role="img"
    >
      <QuinAboutLogo className="size-16" />
    </div>
  );
}

function getProviderPriority(provider: OAuthProviderMeta): number {
  switch (provider.id) {
    // Windows 登录入口里 z.ai 入口需要固定排在最上面，
    // 之前把 BigModel 设成更高优先级后，用户首屏会先看到次要入口。
    // 这里直接调整排序权重，只改展示顺序，不影响 OAuth provider 的真实配置来源。
    case ZAI_PROVIDER_ID:
      return 0;
    case BIGMODEL_PROVIDER_ID:
      return 1;
    default:
      return 10 + provider.order;
  }
}

export function resolveVisibleLoginProviders(providers: OAuthProviderMeta[]): OAuthProviderMeta[] {
  // Bugfix: ZAI / BigModel 现在共享 App 登录事实源，未登录时登录入口必须同时展示两个入口。
  // 旧逻辑曾临时隐藏 BigModel，导致用户无法主动选择 BigModel 作为 active provider。
  return [...providers].sort((left, right) => {
    return getProviderPriority(left) - getProviderPriority(right);
  });
}

export function resolveLoginRetryProvider({
  pendingProvider,
  lastAttemptProvider,
  providers,
}: {
  pendingProvider: OAuthProviderMeta["id"] | null;
  lastAttemptProvider: OAuthProviderMeta["id"] | null;
  providers: OAuthProviderMeta[];
}): OAuthProviderMeta["id"] | null {
  return pendingProvider ?? lastAttemptProvider ?? providers[0]?.id ?? null;
}
