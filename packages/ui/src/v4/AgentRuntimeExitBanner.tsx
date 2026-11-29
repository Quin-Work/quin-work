import { memo, useCallback, useEffect, useState } from "react";
import type { QuinAgentRuntimeExitedEvent } from "@quin/services";
import { resolveWorkspaceKey } from "@quin/shared";
import { useServices } from "@/hooks/useServices.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * 当前 workspace 的后台 runtime 最近一次意外退出。
 *
 * 只是展示：进程崩溃时 CLI 来不及写下终态，回合与子代理的收口由重连后的 CLI 投影给出，
 * 这里不改写会话状态，只告诉用户发生了什么。远端附件不发布该事件，因此静默不显示。
 */
export function useAgentRuntimeExitNotice(target: {
  workspacePath: string;
  workspaceIdentity?: string;
}): { exit: QuinAgentRuntimeExitedEvent | null; dismiss: () => void } {
  const { quinAgentService } = useServices();
  const [exit, setExit] = useState<QuinAgentRuntimeExitedEvent | null>(null);
  // 与 services 发布事件时同一口径：identity 优先，否则路径。
  const workspaceKey = resolveWorkspaceKey(target);
  useEffect(() => {
    setExit(null);
    // 远端附件与部分测试宿主没有该服务/方法：缺失即静默不显示，不影响会话本身。
    const subscription = quinAgentService?.onAgentRuntimeExited?.((event) => {
      if (event.workspaceKey === workspaceKey) setExit(event);
    });
    return () => subscription?.dispose();
  }, [workspaceKey, quinAgentService]);
  const dismiss = useCallback(() => setExit(null), []);
  return { exit, dismiss };
}

export interface AgentRuntimeExitBannerProps {
  exit: QuinAgentRuntimeExitedEvent;
  onDismiss: () => void;
}

/**
 * 非阻断提示，只说明原因。重连失败时窗格会换成订阅错误面板，横幅随它一起显示；
 * 「重新连接」用错误面板上的按钮，这里不再放第二个。
 */
export const AgentRuntimeExitBanner = memo(function AgentRuntimeExitBanner({
  exit,
  onDismiss,
}: AgentRuntimeExitBannerProps) {
  const { intl } = useQuinIntl();
  return (
    <div
      role="status"
      data-testid="agent-runtime-exit-banner"
      data-exit-cause={exit.cause ?? "unknown"}
      className="mb-3 flex w-full shrink-0 flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-ui-base text-foreground backdrop-blur-md"
    >
      <p className="min-w-0 flex-1">
        {intl.formatMessage({
          id:
            exit.cause === "native_out_of_memory"
              ? "chat.runtimeExit.outOfMemory"
              : "chat.runtimeExit.generic",
        })}
      </p>
      <button
        type="button"
        className="shrink-0 rounded-md px-2 py-1 text-foreground-subtle hover:bg-hover"
        onClick={onDismiss}
      >
        {intl.formatMessage({ id: "chat.runtimeExit.dismiss" })}
      </button>
    </div>
  );
});
