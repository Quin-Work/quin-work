import { PluginUiBackgroundRetention } from "@/plugin-ui/app/pluginUiBackgroundRetention.js";
import { sandboxPages, onSandboxPageRemoved } from "./sandboxPageOwners.js";
import type { Page } from "./pluginUiHostTypes.js";
// 模块级单例：注册表只有一个，去抖计时器与窗口可见性监听随模块同生命期，只需绑定一次。
const retention = new PluginUiBackgroundRetention<Page>(
  (run, ms) => {
    const id = setTimeout(run, ms);
    return () => clearTimeout(id);
  },
  () => Date.now(),
);
if (typeof document !== "undefined") {
  retention.setWindowVisible(!document.hidden);
  document.addEventListener("visibilitychange", () => retention.setWindowVisible(!document.hidden));
}
/**
 * 显式声明了 `backgroundRetention` 的页面集合（与上游的刻意分歧）。
 *
 * 上游 `claim()` 对未登记页面直接返回 true，即「普通页面也可被离屏回收」；
 * Quin 的 `suspend(true)` 会连同 guest 内存一起销毁，页内未保存的文档没有落盘通道，
 * 因此这里保持原有的保守策略：只有 opt-in 的页面进入「4 页 / 30 分钟」后台保留策略，
 * 其余页面一律不可被非强制回收（删除、重载与来源失效仍走 force）。
 */
const retained = new Set<Page>();
export const pluginUiPages = {
  get(key: string): Page | undefined {
    const page = sandboxPages.get(key);
    return page?.kind === "mcp" ? (page as Page) : undefined;
  },
  add: (page: Page) => sandboxPages.add(page),
  reserve: (page: Page) => sandboxPages.reserve(page),
  prepared(page: Page, retain: boolean) {
    if (retain) {
      retained.add(page);
      retention.register(page);
    } else {
      retained.delete(page);
      retention.release(page);
    }
    // 冷后台页面没有 visibility 边沿，也必须启动普通页面的五分钟期限。
    sandboxPages.visibility(page, page.visible);
  },
  claimRecycle(page: Page): boolean {
    // 见 retained 注释：未声明 backgroundRetention 的页面沿用 Quin 的保守策略，永不回收。
    if (!retained.has(page)) return false;
    return retention.claim(page);
  },
  finishRecycle: (page: Page) => retention.finish(page),
  activity: (page: Page) => retention.activity(page),
  released(page: Page) {
    retained.delete(page);
    retention.release(page);
    sandboxPages.released(page);
  },
  visibility(page: Page, visible: boolean) {
    sandboxPages.visibility(page, visible);
    retention.activity(page);
  },
  settled(page: Page) {
    sandboxPages.settled(page);
    retention.changed();
  },
  removeTask: (task: string) => sandboxPages.removeTask(task),
  clear: () => sandboxPages.clear(),
};

const pageSubscribers = new Map<string, Set<() => void>>();
export function subscribePage(key: string, listener: () => void): () => void {
  const set = pageSubscribers.get(key) ?? new Set();
  set.add(listener);
  pageSubscribers.set(key, set);
  let off: (() => void) | undefined;
  const connect = () => {
    off?.();
    off = pluginUiPages.get(key)?.subscribe(listener);
    listener();
  };
  set.delete(listener);
  set.add(connect);
  const offRemoved = onSandboxPageRemoved(key, connect);
  connect();
  return () => {
    off?.();
    offRemoved();
    set.delete(connect);
    if (!set.size) pageSubscribers.delete(key);
  };
}
export function bindPluginUiPage(key: string, node: HTMLElement, sidebar: boolean): () => void {
  let off: (() => void) | undefined;
  let bound: Page | undefined;
  const connect = () => {
    const page = pluginUiPages.get(key);
    if (page === bound) return;
    off?.();
    bound = page;
    off = page?.bind(node, sidebar);
  };
  const unsubscribe = subscribePage(key, connect);
  return () => {
    unsubscribe();
    off?.();
  };
}

export function notifyPluginUiPageCreated(key: string): void {
  for (const listener of pageSubscribers.get(key) ?? []) listener();
}

const creating = new Map<string, Promise<Page>>();
export function acquirePluginUiPage(key: string, create: () => Page): Promise<Page> {
  const current = pluginUiPages.get(key);
  if (current) return Promise.resolve(current);
  const existing = creating.get(key);
  if (existing) return existing;
  const page = create();
  const pending = pluginUiPages
    .add(page)
    .then(
      () => {
        // admission 后即启动；请求方此时可能已切页，不能依赖 React 后续 update 或锚点。
        page.start();
        notifyPluginUiPageCreated(key);
        return page;
      },
      (error) => {
        page.destroy();
        throw error;
      },
    )
    .finally(() => {
      if (creating.get(key) === pending) creating.delete(key);
    });
  creating.set(key, pending);
  return pending;
}
