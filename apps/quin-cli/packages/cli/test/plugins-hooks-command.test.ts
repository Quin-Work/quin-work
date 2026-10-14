import assert from "node:assert/strict";
import test from "node:test";

import { runPluginsCommand } from "../src/plugins-command.js";
import type { PluginsCommandDependencies } from "../src/plugins-command-shared.js";

/**
 * `quin plugins hooks trust|revoke`（PRD-Quin-Work.md FR-6.12 的命令层）。
 *
 * 这一层要守的是三件边界（判定本身在 contracts 的用例里）：
 *   ① 授权动作**必须把将要执行的命令打印出来**——用户是在授权"这些命令可以在这台机器上跑"，
 *      验收标准写的就是"展示将要执行的命令"，它不能只是事后的文档；
 *   ② **工作区 scope 被拒绝**：工作区配置随仓库分发，不能替用户授权执行本地命令；
 *   ③ 用法错误（少参数、乱动作）走 usage 错误，不去碰配置。
 */

const HOOKS = [
  {
    command: "node",
    args: ["hooks/scan.mjs", "--strict"],
    event: "PreToolUse" as const,
    matcher: "Bash",
    runnable: false,
    sourcePath: "/plugins/acme/hooks.json",
    type: "command" as const,
  },
];

const PLUGIN = {
  dataPath: "/data/acme",
  declaredMcpServerNames: [],
  enabled: true,
  hookDetails: HOOKS,
  hookTrusted: true,
  id: "acme@third-party",
  manifestPath: "/plugins/acme/plugin.json",
  marketplace: "third-party",
  mcpServerNames: [],
  name: "acme",
  rootPath: "/plugins/acme",
};

function captureContext() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    ctx: {
      stderr: { write: (chunk: string) => err.push(chunk) },
      stdout: { write: (chunk: string) => out.push(chunk) },
    } as never,
    stderr: () => err.join(""),
    stdout: () => out.join(""),
  };
}

function depsWith(
  calls: Array<{ plugin: string; trusted: boolean }>,
  overrides: Partial<PluginsCommandDependencies> = {},
): PluginsCommandDependencies {
  return {
    setPluginHookTrust: async (input: never) => {
      const typed = input as unknown as { plugin: string; trusted: boolean };
      calls.push({ plugin: typed.plugin, trusted: typed.trusted });
      return { hooks: HOOKS, path: "/home/u/.quin/config.json", plugin: PLUGIN, trusted: typed.trusted };
    },
    ...overrides,
  } as unknown as PluginsCommandDependencies;
}

test("trust：写入授权，并把将要执行的命令逐条打印出来", async () => {
  const calls: Array<{ plugin: string; trusted: boolean }> = [];
  const { ctx, stdout } = captureContext();

  const code = await runPluginsCommand(ctx, {} as never, depsWith(calls), ["hooks", "trust", "acme"]);

  assert.equal(code, 0);
  assert.deepEqual(calls, [{ plugin: "acme", trusted: true }]);
  const text = stdout();
  assert.match(text, /Authorized hooks for plugin acme@third-party/);
  assert.match(text, /node hooks\/scan\.mjs --strict/, "必须展示将要执行的命令");
  assert.match(text, /\[PreToolUse\]/);
});

test("revoke：写入撤销；即使没有任何 hook 也给出可读结论", async () => {
  const calls: Array<{ plugin: string; trusted: boolean }> = [];
  const { ctx, stdout } = captureContext();

  const code = await runPluginsCommand(ctx, {} as never, depsWith(calls), [
    "hooks",
    "revoke",
    "acme",
  ]);

  assert.equal(code, 0);
  assert.deepEqual(calls, [{ plugin: "acme", trusted: false }]);
  assert.match(stdout(), /Revoked hooks for plugin acme@third-party/);
});

test("--json：输出结构化结果（含 trusted 与 hook 明细），供界面/脚本消费", async () => {
  const calls: Array<{ plugin: string; trusted: boolean }> = [];
  const { ctx, stdout } = captureContext();

  await runPluginsCommand(ctx, { json: true } as never, depsWith(calls), [
    "hooks",
    "trust",
    "acme",
  ]);

  const parsed = JSON.parse(stdout()) as {
    hooks: Array<{ command: string }>;
    trusted: boolean;
  };
  assert.equal(parsed.trusted, true);
  assert.equal(parsed.hooks[0]?.command, "node");
});

test("工作区 scope 被拒绝：仓库不能替用户授权执行本地命令", async () => {
  const calls: Array<{ plugin: string; trusted: boolean }> = [];
  const { ctx, stderr } = captureContext();

  // `-s/--scope` 由全局旗标解析器收集后经第 5 个参数传入（与 `plugins enable` 同路径）。
  const code = await runPluginsCommand(ctx, {} as never, depsWith(calls), ["hooks", "trust", "acme"], {
    scope: "project",
  });

  assert.equal(code, 1);
  assert.deepEqual(calls, [], "拒绝时必须还没碰配置");
  assert.match(stderr(), /workspace scope/);
});

test("用法错误（动作缺失/动作非法/缺插件名）走 usage 错误，不写配置", async () => {
  for (const args of [
    ["hooks"],
    ["hooks", "trust"],
    ["hooks", "approve", "acme"],
  ]) {
    const calls: Array<{ plugin: string; trusted: boolean }> = [];
    const { ctx, stderr } = captureContext();
    const code = await runPluginsCommand(ctx, {} as never, depsWith(calls), args);
    assert.equal(code, 1, `${args.join(" ")} 应当失败`);
    assert.deepEqual(calls, [], `${args.join(" ")} 不应写配置`);
    assert.match(stderr(), /Usage: quin plugins hooks trust\|revoke/);
  }
});
