/**
 * 身份目录的**外部变更监听**（PRD-Quin-Work.md FR-19.7），从 `store.ts` 拆出来。
 *
 * 为什么单独成文件：这段逻辑（去抖、realpath、自写回环抑制、目录消失时收手）与"读写身份文件"是
 * 两件独立的事——前者只服务"外部改了文件要立刻生效"，后者是数据面。拆开后两者各自能被读懂，
 * 也让 `store.ts` 回到治理的行数上限内（FR-12.5 生效后的第一个真实收益）。
 *
 * 四条行为约束（原实现如此，拆出来**一字未改**）：
 * 1. **自写不回环**：只有内容摘要真的变了才通知监听方，否则"保存 → 通知 → 再保存"会转圈；
 * 2. **目录消失就收手**：Windows 上删目录会持续产生事件，不关掉就会空转到连测试进程都不退出；
 *    目录之后再出现**不自动重挂**——重新订阅是调用方的事（停掉比空转更可预期）；
 * 3. **监听失败静默降级**：目录建不出来（权限/路径被占）时只是"外部改文件不再立刻生效"，
 *    不该让设置页因此打不开——读取路径每次都是真的；
 * 4. **同一份摘要**：判断"变没变"用的摘要由调用方持有（store 在读写时也在更新它），
 *    两处各算一份会让"自己刚写完"被误判成外部改动。
 */

import { createHash } from "node:crypto";
import { watch as watchDirectory, type FSWatcher } from "node:fs";
import { lstat, readFile, realpath, stat } from "node:fs/promises";
import { join } from "node:path";
import { IDENTITY_FILE_NAMES, type IdentityFileName } from "./types.js";

export interface IdentityWatchHandle {
  dispose(): void;
}

/** 身份文件内容的摘要算法：watch 与 store 必须用同一份（见文件头第 4 条）。 */
export function digestIdentityContent(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

export interface CreateIdentityWatcherOptions {
  readonly directory: string;
  readonly debounceMs: number;
  /** 首次挂监听前确保目录存在（由 store 提供，避免两边各写一份建目录逻辑）。 */
  readonly ensureDirectory: () => Promise<boolean>;
  /** 调用方持有的"我们已知的内容摘要"（读写时同步更新）。 */
  readonly digests: Map<IdentityFileName, string>;
  /** 内容真的变了才调用。 */
  readonly listener: () => void;
}

export function createIdentityWatcher(options: CreateIdentityWatcherOptions): IdentityWatchHandle {
  const { directory, debounceMs, digests } = options;
  let watcher: FSWatcher | undefined;
  let timer: NodeJS.Timeout | undefined;
  let disposed = false;

  const fire = async (): Promise<void> => {
    if (disposed) return;
    // 目录整个消失（用户清理数据目录）时立刻收手：Windows 上删目录会持续产生事件，
    // 不关掉监听就会"事件 → 去抖 → 再读 → 再报"地空转，连测试进程都不会退出。
    const rootStats = await stat(directory).catch(() => null);
    if (!rootStats?.isDirectory()) {
      disposed = true;
      watcher?.close();
      watcher = undefined;
      return;
    }
    let changed = false;
    for (const fileName of IDENTITY_FILE_NAMES) {
      const path = join(directory, fileName);
      const stats = await lstat(path).catch(() => null);
      if (!stats?.isFile()) {
        if (digests.has(fileName)) {
          digests.delete(fileName);
          changed = true;
        }
        continue;
      }
      const content = await readFile(path, "utf8").catch(() => null);
      if (content === null) continue;
      const next = digestIdentityContent(content);
      if (digests.get(fileName) !== next) {
        digests.set(fileName, next);
        changed = true;
      }
    }
    // 内容没变（比如我们自己刚写完触发的事件）就不打扰监听方，避免"保存 → 通知 → 再保存"的圈。
    if (changed) options.listener();
  };

  const schedule = (): void => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      void fire();
    }, debounceMs);
    timer.unref();
  };

  void (async () => {
    try {
      await options.ensureDirectory();
      if (disposed) return;
      // 用 realpath 之后再监听：Windows 上 %TEMP% 之类路径的大小写/8.3 短名
      // 与文件系统里的规范名不一致时，libuv 会在收到事件时直接断言崩溃（fs-event.c）。
      const watchRoot = await realpath(directory).catch(() => directory);
      watcher = watchDirectory(watchRoot, { persistent: false }, schedule);
      watcher.on("error", () => undefined);
    } catch {
      // 见文件头第 3 条：静默降级。
    }
  })();

  return {
    dispose() {
      disposed = true;
      if (timer) clearTimeout(timer);
      watcher?.close();
      watcher = undefined;
    },
  };
}
