import assert from "node:assert/strict";
import test from "node:test";

import {
  type QuinCommand,
  type PluginCommand,
  type UserCommand,
  isPluginCommand,
  isUserCommand,
} from "../src/command-types.js";

/**
 * `command-types.ts` 里真正能被执行的契约。
 *
 * 该文件绝大多数名字是纯类型（`CommandInfo`/`UserCommand`/`PluginCommand`/
 * `CommandConfig` 等），编译后不留值；运行时只有两个判别器：
 * `isUserCommand`、`isPluginCommand`。
 *
 * 它们在 UI 里被当作「用户命令 / 插件命令」的唯一分派依据
 * （`CommandsSection`、`CommandCard`、`pluginCapabilityProjection` 都直接
 * `filter` 或三元分派），所以断言盯的是三件事：
 *
 * 1. **合法样本先过关**：完整 user / plugin 命令各自只被自己的判别器接受；
 * 2. **互斥且穷尽**：任何一条 `QuinCommand` 恰好命中一个判别器，
 *    否则分派会漏掉或重复计数；
 * 3. **判别式只看 `source`**：其余字段残缺、大小写变体、陌生来源、
 *    空值各自的真实结果（含抛错）都钉住，避免调用方把它当校验器用。
 */

/** 完整的用户命令样本：字段按 `UserCommand` 的真实形状给全（含 location）。 */
const userCommand: UserCommand = {
  id: "user-command-review",
  source: "user",
  name: "review",
  prompt: "/review",
  content: "# review",
  filePath: "/home/me/.quin/commands/review.md",
  description: "审查当前改动",
  argumentHint: "[path]",
  agentSource: "quinAgent",
  location: {
    source: "quin",
    scope: "user",
    directoryPath: "/home/me/.quin/commands",
  },
  enabled: true,
  scope: "global",
};

/** 完整的插件命令样本：`PluginCommand` 比 `UserCommand` 多插件三元组、无 agentSource。 */
const pluginCommand: PluginCommand = {
  id: "plugin-command-ops-deploy",
  source: "plugin",
  name: "ops:deploy",
  prompt: "/ops:deploy",
  content: "# deploy",
  filePath: "/home/me/.quin/plugins/ops/commands/deploy.md",
  description: "部署到预发",
  argumentHint: "[env]",
  enabled: true,
  pluginName: "ops",
  pluginMarketplace: "internal-marketplace",
  pluginEnabled: true,
  scope: "global",
};

test("合法基准样本：完整的用户命令与插件命令分别被自己的判别器接受", () => {
  assert.equal(isUserCommand(userCommand), true);
  assert.equal(isPluginCommand(userCommand), false);

  assert.equal(isPluginCommand(pluginCommand), true);
  assert.equal(isUserCommand(pluginCommand), false);
});

test("判别器互斥且穷尽：同一条命令恰好命中一个判别器", () => {
  const commands: QuinCommand[] = [
    userCommand,
    { ...userCommand, id: "user-command-disabled", enabled: false },
    { ...userCommand, id: "user-command-project", scope: "project", projectPath: "/repo" },
    pluginCommand,
    { ...pluginCommand, id: "plugin-command-disabled", enabled: false },
    { ...pluginCommand, id: "plugin-command-off", pluginEnabled: false },
  ];

  for (const command of commands) {
    const hit = Number(isUserCommand(command)) + Number(isPluginCommand(command));
    assert.equal(hit, 1, `${command.id} 应当恰好命中一个判别器`);
  }

  // UI 侧的真实用法：两次 filter 分别取出两个子集，且并集不重不漏。
  const users = commands.filter(isUserCommand);
  const plugins = commands.filter(isPluginCommand);
  assert.equal(users.length, 3);
  assert.equal(plugins.length, 3);
  assert.deepEqual(
    [...users, ...plugins].map((command) => command.id).sort(),
    commands.map((command) => command.id).sort(),
  );
});

test("判别只依据 source 判别式，其余字段残缺不影响判定", () => {
  // 只有判别式的对象（缺 name/prompt/content/filePath 等）仍被判为对应类型。
  assert.equal(isUserCommand({ source: "user" } as unknown as QuinCommand), true);
  assert.equal(isPluginCommand({ source: "plugin" } as unknown as QuinCommand), true);

  // 反过来，字段齐全但 source 换掉时，判定跟着 source 走而不是跟着字段走：
  // plugin 形状 + source=user 即为用户命令，user 形状 + source=plugin 即为插件命令。
  const pluginShapedWithUserSource = { ...pluginCommand, source: "user" } as unknown as QuinCommand;
  assert.equal(isUserCommand(pluginShapedWithUserSource), true);
  assert.equal(isPluginCommand(pluginShapedWithUserSource), false);

  const userShapedWithPluginSource = { ...userCommand, source: "plugin" } as unknown as QuinCommand;
  assert.equal(isPluginCommand(userShapedWithPluginSource), true);
  assert.equal(isUserCommand(userShapedWithPluginSource), false);
});

test("负例：未知 source 两个判别器都不接受，且原因是 source 而非结构", () => {
  const baseline = { ...userCommand };
  // 先证明同结构的合法输入能通过，否则下面的 false 可能来自别的原因。
  assert.equal(isUserCommand(baseline), true);

  for (const source of ["USER", "User", "users", "quin", "plugin ", ""]) {
    const candidate = { ...userCommand, source } as unknown as QuinCommand;
    assert.equal(isUserCommand(candidate), false, `source=${source} 不该被判为用户命令`);
    assert.equal(isPluginCommand(candidate), false, `source=${source} 不该被判为插件命令`);
  }
});

test("空值不兜底：null 与 undefined 直接抛 TypeError，调用方不能盲 filter", () => {
  for (const value of [null, undefined]) {
    assert.throws(() => isUserCommand(value as unknown as QuinCommand), TypeError);
    assert.throws(() => isPluginCommand(value as unknown as QuinCommand), TypeError);
  }
});

test("运行时导出面只有两个判别函数：其余名字都是纯类型", async () => {
  const runtimeModule = await import("../src/command-types.js");
  assert.deepEqual(Object.keys(runtimeModule).sort(), ["isPluginCommand", "isUserCommand"]);
  assert.equal(typeof runtimeModule.isUserCommand, "function");
  assert.equal(typeof runtimeModule.isPluginCommand, "function");
});
