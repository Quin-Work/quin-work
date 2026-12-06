// 上游 a4b44451 packages/web/src/web-remote-control/ui/webRemoteControlFailureScreen.tsx
//
// Quin 适配点（相对上游）：
//   1. `@zcode/ui/button` → `@quin/ui`；`WebRemoteControlFailure` 仍来自 `@quin/shared`。
//   2. 文案解析改走第 1 批迁入的 `domain/webRemoteControlScreenCopy.ts`（上游这里直接从
//      同目录的扁平实现 re-export，Quin 的 domain 已独立成文件），本文件把两个解析函数
//      原样再导出，保持调用方可以只 import 本文件。
//   3. 样式 token 与上游一致（`border-destructive/30 bg-destructive/10 text-destructive`、
//      `border-warning/30 bg-warning/10`、`border-border bg-surface`），Quin 主题里都有同名定义。
//      注意：Quin 既有的扁平版 `src/webRemoteControlFailureScreen.tsx` 在 warning 态用了
//      `text-warning-foreground`（= foreground-inverse，浅色主题下是白色），压在 `bg-warning/10`
//      上几乎不可见；本文件按上游取 `text-foreground`（徽标）/ `text-warning`（图标）。
//      扁平版按本批约定保留不改。
//   4. 不迁登录：`device-not-owned` 分支仍弹切换账号确认框，确认动作是 `onReload`，
//      是否真的登出由第 3 批接线时决定，本文件不 import `#src/auth`。
import { Button } from "@quin/ui";
import type { WebRemoteControlFailure } from "@quin/shared";
import { WebRemoteControlSwitchAccountDialog } from "./webRemoteControlSwitchAccountDialog.js";

import {
  resolveWebRemoteControlScreenCopy,
  type WebRemoteControlScreenLocale,
  type WebRemoteControlScreenCopy,
} from "../domain/webRemoteControlScreenCopy.js";
export {
  resolveWebRemoteControlScreenCopy,
  resolveWebRemoteControlScreenLocale,
} from "../domain/webRemoteControlScreenCopy.js";

/** 语气 → 徽标/图标配色。danger=错误，warning=可恢复的会话问题，neutral=信息。 */
function resolveToneClassName(tone: WebRemoteControlScreenCopy["tone"]): {
  badge: string;
  icon: string;
} {
  switch (tone) {
    case "danger":
      return {
        badge: "border-destructive/30 bg-destructive/10 text-destructive",
        icon: "border-destructive/30 bg-destructive/10 text-destructive",
      };
    case "warning":
      return {
        badge: "border-warning/30 bg-warning/10 text-foreground",
        icon: "border-warning/30 bg-warning/10 text-warning",
      };
    default:
      return {
        badge: "border-border bg-surface text-foreground-subtle",
        icon: "border-border bg-surface text-foreground-subtle",
      };
  }
}

interface WebRemoteControlFailureScreenProps {
  failure: WebRemoteControlFailure;
  locale: WebRemoteControlScreenLocale;
  onReload(): void;
  primaryActionLabel?: string;
  secondaryAction?: { label: string; onClick(): void };
}

/** 连接失败全屏页：徽标 + 标题 + 下一步列表 + 原始报错，底部主/次操作。 */
export function WebRemoteControlFailureScreen({
  failure,
  locale,
  onReload,
  primaryActionLabel,
  secondaryAction,
}: WebRemoteControlFailureScreenProps) {
  const copy = resolveWebRemoteControlScreenCopy(failure, locale);
  const toneClassName = resolveToneClassName(copy.tone);

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground"
      style={{ minHeight: "100dvh" }}
    >
      <main className="w-full max-w-md rounded-xl border border-card-border bg-card p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-lg border text-ui-lg font-semibold ${toneClassName.icon}`}
            aria-hidden="true"
          >
            !
          </div>
          <div className="min-w-0 flex-1">
            <div
              className={`mb-2 inline-flex max-w-full items-center rounded-full border px-2 py-0.5 text-ui-xs font-medium ${toneClassName.badge}`}
            >
              <span className="min-w-0 truncate">{copy.badge}</span>
            </div>
            <h1 className="text-ui-lg font-medium text-foreground">{copy.title}</h1>
            <p className="mt-2 text-ui-xs leading-6 text-foreground-subtle">{copy.description}</p>
          </div>
        </div>

        <section className="mt-5 border-t border-border pt-4">
          <h2 className="text-ui-xs font-medium text-foreground">{copy.nextStepsTitle}</h2>
          <ol className="mt-2 space-y-2 text-ui-xs leading-6 text-foreground-subtle">
            {copy.nextSteps.map((step, index) => (
              <li key={step} className="flex gap-2">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-surface text-ui-xs text-foreground-subtle">
                  {index + 1}
                </span>
                <span className="min-w-0">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        {failure.message ? (
          <section className="mt-4 rounded-lg border border-border bg-surface px-3 py-2.5">
            <div className="text-ui-xs font-medium text-foreground">{copy.detailLabel}</div>
            <div className="mt-1 break-words font-mono text-ui-xs leading-5 text-foreground-subtle">
              {failure.message}
            </div>
          </section>
        ) : null}

        {failure.reason === "device-not-owned" ? (
          <WebRemoteControlSwitchAccountDialog locale={locale} onConfirm={onReload}>
            <Button type="button" className="mt-5 w-full">
              {primaryActionLabel ?? copy.action}
            </Button>
          </WebRemoteControlSwitchAccountDialog>
        ) : (
          <Button type="button" className="mt-5 w-full" onClick={onReload}>
            {primaryActionLabel ?? copy.action}
          </Button>
        )}
        {secondaryAction ? (
          <Button
            type="button"
            variant="ghost"
            className="mt-2 w-full"
            onClick={secondaryAction.onClick}
          >
            {secondaryAction.label}
          </Button>
        ) : null}
      </main>
    </div>
  );
}
