import { useCallback, useEffect, useState } from "react";
import { applyTheme, type Theme } from "@quin/ui/useTheme";
import type { ConversationSharePreview } from "@quin/shared";
import type { WebLoginEntry } from "../auth/webQuinAuth.js";
import { COPY, QUIN_DOWNLOAD_URL } from "./shareLandingCopy.js";
import type { ConversationSharePreviewClientError } from "./conversationSharePreviewClient.js";
import { SHARE_LOGIN_ENTRIES, localeOf, renderShareLoginIcon } from "./shareLandingShared.js";
import type {
  ConversationShareLandingLocale,
  ConversationShareLandingState,
} from "./shareLandingTypes.js";
import { ConversationShareLandingPage } from "./ConversationShareLandingPage.js";
import { logPreviewLoadFailure } from "./shareLandingLogging.js";

/**
 * 分享落地页的**两个非交互状态页**（加载中 / 前置校验失败），从 `ConversationShareLandingPage.tsx` 抽出来。
 *
 * 为什么单独成文件：它们与主页面共享文案表，但不共享任何状态（一个只转圈、一个只解释原因并给出口），
 * 混在一个 780+ 行的组件文件里会让"改主页面逻辑"和"改错误页文案"总是撞在同一份 diff 上。
 */

export function ConversationShareLandingStatus({
  state,
  locale,
  onLogin,
  onRetry,
}: {
  state: Exclude<ConversationShareLandingState, { kind: "ready" }>;
  locale?: ConversationShareLandingLocale;
  onLogin?: (entry: WebLoginEntry) => void;
  onRetry?: () => void;
}) {
  const copy = COPY[localeOf(locale)];
  const content =
    state.kind === "loading"
      ? { title: copy.loading, description: copy.loadingDescription }
      : state.kind === "login_required"
        ? { title: copy.loginTitle, description: copy.loginDescription }
        : state.error === "expired"
          ? { title: copy.expiredTitle, description: copy.expiredDescription }
          : state.error === "not_found"
            ? { title: copy.notFoundTitle, description: copy.notFoundDescription }
            : state.error === "unsupported_schema_version"
              ? { title: copy.outdatedTitle, description: copy.outdatedDescription }
              : state.error === "invalid_contract"
                ? { title: copy.invalidTitle, description: copy.invalidDescription }
                : state.error === "authentication_required"
                  ? { title: copy.loginTitle, description: copy.loginDescription }
                  : { title: copy.networkTitle, description: copy.networkDescription };
  const showLogin =
    state.kind === "login_required" ||
    (state.kind === "error" && state.error === "authentication_required");
  const isNotFound = state.kind === "error" && state.error === "not_found";
  /**
   * 只在「重发同一个请求有可能得到不同结果」时给重试。
   *
   * 需要登录时该做的是登录，重发未授权请求结果不变；已过期不会自己变回未过期；载荷版本
   * 高于本 build 得升级客户端。这几种给重试等于给一个必然无效的动作。
   */
  const canRetry =
    Boolean(onRetry) &&
    state.kind !== "loading" &&
    !showLogin &&
    !(
      state.kind === "error" &&
      (state.error === "expired" || state.error === "unsupported_schema_version")
    );
  return (
    <main className="flex h-full min-h-0 items-center justify-center overflow-y-auto bg-background px-4 py-8 text-foreground">
      <section className="w-full max-w-md rounded-lg border border-card-border bg-card p-6 shadow-sm">
        <div className="mb-4 text-ui-sm font-medium text-brand">{copy.brand}</div>
        <h1 className="text-ui-xl font-semibold">{content.title}</h1>
        <p className="mt-3 text-ui-base leading-6 text-foreground-subtle">{content.description}</p>
        {/* 服务端会隐匿无权限分享的存在性，账号提示仅作排查建议，不能断言用户登录错了。 */}
        {isNotFound ? (
          <p className="mt-4 text-ui-base leading-6 text-foreground-subtle">
            {copy.notFoundAccountHint}
          </p>
        ) : null}
        {/*
          两个登录入口竖排全宽，沿用原来的卡片形态（图标 + 文案 + 徽标）。
          必须两个都给：分享的权限在实例那边判定，而实例上的身份可能来自账号口令、
          也可能来自企业 IdP；页面无从预知——少给一个就等于把一部分用户挡在外面。
        */}
        {showLogin && onLogin ? (
          <div className="mt-5 space-y-2">
            {SHARE_LOGIN_ENTRIES.map((entry) => (
              <button
                key={entry}
                type="button"
                data-share-login-provider={entry}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-ui-base text-primary-foreground"
                onClick={() => onLogin(entry)}
              >
                {renderShareLoginIcon(entry)}
                <span className="min-w-0 truncate">{copy.loginWith[entry]}</span>
                <span className="ms-1 inline-flex h-5 shrink-0 items-center rounded-full border border-primary-foreground/30 px-2 text-ui-xs font-medium leading-none text-primary-foreground/60">
                  {copy.loginRegion[entry]}
                </span>
              </button>
            ))}
          </div>
        ) : null}
        {canRetry || isNotFound ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {canRetry ? (
              <button
                type="button"
                className="rounded-md border border-border px-4 py-2 text-ui-base text-foreground"
                onClick={onRetry}
              >
                {copy.retry}
              </button>
            ) : null}
            {isNotFound ? (
              <a
                className="rounded-md bg-primary px-4 py-2 text-ui-base text-primary-foreground"
                href={QUIN_DOWNLOAD_URL}
              >
                {copy.backToHome}
              </a>
            ) : null}
          </div>
        ) : null}
      </section>
    </main>
  );
}

