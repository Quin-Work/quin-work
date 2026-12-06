import { Worker } from "node:worker_threads";
import type { FileWatchHandle, FileWatchStarter } from "@quin/services/node";
import {
  isFileWatchWorkerMessage,
  type FileWatchWorkerCommand,
  type FileWatchWorkerMessage,
} from "./fileWatchWorkerProtocol.js";

/**
 * 跨线程的 FileWatchStarter：把 `fs.watch` 的建立放到一个常驻 worker_threads 里执行。
 *
 * 为什么需要：`fs.watch` 的同步 `open()` 一旦被系统拖住（网络盘、慢挂载、超大目录、系统卡顿），
 * 卡住的是调用线程的事件循环。Host 进程上所有 RPC 都跑在同一个事件循环里，所以一次慢调用会让
 * 发消息、设置页、任务列表一起停住（实测 73 s，docs/issues/host-file-watcher-legacy/01-sync-fs-watch-blocks-host-rpc.md）。
 * 换成 worker 后同样的慢调用只延迟这一个监听：watch() 迟迟不返回，但 Host 的 RPC 照常处理。
 *
 * worker 是惰性创建的常驻线程：只有一个空的 message 监听，不参与索引、存储等在途请求的串行化，
 * 把 worker 因堆/GC 停顿时的影响限定在「文件变更通知比平时晚一点」。
 * `unref()` 保证它不会拖住 Host 退出；失败或退出后下一次 watch 会重新拉起。
 */
export function createFileWatchWorkerStarter(options: {
  logger: { warn: (...args: unknown[]) => void };
  workerUrl?: URL;
}): FileWatchStarter {
  const workerUrl = options.workerUrl ?? new URL("./fileWatchWorker.js", import.meta.url);
  let worker: Worker | null = null;
  let nextId = 0;
  const pending = new Map<
    string,
    { resolve: () => void; reject: (error: Error) => void }
  >();
  const subscriptions = new Map<
    string,
    {
      onEvent: (eventType: string, fileName: string | Buffer | null) => void;
      onError: (error: Error) => void;
    }
  >();

  /** worker 整体不可用时，把所有在途建立和在册监听都按失败收口，下一次 watch 重新拉起。 */
  function failAll(message: string, failedWorker: Worker): void {
    if (worker !== failedWorker) return;
    worker = null;
    for (const [id, entry] of pending) {
      pending.delete(id);
      entry.reject(new Error(message));
    }
    for (const [id, entry] of subscriptions) {
      subscriptions.delete(id);
      entry.onError(new Error(message));
    }
  }

  function handleMessage(message: unknown): void {
    if (!isFileWatchWorkerMessage(message)) return;
    const parsed: FileWatchWorkerMessage = message;
    if (parsed.type === "change") {
      subscriptions.get(parsed.id)?.onEvent(parsed.eventType, parsed.fileName);
      return;
    }
    if (parsed.type === "watch-error") {
      const entry = pending.get(parsed.id);
      pending.delete(parsed.id);
      subscriptions.delete(parsed.id);
      entry?.reject(new Error(parsed.message));
      return;
    }
    if (parsed.type === "watcher-error") {
      const entry = subscriptions.get(parsed.id);
      subscriptions.delete(parsed.id);
      entry?.onError(new Error(parsed.message));
      return;
    }
    const entry = pending.get(parsed.id);
    pending.delete(parsed.id);
    entry?.resolve();
  }

  function ensureWorker(): Worker {
    if (worker) return worker;
    const created = new Worker(workerUrl);
    // 文件监听不能成为 Host 退出的阻塞项：Host 结束即结束。
    created.unref();
    created.on("message", handleMessage);
    created.on("error", (error: unknown) => {
      options.logger.warn("[file-watcher] 监听线程异常，回收全部监听", {
        error: error instanceof Error ? error.message : String(error),
      });
      failAll("文件监听线程异常", created);
    });
    created.on("exit", (code) => {
      failAll(`文件监听线程已退出（code=${code}）`, created);
    });
    worker = created;
    return created;
  }

  const post = (current: Worker, command: FileWatchWorkerCommand) => {
    try {
      current.postMessage(command);
      return true;
    } catch (error) {
      options.logger.warn("[file-watcher] 向监听线程发送指令失败", {
        error: error instanceof Error ? error.message : String(error),
      });
      return false;
    }
  };

  return async ({ path, recursive, onEvent, onError }) => {
    const current = ensureWorker();
    const id = String(nextId++);
    subscriptions.set(id, { onEvent, onError });
    await new Promise<void>((resolve, reject) => {
      pending.set(id, { resolve, reject });
      if (!post(current, { type: "watch", id, path, recursive })) {
        pending.delete(id);
        subscriptions.delete(id);
        reject(new Error("文件监听线程不可用"));
      }
    });
    const handle: FileWatchHandle = {
      close: () => {
        subscriptions.delete(id);
        // worker 已退出时无事可做：句柄已随线程一起释放。
        if (worker) post(worker, { type: "unwatch", id });
      },
    };
    return handle;
  };
}
