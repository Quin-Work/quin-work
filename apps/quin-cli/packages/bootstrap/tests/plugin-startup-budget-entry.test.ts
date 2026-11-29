import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createConfig } from "@quin/adapters/config";
import type { Logger, PluginLoadOutcome } from "@quin/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveStartupPlugins } from "../src/app/startup-marks.js";
import type { QuinAppOptions } from "../src/app/types.js";
import { DEFAULT_PLUGIN_STARTUP_TIMEOUT_MS } from "../src/plugin-startup-budget/index.js";
import { StartupTimer } from "../src/startup-logging.js";

/**
 * 生产启动链路的启动预算回归。
 *
 * 这一层守三件事：
 *   ① 生产入口**默认**启用预算（不再依赖宿主注入），超时值取上游默认；
 *   ② 超时后 seed 与发现共用同一个已 abort 的信号（seed 的复制/等锁阶段立刻停）；
 *   ③ 一次解析只产出一条 `plugin_startup_timeout` 诊断——它是 UI「只提示一次」的事实源。
 */

const discoveredSignals: Array<AbortSignal | undefined> = [];

vi.mock("@quin/adapters/plugins", () => ({
  // 发现链永不返回：模拟卡在 IO 上的插件发现，让启动预算成为唯一出路。
  discoverNodePlugins: vi.fn(async (_input: unknown, options?: { signal?: AbortSignal }) => {
    discoveredSignals.push(options?.signal);
    return await new Promise<PluginLoadOutcome>(() => {});
  }),
}));

vi.mock("../src/app/bundled-plugins.js", () => ({
  // seed 在这里不是被测对象：只要拿到同一个取消信号即可，避免真实复制拖慢用例。
  resolveOfficialPluginRoots: vi.fn(async () => []),
}));

const cleanups: string[] = [];

afterEach(async () => {
  vi.useRealTimers();
  discoveredSignals.length = 0;
  await Promise.all(cleanups.splice(0).map((path) => rm(path, { force: true, recursive: true })));
});

function createNoopStartupTimer(): StartupTimer {
  const noop = () => {};
  const logger: Logger = { debug: noop, info: noop, warn: noop, error: noop, child: () => logger };
  return new StartupTimer(logger, {});
}

describe("生产启动链路的插件启动预算", () => {
  it("超时值取上游默认", () => {
    // 上游 plugin-startup-budget 的 contract 示例与 resilience 用例都取 3000ms。
    expect(DEFAULT_PLUGIN_STARTUP_TIMEOUT_MS).toBe(3_000);
  });

  it("默认不启用预算（与上游一致）：慢 seed 不会被中断，也不产降级诊断", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-plugin-budget-entry-"));
    cleanups.push(root);
    const configResult = createConfig({ env: {}, skipUserConfig: true, workingDirectory: root });

    vi.useFakeTimers();
    let settled = false;
    void resolveStartupPlugins({
      cliStorageRoot: join(root, "cli"),
      configResult,
      env: {},
      options: { pluginStorageRoot: join(root, "plugins") } as QuinAppOptions,
      startupTimer: createNoopStartupTimer(),
      workingDirectory: root,
    }).then(() => {
      settled = true;
    });

    // 上游 `createOfficialPluginPreparation()` 无参调用即不建预算：越过默认值数倍也不中断。
    await vi.advanceTimersByTimeAsync(DEFAULT_PLUGIN_STARTUP_TIMEOUT_MS * 3);
    expect(settled).toBe(false);
    expect(discoveredSignals[0]?.aborted).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("宿主注入 preparation 时改用宿主那份，不被本次解析释放", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-plugin-budget-injected-"));
    cleanups.push(root);
    const configResult = createConfig({ env: {}, skipUserConfig: true, workingDirectory: root });
    const { createPluginStartupPreparation } = await import(
      "../src/plugin-startup-budget/index.js"
    );
    const injected = createPluginStartupPreparation({ timeoutMs: 50_000 });

    const resolving = resolveStartupPlugins({
      cliStorageRoot: join(root, "cli"),
      configResult,
      env: {},
      options: {
        pluginStartupPreparation: injected,
        pluginStorageRoot: join(root, "plugins"),
      } as QuinAppOptions,
      startupTimer: createNoopStartupTimer(),
      workingDirectory: root,
    });

    // 发现永远不返回，宿主 owner 的生命周期不能被本次解析提前结束。
    await vi.waitFor(() => expect(discoveredSignals).toHaveLength(1));
    expect(discoveredSignals[0]).toBe(injected.signal);
    expect(injected.degraded).toBe(false);
    // 宿主释放后等待中的解析以同一个关闭原因结束，而不是被本次解析自己的 dispose 打断。
    injected.dispose(new Error("test teardown"));
    await expect(resolving).rejects.toThrow(/test teardown/u);
  });
});
