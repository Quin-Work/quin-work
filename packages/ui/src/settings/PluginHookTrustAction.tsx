import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { resolvePluginHookTrustView } from "@/settings/pluginHookTrustView.js";

/**
 * 插件 hook 的授权入口（PRD-Quin-Work.md FR-6.12）。
 *
 * 放在**分组标题右侧**而不是每个 hook 一行：授权是**按插件**给的（配置里就是一张
 * pluginId → boolean 的表），逐个 hook 给按钮会让人以为可以只授权其中一条。
 * 命令本身已经在这一组的每一行里显示，所以用户在这里按下去之前就看得见要授权什么。
 *
 * 三态由 `resolvePluginHookTrustView` 判定（有单测）：没 hook 或状态未知时不渲染任何
 * 东西——把"不知道"渲染成"未授权"会引导用户去处理一个可能不存在的问题。
 *
 * 手机远控页（`canDecide === false`）不渲染任何按钮：RPC 层已按
 * `workspace_hook_trust_remote_read_only` 拒绝写入，留着按钮只会点了没反应。
 * 此时改为「状态 + 去哪里决定」的只读呈现，与项目插件信任的 `canDecide` 同一口径。
 */
export function PluginHookTrustAction({
  onToggle,
  pending,
  trust,
}: {
  onToggle?: ((trusted: boolean) => Promise<void> | void) | undefined;
  pending: boolean;
  trust: ReturnType<typeof resolvePluginHookTrustView>;
}) {
  const { intl } = useQuinIntl();
  if (!trust.canDecide) {
    if (!trust.copyId) return null;
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Badge variant="secondary" className="bg-surface text-foreground-subtle">
          {intl.formatMessage({ id: trust.copyId })}
        </Badge>
        <span
          className="text-ui-sm text-foreground-subtle"
          data-testid="plugin-hook-trust-read-only"
        >
          {intl.formatMessage({ id: "settings.hooks.plugin.remoteReadOnly" })}
        </span>
      </div>
    );
  }
  if (trust.action === "none") return null;
  // 已授权时只在**有交互入口**时显示撤销按钮：没有回调（只读装配）就不该出现按钮。
  if (trust.action === "revoke" && !onToggle) return null;

  const authorize = trust.action === "authorize";
  return (
    <div className="flex items-center gap-2">
      {authorize ? (
        <Badge variant="secondary" className="bg-surface text-foreground-subtle">
          {intl.formatMessage({ id: "settings.hooks.plugin.trustRequired" })}
        </Badge>
      ) : null}
      {onToggle ? (
        <Button
          disabled={pending}
          size="sm"
          type="button"
          variant={authorize ? "default" : "ghost"}
          onClick={() => {
            void onToggle(authorize);
          }}
        >
          {intl.formatMessage({
            id: authorize
              ? "settings.hooks.plugin.authorize"
              : "settings.hooks.plugin.revoke",
          })}
        </Button>
      ) : null}
    </div>
  );
}
