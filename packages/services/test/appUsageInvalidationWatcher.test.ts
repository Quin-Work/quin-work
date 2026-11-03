import { join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APP_USAGE_INVALIDATION_DEBOUNCE_MS,
  createAppUsageInvalidationWatcher,
  isAppUsageDbFile,
  resolveAppUsageDatabasePaths,
} from "../src/usage-stats/appUsageInvalidationWatcher.js";

const DB_PATH = join(resolve("."), "test-data", "db", "db.sqlite");

function fakeWatch() {
  const listeners: Array<(fileName: string | null) => void> = [];
  const close = vi.fn();
  return {
    watchDir: vi.fn((_dir: string, listener: (fileName: string | null) => void) => {
      listeners.push(listener);
      return { close };
    }),
    emit(fileName: string | null) {
      for (const listener of listeners) listener(fileName);
    },
    close,
    get count() {
      return listeners.length;
    },
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("resolveAppUsageDatabasePaths", () => {
  it("覆盖 env 覆盖、home 与 dataBaseDir 两个 CLI 根", () => {
    const paths = resolveAppUsageDatabasePaths({
      env: { QUIN_SESSION_DB_PATH: join("/custom", "usage.sqlite") },
      homeDir: join("/home", "u"),
      dataBaseDir: join("/data", "base"),
    });

    expect(paths).toContain(resolve(join("/custom", "usage.sqlite")));
    expect(paths).toContain(join("/home", "u", ".quin", "cli", "db", "db.sqlite"));
    expect(paths).toContain(join("/data", "base", ".quin", "cli", "db", "db.sqlite"));
  });

  it("显式 databasePaths 优先（测试/嵌入场景不读真实文件系统）", () => {
    expect(
      resolveAppUsageDatabasePaths({
        databasePaths: [DB_PATH],
        env: { QUIN_SESSION_DB_PATH: "ignored.sqlite" },
      }),
    ).toEqual([DB_PATH]);
  });
});

describe("isAppUsageDbFile", () => {
  it("只认主库与 WAL/SHM/journal 伴随文件", () => {
    const bases = new Set(["db.sqlite", "custom.sqlite"]);
    expect(isAppUsageDbFile("db.sqlite", bases)).toBe(true);
    expect(isAppUsageDbFile("db.sqlite-wal", bases)).toBe(true);
    expect(isAppUsageDbFile("db.sqlite-shm", bases)).toBe(true);
    expect(isAppUsageDbFile("custom.sqlite-journal", bases)).toBe(true);
    expect(isAppUsageDbFile("other.sqlite", bases)).toBe(false);
    expect(isAppUsageDbFile("db.sqlite.backup", bases)).toBe(false);
  });
});

describe("createAppUsageInvalidationWatcher", () => {
  it("debounce 300ms + 限频 1.5s：连续写入合并，第二次变化排队到窗口结束", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const fake = fakeWatch();
    const onInvalidate = vi.fn();
    const watcher = createAppUsageInvalidationWatcher({
      databasePaths: [DB_PATH],
      pathExists: () => true,
      watchDir: fake.watchDir,
    });

    expect(watcher.start(onInvalidate)).toBe(true);
    expect(fake.count).toBe(1);

    // 同一写入风暴：多次 WAL 事件合并成一次通知。
    fake.emit("db.sqlite-wal");
    fake.emit("db.sqlite-shm");
    vi.advanceTimersByTime(APP_USAGE_INVALIDATION_DEBOUNCE_MS - 1);
    expect(onInvalidate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onInvalidate).toHaveBeenCalledTimes(1);

    // 限频窗口内的第二次变化不能丢弃，排队到 1.5s 窗口结束再发。
    vi.setSystemTime(1_000_000 + 400);
    fake.emit("db.sqlite-wal");
    vi.advanceTimersByTime(APP_USAGE_INVALIDATION_DEBOUNCE_MS);
    expect(onInvalidate).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1_099);
    expect(onInvalidate).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(onInvalidate).toHaveBeenCalledTimes(2);
  });

  it("持续写入也会在 debounce + 限频上限内落一次通知", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const fake = fakeWatch();
    const onInvalidate = vi.fn();
    const watcher = createAppUsageInvalidationWatcher({
      databasePaths: [DB_PATH],
      pathExists: () => true,
      watchDir: fake.watchDir,
    });
    watcher.start(onInvalidate);

    // 事件间隔始终 100ms（小于 debounce），普通防抖会被无限推迟；上限兜底保证最坏 ~2s。
    for (let index = 0; index < 25 && onInvalidate.mock.calls.length === 0; index += 1) {
      fake.emit("db.sqlite-wal");
      vi.advanceTimersByTime(100);
    }
    expect(onInvalidate).toHaveBeenCalledTimes(1);
    // 首次通知发生在 1.8s（300ms debounce + 1.5s 限频）附近，而不是等到写入停止。
    expect(Date.now() - 1_000_000).toBeLessThanOrEqual(2_000);
  });

  it("非数据库文件不触发；目录不存在时返回 false，之后可自愈重试", () => {
    vi.useFakeTimers();
    const fake = fakeWatch();
    const onInvalidate = vi.fn();
    let exists = false;
    const watcher = createAppUsageInvalidationWatcher({
      databasePaths: [DB_PATH],
      pathExists: () => exists,
      watchDir: fake.watchDir,
    });

    expect(watcher.start(onInvalidate)).toBe(false);
    expect(fake.watchDir).not.toHaveBeenCalled();

    exists = true;
    expect(watcher.start(onInvalidate)).toBe(true);
    fake.emit("unrelated.txt");
    vi.advanceTimersByTime(APP_USAGE_INVALIDATION_DEBOUNCE_MS);
    expect(onInvalidate).not.toHaveBeenCalled();

    fake.emit("db.sqlite");
    vi.advanceTimersByTime(APP_USAGE_INVALIDATION_DEBOUNCE_MS);
    expect(onInvalidate).toHaveBeenCalledTimes(1);
  });

  it("start 幂等，dispose 关闭 watcher 并清理定时器", () => {
    vi.useFakeTimers();
    const fake = fakeWatch();
    const onInvalidate = vi.fn();
    const watcher = createAppUsageInvalidationWatcher({
      databasePaths: [DB_PATH],
      pathExists: () => true,
      watchDir: fake.watchDir,
    });

    expect(watcher.start(onInvalidate)).toBe(true);
    expect(watcher.start(onInvalidate)).toBe(false);
    expect(fake.watchDir).toHaveBeenCalledTimes(1);

    fake.emit("db.sqlite-wal");
    watcher.dispose();
    expect(fake.close).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(APP_USAGE_INVALIDATION_DEBOUNCE_MS * 4);
    expect(onInvalidate).not.toHaveBeenCalled();
  });
});
