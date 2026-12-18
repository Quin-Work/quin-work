import { PuzzleIcon } from "lucide-react";
import { useEffect } from "react";
import { isRemoteWorkspaceIdentity } from "@quin/shared";
import { SidePaneLauncherRow } from "@/app-shell/SidePaneLauncherRow.js";
import { Spinner } from "@/components/ui/spinner.js";
import { toast } from "@/components/ui/toast.js";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { documentViewerInstance, type OpenPluginUiSideTabRequest } from "@/plugin-ui/contract.js";
import { useRecommendedUiPlugins } from "@/plugin-ui/adapters/useRecommendedUiPlugins.js";
import { PluginStoreAvatar } from "@/settings/PluginStoreAvatar.js";
import {
  resolveItemDescription,
  resolveItemDisplayName,
  resolvePluginStoreSegment,
  type StorePluginItem,
} from "@/settings/pluginStoreListing.js";

export interface PluginUiLauncherItemsProps {
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
  /** 所属 pane 的有效会话 id（含已就绪的草稿预热会话）；null 表示还没有可用会话。 */
  sessionId: string | null;
  /** 只用于推荐清单的上下文隔离（切换 pane 后旧请求不串到新上下文）。 */
  paneId?: string;
  onOpenPluginUi: (request: OpenPluginUiSideTabRequest) => void;
  /** 菜单复用标准菜单项；空白页使用入口行样式。 */
  variant?: "launcher" | "menu";
}

export function buildPluginUiLauncherItemId(pluginId: string, surfaceId: string): string {
  return `plugin-ui:${pluginId}/${surfaceId}`;
}

/**
 * 「打开标签页」里的应用插件入口：列出服务端推荐的面板插件（PDF / 演示文档 / 电子表格 /
 * Word 文档等），带品牌图标与「打开 / 安装 / 启用」动作。与上游同一套数据：
 * `clientConfig.uiPluginRecommendations` 选择条目，`buildStoreItems` 提供元数据与安装态。
 *
 * Quin 差异：插件信息里没有上游的 `info.uiSurfaces`，行标题取插件展示名，
 * 点开时再由桥 `resolveSurface` 拿真实 surface 标题。
 */
