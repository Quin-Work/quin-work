import {
  TID_MCP_OPEN_AUTHORIZATION_BUTTON,
  TID_MCP_SERVER_ROW,
  testId,
  type McpServerStatus,
  type QuinMcpServer,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Switch } from "@/components/ui/switch.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { settingsResourceRowInteraction } from "@/settings/settingsResourceRowInteraction.js";
import { SettingsScopeBadge } from "@/settings/SettingsScopeBadge.js";
import {
  McpFailurePresentation,
  resolveMcpFailureMessageId,
} from "@/settings/McpFailurePresentation.js";
import { SettingsResourceList } from "@/settings/SettingsResourceGroup.js";
import { resolveWorkspaceMcpTrustView } from "@/settings/workspaceMcpTrustView.js";
import { CircleIcon, Cable, Loader2Icon, ExternalLink, Plus } from "lucide-react";

export function McpStatusDot({
  status,
  attention = false,
  disabled = false,
  reason,
}: {
  status?: McpServerStatus;
  attention?: boolean;
  disabled?: boolean;
  reason: string;
}) {
  const color = disabled
    ? "text-foreground-subtlest"
    : status === "connected"
      ? "text-green-500"
      : status === "connecting"
        ? "text-yellow-500"
        : status === "error"
          ? "text-red-500"
          : status === "untrusted" || attention
            ? "text-yellow-500"
            : "text-foreground-subtlest";

  const icon =
    !disabled && status === "connecting" ? (
      <Loader2Icon className={`size-3 shrink-0 animate-spin ${color}`} aria-hidden="true" />
    ) : (
      <CircleIcon className={`size-2.5 shrink-0 fill-current ${color}`} aria-hidden="true" />
    );

  return (
    <ControlHintTooltip title={reason} className="max-w-64">
      <span className="inline-flex cursor-help items-center">{icon}</span>
    </ControlHintTooltip>
  );
}

function ScopeBadge({ scope }: { scope?: string }) {
  const normalizedScope = scope === "workspace" ? "workspace" : "user";
  return <SettingsScopeBadge scope={normalizedScope} includeMcpTestAttribute />;
}

