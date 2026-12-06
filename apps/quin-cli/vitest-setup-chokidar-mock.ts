import { vi } from "vitest";

/**
 * 测试环境里一律不打开真实目录 watcher。
 *
 * 原因（已实测，不是保守估计）：Windows 上 chokidar 的原生 watcher 叠加临时目录 `rm` 会撞
 * libuv 的 `Assertion failed: !_wcsnicmp(filename, dir, dirlen), fs-event.c line 72`，整个
 * vitest worker 直接退出（日志里只有 `Worker exited unexpectedly`，没有任何断言失败）。
 *
 * 这一层从 3.3 起是必需的：`createQuinApp` 会为每个建立 MCP 连接的 App 建配置源，而配置源
 * 一建就绑定 watcher，于是**所有**拉起 App 的 bootstrap 用例都会踩到上面那条断言。
 *
 * 监听语义本身由 adapters 的 `watched-source` 契约测试覆盖（它们各自 mock `chokidar`）；
 * 这里给的是「ready 立即到、close 幂等、永不报错」的空实现，让上层逻辑按已绑定运行。
 */
vi.mock("chokidar", () => {
  type Handler = (...args: unknown[]) => void;
  const watch = () => {
    const handlers = new Map<string, Set<Handler>>();
    const scheduleOnce = (event: string) => {
      if (event !== "ready") return;
      queueMicrotask(() => {
        for (const handler of [...(handlers.get(`once:${event}`) ?? [])]) {
          handlers.get(`once:${event}`)?.delete(handler);
          handler();
        }
      });
    };
    const api = {
      on(event: string, handler: Handler) {
        const set = handlers.get(event) ?? new Set<Handler>();
        set.add(handler);
        handlers.set(event, set);
        return api;
      },
      once(event: string, handler: Handler) {
        const key = `once:${event}`;
        const set = handlers.get(key) ?? new Set<Handler>();
        set.add(handler);
        handlers.set(key, set);
        scheduleOnce(event);
        return api;
      },
      async close() {
        handlers.clear();
      },
    };
    return api;
  };
  return { default: { watch }, watch };
});