export function ConversationShareLandingLoader({
  shareCode,
  client,
  getAccessToken,
  onLogin,
  onLogout,
  locale,
  theme,
}: {
  shareCode: string;
  client: {
    getPreview: (shareCode: string, accessToken?: string) => Promise<ConversationSharePreview>;
  };
  getAccessToken?: () => string | null;
  onLogin?: (entry: WebLoginEntry) => void;
  onLogout?: () => void;
  locale?: ConversationShareLandingLocale;
  theme?: Theme;
}) {
  const [state, setState] = useState<ConversationShareLandingState>({ kind: "loading" });
  const [activeTheme, setActiveTheme] = useState<Theme>(theme ?? "zai-light");
  const handleThemeChange = useCallback((nextTheme: Theme) => {
    localStorage.setItem("quin-theme", nextTheme);
    setActiveTheme(nextTheme);
    applyTheme(nextTheme);
  }, []);
  useEffect(() => {
    if (activeTheme !== "system") return;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemThemeChange = () => applyTheme("system");
    mediaQuery.addEventListener("change", handleSystemThemeChange);
    return () => mediaQuery.removeEventListener("change", handleSystemThemeChange);
  }, [activeTheme]);
  const load = useCallback(async () => {
    setState({ kind: "loading" });
    // 有登录态就第一次直接带上：private 分享匿名请求必然被服务端按存在性隐匿判 404，
    // 先发一次注定失败的匿名请求只是白跑一个往返。没有登录态时仍然匿名试——公开分享
    // 不需要登录，不能因为没 token 就先弹登录。
    const initialToken = getAccessToken?.() ?? null;
    try {
      const preview = await client.getPreview(shareCode, initialToken ?? undefined);
      setState({ kind: "ready", preview });
    } catch (error) {
      const kind =
        error && typeof error === "object" && "kind" in error
          ? (error as ConversationSharePreviewClientError).kind
          : "network";
      logPreviewLoadFailure(initialToken ? "authenticated" : "anonymous", error, kind);
      if (kind === "authentication_required" || kind === "not_found") {
        // 带过 token 还失败就没有第二次机会了：要么本地登录态已失效（让宿主清理并重新登录），
        // 要么服务端确实不认这个访问者。
        if (initialToken) {
          setState({ kind: "error", error: kind });
          if (kind === "authentication_required") onLogout?.();
          return;
        }
        setState({ kind: "login_required" });
        return;
      }
      setState({ kind: "error", error: kind });
    }
  }, [client, getAccessToken, onLogout, shareCode]);
  useEffect(() => {
    void load();
  }, [load]);
  if (state.kind === "ready")
    return (
      <ConversationShareLandingPage
        shareCode={shareCode}
        preview={state.preview}
        locale={locale}
        theme={activeTheme}
        onThemeChange={handleThemeChange}
      />
    );
  return (
    <ConversationShareLandingStatus
      state={state}
      locale={locale}
      onLogin={onLogin}
      onRetry={() => void load()}
    />
  );
}