function McpServerItem({
  server,
  onEdit,
  onToggle,
  onOpenAuthorization,
  onTrust,
  isWebRemoteControl = false,
  hideMetadata,
}: {
  server: QuinMcpServer;
  onEdit: (server: QuinMcpServer) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onOpenAuthorization?: (server: QuinMcpServer) => void;
  /**
   * 工作区 MCP 的信任决定：`trusted=true` 授权，`false` 撤销或显式拒绝。
   * 缺省不渲染信任按钮（用户 MCP 与插件 MCP 都没有工作区声明）。
   */
  onTrust?: (server: QuinMcpServer, trusted: boolean) => void;
  /**
   * 手机远控页：工作区信任只展示状态，不渲染授权入口（写入必须在桌面侧发生）。
   */
  isWebRemoteControl?: boolean;
  hideMetadata: boolean;
}) {
  const { intl } = useQuinIntl();
  const typeLabel = server.config.command
    ? "stdio"
    : (server.config.type ?? (server.config.url ? "http" : "?"));
  const canEdit = !server.location || server.location.source === "quin";
  const canOpenAuthorization = Boolean(server.authorization?.authorizationUrl);
  const openAuthorizationLabel = intl.formatMessage({
    id: "settings.mcp.oauth.openAuthorization",
  });
  const statusReason = intl.formatMessage({
    id:
      server.status === "untrusted"
        ? "settings.mcp.trust.pending"
        : server.status === "error"
          ? resolveMcpFailureMessageId(server.failureKind)
          : server.status === "connected"
            ? "settings.mcp.status.connectedReason"
            : server.status === "connecting"
              ? "settings.mcp.status.connectingReason"
              : server.status === "disconnected"
                ? "settings.mcp.status.disconnectedReason"
                : "settings.mcp.status.unknownReason",
  });

  // 行描述保持原样（type + command/url）：它只含用户自己写的配置，不含 env/headers 取值，
  // 不在本次授权入口里改动既有展示。
  const description = server.config.url
    ? `${typeLabel} · ${server.config.url}`
    : server.config.command
      ? `${typeLabel} · ${server.config.command} ${(server.config.args ?? []).join(" ")}`
      : typeLabel;
  const workspaceTrust = server.scope === "workspace" ? server.workspaceTrust : undefined;
  const trustView = resolveWorkspaceMcpTrustView(server, { isWebRemoteControl });
  const showTrustActions = Boolean(workspaceTrust && onTrust && trustView.canDecide);
  const trustLabelAction = intl.formatMessage({ id: "settings.mcp.trust.action" });
  const trustLabelDeny = intl.formatMessage({ id: "settings.mcp.trust.deny" });
  const trustLabelRevoke = intl.formatMessage({ id: "settings.mcp.trust.revoke" });

  return (
    <div
      className={`grid cursor-default ${
        showTrustActions
          ? "grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto]"
          : "grid-cols-[auto_minmax(0,1fr)_auto]"
      } items-center gap-3 px-4 py-3 transition-colors ${canEdit ? "hover:bg-hover" : ""}`}
      {...settingsResourceRowInteraction(canEdit ? () => onEdit(server) : undefined)}
      data-mcp-status={server.status ?? ""}
      data-mcp-tool-count={server.toolCount}
      data-testid={testId(TID_MCP_SERVER_ROW, server.name)}
    >
      <div
        className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-foreground-subtle"
        data-mcp-status-dot-placement="icon-corner"
      >
        <Cable className="size-4" aria-hidden="true" />
        <span className="absolute -end-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-background">
          <McpStatusDot status={server.status} reason={statusReason} />
        </span>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-ui-base font-medium text-foreground">{server.name}</span>
          {!hideMetadata ? <ScopeBadge scope={server.scope} /> : null}
          {!hideMetadata && typeof server.toolCount === "number" && (
            <span className="inline-flex rounded-md bg-surface px-1.5 py-0.5 text-ui-sm text-foreground-subtle ring-1 ring-border">
              {intl.formatMessage(
                { id: "settings.mcp.status.toolCount" },
                { count: String(server.toolCount) },
              )}
            </span>
          )}
        </div>
        <div className="mt-1 truncate text-ui-sm text-foreground-subtle">{description}</div>
        {workspaceTrust ? (
          <div
            className="mt-1 text-ui-sm text-foreground-subtle"
            data-mcp-trusted={workspaceTrust.trusted}
            data-mcp-trust-state={trustView.state}
          >
            {intl.formatMessage({ id: trustView.copyId ?? "settings.mcp.trust.pending" })}
          </div>
        ) : null}
        {server.status === "error" ? (
          <McpFailurePresentation error={server.error} failureKind={server.failureKind} />
        ) : null}
      </div>
      {/* 手机窄屏把信任按钮放到下一行，避免挤压声明名称和信任状态。 */}
      <div
        className={`flex shrink-0 items-center gap-2 ${
          showTrustActions ? "col-span-2 justify-self-end sm:col-span-1" : ""
        }`}
      >
        {workspaceTrust && onTrust ? (
          workspaceTrust.trusted ? (
            <Button
              variant="outline"
              size="sm"
              data-testid={testId("mcp-workspace-trust-revoke", server.name)}
              onClick={(event) => {
                event.stopPropagation();
                onTrust(server, false);
              }}
            >
              {trustLabelRevoke}
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                data-testid={testId("mcp-workspace-trust-deny", server.name)}
                onClick={(event) => {
                  event.stopPropagation();
                  onTrust(server, false);
                }}
              >
                {trustLabelDeny}
              </Button>
              <Button
                variant="default"
                size="sm"
                data-testid={testId("mcp-workspace-trust", server.name)}
                onClick={(event) => {
                  event.stopPropagation();
                  onTrust(server, true);
                }}
              >
                {trustLabelAction}
              </Button>
            </>
          )
        ) : null}
        {canOpenAuthorization && (
          <Button
            variant="link"
            size="sm"
            className="text-sky-500 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
            aria-label={openAuthorizationLabel}
            data-testid={testId(TID_MCP_OPEN_AUTHORIZATION_BUTTON, server.name)}
            title={openAuthorizationLabel}
            onClick={() => onOpenAuthorization?.(server)}
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{openAuthorizationLabel}</span>
          </Button>
        )}
        <Switch checked={server.enabled} onCheckedChange={(v) => onToggle(server.id, v)} />
      </div>
    </div>
  );
}

export function McpServerList({
  servers,
  onCreate,
  onEdit,
  onToggle,
  onOpenAuthorization,
  onTrust,
  isWebRemoteControl = false,
  emptyTitle,
  emptyDescription,
  hideMetadata = false,
}: {
  servers: QuinMcpServer[];
  onCreate: () => void;
  onEdit: (server: QuinMcpServer) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onOpenAuthorization?: (server: QuinMcpServer) => void;
  /** 工作区 MCP 的信任决定入口；缺省时不渲染行内信任控件。 */
  onTrust?: (server: QuinMcpServer, trusted: boolean) => void;
  /** 手机远控页：工作区信任只展示状态，不渲染授权入口。 */
  isWebRemoteControl?: boolean;
  emptyTitle: string;
  emptyDescription: string;
  hideMetadata?: boolean;
}) {
  const { intl } = useQuinIntl();

  if (servers.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-dashed border-border">
        <div className="flex flex-col items-center justify-center gap-3 px-4 py-10 text-center">
          <div className="space-y-1">
            <div className="text-ui-base font-medium text-foreground">{emptyTitle}</div>
            <div className="text-ui-base text-foreground-subtle">{emptyDescription}</div>
          </div>
          <Button variant="outline" size="sm" onClick={onCreate}>
            <Plus className="size-4" />
            <span>{intl.formatMessage({ id: "settings.mcp.create.open" })}</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SettingsResourceList
      items={servers}
      getKey={(server) => server.id}
      renderItem={(server) => (
        <McpServerItem
          server={server}
          onEdit={onEdit}
          onToggle={onToggle}
          onOpenAuthorization={onOpenAuthorization}
          onTrust={onTrust}
          isWebRemoteControl={isWebRemoteControl}
          hideMetadata={hideMetadata}
        />
      )}
    />
  );
}
