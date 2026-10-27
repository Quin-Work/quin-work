import { describe, expect, it, vi } from "vitest";
import { PluginUiPageManager, type ManagedPluginPage } from "@/plugin-ui/app/pluginUiPageManager.js";
import { acquirePluginUiPage, pluginUiPages } from "@/plugin-ui/adapters/pluginUiPageRegistry.js";

const make = (key: string, task = key, suspend = vi.fn(async () => false)) => ({
  key,
  task,
  visible: false,
  busy: () => false,
  running: () => true,
  suspend,
  destroy: vi.fn(),
});

const pool = () =>
  new PluginUiPageManager<ManagedPluginPage>(
    (run, ms) => {
      const id = setTimeout(run, ms);
      return () => clearTimeout(id);
    },
    () => {},
  );

describe("MCP 页面保留与后台准入", () => {
  it("准入即启动，无需 React 订阅或锚点", async () => {
    const start = vi.fn();
    const create = vi.fn(
      () =>
        ({
          kind: "mcp",
          key: "background",
          task: "requested",
          visible: false,
          start,
          busy: () => false,
          running: () => false,
          suspend: () => false,
          destroy: vi.fn(),
        }) as never,
    );
    const first = acquirePluginUiPage("background", create);
    const second = acquirePluginUiPage("background", create);
    expect(await first).toBe(await second);
    expect(create).toHaveBeenCalledOnce();
    expect(start).toHaveBeenCalledOnce();
    pluginUiPages.clear();
  });

  it("页面拒绝自动回收时按 30 任务 / 64 活页面拒绝新建，且不淘汰已有页面", async () => {
    const owner = pool();
    const retained = Array.from({ length: 64 }, (_, index) => make(String(index), String(index % 30)));
    for (const page of retained) {
      await owner.add(page);
      await owner.reserve(page);
    }
    await expect(owner.add(make("new-task"))).rejects.toThrow("task capacity");
    const extra = make("new-page", "0");
    await owner.add(extra);
    await expect(owner.reserve(extra)).rejects.toThrow("sandbox capacity");
    for (const page of retained) {
      expect(page.destroy).not.toHaveBeenCalled();
      expect(owner.get(page.key)).toBe(page);
    }
    owner.clear();
    for (const page of retained) expect(page.destroy).toHaveBeenCalledOnce();
  });
});
