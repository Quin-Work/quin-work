import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { PluginConfig, PluginDiscoverRequest } from "@quin/contracts";
import { discoverNodePlugins, discoverNodePluginsSync } from "../src/plugins/index.js";

/**
 * 异步发现的等价性与让出点测试。
 *
 * 背景：P5-2 把插件发现链异步化，唯一目的是让启动预算的定时器在发现期间有机会执行
 * （同步实现里阻塞期定时器永远不触发）。因此这里守两件事：
 *   ① 「异步版 ≡ 同步版」：发现结果、顺序、去重与诊断完全一致，不许顺手改插件可见性规则；
 *   ② 「让出点真实存在」：发现期间必须让出宏任务，否则定时器仍然触发不了。
 */

const cleanups: string[] = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((path) => rm(path, { force: true, recursive: true })));
});

async function createTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  cleanups.push(dir);
  return dir;
}

async function writePlugin(
  rootPath: string,
  manifest: Record<string, unknown>,
  extraFiles: Record<string, string> = {},
): Promise<string> {
  await mkdir(join(rootPath, ".quin-plugin"), { recursive: true });
  await writeFile(
    join(rootPath, ".quin-plugin", "plugin.json"),
    JSON.stringify(manifest),
    "utf8",
  );
  for (const [relativePath, contents] of Object.entries(extraFiles)) {
    const target = join(rootPath, ...relativePath.split("/"));
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, contents, "utf8");
  }
  return rootPath;
}

function configFor(dirs: string[], suppressedBuiltins: string[] = []): PluginConfig {
  return {
    dirs,
    enabled: true,
    enabledPlugins: { "beta@quin-inline": false },
    options: {},
    suppressedBuiltins,
  };
}

async function createDiscoveryRequest(): Promise<PluginDiscoverRequest> {
  const workdir = await createTempDir("quin-plugin-async-");
  const storageRoot = join(workdir, "storage");
  // 启用、带命令/技能根与 UI 贡献的插件。
  const alpha = await writePlugin(
    join(workdir, "alpha"),
    {
      name: "alpha",
      version: "1.0.0",
      description: "alpha plugin",
      ui: { settingsSections: [{ id: "quota", title: "Quota", items: [] }] },
    },
    {
      "skills/alpha-skill/SKILL.md": "---\nname: alpha-skill\n---\nbody\n",
      "commands/hello.md": "---\ndescription: hello\n---\nhello\n",
      // hooks 声明但不授权：应产出 plugin_hook_untrusted 诊断（只声明、不执行）。
      "hooks/hooks.json": JSON.stringify({
        hooks: { PreToolUse: [{ hooks: [{ type: "command", command: "echo hi" }] }] },
      }),
    },
  );
  // 与 alpha 同名的第二个内联根：命中 plugin_duplicate_id 去重分支。
  const alphaDuplicate = await writePlugin(join(workdir, "alpha-duplicate"), {
    name: "alpha",
    version: "2.0.0",
  });
  // 显式停用的插件：验证 enabled 解析不受异步化影响。
  const beta = await writePlugin(join(workdir, "beta"), { name: "beta", version: "1.0.0" });
  // 非法 manifest：命中 plugin_manifest_invalid。
  const broken = await writePlugin(join(workdir, "broken"), { version: "0.1.0" });
  // 显式传给 officialPluginRoots 的官方源插件，normal 与 suppressed 各一个。
  const official = await writePlugin(join(workdir, "official"), {
    name: "official-demo",
    version: "1.0.0",
  });
  const suppressedOfficial = await writePlugin(join(workdir, "official-suppressed"), {
    name: "skill-creator",
    version: "1.0.0",
  });

  return {
    config: configFor(
      [alpha, alphaDuplicate, beta, broken, join(workdir, "missing-root")],
      ["skill-creator@zcode-plugins-official"],
    ),
    env: {},
    officialPluginRoots: [official, suppressedOfficial],
    officialPluginsEnabledByDefault: new Set(["official-demo@zcode-plugins-official"]),
    storageRoot,
    workingDirectory: workdir,
  };
}

describe("discoverNodePlugins（异步）与同步版等价", () => {
  it("发现结果、顺序与诊断与同步版完全一致", async () => {
    const request = await createDiscoveryRequest();
    const sync = discoverNodePluginsSync(request);
    const asyncOutcome = await discoverNodePlugins(request);

    expect(asyncOutcome).toEqual(sync);
    // 顺序是契约的一部分（命令/技能根按 priority 递增拼接），单独断言一次。
    expect(asyncOutcome.plugins.map((plugin) => plugin.id)).toEqual(
      sync.plugins.map((plugin) => plugin.id),
    );
    // 这次请求必须真的覆盖到去重与抑制分支，否则等价性测试是空转。
    const diagnosticCodes = sync.diagnostics.map((diagnostic) => diagnostic.code);
    expect(diagnosticCodes).toContain("plugin_duplicate_id");
    expect(diagnosticCodes).toContain("plugin_manifest_invalid");
    expect(diagnosticCodes).toContain("plugin_root_not_found");
    expect(sync.plugins.map((plugin) => plugin.id)).not.toContain(
      "skill-creator@zcode-plugins-official",
    );
  });

  it("发现期间让出宏任务，定时器能真正执行", async () => {
    const request = await createDiscoveryRequest();
    let timerFired = false;
    const timer = setTimeout(() => {
      timerFired = true;
    }, 0);
    try {
      const outcome = await discoverNodePlugins(request);
      expect(outcome.plugins.length).toBeGreaterThan(0);
      // 修复原因：同步实现里发现全程阻塞，0ms 定时器只能在发现结束后才跑；
      // 异步版必须在发现返回前就让它执行，否则启动预算超时语义不成立。
      expect(timerFired).toBe(true);
    } finally {
      clearTimeout(timer);
    }
  });

  it("取消信号在候选之间生效", async () => {
    const request = await createDiscoveryRequest();
    const controller = new AbortController();
    controller.abort();
    await expect(discoverNodePlugins(request, { signal: controller.signal })).rejects.toThrow(
      "Plugin operation cancelled",
    );
  });

  it("配置停用插件时返回空结果（与同步版同一条早退分支）", async () => {
    const request = await createDiscoveryRequest();
    const disabled: PluginDiscoverRequest = {
      ...request,
      config: { ...request.config, enabled: false },
    };
    expect(await discoverNodePlugins(disabled)).toEqual(discoverNodePluginsSync(disabled));
    expect((await discoverNodePlugins(disabled)).plugins).toEqual([]);
  });
});
