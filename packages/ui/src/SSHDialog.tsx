import { RemoteConnectionSelection } from "@/remote-connection/RemoteConnectionSelection.js";
import { usePublishRemoteConnectionProgress } from "@/remote-connection-flow/ui/RemoteConnectionProgress.js";
import { useEffect, useRef, type ReactNode } from "react";
import type { VariantProps } from "class-variance-authority";
import {
  TID_SSH_CONNECT_TRIGGER,
  TID_SSH_DIALOG,
  TID_SSH_ERROR,
  TID_SSH_SUCCESS,
} from "@quin/shared/test-ids";
import { AlertTriangleIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button.js";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  useRemoteConnectionFlow,
  type RemoteConnectionFlowOptions,
} from "@/remote-connection-flow/index.js";
import {
  RemoteConnectionConnectingStep,
  RemoteConnectionDirectoryStep,
  RemoteConnectionSettingsStep,
} from "@/RemoteConnectionDialogContent.js";
import { RemoteConnectionWizardHeader } from "@/RemoteConnectionWizardChrome.js";

interface RemoteConnectionDialogProps extends RemoteConnectionFlowOptions {
  trigger?: ReactNode;
  triggerVariant?: VariantProps<typeof buttonVariants>["variant"];
  triggerSize?: VariantProps<typeof buttonVariants>["size"];
  triggerClassName?: string;
  hideTriggerWhenClosed?: boolean;
  allowBackground?: boolean;
}

export function RemoteConnectionDialog(props: RemoteConnectionDialogProps) {
  const {
    trigger,
    triggerVariant = "outline",
    triggerSize = "sm",
    triggerClassName,
    hideTriggerWhenClosed = false,
    allowBackground = true,
  } = props;
  const { intl } = useQuinIntl();
  const flow = useRemoteConnectionFlow(props);
  const { open, currentStep, error, handleOpenChange } = flow;
  usePublishRemoteConnectionProgress(flow.minimizedProgress);
  const screenRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    // 优先保留凭据等待点主动聚焦的字段；否则焦点随新屏移动。
    if (screenRef.current?.contains(document.activeElement)) return;
    screenRef.current
      ?.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled), [tabindex="0"]')
      ?.focus();
  }, [open, currentStep]);

  // 窗口失焦（切到别的应用/窗口）时关闭弹窗，对齐上游交互：不把半填的表单挂在后台。
  // Desktop 走 main 转发的失焦事件（renderer 自己的 window blur 在后台窗口可能被推迟到
  // 重新可见才处理，表现为「切回来才关」）；其它宿主没有该能力时回退到 window blur。
  // 走 handleOpenChange 而不是直接关，保证「连接中/已连接」仍需用户确认。
  // handleOpenChange 每次渲染都是新函数，用 ref 取最新值，避免 effect 反复重绑监听。
  const platform = usePlatform();
  const handleOpenChangeRef = useRef(handleOpenChange);
  useEffect(() => {
    handleOpenChangeRef.current = handleOpenChange;
  }, [handleOpenChange]);
  useEffect(() => {
    if (!open) return;
    const closeOnBlur = () => handleOpenChangeRef.current(false);
    const disposeBlur = platform.onWindowBlur?.(closeOnBlur);
    if (disposeBlur) return disposeBlur;
    window.addEventListener("blur", closeOnBlur);
    return () => window.removeEventListener("blur", closeOnBlur);
  }, [open, platform]);

  return (
    <>
      {!hideTriggerWhenClosed ? (
        <Button
          type="button"
          variant={triggerVariant}
          size={triggerSize}
          onClick={() => flow.handleOpenChange(true)}
          data-testid={TID_SSH_CONNECT_TRIGGER}
          className={triggerClassName}
        >
          {trigger ?? intl.formatMessage({ id: "remote.trigger" })}
        </Button>
      ) : null}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        {/* 上边缘固定在视口 10% 处，切换类型或认证方式时只向下伸缩，不再上下跳（RDUX-27）。 */}
        <DialogContent
          showCloseButton={false}
          className="top-[10vh] flex max-h-[calc(90dvh-1rem)] w-[calc(100vw-2rem)] max-w-2xl translate-y-0 flex-col overflow-hidden rounded-2xl p-0"
        >
          <div data-testid={TID_SSH_DIALOG} className="flex min-h-0 flex-col overflow-hidden">
            <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-hidden p-4 sm:gap-4 sm:p-6">
              <DialogHeader className="space-y-2">
                <RemoteConnectionWizardHeader
                  {...flow.header}
                  onMinimize={allowBackground ? flow.header.onMinimize : undefined}
                />
              </DialogHeader>

              {error && currentStep !== "connecting" ? (
                <div
                  data-testid={TID_SSH_ERROR}
                  // 远程连接的错误提示以前直接拼接颜色 token，和全局状态反馈样式不一致。
                  // 这里统一改成 destructive 语义色对，避免 SSH/Docker 两种模式出现不同的错误视觉。
                  className="flex items-start gap-3 rounded-md bg-destructive-surface px-3 py-3 text-ui-sm text-destructive-surface-foreground"
                >
                  <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                  {error}
                </div>
              ) : null}

              <div ref={screenRef} className="flex w-full min-h-0 flex-col">
                {currentStep === "device" ? (
                  <RemoteConnectionSelection {...flow.selectionStep} />
                ) : null}

                {currentStep === "settings" ? (
                  <RemoteConnectionSettingsStep {...flow.settingsStep} />
                ) : null}

                {currentStep === "connecting" ? (
                  <RemoteConnectionConnectingStep
                    {...flow.connectingStep}
                    onMinimize={allowBackground ? flow.connectingStep.onMinimize : undefined}
                  />
                ) : null}

                {currentStep === "directory" ? (
                  <div data-testid={TID_SSH_SUCCESS} className="flex min-h-0 flex-col">
                    <RemoteConnectionDirectoryStep {...flow.directoryStep} />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export const SSHDialog = RemoteConnectionDialog;
