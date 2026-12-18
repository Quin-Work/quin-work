import { Camera, Mic, Sparkles } from "lucide-react";
import { Button, QuinWordmarkLogo, type StandaloneTranslate } from "@quin/ui";

export function LauncherOnboarding(props: {
  t: StandaloneTranslate;
  shortcut: string;
  onStart: () => void;
}) {
  const { t, shortcut, onStart } = props;
  const tips = [
    { icon: Sparkles, text: t("launcher.onboarding.tipSubmit") },
    { icon: Mic, text: t("launcher.onboarding.tipDictation") },
    { icon: Camera, text: t("launcher.onboarding.tipCapture") },
  ];
  return (
    <div className="launcher-onboarding-card mx-auto mb-2 flex w-[600px] flex-col gap-3 rounded-[34px] border-[0.5px] border-border bg-popover/95 p-5 text-popover-foreground shadow-[0_18px_50px_rgba(0,0,0,0.24)] backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <QuinWordmarkLogo />
        <span className="rounded-full bg-brand/10 px-2 py-0.5 text-ui-xs text-brand">
          {t("launcher.onboarding.badge")}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <div className="text-ui-lg font-semibold">{t("launcher.onboarding.title")}</div>
        <div className="text-ui-sm text-foreground-subtle">{t("launcher.onboarding.body")}</div>
      </div>
      <div className="flex flex-col gap-1.5">
        {tips.map((tip) => {
          const Icon = tip.icon;
          return (
            <div key={tip.text} className="flex items-center gap-2 text-ui-sm">
              <span className="flex size-6 items-center justify-center rounded-md bg-brand/10 text-brand">
                <Icon className="size-3.5" />
              </span>
              <span>{tip.text}</span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-ui-xs text-foreground-subtle">
          {t("launcher.onboarding.shortcutHint", { shortcut })}
        </span>
        <Button size="sm" onClick={onStart}>
          {t("launcher.onboarding.start")}
        </Button>
      </div>
    </div>
  );
}
