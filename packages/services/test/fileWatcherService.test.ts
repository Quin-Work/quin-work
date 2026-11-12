import { mkdtempSync, rmSync } from "node:fs";
import { watch } from "node:fs";
import { stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createFileWatcherService,
  resolveFileWatchChangedPath,
} from "../src/fileWatcher/fileWatcherService.js";
import { collectServiceMemoryDiagnostics } from "../src/memoryDiagnostics.js";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "quin-file-watcher-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("fileWatcherService", () => {
  it("resolves a changed child path and keeps unknown watcher paths conservative", () => {
    const watchedPath = resolve("workspace", "slides");
    // 修复原因：旧断言写死 POSIX 路径；产品使用宿主 path.resolve，Windows 会返回盘符与反斜杠。
    expect(resolveFileWatchChangedPath(watchedPath, "deck.pptx")).toBe(
      resolve(watchedPath, "deck.pptx"),
    );
    expect(resolveFileWatchChangedPath(watchedPath, null)).toBeUndefined();
  });

  it("treats a stale watcher subscription as a no-op event", async () => {
    const service = createFileWatcherService();
    const dir = makeTempDir();
    const { id } = await service.watch({ path: dir });

    await service.unwatch({ id });

    let fired = false;
    const subscription = service.onDynamicChange(id)(() => {
      fired = true;
    });
    subscription.dispose();

    expect(fired).toBe(false);
  });

  it("disposes all active watchers and keeps stale ids no-op", async () => {
    const service = createFileWatcherService();
    const firstDir = makeTempDir();
    const secondDir = makeTempDir();
    const first = await service.watch({ path: firstDir });
    const second = await service.watch({ path: secondDir });

    service.disposeAll();
    await service.unwatch(first);
    await service.unwatch(second);

    let fired = false;
    const firstSubscription = service.onDynamicChange(first.id)(() => {
      fired = true;
    });
    const secondSubscription = service.onDynamicChange(second.id)(() => {
      fired = true;
    });
    firstSubscription.dispose();
    secondSubscription.dispose();

    expect(fired).toBe(false);
  });
});

describe("fileWatcher memory diagnostics", () => {
  it("注册 open watcher 计数，disposeAll 后注销", async () => {
    const service = createFileWatcherService();
    expect(collectServiceMemoryDiagnostics()["fileWatcher.open"]).toBe(0);
    await service.watch({ path: makeTempDir() });
    expect(collectServiceMemoryDiagnostics()["fileWatcher.open"]).toBe(1);
    service.disposeAll();
    expect(collectServiceMemoryDiagnostics()["fileWatcher.open"]).toBeUndefined();
  });
});

describe("fileWatcher debounce 与身份校验", () => {
  /** 可控的 fs.watch 替身：捕获底层回调，供用例手动触发事件。 */
  function createFakeWatch() {
    let listener: ((eventType: string, fileName: string | null) => void) | null = null;
    const close = vi.fn();
    const factory = ((
      _path: string,
      _options: unknown,
      cb: (eventType: string, fileName: string | null) => void,
    ) => {
      listener = cb;
      return { close, on: vi.fn() } as unknown as ReturnType<typeof watch>;
    }) as unknown as typeof watch;
    return {
      factory,
      close,
      fire(eventType: "rename" | "change", fileName: string | null = "file.txt") {
        listener?.(eventType, fileName);
      },
    };
  }

  function fakeStat(ino: number) {
    return (async () => ({
      dev: 1,
      ino,
      isDirectory: () => true,
    })) as unknown as typeof stat;
  }

  it("持续低于防抖间隔的写入仍会在 maxWait 内触发刷新", async () => {
    const fake = createFakeWatch();
    const service = createFileWatcherService({
      watchFactory: fake.factory,
      statPath: fakeStat(1),
      debounceMs: 20,
      maxWaitMs: 60,
    });
    const dir = makeTempDir();
    const { id } = await service.watch({ path: dir });

    let fired = 0;
    service.onDynamicChange(id)(() => {
      fired += 1;
    });

    // 每 10ms 一次，永远够不到 20ms 的 trailing debounce；只有 maxWait 能收口。
    const timer = setInterval(() => fake.fire("change"), 10);
    await new Promise((r) => setTimeout(r, 160));
    clearInterval(timer);
    service.disposeAll();

    // 至少被 maxWait 收口一次，也不会退化成"每条事件都刷新"。
    expect(fired).toBeGreaterThanOrEqual(1);
    expect(fired).toBeLessThan(5);
  });

  it("rename 后目录身份变化时发送最终事件并关闭 watcher", async () => {
    const fake = createFakeWatch();
    let currentIno = 1;
    const statPath = (async () => ({
      dev: 1,
      ino: currentIno,
      isDirectory: () => true,
    })) as unknown as typeof stat;
    const service = createFileWatcherService({
      watchFactory: fake.factory,
      statPath,
      debounceMs: 10,
      maxWaitMs: 100,
    });
    const dir = makeTempDir();
    const { id } = await service.watch({ path: dir });

    const events: Array<{ changedPath?: string }> = [];
    service.onDynamicChange(id)((event) => events.push(event));

    // 目录被替换成另一个 inode，fs.watch 仍绑在旧目标上。
    currentIno = 2;
    fake.fire("rename");

    await new Promise((r) => setTimeout(r, 60));

    // 必须发一次最终刷新（不带 changedPath），随后清理 watcher。
    expect(events).toHaveLength(1);
    expect(events[0]?.changedPath).toBeUndefined();
    expect(fake.close).toHaveBeenCalled();

    // 清理后再触发事件不应再生效。
    fake.fire("change");
    await new Promise((r) => setTimeout(r, 30));
    expect(events).toHaveLength(1);
    service.disposeAll();
  });
});
