import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  ChevronLeft,
  Eye,
  EyeOff,
  Laptop,
  Lock,
  Server,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { QuinAboutLogo } from "@/components/ui/QuinAboutLogo.js";
import { DesktopWindowControls } from "@/DesktopWindowControls.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { OccupationOnboardingVisual } from "@/onboarding/OccupationOnboardingVisual.js";
import {
  normalizeEnterpriseBaseUrl,
  submitEnterprisePasswordLogin,
  type EnterprisePasswordLoginResult,
} from "@/onboarding/onboardingEnterpriseLogin.js";

type EntryView = "choose" | "enterprise";

export interface OnboardingEntryScreenProps {
  readonly isMacDesktop?: boolean | undefined;
  readonly isWindowsDesktop?: boolean | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly onComplete: () => void;
  readonly showWindowControls?: boolean | undefined;
}

function errorMessageId(result: Exclude<EnterprisePasswordLoginResult, { ok: true }>): string {
  switch (result.kind) {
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

export function OnboardingEntryScreen({
  isMacDesktop,
  isWindowsDesktop,
  onClose,
  onComplete,
  showWindowControls = false,
}: OnboardingEntryScreenProps) {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const [view, setView] = useState<EntryView>("choose");
  const [baseUrl, setBaseUrl] = useState("");
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorId, setErrorId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setBaseUrl(settings?.selfHostedEntitlement?.baseUrl?.trim() ?? "");
  }, [settings?.selfHostedEntitlement?.baseUrl]);

  const openEnterprise = () => {
    setErrorId(null);
    setView("enterprise");
  };

  const submitEnterprise = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!baseUrl.trim() || !usernameOrEmail.trim() || !password) {
      setErrorId("onboarding.entry.required");
      return;
    }
    const normalized = normalizeEnterpriseBaseUrl(baseUrl);
    if (!normalized.ok) {
      setErrorId("onboarding.entry.invalidUrl");
      return;
    }

    setSubmitting(true);
    setErrorId(null);
    try {
      const result = await submitEnterprisePasswordLogin({
        baseUrl: normalized.baseUrl,
        fetch: globalThis.fetch.bind(globalThis),
        password,
        usernameOrEmail,
      });
      if (!result.ok) {
        setErrorId(errorMessageId(result));
        return;
      }
      await update({
        selfHostedEntitlement: {
          baseUrl: result.baseUrl,
          token: result.token,
        },
      });
      setPassword("");
      onComplete();
    } catch {
      setErrorId("onboarding.entry.unreachable");
    } finally {
      setSubmitting(false);
    }
  };

  const t = (id: string) => intl.formatMessage({ id });

  return (
    <main
      className="relative flex h-dvh w-full min-h-0 flex-col overflow-hidden bg-background text-foreground"
      data-testid="onboarding-entry"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-12 [app-region:drag]" />
      {showWindowControls ? (
        <div className="absolute end-1 top-1 z-30 mt-px me-px flex h-12 items-center px-2">
          <DesktopWindowControls />
        </div>
      ) : null}

      <div className="relative grid min-h-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-2 lg:gap-1 lg:p-1">
        <section className="flex min-h-0 flex-col pt-12 [@media(max-height:740px)]:pt-10">
          <header className="flex h-14 shrink-0 items-center justify-between px-6 sm:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <QuinAboutLogo className="size-9 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-ui-sm font-semibold tracking-tight">Quin Work</div>
                <div className="text-ui-xs text-foreground-subtle">
                  {t("onboarding.entry.brandSubtitle")}
                </div>
              </div>
            </div>
            {!showWindowControls && onClose ? (
              <Button
                aria-label={t("common.close")}
                className="size-9 rounded-xl text-foreground-subtle"
                onClick={onClose}
                size="icon"
                type="button"
                variant="ghost"
              >
                <X className="size-4" />
              </Button>
            ) : null}
          </header>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-4 sm:px-10">
            <div className="mx-auto my-auto w-full max-w-lg shrink-0">
              {view === "choose" ? (
                <section>
                  <div className="inline-flex items-center rounded-full border border-border bg-background-alt px-3 py-1 text-ui-xs font-medium text-foreground-subtle">
                    {t("onboarding.entry.eyebrow")}
                  </div>
                  <h1 className="mt-5 text-ui-xl font-semibold tracking-tight">
                    {t("onboarding.entry.title")}
                  </h1>
                  <p className="mt-3 max-w-md text-ui-base leading-relaxed text-foreground-subtle">
                    {t("onboarding.entry.description")}
                  </p>

                  <div className="mt-8 space-y-3">
                    <button
                      type="button"
                      className="group flex w-full items-start gap-4 rounded-2xl border border-card-border bg-card p-5 text-start transition-colors hover:border-border-hover hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                      onClick={onComplete}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background-alt text-foreground-subtle">
                        <Laptop className="size-5" strokeWidth={1.6} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-3">
                          <span className="text-ui-lg font-medium">
                            {t("onboarding.entry.personal")}
                          </span>
                          <ArrowRight className="size-4 shrink-0 text-foreground-subtle transition-transform group-hover:translate-x-0.5" />
                        </span>
                        <span className="mt-1 block text-ui-sm leading-relaxed text-foreground-subtle">
                          {t("onboarding.entry.personalDescription")}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      className="group flex w-full items-start gap-4 rounded-2xl border border-card-border bg-card p-5 text-start transition-colors hover:border-border-hover hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                      onClick={openEnterprise}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background-alt text-foreground-subtle">
                        <Building2 className="size-5" strokeWidth={1.6} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-3">
                          <span className="text-ui-lg font-medium">
                            {t("onboarding.entry.enterprise")}
                          </span>
                          <ArrowRight className="size-4 shrink-0 text-foreground-subtle transition-transform group-hover:translate-x-0.5" />
                        </span>
                        <span className="mt-1 block text-ui-sm leading-relaxed text-foreground-subtle">
                          {t("onboarding.entry.enterpriseDescription")}
                        </span>
                      </span>
                    </button>
                  </div>

                  <div className="mt-6 flex items-start gap-2 text-ui-xs leading-relaxed text-foreground-subtle">
                    <Lock className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.7} />
                    <span>{t("onboarding.entry.privacyHint")}</span>
                  </div>
                </section>
              ) : (
                <section>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-1 text-ui-sm text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                    onClick={() => {
                      setErrorId(null);
                      setView("choose");
                    }}
                  >
                    <ChevronLeft className="size-4" />
                    {t("onboarding.entry.back")}
                  </button>
                  <h1 className="mt-4 text-ui-xl font-semibold tracking-tight">
                    {t("onboarding.entry.enterpriseTitle")}
                  </h1>
                  <p className="mt-3 max-w-md text-ui-base leading-relaxed text-foreground-subtle">
                    {t("onboarding.entry.enterpriseFormDescription")}
                  </p>

                  <form
                    className="mt-7 space-y-4"
                    onSubmit={(event) => void submitEnterprise(event)}
                  >
                    <label
                      className="block text-ui-sm font-medium text-foreground"
                      htmlFor="onboarding-enterprise-url"
                    >
                      {t("onboarding.entry.baseUrl")}
                      <span className="relative mt-2 block">
                        <Server className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
                        <Input
                          autoComplete="url"
                          className="h-10 rounded-xl ps-9"
                          id="onboarding-enterprise-url"
                          onChange={(event) => setBaseUrl(event.target.value)}
                          placeholder={t("onboarding.entry.baseUrlPlaceholder")}
                          value={baseUrl}
                        />
                      </span>
                    </label>

                    <label
                      className="block text-ui-sm font-medium text-foreground"
                      htmlFor="onboarding-enterprise-username"
                    >
                      {t("onboarding.entry.username")}
                      <Input
                        autoComplete="username"
                        className="mt-2 h-10 rounded-xl"
                        id="onboarding-enterprise-username"
                        onChange={(event) => setUsernameOrEmail(event.target.value)}
                        placeholder={t("onboarding.entry.usernamePlaceholder")}
                        value={usernameOrEmail}
                      />
                    </label>

                    <label
                      className="block text-ui-sm font-medium text-foreground"
                      htmlFor="onboarding-enterprise-password"
                    >
                      {t("onboarding.entry.password")}
                      <span className="relative mt-2 block">
                        <Input
                          autoComplete="current-password"
                          className="h-10 rounded-xl pe-10"
                          id="onboarding-enterprise-password"
                          onChange={(event) => setPassword(event.target.value)}
                          placeholder={t("onboarding.entry.passwordPlaceholder")}
                          type={showPassword ? "text" : "password"}
                          value={password}
                        />
                        <button
                          type="button"
                          aria-label={t(
                            showPassword
                              ? "onboarding.entry.hidePassword"
                              : "onboarding.entry.showPassword",
                          )}
                          className="absolute end-1 top-1 flex size-8 items-center justify-center rounded-lg text-foreground-subtle hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                          onClick={() => setShowPassword((current) => !current)}
                        >
                          {showPassword ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </button>
                      </span>
                    </label>

                    {errorId ? (
                      <p
                        role="alert"
                        className="rounded-xl border border-border bg-surface px-3 py-2 text-ui-sm leading-relaxed text-foreground-subtle"
                      >
                        {t(errorId)}
                      </p>
                    ) : null}

                    <Button
                      className="h-11 w-full rounded-xl text-ui-base"
                      disabled={submitting}
                      size="lg"
                      type="submit"
                    >
                      {t(submitting ? "onboarding.entry.loggingIn" : "onboarding.entry.login")}
                    </Button>
                  </form>

                  <div className="mt-5 flex items-start gap-2 text-ui-xs leading-relaxed text-foreground-subtle">
                    <Lock className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.7} />
                    <span>{t("onboarding.entry.credentialHint")}</span>
                  </div>
                </section>
              )}
            </div>
          </div>
        </section>

        <OccupationOnboardingVisual
          isMacDesktop={isMacDesktop}
          isWindowsDesktop={isWindowsDesktop}
        />
      </div>
    </main>
  );
}
