/**
 * 文件监听 Worker 的父子线程协议。
 *
 * Bug 原因见 docs/issues/host-file-watcher-legacy/01-sync-fs-watch-blocks-host-rpc.md：
 * fs.watch 在建立时同步调用 open()（macOS 上先 open 目录再注册 FSEvents），一次慢调用
 * 会让整个 Host 主线程停住，所有 RPC 一起没有回应。这里只把「建立 / 关闭监听」搬到
 * worker_threads，事件与错误仍按原样回传，防抖、身份校验和降级逻辑留在 Host 侧不变。
 */

/** Host → Worker：建立一个监听。 */
export interface FileWatchWorkerWatchCommand {
  type: "watch";
  /** Host 侧生成的监视 id，事件与错误都用它回传。 */
  id: string;
  /** 已 realpath 的目录路径；身份校验在 Host 侧完成，这里只负责绑定。 */
  path: string;
  recursive: boolean;
}

/** Host → Worker：关闭一个监听。 */
export interface FileWatchWorkerUnwatchCommand {
  type: "unwatch";
  id: string;
}

export type FileWatchWorkerCommand = FileWatchWorkerWatchCommand | FileWatchWorkerUnwatchCommand;

/** Worker → Host：监听已建立。 */
export interface FileWatchWorkerWatchingMessage {
  type: "watching";
  id: string;
}

/** Worker → Host：建立失败（目录不存在、权限不足、平台 watcher 报错等）。 */
export interface FileWatchWorkerWatchErrorMessage {
  type: "watch-error";
  id: string;
  message: string;
}

/** Worker → Host：文件变更事件。文件名统一转成字符串，Buffer 不跨线程传。 */
export interface FileWatchWorkerChangeMessage {
  type: "change";
  id: string;
  eventType: string;
  fileName: string | null;
}

/** Worker → Host：已建立的监听后续报错（目录被删、watch 句柄失效）。 */
export interface FileWatchWorkerWatcherErrorMessage {
  type: "watcher-error";
  id: string;
  message: string;
}

export type FileWatchWorkerMessage =
  | FileWatchWorkerWatchingMessage
  | FileWatchWorkerWatchErrorMessage
  | FileWatchWorkerChangeMessage
  | FileWatchWorkerWatcherErrorMessage;

export function isFileWatchWorkerCommand(message: unknown): message is FileWatchWorkerCommand {
  if (!message || typeof message !== "object") return false;
  const value = message as Record<string, unknown>;
  if (value.type === "watch") {
    return typeof value.id === "string" && typeof value.path === "string";
  }
  if (value.type === "unwatch") return typeof value.id === "string";
  return false;
}

export function isFileWatchWorkerMessage(message: unknown): message is FileWatchWorkerMessage {
  if (!message || typeof message !== "object") return false;
  const value = message as Record<string, unknown>;
  if (typeof value.id !== "string") return false;
  switch (value.type) {
    case "watching":
      return true;
    case "watch-error":
    case "watcher-error":
      return typeof value.message === "string";
    case "change":
      return (
        typeof value.eventType === "string" &&
        (value.fileName === null || typeof value.fileName === "string")
      );
    default:
      return false;
  }
}
