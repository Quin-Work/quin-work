/**
 * 最近访问的作用域键与可追踪 URL 判定是两条纯规则，最近访问列表、清空、跨任务共享都依赖它们：
 * scope 键决定「谁和谁共用一份历史」，URL 判定决定「什么该被记住」。
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getBrowserVisitScopeKey,
  isTrackableBrowserVisitUrl,
} from "@/store/browserRecentVisitsStore.js";

const STORAGE_KEY_PREFIX = "quin-browser-recent-visits:";

describe("getBrowserVisitScopeKey", () => {
  it("按 workspace + 远端会话两段区分作用域", () => {
    expect(getBrowserVisitScopeKey({ workspaceKey: "/ws" })).toBe(
      JSON.stringify(["/ws", ""]),
    );
    expect(
      getBrowserVisitScopeKey({ workspaceKey: "/ws", remoteSessionId: "remote-1" }),
    ).toBe(JSON.stringify(["/ws", "remote-1"]));
  });

  it("同一工作区下的不同任务共享同一份历史", () => {
    // 会话已不是归属维度：键只有两段，任务与草稿共用工作区历史，这也正是旧 3 段键要迁移的原因。
    const scope = JSON.parse(getBrowserVisitScopeKey({ workspaceKey: "/ws" }) ?? "null");
    expect(scope).toEqual(["/ws", ""]);
  });

  it("同一个远端会话在不同 workspace 下不共用历史", () => {
    expect(
      getBrowserVisitScopeKey({ workspaceKey: "/ws-a", remoteSessionId: "remote-1" }),
    ).not.toBe(getBrowserVisitScopeKey({ workspaceKey: "/ws-b", remoteSessionId: "remote-1" }));
  });

  it("缺 workspace 时返回 null（不并入共享桶）", () => {
    expect(getBrowserVisitScopeKey({ workspaceKey: "" })).toBeNull();
    expect(getBrowserVisitScopeKey({ workspaceKey: "   " })).toBeNull();
  });

  it("两端空白被归一，不产生重复作用域", () => {
    expect(
      getBrowserVisitScopeKey({ workspaceKey: " /ws ", remoteSessionId: " remote-1 " }),
    ).toBe(getBrowserVisitScopeKey({ workspaceKey: "/ws", remoteSessionId: "remote-1" }));
  });
});

describe("旧 3 段作用域键迁移", () => {
  // UI 单测跑在 node 环境，store 只在 window 存在时读写 localStorage；这里给一个内存实现，
  // 让迁移与预览缓存的真实代码路径可测，而不是另写一份影子逻辑。
  function memoryStorage(): Storage {
    const entries = new Map<string, string>();
    return {
      get length() {
        return entries.size;
      },
      clear: () => entries.clear(),
      getItem: (key: string) => entries.get(key) ?? null,
      key: (index: number) => [...entries.keys()][index] ?? null,
      removeItem: (key: string) => void entries.delete(key),
      setItem: (key: string, value: string) => void entries.set(key, String(value)),
    } as Storage;
  }

  function installWindow(storage: Storage): void {
    vi.stubGlobal("window", { localStorage: storage, addEventListener: () => {} });
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  function visit(url: string, lastVisitedAt: number) {
    return { url, title: url, faviconUrl: null, lastVisitedAt };
  }

  it("旧任务桶并入工作区桶，写盘成功后删除旧键", async () => {
    const storage = memoryStorage();
    const legacyTaskA = `${STORAGE_KEY_PREFIX}${JSON.stringify(["/ws", "", "task-a"])}`;
    const legacyTaskB = `${STORAGE_KEY_PREFIX}${JSON.stringify(["/ws", "", "task-b"])}`;
    storage.setItem(legacyTaskA, JSON.stringify([visit("https://a.test/", 100)]));
    storage.setItem(legacyTaskB, JSON.stringify([visit("https://b.test/", 200)]));
    installWindow(storage);

    vi.resetModules();
    const store = await import("@/store/browserRecentVisitsStore.js");

    const visits = store.readBrowserRecentVisits(JSON.stringify(["/ws", ""]));
    // 两个任务的历史按访问时间合并，较新在前。
    expect(visits.map((item) => item.url)).toEqual(["https://b.test/", "https://a.test/"]);
    expect(storage.getItem(legacyTaskA)).toBeNull();
    expect(storage.getItem(legacyTaskB)).toBeNull();
    expect(storage.getItem(`${STORAGE_KEY_PREFIX}${JSON.stringify(["/ws", ""])}`)).not.toBeNull();
  });

  it("预览图只留在内存，不写进 localStorage 元数据", async () => {
    const storage = memoryStorage();
    const scopeKey = JSON.stringify(["/ws", ""]);
    storage.setItem(
      `${STORAGE_KEY_PREFIX}${scopeKey}`,
      JSON.stringify([visit("https://a.test/", 100)]),
    );
    installWindow(storage);

    vi.resetModules();
    const store = await import("@/store/browserRecentVisitsStore.js");
    const previews = await import("@/store/browserVisitPreviewCache.js");
    previews.updateBrowserVisitPreview(scopeKey, "https://a.test/", 100, "data:image/jpeg;base64,AA");

    expect(store.readBrowserRecentVisits(scopeKey)[0]?.previewDataUrl).toBe(
      "data:image/jpeg;base64,AA",
    );
    expect(storage.getItem(`${STORAGE_KEY_PREFIX}${scopeKey}`)).not.toContain("previewDataUrl");
  });
});

describe("isTrackableBrowserVisitUrl", () => {
  it("只认 http / https / file", () => {
    expect(isTrackableBrowserVisitUrl("https://example.test/docs")).toBe(true);
    expect(isTrackableBrowserVisitUrl("http://example.test/")).toBe(true);
    expect(isTrackableBrowserVisitUrl("file:///C:/tmp/page.html")).toBe(true);
  });

  it("about: / data: / 非法 URL 不记录", () => {
    expect(isTrackableBrowserVisitUrl("about:blank")).toBe(false);
    expect(isTrackableBrowserVisitUrl("data:text/html,<p>x</p>")).toBe(false);
    expect(isTrackableBrowserVisitUrl("not a url")).toBe(false);
    expect(isTrackableBrowserVisitUrl("")).toBe(false);
  });
});
