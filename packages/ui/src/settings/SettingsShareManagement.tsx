// 分享管理：列出本账号发布过的分享，支持撤销 / 恢复 / 永久删除。
//
// 服务端把撤销做成可恢复（status=revoked + revokedAt），永久删除只对已撤销的分享开放——
// 这与 D1/D2 的「删除是永久事实」语义一致，所以这里也要求二次确认。
import { useCallback, useEffect, useState } from "react";
import { Link2, LoaderCircle } from "lucide-react";
import type { ConversationShareManagedShare } from "@quin/services";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { toast } from "@/components/ui/toast.js";
import { useServices } from "@/hooks/useServices.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

const PAGE_SIZE = 20;

export function SettingsShareManagement() {
  const { conversationShareService } = useServices();
  const { intl } = useQuinIntl();
  const [shares, setShares] = useState<readonly ConversationShareManagedShare[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    share: ConversationShareManagedShare;
    kind: "revoke" | "restore" | "delete";
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const msg = useCallback(
    (id: string, values?: Record<string, string | number>) =>
      intl.formatMessage({ id: `settings.shareManagement.${id}` }, values),
    [intl],
  );

  const load = useCallback(
    async (nextCursor: string | null) => {
      setLoading(true);
      setError(false);
      try {
        const page = await conversationShareService.listManagedShares({
          limit: PAGE_SIZE,
          ...(nextCursor ? { cursor: nextCursor } : {}),
        });
        setShares((current) => (nextCursor ? [...current, ...page.shares] : page.shares));
        setCursor(page.nextCursor);
      } catch (cause) {
        logger.warn("[share-management] 读取分享列表失败", { error: cause });
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [conversationShareService],
  );

  useEffect(() => {
    void load(null);
  }, [load]);

  const runAction = async () => {
    if (!pendingAction) return;
    const { share, kind } = pendingAction;
    setBusy(true);
    try {
      if (kind === "revoke") await conversationShareService.revokeManagedShare(share.shareCode);
      else if (kind === "restore")
        await conversationShareService.restoreManagedShare(share.shareCode);
      else await conversationShareService.deleteManagedShare(share.shareCode);
      setPendingAction(null);
      // 服务端状态是权威：重新拉一页，不在本地推算状态机。
      await load(null);
    } catch (cause) {
      logger.warn("[share-management] 分享操作失败", { kind, error: cause });
      toast(msg("actionFailed"));
    } finally {
      setBusy(false);
    }
  };

  if (error && shares.length === 0)
    return (
      <div className="flex flex-col gap-3 px-1 py-4">
        <p className="text-ui-base text-destructive">{msg("loadFailed")}</p>
        <Button size="sm" variant="outline" onClick={() => void load(null)}>
          {msg("retry")}
        </Button>
      </div>
    );

  if (loading && shares.length === 0)
    return (
      <div className="flex items-center gap-2 px-1 py-4 text-ui-base text-foreground-subtle">
        <LoaderCircle className="size-4 animate-spin" />
        {msg("loading")}
      </div>
    );

  if (shares.length === 0)
    return (
      <div className="flex flex-col items-center gap-2 px-1 py-10 text-center">
        <Link2 className="size-6 text-foreground-subtle" />
        <p className="text-ui-base text-foreground-subtle">{msg("empty")}</p>
      </div>
    );

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1">
        {shares.map((share) => {
          const revoked = share.status === "revoked";
          return (
            <li
              key={share.shareCode}
              data-share-status={share.status}
              className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-surface-hover"
            >
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="min-w-0 truncate text-ui-base text-foreground">{share.title}</span>
                <span className="min-w-0 truncate font-mono text-ui-sm text-foreground-subtle">
                  {share.shareCode}
                </span>
              </div>
              <Badge variant={revoked ? "secondary" : "default"} className="shrink-0">
                {revoked ? msg("statusRevoked") : msg("statusActive")}
              </Badge>
              <span className="shrink-0 text-ui-sm text-foreground-subtle">
                {msg("artifactCount", { count: share.artifactCount })}
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  setPendingAction({ share, kind: revoked ? "restore" : "revoke" })
                }
              >
                {revoked ? msg("restore") : msg("revoke")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-destructive"
                // 只允许删除已撤销的分享：active 的分享先撤销，避免误删还在被人访问的链接。
                disabled={busy || !revoked}
                onClick={() => setPendingAction({ share, kind: "delete" })}
              >
                {msg("delete")}
              </Button>
            </li>
          );
        })}
      </ul>
      {cursor ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="self-center"
          disabled={loading}
          onClick={() => void load(cursor)}
        >
          {loading ? msg("loading") : msg("loadMore")}
        </Button>
      ) : null}

      <AlertDialog
        open={pendingAction !== null}
        onOpenChange={(next) => {
          if (!next) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction
                ? msg(`confirm.${pendingAction.kind}.title`, {
                    title: pendingAction.share.title,
                  })
                : null}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction ? msg(`confirm.${pendingAction.kind}.body`) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{msg("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                void runAction();
              }}
            >
              {msg("confirmAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
