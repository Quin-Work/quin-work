// 设置页「分享管理」（对齐上游 v4）：列出本账号发布过的分享，撤销可恢复、删除不可逆。
//
// 列表、分页游标、行状态与确认对话框只由本组件持有；服务端响应是唯一事实源。
// 与上游的差异（Quin 服务面限制）：
// - 操作以 shareCode 调用，回执只有布尔值，因此成功后按已确认的状态迁移更新本地行，
//   不做未确认的乐观更新；
// - `share_url` 是可选字段：拿到才显示「复制链接 / 打开分享页」；
// - 「跳转对话」按钮未实现：Quin 的设置页没有 openTask 通路。
import { useCallback, useEffect, useRef, useState } from "react";
import type { ConversationShareManagedShare } from "@quin/services";
import { Button } from "@/components/ui/button.js";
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
import { useServices } from "@/hooks/useServices.js";
import { getConversationShareErrorDetails } from "@/lib/conversationShareError.js";
import { logger } from "@/logger.js";
import {
  ManagedShareRow,
  useShareManageMessage,
  type ConfirmAction,
} from "@/settings/ManagedShareRow.js";

export interface SettingsShareManagementProps {
  /** 桌面登录态；未登录时只显示登录提示，不请求管理 API。 */
  signedIn: boolean;
  onLogin?: () => void;
}

type LoadState = "loading" | "ready" | "login_required" | "error";

function logManageFailure(operation: string, error: unknown): void {
  // 只记录稳定字段：不记录 JWT、分享码或响应正文。
  const details = getConversationShareErrorDetails(error);
  logger.lifecycle.warn("[conversation-share-manage] operation failed", {
    operation,
    kind: details.kind,
    status: details.status,
    code: details.code,
    requestId: details.requestId,
  });
}

/**
 * 设置页分享管理（桌面端，只读权限与有效期）。
 * 列表、分页游标、行状态与确认对话框只由本组件持有；服务端响应是唯一事实源。
 */
