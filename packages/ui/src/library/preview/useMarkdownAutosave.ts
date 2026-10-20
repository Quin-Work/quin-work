import { useCallback, useEffect, useRef, useState } from "react";

/** 把任意保存异常归一为可展示的错误文本。 */
function readSaveErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return "save failed";
}

/**
 * Markdown 自动保存 hook。
 *
 * - `value` 变化后等待 `delayMs` 再落盘（防抖）；
 * - 首次挂载时把初始值视为已保存，避免打开文档就触发一次无意义写入；
 * - 组件卸载（离开预览态）时若仍有未落盘内容，立即保存，避免防抖窗口内丢改动；
 * - 保存失败不推进已保存值，并通过 `saveError` 暴露给调用方；下一次成功保存后清零。
 */
export function useMarkdownAutosave({
  value,
  delayMs,
  onSave,
}: {
  value: string;
  delayMs: number;
  onSave: (value: string) => Promise<void>;
}) {
  const [lastSavedValue, setLastSavedValue] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  // 初始值视为已保存：打开文档时不应因为防抖定时器而回写一次原文。
  const lastSavedRef = useRef<string | null>(value);
  const valueRef = useRef(value);
  const onSaveRef = useRef(onSave);
  // 所有保存串行执行：后发内容一定排在前一次写盘之后，不会被先发的慢请求覆盖。
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  valueRef.current = value;
  onSaveRef.current = onSave;

  const saveNow = useCallback((next: string): Promise<void> => {
    const queued = saveQueueRef.current.then(async () => {
      if (lastSavedRef.current === next) return;
      try {
        await onSaveRef.current(next);
      } catch (error) {
        // 保持 dirty 状态，让后续定时器/手动保存可以重试。
        setSaveError(readSaveErrorMessage(error));
        return;
      }
      lastSavedRef.current = next;
      setLastSavedValue(next);
      setSaveError(null);
    });
    // 队列本身必须始终 resolve，否则一次失败会卡死后续保存；错误已反映到 saveError。
    saveQueueRef.current = queued.catch(() => undefined);
    return queued;
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (lastSavedRef.current !== value) void saveNow(value);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, saveNow, value]);

  // 离开预览态时把未落盘内容立即保存，避免防抖窗口内丢改动。
  // flush 同样进入队列，保证它一定写在上一次保存之后（最终落盘为最新内容）。
  useEffect(() => {
    return () => {
      const current = valueRef.current;
      if (lastSavedRef.current === current) return;
      void saveNow(current);
    };
  }, [saveNow]);

  return { lastSavedValue, saveError, saveNow };
}
