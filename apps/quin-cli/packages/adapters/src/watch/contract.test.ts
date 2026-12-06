import { EventEmitter } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WatchedLoad } from "./contract.js";
import {
  createRefcountedRegistry,
  createWatchedEntry,
  type WatchedEntry,
} from "./watched-source.js";

/**
 * 契约测试：这里锁的是「任何领域加载器都能依赖」的外部面 ——
 * 加载器全量读盘并登记依赖（缺失的也登记）、只有被采纳才 commit、
 * listener 只通知不传内容、同 key 共用条目、最后一个 view 释放时关 watcher。
 *
 * chokidar 用 mock：Windows 上真实 watcher + 临时目录删除会撞 libuv
 * `fs-event.c line 72` 断言把 worker 打崩；断路/重绑/绑定截止等内部不变量在
 * tests/watched-source-*.test.ts（同样 mock 事件源）。
 */
const state = vi.hoisted(() => ({
  watchers: [] as Array<EventEmitter & { anchor: string; closed: boolean; close(): Promise<void> }>,
}));

vi.mock("chokidar", () => ({
  watch: (anchor: string) => {
    const watcher = Object.assign(new EventEmitter(), {
      anchor,
      closed: false,
      close: vi.fn(async () => {
        watcher.closed = true;
      }),
    });
    state.watchers.push(watcher);
    queueMicrotask(() => watcher.emit("ready"));
    return watcher;
  },
}));

interface TextLoad extends WatchedLoad {
  text: string;
}

const roots: string[] = [];
const entries: WatchedEntry<WatchedLoad>[] = [];

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "quin-watch-contract-"));
  roots.push(root);
  return root;
}

/** 全量读盘：缺失文件也登记，创建后事件才能被发现。 */
function textLoader(file: string, commits: string[] = []) {
  return async (): Promise<TextLoad> => {
    let text = "";
    try {
      text = await readFile(file, "utf8");
    } catch {
      text = "<missing>";
    }
    return { files: new Set([file]), text, commit: () => commits.push(text) };
  };
}

/** 模拟 watcher 的原生事件；路径按锚点还原。 */
function emitChange(name: string): void {
  const watcher = state.watchers.at(-1);
  if (!watcher) throw new Error("no watcher bound");
  watcher.emit("raw", "change", name, { watchedPath: watcher.anchor });
}

beforeEach(() => {
  state.watchers = [];
});

afterEach(async () => {
  for (const entry of entries.splice(0)) entry.close();
  for (const root of roots.splice(0)) await rm(root, { force: true, recursive: true });
});

describe("live-config-watch 契约", () => {
  it("首载即采纳，事件后重读并通知监听者", async () => {
    const root = await tempRoot();
    const file = join(root, "config.json");
    await writeFile(file, "first", "utf8");
    const commits: string[] = [];
    const entry = await createWatchedEntry({
      bounds: [root],
      label: "Contract",
      load: textLoader(file, commits),
    });
    entries.push(entry);

    expect(entry.current().text).toBe("first");
    // 首载提交一次；watcher 就绪后还会再读一次（不轮询，只补「绑定前已发生的改动」）。
    expect(commits.length).toBeGreaterThanOrEqual(1);
    expect(new Set(commits)).toEqual(new Set(["first"]));

    const seen: string[] = [];
    entry.listen(() => seen.push(entry.current().text));
    await writeFile(file, "second", "utf8");
    emitChange(basename(file));
    await vi.waitFor(() => expect(seen.at(-1)).toBe("second"), { timeout: 3_000 });
  });

  it("缺失的依赖文件也会被登记，创建后事件触发重读", async () => {
    const root = await tempRoot();
    const file = join(root, "not-yet.json");
    const entry = await createWatchedEntry({
      bounds: [root],
      label: "Contract missing",
      load: textLoader(file),
    });
    entries.push(entry);
    expect(entry.current().text).toBe("<missing>");

    const seen: string[] = [];
    entry.listen(() => seen.push(entry.current().text));
    await writeFile(file, "created", "utf8");
    emitChange(basename(file));
    await vi.waitFor(() => expect(seen.at(-1)).toBe("created"), { timeout: 3_000 });
  });

  it("同 key 共用一个条目，最后一个 view 释放后关闭 watcher", async () => {
    const root = await tempRoot();
    const file = join(root, "config.json");
    await writeFile(file, "a", "utf8");
    const registry = createRefcountedRegistry<
      { root: string },
      WatchedEntry<WatchedLoad>,
      { read(): string; close(): void }
    >({
      label: "Contract registry",
      key: (options) => options.root,
      create: (options) =>
        createWatchedEntry({
          bounds: [options.root],
          label: "Contract registry entry",
          load: textLoader(file),
        }),
      view: (entry, _options, release) => ({
        read: () => (entry.current() as TextLoad).text,
        close: release,
      }),
    });

    const first = await registry.acquire({ root });
    const second = await registry.acquire({ root });
    // 同 key 只建一个条目（只绑一个 watcher）；复用方看到同一份快照。
    expect(state.watchers).toHaveLength(1);
    expect([first.read(), second.read()]).toEqual(["a", "a"]);
    const watcher = state.watchers.at(-1);
    expect(watcher?.closed).toBe(false);

    first.close();
    expect(watcher?.closed).toBe(false);
    second.close();
    expect(watcher?.closed).toBe(true);
    registry.close();
  });
});
