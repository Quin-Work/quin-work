import { useCallback, useEffect, useState } from "react";
import { CUA_ACTION_CONFIRMATION_CHANNEL } from "@quin/shared";
import type { CuaPendingActionConfirmation } from "@quin/services";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { useServices } from "@/hooks/useServices.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

/**
 * Computer Use 动作前确认（PRD FR-7.7）：把"agent 想在某个应用里操作"摆到人面前，
 * 由人决定允许一次 / 始终允许 / 拒绝。
 *
 * 为什么值得单独一个对话框：这是 Computer Use 里**唯一由人把关**的一步。
 * 没有它，写动作只能被"拒绝"或按授权表静默放行；有了它，用户能看到
 * 「Quin 想操作 记事本：单击左键（820, 460）」再决定，而不是事后从日志里发现被点了什么。
 *
 * 三条刻意的取舍：
 * - **只在收到广播时问一次，也主动对一次账**：挂载时与广播到达时都读 `listPending()`
 *   ——广播可能丢（窗口刚开、Host 刚起），漏了就会让 agent 一直等到超时；
 * - **一次只显示一个**（最早的先来）：CUA 动作是串行发生的，同时弹三个只会让人乱；
 * - **"始终允许"不在这里写设置**：这里只回决定，宿主会按这个决定写授权表（并在设置页可见、可撤销）
 *   再广播一次刷新界面。
 */
export function CuaActionConfirmationDialog() {
  const { intl } = useQuinIntl();
  const services = useServices();
  const confirmationService = services.cuaActionConfirmationService;
  const [pending, setPending] = useState<readonly CuaPendingActionConfirmation[]>([]);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (confirmationService === undefined) return;
    try {
      setPending(await confirmationService.listPending());
    } catch (error) {
      // 旧 host 不提供这个频道：如实记一条，不当作"没有待确认动作"。
      logger.warn("[cua-confirmation] 读取待确认动作失败", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }, [confirmationService]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    // `onMessage` 返回的是 IDisposable（不是退订函数）：转一层再交给 React 的清理回调。
    const subscription = services.broadcastService.onMessage((message) => {
      if (message.channel !== CUA_ACTION_CONFIRMATION_CHANNEL) return;
      void refresh();
    });
    return () => {
      subscription.dispose();
    };
  }, [refresh, services.broadcastService]);

  const current = pending[0];
  const respond = useCallback(
    async (decision: "allow-always" | "allow-once" | "deny") => {
      if (confirmationService === undefined || current === undefined) return;
      setBusy(true);
      try {
        await confirmationService.respond({ decision, id: current.id });
      } finally {
        setBusy(false);
        await refresh();
      }
    },
    [confirmationService, current, refresh],
  );

  if (confirmationService === undefined || current === undefined) return null;

  return (
    <Dialog onOpenChange={() => {}} open>
      <DialogContent data-cua-confirmation-dialog="true" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{intl.formatMessage({ id: "cua.confirmation.title" })}</DialogTitle>
          <DialogDescription>
            {current.preview?.summary ??
              intl.formatMessage({ id: "cua.confirmation.unknownAction" })}
          </DialogDescription>
        </DialogHeader>
        <p className="text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "cua.confirmation.hint" })}
        </p>
        <DialogFooter>
          <Button
            data-cua-confirmation-deny="true"
            disabled={busy}
            onClick={() => void respond("deny")}
            type="button"
            variant="outline"
          >
            {intl.formatMessage({ id: "cua.confirmation.deny" })}
          </Button>
          <Button
            data-cua-confirmation-allow-always="true"
            disabled={busy}
            onClick={() => void respond("allow-always")}
            type="button"
            variant="secondary"
          >
            {intl.formatMessage({ id: "cua.confirmation.allowAlways" })}
          </Button>
          <Button
            data-cua-confirmation-allow-once="true"
            disabled={busy}
            onClick={() => void respond("allow-once")}
            type="button"
          >
            {intl.formatMessage({ id: "cua.confirmation.allowOnce" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
