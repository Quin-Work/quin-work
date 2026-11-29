import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { DeviceSyncResult } from "@quin/shared";
import type { DataSyncDialogRequest } from "@/data-sync/contract.js";
import {
  DataSyncDialogContainer,
  isDataSyncDeviceOnline,
  recordDataSyncResult,
  toDataSyncDeviceSummary,
} from "@/data-sync/ui/DataSyncDialogContainer.js";
import { useRemoteDevicePresentationInput } from "@/hooks/useSourceServerStatuses.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";

const OpenContext = createContext<OpenDataSyncDialog | null>(null);
const ResultVersionContext = createContext(0);

/**
 * 打开窗口级同步弹窗。`onPushFinished` 只活在本进程的 React 状态里（不进请求契约），
 * 供入口在推送结束后补做自己的刷新。
 */
export type OpenDataSyncDialog = (
  request: DataSyncDialogRequest,
  options?: { onPushFinished?(result: DeviceSyncResult): void | Promise<void> },
) => void;

/** 窗口级挂载：页面切换不能卸载推送 owner；最小化只改变显示状态。 */
export function DataSyncDialogProvider({ children }: { children: ReactNode }) {
  const [resultVersion, setResultVersion] = useState(0);
  const [current, setCurrent] = useState<{
    request: DataSyncDialogRequest;
    minimized: boolean;
    onPushFinished?: (result: DeviceSyncResult) => void | Promise<void>;
  } | null>(null);
  const open = useCallback<OpenDataSyncDialog>((request, options) => {
    // 已有实例时只恢复；替换请求会丢失在途推送及其设备身份。
    setCurrent((previous) =>
      previous
        ? { ...previous, minimized: false }
        : { request, minimized: false, ...(options?.onPushFinished ? { onPushFinished: options.onPushFinished } : {}) },
    );
  }, []);
  return (
    <OpenContext value={open}>
      <ResultVersionContext value={resultVersion}>
        {children}
        {current ? (
          <DataSyncSession
            request={current.request}
            minimized={current.minimized}
            onMinimizedChange={(minimized) =>
              setCurrent((previous) => (previous ? { ...previous, minimized } : null))
            }
            onClose={() => setCurrent(null)}
            onResultRecorded={() => setResultVersion((version) => version + 1)}
            {...(current.onPushFinished ? { onPushFinished: current.onPushFinished } : {})}
          />
        ) : null}
      </ResultVersionContext>
    </OpenContext>
  );
}

export function useOpenDataSyncDialog() {
  return useContext(OpenContext);
}

/**
 * 推送结束后页面刷新的唯一信号：设备结果落盘后递增。数据同步页与设置页入口按它重新读取，
 * 设备结果仍从 deviceSyncStateService 读取。
 */
export function useDataSyncResultVersion() {
  return useContext(ResultVersionContext);
}

function DataSyncSession({
  request,
  onResultRecorded,
  onPushFinished,
  ...presentation
}: {
  request: DataSyncDialogRequest;
  onResultRecorded(): void;
  onPushFinished?(result: DeviceSyncResult): void | Promise<void>;
  minimized: boolean;
  onMinimizedChange(minimized: boolean): void;
  onClose(): void;
}) {
  const base = useBaseWorkspaceServices();
  const platform = useOptionalPlatform();
  const input = useRemoteDevicePresentationInput(request.sourceServerId);
  // Quin 差异：Quin 的 Container 自己申请 source-settings attachment（内部 useEffect），
  // 上游由调用方传 requestSourceSettingsAttachment；这里保持 Container 的内部流程。
  void platform;
  return (
    <DataSyncDialogContainer
      {...presentation}
      device={toDataSyncDeviceSummary(request.sourceServerId, input ?? {})}
      online={input ? isDataSyncDeviceOnline(input) : false}
      sourceServices={base}
      initialCategory={request.category}
      workspace={request.workspace}
      workspaceHistory={request.workspaceHistory}
      onPushFinished={async (result) => {
        await recordDataSyncResult(base.deviceSyncStateService, request.sourceServerId, result);
        onResultRecorded();
        await onPushFinished?.(result);
      }}
    />
  );
}
