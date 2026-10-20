import { useEffect, useState } from "react";
import { MonitorSmartphone } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useResolvedRemoteWorkspaceSessionId } from "@/hooks/useResolvedRemoteWorkspaceSessionId.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";
import { WebRemoteControlDialog } from "@/WebRemoteControlDialog.js";

/**
 * 设置页「移动端」分节（FR-8）。
 *
 * 手机扫码 + Bot Channel 两个远控入口都收敛到设置页：侧栏 footer 不再放重复按钮。
 * 进入本页即打开远控面板（与「聊天 Bot」分节同一交互），关闭后停在说明卡片上可再次打开。
 */
export function MobileRemoteControlSection({
  workspacePath,
  workspaceIdentity,
}: {
  workspacePath?: string;
  workspaceIdentity?: string;
}) {
  const { intl } = useQuinIntl();
  const [open, setOpen] = useState(false);
  // 设置页打开后 activeTab 不再是工作区，hook 会回落到 identity → sessionId 映射；
  // SSH/WSL 远程工作区缺了它，main 进程会拒绝建立远控 bridge。
  const remoteSessionId = useResolvedRemoteWorkspaceSessionId(
    workspacePath,
    undefined,
    workspaceIdentity,
  );
  // 手机端用 initialTaskId 预选并定位桌面当前任务；取当前工作区自己的会话桶，避免拿到上次窗口的值。
  const initialTaskId = useQuinSessionStore((state) =>
    workspacePath
      ? (state.getWorkspaceState(workspacePath, workspaceIdentity).activeTaskId ?? undefined)
      : undefined,
  );

  useEffect(() => {
    if (workspacePath) setOpen(true);
  }, [workspacePath]);

  return (
    <Card data-mobile-remote-section="true">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MonitorSmartphone className="size-4 text-foreground-subtle" />
          {intl.formatMessage({ id: "settings.mobile.title" })}
        </CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "webRemoteControl.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {workspacePath ? (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                logger.info("[MobileRemoteControlSection] 打开远控面板", {
                  workspacePath,
                  workspaceIdentity: workspaceIdentity ?? "none",
                });
                setOpen(true);
              }}
            >
              {intl.formatMessage({ id: "webRemoteControl.trigger" })}
            </Button>
          </div>
        ) : (
          <p className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "webRemoteControl.qr.status.idle" })}
          </p>
        )}
      </CardContent>
      {workspacePath ? (
        <WebRemoteControlDialog
          open={open}
          onOpenChange={setOpen}
          workspacePath={workspacePath}
          workspaceIdentity={workspaceIdentity}
          remoteSessionId={remoteSessionId ?? undefined}
          initialTaskId={initialTaskId}
        />
      ) : null}
    </Card>
  );
}
