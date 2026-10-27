import type { BrowserStorageLike } from "@/lib/browserEnvironment.js";
import { getSafeLocalStorage } from "@/lib/browserEnvironment.js";
import type { ConfirmDialogRequest } from "@/store/confirmDialogStore.js";

/** 归档二次确认的「不再提示」偏好键；统一 quin- 前缀，避免与宿主页面其它 localStorage 键冲突。 */
export const TASK_ARCHIVE_CONFIRM_SKIP_STORAGE_KEY =
  "quin-task-archive-confirm-skip";

export interface TaskConfirmationIntl {
  formatMessage: (
    desc: { id: string },
    values?: Record<string, string>,
  ) => string;
}

export type RequestTaskConfirmation = (
  payload: ConfirmDialogRequest,
) => Promise<boolean>;

/** 读取「不再提示归档确认」偏好；storage 缺失、读取抛错或值损坏时一律回退为“仍需确认”。 */
export function readSkipTaskArchiveConfirmation(
  storage: BrowserStorageLike | null = getSafeLocalStorage(),
): boolean {
  try {
    const rawValue = storage?.getItem(TASK_ARCHIVE_CONFIRM_SKIP_STORAGE_KEY) ?? null;
    // 只认显式写入的 true；历史脏值（"false"、"null"、JSON 片段）都按未勾选处理，
    // 否则用户会静默失去归档前的二次确认。
    return rawValue === "true";
  } catch {
    return false;
  }
}

/** 持久化「不再提示归档确认」偏好；受限浏览器/SSR 下写入失败不能阻断归档主流程。 */
export function persistSkipTaskArchiveConfirmation(
  skip: boolean,
  storage: BrowserStorageLike | null = getSafeLocalStorage(),
): void {
  try {
    // 不删键而是显式写 false：读取只认 "true"，这样即使用户环境缺 removeItem
    // 或留下 "false" 这种旧值，也不会被误判成“已勾选不再提示”。
    storage?.setItem(TASK_ARCHIVE_CONFIRM_SKIP_STORAGE_KEY, String(skip));
  } catch {
    // 存储不可写时偏好只在本次会话内生效，用户仍可正常归档。
  }
}

export function buildTaskArchiveConfirmationTitle(
  intl: TaskConfirmationIntl,
  taskTitle?: string | null,
): string {
  const normalizedTitle =
    taskTitle?.trim() || intl.formatMessage({ id: "taskList.untitled" });
  return intl.formatMessage(
    { id: "confirmDialog.taskArchiveTitle" },
    { taskTitle: normalizedTitle },
  );
}

/**
 * 归档前确认：带「不再提示」复选框。勾选后只有用户真正点了归档才落盘偏好，
 * 勾选后取消不会改变后续确认行为。
 */
export async function requestTaskArchiveConfirmation({
  requestConfirmation,
  intl,
  taskTitle,
}: {
  requestConfirmation: RequestTaskConfirmation;
  intl: TaskConfirmationIntl;
  taskTitle?: string | null;
}): Promise<boolean> {
  if (readSkipTaskArchiveConfirmation()) {
    return true;
  }

  let skipNextTime = false;
  const confirmed = await requestConfirmation({
    title: buildTaskArchiveConfirmationTitle(intl, taskTitle),
    description: intl.formatMessage({ id: "confirmDialog.taskArchiveDescription" }),
    confirmLabel: intl.formatMessage({ id: "taskList.archive" }),
    cancelLabel: intl.formatMessage({ id: "common.cancel" }),
    confirmVariant: "destructive",
    cancelVariant: "secondary",
    compact: true,
    showKeyboardHints: false,
    checkbox: {
      label: intl.formatMessage({ id: "confirmDialog.taskArchiveSkipNextTime" }),
      onCheckedChange: (checked) => {
        skipNextTime = checked;
      },
    },
  });

  if (confirmed && skipNextTime) {
    persistSkipTaskArchiveConfirmation(true);
  }
  return confirmed;
}

/** 永久删除前确认：不可恢复动作，确认按钮固定 destructive。 */
export async function requestTaskDeletionConfirmation({
  requestConfirmation,
  intl,
}: {
  requestConfirmation: RequestTaskConfirmation;
  intl: TaskConfirmationIntl;
}): Promise<boolean> {
  return requestConfirmation({
    title: intl.formatMessage({ id: "confirmDialog.taskDeleteTitle" }),
    description: intl.formatMessage({ id: "confirmDialog.taskDeleteDescription" }),
    confirmLabel: intl.formatMessage({ id: "common.delete" }),
    cancelLabel: intl.formatMessage({ id: "common.cancel" }),
    confirmVariant: "destructive",
    cancelVariant: "secondary",
    compact: true,
    showKeyboardHints: false,
  });
}
