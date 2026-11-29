// 官方插件安装审批卡片（v4 pendingInteraction `pluginInstall` 的渲染终端）。
//
// 上游 `packages/ui/src/v4/PluginInstallCard.tsx`。卡片只发两种应答：`install` / `skip`。
// 取消不从这里走——取消是会话中断（AbortSignal），宿主会发 `plugin_install_resolved`
// 把这行卡片收掉，不需要客户端再发一条可能迟到的「拒绝」。
//
// 文案全部来自键 id（键未落地时回退成 id，见 i18n 约定），因此本组件不维护任何中文串。
import { useState } from "react";
import { LoaderCircleIcon } from "lucide-react";
import { resolveLocalizedText } from "@quin/shared";
import type { PluginInstallRequestPayload } from "@quin/shared/quin-protocol-v4";
import { Button } from "@/components/ui/button.js";
import { PluginIcon } from "@/components/PluginIcon.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

export function PluginInstallCard({
  request,
  onRespond,
}: {
  request: PluginInstallRequestPayload;
  onRespond: (choice: "install" | "skip") => Promise<boolean>;
}) {
  const { intl, locale } = useQuinIntl();
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  // 会话由多个语言的客户端共享：优先用与当前界面语言匹配的译文，缺省回退原始字段。
  const name =
    resolveLocalizedText(locale, request.displayName, request.displayNameI18n) ?? request.name;
  const description = resolveLocalizedText(locale, request.description, request.descriptionI18n);
  const act = async (choice: "install" | "skip") => {
    if (submitting) return;
    setSubmitting(true);
    setFailed(false);
    try {
      if (!(await onRespond(choice))) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <section
      data-testid="plugin-install-card"
      aria-label={intl.formatMessage({ id: "plugin.discovery.confirmTitle" })}
      className="mx-auto flex max-h-96 w-full max-w-xl flex-col gap-3 overflow-y-auto rounded-xl border border-card-border bg-card p-4 text-ui-base text-foreground"
    >
      <div className="flex min-w-0 items-start gap-3">
        <PluginIcon src={request.icon} className="size-9 rounded-lg" />
        <div className="min-w-0 flex-1">
          <div className="font-medium">{name}</div>
          <div className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "plugin.discovery.official" })}
          </div>
          {description ? (
            <p className="mt-1 break-words text-ui-sm text-foreground-subtle">{description}</p>
          ) : null}
        </div>
      </div>
      <p className="break-words">{request.reason}</p>
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({
          id:
            request.scope === "workspace"
              ? request.action === "install"
                ? "plugin.discovery.workspaceInstall"
                : "plugin.discovery.workspaceEnable"
              : "plugin.discovery.userInstall",
        })}
      </p>
      {failed ? (
        <p role="alert" className="text-ui-sm text-destructive">
          {intl.formatMessage({ id: "plugin.discovery.responseFailed" })}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          data-testid="plugin-install-skip"
          variant="ghost"
          className="rounded-lg text-foreground-subtle"
          disabled={submitting}
          onClick={() => void act("skip")}
        >
          {intl.formatMessage({ id: "plugin.discovery.skip" })}
        </Button>
        <Button
          data-testid="plugin-install-confirm"
          className="max-w-full rounded-lg"
          disabled={submitting}
          onClick={() => void act("install")}
        >
          {submitting ? <LoaderCircleIcon className="animate-spin" /> : null}
          <span className="truncate">
            {intl.formatMessage({
              id:
                request.scope === "workspace"
                  ? request.action === "install"
                    ? "plugin.discovery.installAndEnable"
                    : "plugin.discovery.enableInWorkspace"
                  : request.action === "enable"
                    ? "plugin.discovery.enable"
                    : "plugin.discovery.install",
            })}
          </span>
        </Button>
      </div>
    </section>
  );
}
