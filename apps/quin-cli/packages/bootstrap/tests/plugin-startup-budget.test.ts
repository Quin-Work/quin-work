import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PluginLoadOutcome } from "@quin/contracts";
import { resolveQuinPlugins } from "../src/plugins.js";
import {
  createPluginStartupPreparation,
  type PluginStartupPreparation,
} from "../src/plugin-startup-budget/index.js";

/**
 * 启动预算接线回归（P5-2）。
 *
 * 预算只有在发现链异步化之后才有意义：同步发现全程阻塞，定时器在阻塞期不会执行，
 * 超时永远不发生。这里同时守住两件事：
 *   ① 正常路径：注入未超时的 preparation 不改变发现结果（等价于不注入）；
 *   ① 超时路径：本进程降级为空插件集 + `plugin_startup_timeout` 诊断，且后续解析
 *      不再执行发现（与上游「degraded 保持到进程释放」一致）。
 */

const cleanups: string[] = [];

afterEach(async () => {
  vi.useRealTimers();
  await Promise.all(cleanups.splice(0).map((path) => rm(path, { force: true, recursive: true })));
});

async function createStorageRoot(): Promise<{ root: string; storageRoot: string }> {
  const root = await mkdtemp(join(tmpdir(), "quin-plugin-budget-"));
  cleanups.push(root);
  return { root, storageRoot: join(root, "plugins") };
}

/** 一个真实可见的官方源插件根，用来证明「降级时发现确实没有跑」。 */
async function createOfficialPluginRoot(root: string): Promise<string> {
  const pluginRoot = join(root, "demo-plugin");
  await mkdir(join(pluginRoot, ".quin-plugin"), { recursive: true });
  await writeFile(
    join(pluginRoot, ".quin-plugin", "plugin.json"),
    JSON.stringify({ name: "demo", version: "1.0.0", description: "demo plugin" }),
    "utf8",
  );
  return pluginRoot;
}

function emptyOutcome(): PluginLoadOutcome {
  return { commandRoots: [], diagnostics: [], hooks: {}, mcpServers: {}, plugins: [], skillRoots: [] };
}

describe("plugin-startup-budget 接线", () => {
  it("未超时的 preparation 不改变发现结果", async () => {
    const { root, storageRoot } = await createStorageRoot();
    const pluginRoot = await createOfficialPluginRoot(root);
    const options = {
      env: {},
      officialPluginRoots: [pluginRoot],
      pluginStorageRoot: storageRoot,
      skipUserConfig: true,
      workingDirectory: root,
    };

    const baseline = await resolveQuinPlugins(options);
    const preparation = createPluginStartupPreparation({ timeoutMs: 60_000 });
    try {
      const withPreparation = await resolveQuinPlugins({
        ...options,
        pluginStartupPreparation: preparation,
      });
      expect(withPreparation).toEqual(baseline);
      // demo 插件必须真的被发现到，否则「等价」是空转断言。
      expect(withPreparation.plugins.some((plugin) => plugin.name === "demo")).toBe(true);
      expect(preparation.degraded).toBe(false);
      expect(preparation.signal.aborted).toBe(false);
    } finally {
      preparation.dispose();
    }
  });

  it("超时后降级为空插件集，后续解析直接跳过发现", async () => {
    const { root, storageRoot } = await createStorageRoot();
    const pluginRoot = await createOfficialPluginRoot(root);
    vi.useFakeTimers();
    const preparation = createPluginStartupPreparation({ timeoutMs: 3_000 });
    const late = Promise.withResolvers<PluginLoadOutcome>();
    const first = preparation.resolvePlugins(() => late.promise);

    await vi.advanceTimersByTimeAsync(3_000);
    const degraded = await first;
    expect(degraded).toMatchObject({
      ...emptyOutcome(),
      diagnostics: [expect.objectContaining({ code: "plugin_startup_timeout", severity: "warning" })],
    });
    expect(preparation.degraded).toBe(true);
    expect(preparation.signal.aborted).toBe(true);
    expect(preparation.signal.reason).toMatchObject({ code: "QUIN_PLUGIN_STARTUP_TIMEOUT" });

    // 迟到结果不能翻案：降级状态保持到进程释放。
    late.resolve({ ...emptyOutcome(), plugins: [] });
    vi.useRealTimers();

    // 真实存在可发现的插件，但 degraded 之后不再执行发现，只能是空集 + 超时诊断。
    const afterDegrade = await resolveQuinPlugins({
      env: {},
      officialPluginRoots: [pluginRoot],
      pluginStorageRoot: storageRoot,
      pluginStartupPreparation: preparation,
      skipUserConfig: true,
      workingDirectory: root,
    });
    expect(afterDegrade.plugins).toEqual([]);
    expect(afterDegrade.diagnostics.map((diagnostic) => diagnostic.code)).toEqual([
      "plugin_startup_timeout",
    ]);
    preparation.dispose();
  });

  it("dispose 以 AbortError 结束未完成的等待并清掉定时器", async () => {
    vi.useFakeTimers();
    const preparation: PluginStartupPreparation = createPluginStartupPreparation({
      timeoutMs: 3_000,
    });
    const pending = preparation.resolvePlugins(() => new Promise<PluginLoadOutcome>(() => {}));
    const closed = expect(pending).rejects.toMatchObject({ name: "AbortError" });
    preparation.dispose();
    await closed;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("超时回调先 abort 信号再通知宿主", async () => {
    vi.useFakeTimers();
    const onTimeout = vi.fn();
    const preparation = createPluginStartupPreparation({ timeoutMs: 10, onTimeout });
    const pending = preparation.resolvePlugins(() => new Promise<PluginLoadOutcome>(() => {}));
    await vi.advanceTimersByTimeAsync(10);
    await pending;
    expect(onTimeout).toHaveBeenCalledOnce();
    // 回调执行时信号必须已经 abort：宿主据此发布「插件本次不可用」的可见提示。
    expect(preparation.signal.aborted).toBe(true);
    preparation.dispose();
  });
});
