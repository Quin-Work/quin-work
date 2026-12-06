import { Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import type { StorePluginItem } from "@/settings/pluginStoreListing.js";

/**
 * 「项目目录插件信任」的展示与操作件（规格：项目目录插件信任）。
 *
 * 单独成文件而不是继续堆在 PluginStoreCard：卡片里那一组是「商店条目的通用动作」，
 * 而信任只在项目视图生效，混在一起会让卡片文件越滚越大、也让人以为信任是商店功能。
 *
 * 这里只依赖 `TrustActions` 这三个字段，不 import `PluginStoreActions`——
 * 卡片文件反过来要 import 本文件的组件，类型互引会成环。
 */
export interface TrustActions {
  /** 信任项目 `plugins.dirs` 声明的目录插件；只有设置页「项目」视图提供。 */
  onTrustWorkspacePlugin?: (pluginId: string) => void;
  /** 撤销已生效的信任。只在详情页提供，列表行放不下也不会有人常点。 */
  onRevokeWorkspacePlugin?: (pluginId: string) => void;
  /** 正在写入信任的插件 id 集合（批量信任时会同时有多项）。 */
  workspaceTrustPendingPluginIds?: readonly string[];
}

/**
 * 项目目录插件是否「待信任」。
 *
 * pending 的插件由 Agent 强制停用：它不加载，开关锁定为关，也没有可打开的 UI。
 * 所以判断这个状态的地方比判断 `enabled` 的地方更多——卡片、菜单、详情页都要先问一次。
 */
export function isWorkspaceTrustPending(
  item: Pick<StorePluginItem, "info"> | null | undefined,
): boolean {
  return item?.info?.workspaceTrust?.state === "pending";
}

/** 标题行的「待信任」徽标：短文案 + Tooltip 说明，不给按钮加说明长文。 */
export function PluginStoreTrustPendingBadge({
  item,
}: {
  item: StorePluginItem | null | undefined;
}) {
  const { intl } = useQuinIntl();
  if (!item || !isWorkspaceTrustPending(item)) return null;
  const label = intl.formatMessage({ id: "settings.plugins.workspaceTrust.pending" });
  return (
    <ControlHintTooltip
      title={intl.formatMessage({ id: "settings.plugins.workspaceTrust.pendingHint" })}
    >
      <span
        data-testid="plugin-settings-trust-pending"
        data-plugin-id={item.id}
        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning/14 px-1.5 py-0.5 text-ui-sm leading-none whitespace-nowrap text-warning"
        aria-label={label}
      >
        <ShieldAlert className="size-3" aria-hidden="true" />
        {label}
      </span>
    </ControlHintTooltip>
  );
}

/**
 * 「信任此项目插件目录」胶囊按钮。
 *
 * 用 `secondary` 而不是主色：信任是解锁动作，不该在卡片上抢走「更新」的视觉重量；
 * 按下期间只转圈不禁用文案，用户能看出点的是哪一项。
 * 点击必须 stopPropagation——卡片主体整体可点，冒泡会顺带打开详情页。
 */
export function PluginStoreTrustButton({
  item,
  actions,
  size = "sm",
}: {
  item: StorePluginItem | null | undefined;
  actions: TrustActions;
  size?: "sm" | "default" | "lg";
}) {
  const { intl } = useQuinIntl();
  if (!item || !isWorkspaceTrustPending(item) || !actions.onTrustWorkspacePlugin) return null;
  const trusting = actions.workspaceTrustPendingPluginIds?.includes(item.id) ?? false;
  return (
    <Button
      type="button"
      data-testid="plugin-settings-trust"
      data-plugin-id={item.id}
      variant="secondary"
      size={size}
      className="rounded-full"
      disabled={trusting}
      aria-busy={trusting}
      onClick={(event) => {
        event.stopPropagation();
        actions.onTrustWorkspacePlugin?.(item.id);
      }}
    >
      {trusting ? (
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <ShieldCheck className="size-3.5" aria-hidden="true" />
      )}
      {intl.formatMessage({ id: "settings.plugins.workspaceTrust.trust" })}
    </Button>
  );
}

/**
 * 「撤销信任」按钮：只对已信任的项目目录插件渲染，只在详情页出现。
 *
 * 撤销后再加载需要重走一次信任，所以文案直接写「撤销信任」而不是「禁用」——
 * 两者在这个插件上会同时出现（开关是另一层语义），措辞不能混。
 */
export function PluginStoreRevokeTrustButton({
  item,
  actions,
  size = "sm",
}: {
  item: StorePluginItem | null | undefined;
  actions: TrustActions;
  size?: "sm" | "default" | "lg";
}) {
  const { intl } = useQuinIntl();
  if (
    !item ||
    item.info?.workspaceTrust?.state !== "trusted" ||
    !actions.onRevokeWorkspacePlugin
  ) {
    return null;
  }
  const revoking = actions.workspaceTrustPendingPluginIds?.includes(item.id) ?? false;
  return (
    <Button
      type="button"
      data-testid="plugin-settings-trust-revoke"
      data-plugin-id={item.id}
      variant="outline"
      size={size}
      className="rounded-full"
      disabled={revoking}
      aria-busy={revoking}
      onClick={(event) => {
        event.stopPropagation();
        actions.onRevokeWorkspacePlugin?.(item.id);
      }}
    >
      {revoking ? (
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <ShieldAlert className="size-3.5" aria-hidden="true" />
      )}
      {intl.formatMessage({ id: "settings.plugins.workspaceTrust.revoke" })}
    </Button>
  );
}
