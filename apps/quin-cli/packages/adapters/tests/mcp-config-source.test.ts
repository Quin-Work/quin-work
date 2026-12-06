import { EventEmitter } from "node:events";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMcpConfigSourceRegistry } from "../src/mcp/config-source.js";
import type { McpConfigurationSource } from "@quin/contracts";

/**
 * 契约测试：配置源对「磁盘配置 → 快照」的承诺。
 * 锁三件事：首载即成快照、文件事件后快照更新并通知订阅者、内容不变不通知。
 * chokidar 必须 mock：Windows 上真实 watcher + 临时目录删除会撞 libuv `fs-event.c:72`。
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

const roots: string[] = [];
const sources: McpConfigurationSource[] = [];

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "quin-mcp-config-source-"));
  roots.push(root);
  return root;
}

function emitChange(name: string): void {
  const watcher = state.watchers.at(-1);
  if (!watcher) throw new Error("no watcher bound");
  watcher.emit("raw", "change", name, { watchedPath: watcher.anchor });
}

function configFile(servers: Record<string, unknown>): string {
  return JSON.stringify({ mcp: { servers } }, null, 2);
}

beforeEach(() => {
  state.watchers = [];
});

afterEach(async () => {
  for (const source of sources.splice(0)) source.close();
  for (const root of roots.splice(0)) await rm(root, { force: true, recursive: true });
});

describe("MCP 配置源", () => {
  it("首载成快照，文件变化后通知订阅者", async () => {
    const root = await tempRoot();
    const configPath = join(root, "config.json");
    await writeFile(
      configPath,
      configFile({ alpha: { type: "stdio", command: "node", args: ["alpha.js"] } }),
      "utf8",
    );

    const source = await createMcpConfigSourceRegistry().acquire({
      configPaths: [configPath],
      userConfigPath: configPath,
      pluginRoots: [],
      pluginStorageRoot: join(root, "plugins"),
      workingDirectory: root,
      env: {},
    });
    sources.push(source);

    expect(Object.keys(source.getSnapshot().servers)).toContain("alpha");
    expect(source.getSnapshot().enabled).toBe(true);

    const notified: Array<Record<string, unknown>> = [];
    source.subscribe(() => notified.push(source.getSnapshot().servers));

    await writeFile(
      configPath,
      configFile({
        alpha: { type: "stdio", command: "node", args: ["alpha.js"] },
        beta: { type: "stdio", command: "node", args: ["beta.js"] },
      }),
      "utf8",
    );
    emitChange("config.json");

    await vi.waitFor(
      () => expect(Object.keys(source.getSnapshot().servers)).toContain("beta"),
      { timeout: 3_000 },
    );
    expect(notified.length).toBeGreaterThan(0);
  });

  it("内容不变的重读不通知订阅者", async () => {
    const root = await tempRoot();
    const configPath = join(root, "config.json");
    await writeFile(
      configPath,
      configFile({ alpha: { type: "stdio", command: "node", args: ["alpha.js"] } }),
      "utf8",
    );
    const source = await createMcpConfigSourceRegistry().acquire({
      configPaths: [configPath],
      userConfigPath: configPath,
      pluginRoots: [],
      pluginStorageRoot: join(root, "plugins"),
      workingDirectory: root,
      env: {},
    });
    sources.push(source);

    let notifications = 0;
    source.subscribe(() => {
      notifications += 1;
    });
    // 同一个文件事件序列在内容没变时只重读、不发布。
    emitChange("config.json");
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(notifications).toBe(0);
    expect(Object.keys(source.getSnapshot().servers)).toEqual(["alpha"]);
  });

  it("插件根为空的加载结果与启动配置一致（默认关闭时 enabled=false）", async () => {
    const root = await tempRoot();
    const configPath = join(root, "config.json");
    await mkdir(join(root, "plugins"), { recursive: true });
    await writeFile(
      configPath,
      JSON.stringify({ features: { mcp: false }, mcp: { servers: {} } }, null, 2),
      "utf8",
    );
    const source = await createMcpConfigSourceRegistry().acquire({
      configPaths: [configPath],
      userConfigPath: configPath,
      pluginRoots: [],
      pluginStorageRoot: join(root, "plugins"),
      workingDirectory: root,
      env: {},
    });
    sources.push(source);
    expect(source.getSnapshot().enabled).toBe(false);
  });
});
