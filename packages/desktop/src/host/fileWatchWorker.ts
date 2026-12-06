/**
 * 文件监听 Worker 入口（Host 进程内的 worker_threads）。
 *
 * 唯一职责：在独立线程里执行 `fs.watch` 的建立/关闭，并把事件与错误回传给 Host。
 * 之所以要独立线程：`fs.watch` 建立时会同步 `open()`，一次等待 70 秒级的慢调用会让
 * Host 主线程（以及它的全部 RPC）一起停住（docs/issues/host-file-watcher-legacy/01-sync-fs-watch-blocks-host-rpc.md）。
 * 防抖、目录身份校验、订阅生命周期全部仍由 fileWatcherService 在 Host 侧决定，这里不做业务判断。
 */
import { watch, type FSWatcher } from "node:fs";
import { isMainThread, parentPort } from "node:worker_threads";
import {
  isFileWatchWorkerCommand,
  type FileWatchWorkerMessage,
} from "./fileWatchWorkerProtocol.js";

const port = parentPort;
if (!isMainThread && port) {
  const watchers = new Map<string, FSWatcher>();
  const post = (message: FileWatchWorkerMessage) => port.postMessage(message);

  const unwatch = (id: string) => {
    const watcher = watchers.get(id);
    if (!watcher) return;
    watchers.delete(id);
    try {
      watcher.close();
    } catch {
      // 关闭失败不影响 Host：句柄会随 worker 退出一起释放。
    }
  };

  port.on("message", (message: unknown) => {
    if (!isFileWatchWorkerCommand(message)) return;
    if (message.type === "unwatch") {
      unwatch(message.id);
      return;
    }

    const { id, path, recursive } = message;
    // 重复 watch 同一 id 时先关掉旧的，避免句柄泄漏。
    unwatch(id);
    try {
      const watcher = watch(path, { recursive }, (eventType, fileName) => {
        post({
          type: "change",
          id,
          eventType,
          fileName: fileName === null ? null : fileName.toString(),
        });
      });
      watcher.on("error", (error: unknown) => {
        watchers.delete(id);
        post({
          type: "watcher-error",
          id,
          message: error instanceof Error ? error.message : String(error),
        });
      });
      watchers.set(id, watcher);
      post({ type: "watching", id });
    } catch (error) {
      post({
        type: "watch-error",
        id,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Host 侧 disposeAll 关掉全部监听后 worker 仍可能空闲；进程退出由 Host 决定，
  // 这里只保证监听句柄随 worker 结束一起释放。
  port.on("close", () => {
    for (const id of Array.from(watchers.keys())) unwatch(id);
  });
}