export function SettingsShareManagement({ signedIn, onLogin }: SettingsShareManagementProps) {
  const { msg, locale } = useShareManageMessage();
  const { conversationShareService: shareService } = useServices();
  const [state, setState] = useState<LoadState>(signedIn ? "loading" : "login_required");
  const [items, setItems] = useState<ReadonlyArray<ConversationShareManagedShare>>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [pendingCodes, setPendingCodes] = useState<ReadonlySet<string>>(new Set());
  const [rowErrors, setRowErrors] = useState<Readonly<Record<string, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  // 登录态切换或重新加载后，旧请求的响应不得写回新列表。
  const generationRef = useRef(0);

  const handleAuthLost = useCallback(() => {
    generationRef.current += 1;
    setItems([]);
    setNextCursor(null);
    setState("login_required");
  }, []);

  const loadFirstPage = useCallback(async () => {
    const generation = ++generationRef.current;
    if (!signedIn) {
      setState("login_required");
      return;
    }
    setState("loading");
    try {
      const page = await shareService.listManagedShares({});
      if (generationRef.current !== generation) return;
      setItems([...page.shares]);
      setNextCursor(page.nextCursor);
      setState("ready");
    } catch (error) {
      if (generationRef.current !== generation) return;
      logManageFailure("list", error);
      if (getConversationShareErrorDetails(error).kind === "authentication_required") {
        handleAuthLost();
        return;
      }
      setState("error");
    }
  }, [handleAuthLost, shareService, signedIn]);

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    const generation = generationRef.current;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const page = await shareService.listManagedShares({ cursor: nextCursor });
      if (generationRef.current !== generation) return;
      setItems((current) => {
        const seen = new Set(current.map((item) => item.shareCode));
        return [...current, ...page.shares.filter((item) => !seen.has(item.shareCode))];
      });
      setNextCursor(page.nextCursor);
    } catch (error) {
      logManageFailure("list_more", error);
      // 失败分支同样要做代际检查：首屏重新加载后旧的「加载更多」再失败，
      // 不能清空新列表（401）或在新列表下显示「加载失败」。
      if (generationRef.current !== generation) return;
      if (getConversationShareErrorDetails(error).kind === "authentication_required") {
        handleAuthLost();
      } else {
        setLoadMoreError(true);
      }
    } finally {
      setLoadingMore(false);
    }
  }, [handleAuthLost, loadingMore, nextCursor, shareService]);

  const runRowOperation = useCallback(
    async (operation: "revoke" | "restore" | "delete", shareCode: string) => {
      const generation = generationRef.current;
      setPendingCodes((current) => new Set(current).add(shareCode));
      setRowErrors((current) => {
        const next = { ...current };
        delete next[shareCode];
        return next;
      });
      setNotice(null);
      try {
        if (operation === "revoke") await shareService.revokeManagedShare(shareCode);
        else if (operation === "restore") await shareService.restoreManagedShare(shareCode);
        else await shareService.deleteManagedShare(shareCode);
        if (generationRef.current !== generation) return;
        // 回执只有布尔值：按已确认的状态迁移更新行；删除是永久事实，直接从列表移除。
        setItems((current) =>
          operation === "delete"
            ? current.filter((item) => item.shareCode !== shareCode)
            : current.map((item) =>
                item.shareCode === shareCode
                  ? { ...item, status: operation === "revoke" ? "revoked" : "active" }
                  : item,
              ),
        );
      } catch (error) {
        logManageFailure(operation, error);
        if (generationRef.current !== generation) return;
        const kind = getConversationShareErrorDetails(error).kind;
        if (kind === "authentication_required") {
          handleAuthLost();
        } else if (kind === "not_found" || kind === "expired") {
          // 已过期或已不存在的分享不再可管理，按服务端结论从列表移除。
          setItems((current) => current.filter((item) => item.shareCode !== shareCode));
          setNotice(msg("rowRemovedNotice"));
        } else {
          setRowErrors((current) => ({
            ...current,
            [shareCode]: msg(kind === "rate_limited" ? "rowRateLimited" : "rowFailed"),
          }));
        }
      } finally {
        setPendingCodes((current) => {
          const next = new Set(current);
          next.delete(shareCode);
          return next;
        });
      }
    },
    [handleAuthLost, msg, shareService],
  );

  const handleConfirm = () => {
    if (!confirm) return;
    const { item, kind } = confirm;
    setConfirm(null);
    void runRowOperation(kind, item.shareCode);
  };

  if (state === "login_required") {
    return (
      <section
        data-testid="share-management"
        data-state="login_required"
        className="rounded-xl border border-card-border bg-card p-6"
      >
        <h2 className="text-ui-base font-medium">{msg("loginTitle")}</h2>
        <p className="mt-2 text-ui-sm text-foreground-subtle">{msg("loginDescription")}</p>
        {onLogin ? (
          <Button className="mt-4" size="lg" onClick={onLogin}>
            {msg("login")}
          </Button>
        ) : signedIn ? (
          // 已登录时调用方不注入 onLogin。服务端 401 通常由全局登录失效流程清空用户状态；
          // 但全局流程不触发时（本地取不到令牌、401 属于已被替换的旧凭据），
          // signedIn 保持 true、加载依赖不变，页面否则没有任何出口。这里提供重试。
          <Button
            className="mt-4"
            variant="outline"
            size="lg"
            data-testid="share-management-retry"
            onClick={() => void loadFirstPage()}
          >
            {msg("retry")}
          </Button>
        ) : null}
      </section>
    );
  }

  if (state !== "ready") {
    return (
      <section
        data-testid="share-management"
        data-state={state}
        className="rounded-xl border border-card-border bg-card p-6"
      >
        <p className="text-ui-sm text-foreground-subtle">
          {msg(state === "loading" ? "loading" : "loadFailed")}
        </p>
        {state === "error" ? (
          <Button className="mt-4" variant="outline" size="lg" onClick={() => void loadFirstPage()}>
            {msg("retry")}
          </Button>
        ) : null}
      </section>
    );
  }

  return (
    <section data-testid="share-management" data-state="ready" className="min-w-0">
      {notice ? (
        <p role="status" className="mb-4 text-ui-sm text-foreground-subtle">
          {notice}
        </p>
      ) : null}
      {items.length === 0 ? (
        <div className="rounded-xl border border-card-border bg-card p-6">
          <h2 className="text-ui-base font-medium">{msg("emptyTitle")}</h2>
          <p className="mt-2 text-ui-sm text-foreground-subtle">{msg("emptyDescription")}</p>
        </div>
      ) : (
        <ul
          className="min-w-0 divide-y divide-border overflow-hidden rounded-xl border border-card-border bg-card"
          data-testid="share-management-list"
        >
          {items.map((item) => (
            <ManagedShareRow
              key={item.shareCode}
              item={item}
              locale={locale}
              pending={pendingCodes.has(item.shareCode)}
              error={rowErrors[item.shareCode]}
              onConfirm={setConfirm}
              onRestore={() => void runRowOperation("restore", item.shareCode)}
            />
          ))}
        </ul>
      )}
      {nextCursor ? (
        <div className="mt-4 flex flex-col items-center gap-2">
          <Button
            variant="outline"
            size="lg"
            disabled={loadingMore}
            onClick={() => void loadMore()}
            data-testid="share-management-load-more"
          >
            {msg(loadingMore ? "loadingMore" : "loadMore")}
          </Button>
          {loadMoreError ? (
            <p role="alert" className="text-ui-sm text-destructive">
              {msg("loadMoreFailed")}
            </p>
          ) : null}
        </div>
      ) : null}
      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent data-testid="share-management-confirm" data-kind={confirm?.kind}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {msg(confirm?.kind === "delete" ? "removeTitle" : "revokeTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {msg(confirm?.kind === "delete" ? "removeDescription" : "revokeDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{msg("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              data-testid="share-management-confirm-action"
              onClick={handleConfirm}
            >
              {msg(confirm?.kind === "delete" ? "remove" : "revoke")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
