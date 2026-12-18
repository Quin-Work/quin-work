import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button, type StandaloneTranslate } from "@quin/ui";

export function MiniCapsule(props: {
  t: StandaloneTranslate;
  onOpenTask: () => void;
}) {
  const { t, onOpenTask } = props;
  return (
    <div
      className="launcher-rise-in mx-auto flex h-[64px] w-[420px] items-center justify-between gap-3 rounded-[34px] border-[0.5px] border-border bg-popover/95 px-4 text-popover-foreground shadow-[0_18px_50px_rgba(0,0,0,0.24)] backdrop-blur-xl"
      style={{ width: 420 }}
    >
      <span className="flex items-center gap-2 text-ui-base font-medium">
        <CheckCircle2 className="size-4 text-brand" />
        {t("launcher.mini.title")}
      </span>
      <Button variant="default" size="sm" className="rounded-full" onClick={onOpenTask}>
        {t("launcher.mini.viewTask")}
        <ArrowRight className="size-3.5" />
      </Button>
    </div>
  );
}
