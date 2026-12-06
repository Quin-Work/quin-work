import { create } from "zustand";
import { logger } from "@/logger.js";

export interface ConfirmDialogRequest {
  title: string;
  testId?: string;
  description?: string;
  /** 特定业务弹框的稳定视觉规范；默认确认框不受影响。 */
  presentation?:
    | "automation-confirmation"
    | "source-server-boundary"
    | "yolo-confirmation"
    /** 窄窗口（更新状态窗口 512px）专用的紧凑版式，见 ConfirmDialogHost。 */
    | "update-confirmation";
  /** 远程设备相关确认的业务意图，仅用于区分同名确认框。 */
  intent?: string;
  /** 必须勾选确认才能继续（如源设备边界介绍）。 */
  requiredAcknowledgement?: boolean;
  /** 说明区域可滚动（长文案不撑高弹框）。 */
  scrollableDescription?: boolean;
  confirmLabel?: string;
  /** 预检未完成或明确不可执行时禁用确认（例如归档删除正在检查）。 */
  confirmDisabled?: boolean;
  /**
   * 弹窗挂载后才开始的只读检查：更新只作用于本次请求，关闭即取消。
   * 存在 prepare 时确认按钮默认禁用，直到它通过 update 放开。
   */
  prepare?: (context: {
    signal: AbortSignal;
    update: (
      patch: Partial<
        Pick<ConfirmDialogRequest, "title" | "description" | "confirmLabel" | "confirmDisabled">
      >,
    ) => void;
  }) => Promise<void>;
  cancelLabel?: string;
  confirmVariant?: "default" | "destructive";
  /** 取消按钮视觉；compact 任务确认用灰色实心，默认沿用 secondary/outline。 */
  cancelVariant?: "secondary" | "outline";
  showCloseButton?: boolean;
  showKeyboardHints?: boolean;
  compact?: boolean;
  checkbox?: { label: string; onCheckedChange: (checked: boolean) => void };
}

export type ConfirmDialogChoice = "confirm" | "cancel" | "dismiss";

interface PendingConfirmDialogRequest extends ConfirmDialogRequest {
  /** 本请求专属的取消信号；prepare 与结算共用，避免迟到的检查结果回写到新弹窗。 */
  preparation: AbortController;
  resolve: (choice: ConfirmDialogChoice) => void;
}

interface ConfirmDialogState {
  pendingRequest?: PendingConfirmDialogRequest;
  requestConfirmation: (payload: ConfirmDialogRequest, signal?: AbortSignal) => Promise<boolean>;
  requestChoice: (
    payload: ConfirmDialogRequest,
    signal?: AbortSignal,
  ) => Promise<ConfirmDialogChoice>;
  /** 内容层挂载时调用：按 resolve 身份启动本次请求的 prepare，只启动一次。 */
  startPreparation: (identity: PendingConfirmDialogRequest["resolve"]) => void;
  settleConfirmation: (confirmed: boolean) => void;
  settleChoice: (choice: ConfirmDialogChoice) => void;
}

export const useConfirmDialogStore = create<ConfirmDialogState>((set, get) => ({
  pendingRequest: undefined,
  requestConfirmation: async (payload, signal) =>
    (await get().requestChoice(payload, signal)) === "confirm",
  requestChoice: (payload, signal) => {
    if (signal?.aborted) return Promise.resolve("dismiss");
    if (get().pendingRequest) {
      logger.warn("[ConfirmDialogStore] confirmation already in progress");
      return Promise.resolve("dismiss");
    }

    return new Promise<ConfirmDialogChoice>((resolve) => {
      const preparation = new AbortController();
      const pendingRequest: PendingConfirmDialogRequest = {
        ...payload,
        // 有 prepare 就必须先检查完再允许确认，避免用户对着按钮抢跑。
        confirmDisabled: payload.prepare ? true : payload.confirmDisabled,
        preparation,
        resolve: (choice) => {
          preparation.abort();
          signal?.removeEventListener("abort", abort);
          resolve(choice);
        },
      };
      // 目标失效只能关闭自己的请求，不能结算后来打开的其他确认框。
      const abort = () => {
        if (get().pendingRequest?.resolve === pendingRequest.resolve) get().settleChoice("dismiss");
      };
      signal?.addEventListener("abort", abort, { once: true });
      set({ pendingRequest });
    });
  },
  startPreparation: (identity) => {
    const request = get().pendingRequest;
    if (!request?.prepare || request.resolve !== identity) return;
    // StrictMode 或进度刷新不能启动第二份检查；迟到结果只可更新原请求。
    set({ pendingRequest: { ...request, prepare: undefined } });
    const isCurrent = () =>
      !request.preparation.signal.aborted && get().pendingRequest?.resolve === request.resolve;
    void request
      .prepare({
        signal: request.preparation.signal,
        update: (patch) => {
          if (isCurrent()) set({ pendingRequest: { ...get().pendingRequest!, ...patch } });
        },
      })
      .catch((error) => {
        if (!isCurrent()) return;
        logger.warn("[ConfirmDialogStore] confirmation preparation failed", { error });
        get().settleChoice("dismiss");
      });
  },
  settleConfirmation: (confirmed) => get().settleChoice(confirmed ? "confirm" : "cancel"),
  settleChoice: (choice) => {
    const pendingRequest = get().pendingRequest;
    // 检查未完成时拒绝"确认"，但取消/关闭始终可用——用户必须能中止等待。
    if (!pendingRequest || (choice === "confirm" && pendingRequest.confirmDisabled)) {
      return;
    }

    set({ pendingRequest: undefined });
    pendingRequest.resolve(choice);
  },
}));