export function PluginUiLauncherItems(props: PluginUiLauncherItemsProps) {
  const { intl, locale } = useQuinIntl();
  const platform = useOptionalPlatform();
  const { entries, loading, prepare, resolveSurface, isBusy, error } = useRecommendedUiPlugins({
    workspacePath: props.workspacePath,
    ...(props.workspaceIdentity ? { workspaceIdentity: props.workspaceIdentity } : {}),
    ...(props.remoteSessionId ? { remoteSessionId: props.remoteSessionId } : {}),
    ...(props.paneId ? { paneId: props.paneId } : {}),
    sessionId: props.sessionId,
  });

  useEffect(() => {
    if (error) toast(error, { variant: "warning" });
  }, [error]);

  if (loading) {
    if (props.variant === "menu") {
      return (
        <DropdownMenuItem disabled data-side-pane-add-item="plugin-ui-loading">
          <Spinner className="size-4 text-foreground-subtle" />
          <span className="text-foreground-subtle">
            {intl.formatMessage({ id: "common.loading" })}
          </span>
        </DropdownMenuItem>
      );
    }
    return (
      <div role="status" className="contents" aria-busy="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex animate-pulse items-center gap-3 rounded-xl px-2 py-1"
            data-side-pane-plugin-skeleton="true"
          >
            <span className="size-12 shrink-0 rounded-xl bg-surface" />
            <span className="min-w-0 flex-1 space-y-1.5">
              <span className="block h-3 w-24 rounded bg-surface" />
              <span className="block h-2.5 w-16 rounded bg-surface" />
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    // 菜单变体没有空态（没有条目就不出现）；起始页给一句说明，避免空白区块。
    if (props.variant === "menu") return null;
    return (
      <p
        data-testid="side-pane-ui-empty"
        className="pl-2 text-ui-base text-foreground-subtle"
      >
        {intl.formatMessage({ id: "sidePane.launcher.empty" })}
      </p>
    );
  }

  const sessionId = props.sessionId;
  const runAction = async (item: StorePluginItem, surfaceId: string) => {
    if (!item.installed || !item.info?.enabled) {
      // 未安装 / 未启用：先执行安装或启用，成功后由用户再点一次打开。
      await prepare(item);
      return;
    }
    // 没有可用会话（新建任务空态下的新标签页）时面板无处挂载：提示先进入会话。
    if (!sessionId) {
      toast(intl.formatMessage({ id: "settings.plugins.store.ui.unavailable" }));
      return;
    }
    if (
      !platform?.pluginSandbox ||
      props.remoteSessionId ||
      isRemoteWorkspaceIdentity(props.workspaceIdentity ?? "")
    ) {
      toast(intl.formatMessage({ id: "settings.plugins.store.ui.unsupported" }));
      return;
    }
    const resolved = await resolveSurface(item.id, surfaceId);
    if (resolved === undefined) return;
    if (!resolved) {
      toast(intl.formatMessage({ id: "settings.plugins.store.ui.unavailable" }));
      return;
    }
    props.onOpenPluginUi({
      parentSessionId: sessionId,
      surfaceId: resolved.id,
      serverName: resolved.server,
      pluginId: resolved.pluginId,
      resourceUri: resolved.resourceUri,
      // 文档类面板每次实例化一个新的，避免多个文档共用同一个渲染实例。
      ...documentViewerInstance(resolved.resourceUri),
      title: resolveItemDisplayName(item, locale),
      workspacePath: props.workspacePath,
      ...(props.workspaceIdentity ? { workspaceIdentity: props.workspaceIdentity } : {}),
      remoteSessionId: props.remoteSessionId ?? null,
    });
  };

  return (
    <>
      {entries.map(({ pluginId, surfaceId, item }) => {
        const itemId = buildPluginUiLauncherItemId(pluginId, surfaceId);
        const busy = isBusy(item);
        const actionLabel = intl.formatMessage({
          id: busy
            ? "common.loading"
            : !item.installed
              ? "settings.plugins.store.install"
              : !item.info?.enabled
                ? "settings.plugins.store.menu.enable"
                : "settings.plugins.store.ui.open",
        });
        const open = () => void runAction(item, surfaceId);
        if (props.variant === "menu") {
          return (
            <DropdownMenuItem
              key={itemId}
              data-side-pane-add-item={itemId}
              disabled={busy}
              onSelect={(event) => {
                if (!item.installed || !item.info?.enabled) event.preventDefault();
                open();
              }}
            >
              <PluginStoreAvatar
                item={item}
                className="size-4"
                fallbackIcon={<PuzzleIcon className="size-4 text-foreground-subtle" />}
              />
              <span className="min-w-0 truncate">{resolveItemDisplayName(item, locale)}</span>
              {busy ? <Spinner className="ms-auto size-3.5 text-foreground-subtle" /> : null}
              <span className="ms-auto shrink-0 text-ui-sm text-foreground-subtle">
                {actionLabel}
              </span>
            </DropdownMenuItem>
          );
        }
        return (
          <SidePaneLauncherRow
            key={itemId}
            itemId={itemId}
            icon={PuzzleIcon}
            avatar={
              <PluginStoreAvatar
                item={item}
                className="size-12"
                fallbackIcon={<PuzzleIcon className="size-6" />}
              />
            }
            label={resolveItemDisplayName(item, locale)}
            description={resolveItemDescription(item, locale)}
            descriptionTag={
              resolvePluginStoreSegment(item) === "community"
                ? intl.formatMessage({ id: "settings.plugins.store.segment.community" })
                : undefined
            }
            actionLabel={actionLabel}
            loading={busy}
            disabled={busy}
            onOpen={open}
          />
        );
      })}
    </>
  );
}
