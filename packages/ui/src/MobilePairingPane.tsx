import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import type { MobilePairingStatus } from "@luan/shared";
import { Copy, Link2, RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { toast } from "@/components/ui/toast.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

export function MobilePairingPane({
  workspacePath,
  onCopied,
}: {
  workspacePath: string;
  /** 复制成功后的回调：toast 由弹窗层统一渲染（对齐参考稿的顶部提示）。 */
  onCopied: () => void;
}) {
  const { intl } = useLuanIntl();
  const platform = usePlatform();
  const pairing = platform.mobilePairing;
  const [status, setStatus] = useState<MobilePairingStatus>({ state: "idle" });
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!pairing) return;
    return pairing.onStatus((next) => setStatus(next));
  }, [pairing]);

  // 打开面板时先查当前状态：服务已在运行（ready/starting）就直接复用——重启会换
  // 端口和令牌，用户就得重新扫码。只有确实空闲/出错时才自动开启，保证「已就绪」
  // 对从未开启过的用户依然是第一视觉。
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (!pairing || autoStartedRef.current) return;
    autoStartedRef.current = true;
    void (async () => {
      try {
        const current = await pairing.getStatus();
        if (current.state === "ready" || current.state === "starting") {
          setStatus(current);
          return;
        }
      } catch {
        // 查询失败按空闲处理，走启动路径。
      }
      void pairing.start({ workspacePath });
    })();
  }, [pairing, workspacePath]);

  // 持久化语义：关闭弹窗不停止服务——桌面端保持端口监听，直到用户显式点「停止」
  // （或退出应用）。这样重新打开弹窗二维码不变，手机连接也不会断。

  const readyUrl = status.state === "ready" ? status.url : null;

  useEffect(() => {
    if (!readyUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    // 白底黑码保证任何扫码器都能识读；浅色主题下白底与卡片对比依然清晰。
    void QRCode.toDataURL(readyUrl, {
      width: 320,
      margin: 1,
      color: { dark: "#1a1a1aff", light: "#ffffffff" },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch((error: unknown) => {
        logger.warn("[WebRemoteControlDialog] 生成二维码失败", error);
      });
    return () => {
      cancelled = true;
    };
  }, [readyUrl]);

  const handleStart = useCallback(() => {
    void pairing?.start({ workspacePath });
  }, [pairing, workspacePath]);

  const confirm = useConfirmDialog();
  const handleRefresh = useCallback(async () => {
    // 对齐参考交互：刷新会让旧链接全部失效，必须先确认。
    const confirmed = await confirm({
      title: intl.formatMessage({ id: "webRemoteControl.qr.confirmRefresh.title" }),
      description: intl.formatMessage({
        id: "webRemoteControl.qr.confirmRefresh.description",
      }),
      confirmLabel: intl.formatMessage({ id: "webRemoteControl.qr.refresh" }),
      cancelLabel: intl.formatMessage({ id: "webRemoteControl.qr.cancel" }),
    });
    if (!confirmed) return;
    void pairing?.start({ workspacePath });
  }, [confirm, intl, pairing, workspacePath]);

  const handleStop = useCallback(() => {
    void pairing?.stop().then(() => {
      // 对齐官方：桌面主动停止后明确告知远控已关闭（服务转离线，手机端展示离线页）。
      toast(intl.formatMessage({ id: "webRemoteControl.qr.closedToast" }));
    });
  }, [intl, pairing]);

  const handleCopy = useCallback(() => {
    if (!readyUrl) return;
    const markCopied = () => onCopied();
    // 首选 Electron main 的系统剪贴板（不受 renderer 焦点/许可限制）；
    // Web 平台没有该能力时退回 navigator.clipboard。
    const viaPlatform = platform.writeClipboardText?.(readyUrl);
    if (viaPlatform) {
      void viaPlatform
        .then((ok) => {
          if (ok) {
            markCopied();
            return;
          }
          throw new Error("clipboard write rejected");
        })
        .catch((error: unknown) => {
          logger.warn("[MobilePairingPane] 系统剪贴板写入失败", error);
        });
      return;
    }
    void navigator.clipboard
      .writeText(readyUrl)
      .then(markCopied)
      .catch((error: unknown) => {
        logger.warn("[MobilePairingPane] 复制链接失败", error);
      });
  }, [platform, readyUrl]);

  if (!pairing) return null;

  return (
    <section className="flex min-h-0 flex-col rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-start gap-2">
        <Smartphone className="mt-0.5 size-4 shrink-0 text-foreground-subtle" />
        <div className="min-w-0 space-y-1">
          <div className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "webRemoteControl.qr.title" })}
          </div>
          <p className="text-ui-base/relaxed text-foreground-subtle">
            {intl.formatMessage({ id: "webRemoteControl.qr.description" })}
          </p>
        </div>
      </div>

      {status.state === "ready" ? (
        <>
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-ui-sm font-medium text-foreground">
                {intl.formatMessage({
                  id: status.remoteConnected
                    ? "webRemoteControl.qr.connected"
                    : "webRemoteControl.qr.waiting",
                })}
              </span>
              {/* 对齐官方：等待=琥珀点+「已就绪」；已连接=绿点+桌面设备标识（如 Windows x86_64）。 */}
              <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full border border-border px-2 text-ui-xs font-medium leading-none text-foreground-subtle">
                <span
                  className={
                    status.remoteConnected
                      ? "size-1.5 rounded-full bg-success"
                      : "size-1.5 rounded-full bg-warning"
                  }
                />
                {status.remoteConnected
                  ? status.remoteDevice
                  : intl.formatMessage({ id: "webRemoteControl.qr.status.ready" })}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={handleStop}
            >
              <Link2 className="size-3.5" />
              {intl.formatMessage({ id: "webRemoteControl.qr.stop" })}
            </Button>
          </div>
          <p className="mb-2.5 text-ui-sm text-foreground-subtle">
            {intl.formatMessage({
              id: status.remoteConnected
                ? "webRemoteControl.qr.connectedHint"
                : "webRemoteControl.qr.hint",
            })}
          </p>
        </>
      ) : (
        <div className="mb-2.5 flex items-center justify-between gap-2">
          {status.state === "starting" ? (
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "webRemoteControl.qr.status.starting" })}
            </span>
          ) : status.state === "error" ? (
            <span className="text-ui-sm text-destructive">
              {intl.formatMessage({ id: "webRemoteControl.qr.error" })}
            </span>
          ) : (
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "webRemoteControl.qr.status.idle" })}
            </span>
          )}
          <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={handleStart}>
            {intl.formatMessage({ id: "webRemoteControl.qr.start" })}
          </Button>
        </div>
      )}

      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="min-w-0 flex-1 text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "webRemoteControl.qr.fallback" })}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={status.state !== "ready"}
            onClick={handleRefresh}
          >
            <RefreshCw className="size-3.5" />
            {intl.formatMessage({ id: "webRemoteControl.qr.refresh" })}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!readyUrl}
            onClick={handleCopy}
          >
            <Copy className="size-3.5" />
            {intl.formatMessage({ id: "webRemoteControl.qr.copy" })}
          </Button>
        </div>
      </div>

      {/* 二维码压在左栏底部（对齐参考稿）：ready 显示真码，启动中显示占位。 */}
      <div className="flex min-h-[240px] flex-1 items-center justify-center rounded-lg border border-dashed border-border p-3">
        {status.state === "ready" && qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt=""
            aria-hidden="true"
            className="max-h-[250px] w-auto rounded-md"
          />
        ) : status.state === "starting" ? (
          <div className="size-[200px] animate-pulse rounded-md bg-surface" />
        ) : status.state === "error" ? (
          <Button type="button" variant="outline" size="sm" onClick={handleStart}>
            {intl.formatMessage({ id: "webRemoteControl.qr.start" })}
          </Button>
        ) : null}
      </div>
      {status.state === "ready" && status.loopbackOnly ? (
        <p className="mt-2 text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "webRemoteControl.qr.loopbackOnly" })}
        </p>
      ) : null}
    </section>
  );
}
