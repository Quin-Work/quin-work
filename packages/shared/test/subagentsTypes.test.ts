import assert from "node:assert/strict";
import test from "node:test";

import type { AgentScope } from "../src/subagents-types.js";
import {
  createAgentStateId,
  createPluginAgentStateId,
  parsePluginSubagentModelSelectionOverrides,
} from "../src/subagents-types.js";

/**
 * `subagents-types.ts` 上真正的运行时契约。文件里其余成员都是纯类型（`AgentSummary`、
 * `SubAgentConfig`、各 params、颜色/权限枚举等），编译后不留值，只能在消费方签名里体现。
 * 能被执行的只有三个值成员，它们共同决定 `agents-state.json` 的键与内容：
 *
 * 1. **`parsePluginSubagentModelSelectionOverrides`** 是插件模型覆盖的正式 reader
 *    （services 与 CLI bootstrap 共用）。状态文件是用户可手改的 JSON，reader 必须把
 *    任意损坏输入吃成空覆盖，而不是抛错或让脏值进入执行链路。
 * 2. **`createPluginAgentStateId` / `createAgentStateId`** 产出的字符串是持久化键本身，
 *    键一旦变化，用户已有的覆盖就会全部失配 —— 字面拼法（前缀、分隔符、大小写归一
 *    只作用在名字上）就是契约。
 */

const LEGAL_SELECTION = { providerId: "glm", modelId: "glm-4.6" } as const;

test("插件模型覆盖解析：合法的 plugin 条目连同档位一起保留", () => {
  const plain = parsePluginSubagentModelSelectionOverrides({
    "plugin:acme@official:explore": LEGAL_SELECTION,
  });
  assert.deepEqual(plain, {
    "plugin:acme@official:explore": { providerId: "glm", modelId: "glm-4.6" },
  });
  assert.deepEqual(Object.keys(plain), ["plugin:acme@official:explore"]);

  const withLevel = parsePluginSubagentModelSelectionOverrides({
    "plugin:acme@official:explore": {
      providerId: "glm",
      modelId: "glm-4.6",
      options: { reasoningLevel: " high " },
    },
    "plugin:acme@official:reviewer": { providerId: "anthropic", modelId: "claude-sonnet-4-5" },
  });
  assert.deepEqual(withLevel, {
    "plugin:acme@official:explore": {
      providerId: "glm",
      modelId: "glm-4.6",
      options: { reasoningLevel: "high" },
    },
    "plugin:acme@official:reviewer": { providerId: "anthropic", modelId: "claude-sonnet-4-5" },
  });
});

test("插件模型覆盖解析：选择会被 trim 归一，且再解析一次结果不变", () => {
  const padded = parsePluginSubagentModelSelectionOverrides({
    "plugin:acme@official:explore": {
      providerId: "  glm  ",
      modelId: "  glm-4.6  ",
      options: { reasoningLevel: " high " },
    },
  });
  assert.deepEqual(padded, {
    "plugin:acme@official:explore": {
      providerId: "glm",
      modelId: "glm-4.6",
      options: { reasoningLevel: "high" },
    },
  });

  assert.deepEqual(
    parsePluginSubagentModelSelectionOverrides(padded),
    padded,
    "reader 结果写回状态文件后必须原样读回，否则每次启动都会重写同一份覆盖",
  );
});

test("插件模型覆盖解析：非 plugin 前缀的键被丢弃，同批合法条目不受影响", () => {
  const parsed = parsePluginSubagentModelSelectionOverrides({
    "plugin:acme@official:explore": LEGAL_SELECTION,
    "Plugin:acme@official:explore": LEGAL_SELECTION,
    "general-purpose": LEGAL_SELECTION,
    Explore: LEGAL_SELECTION,
    "user:workspace:explore": LEGAL_SELECTION,
  });

  assert.deepEqual(
    Object.keys(parsed),
    ["plugin:acme@official:explore"],
    "内置名与其它 id 形状的键由各自的 reader 处理；这里只认 plugin: 前缀，且前缀大小写敏感",
  );
  assert.deepEqual(parsed["plugin:acme@official:explore"], LEGAL_SELECTION);
});

test("插件模型覆盖解析：形状非法的选择被丢弃，合法条目仍在", () => {
  const parsed = parsePluginSubagentModelSelectionOverrides({
    "plugin:acme@official:ok": LEGAL_SELECTION,
    "plugin:acme@official:options-undefined": { ...LEGAL_SELECTION, options: undefined },
    "plugin:acme@official:extra-top-key": { ...LEGAL_SELECTION, notes: "手改留下的字段" },
    "plugin:acme@official:unknown-option": { ...LEGAL_SELECTION, options: { level: "high" } },
    "plugin:acme@official:null-options": { ...LEGAL_SELECTION, options: null },
    "plugin:acme@official:blank-provider": { providerId: "   ", modelId: "glm-4.6" },
    "plugin:acme@official:blank-model": { providerId: "glm", modelId: "   " },
    "plugin:acme@official:blank-reasoning": {
      ...LEGAL_SELECTION,
      options: { reasoningLevel: "   " },
    },
    "plugin:acme@official:number-provider": { providerId: 7, modelId: "glm-4.6" },
    "plugin:acme@official:array-value": [LEGAL_SELECTION],
    "plugin:acme@official:null-value": null,
    "plugin:acme@official:string-value": "glm/glm-4.6",
  });

  assert.deepEqual(Object.keys(parsed).sort(), [
    "plugin:acme@official:ok",
    "plugin:acme@official:options-undefined",
  ]);
  assert.deepEqual(parsed["plugin:acme@official:ok"], LEGAL_SELECTION);
  assert.equal(
    parsed["plugin:acme@official:options-undefined"].options,
    undefined,
    "显式的 options: undefined 仍然算合法选择（等同未设置档位）",
  );
});

test("插件模型覆盖解析：非对象输入一律退化为空覆盖，不抛错", () => {
  const notRecords: readonly [string, unknown][] = [
    ["undefined", undefined],
    ["null", null],
    ["字符串", "plugin:acme@official:explore"],
    ["数字", 42],
    ["布尔", true],
    ["数组", [{ providerId: "glm", modelId: "glm-4.6" }]],
    ["Map", new Map([["plugin:acme@official:explore", LEGAL_SELECTION]])],
    ["空对象", {}],
  ];

  for (const [label, input] of notRecords) {
    const parsed = parsePluginSubagentModelSelectionOverrides(input);
    assert.deepEqual(parsed, {}, `输入为${label}时必须给出空覆盖，让调用方回落到默认模型`);
    assert.equal(Object.keys(parsed).length, 0);
  }
});

test("插件模型覆盖解析：返回新对象、不改动入参，并保持普通 JSON 对象形状", () => {
  const input = {
    "plugin:acme@official:explore": { providerId: "  glm ", modelId: "glm-4.6" },
    "plugin:acme@official:__proto__": { providerId: "anthropic", modelId: "claude-sonnet-4-5" },
  };
  const before = structuredClone(input);

  const parsed = parsePluginSubagentModelSelectionOverrides(input);
  assert.deepEqual(input, before, "reader 不应回写调用方对象");
  assert.deepEqual(Object.keys(parsed).sort(), [
    "plugin:acme@official:__proto__",
    "plugin:acme@official:explore",
  ]);

  input["plugin:acme@official:explore"].providerId = "被调用方改掉了";
  assert.equal(
    parsed["plugin:acme@official:explore"].providerId,
    "glm",
    "解析结果与调用方对象解耦，之后的手改不会污染已读到的覆盖",
  );

  assert.equal(Object.getPrototypeOf(parsed), Object.prototype);
  assert.equal(
    Object.hasOwn(parsed, "plugin:acme@official:__proto__"),
    true,
    "形如 __proto__ 的键必须落成普通自有属性，而不是改动原型链",
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(parsed)),
    parsed,
    "结果要能原样写进 agents-state.json 再读回",
  );
});

test("createPluginAgentStateId 生成 plugin:<插件 id>:<小写裸名>", () => {
  assert.equal(
    createPluginAgentStateId("acme@official", "Explore"),
    "plugin:acme@official:explore",
  );
  assert.equal(
    createPluginAgentStateId("acme@official", "general-purpose"),
    "plugin:acme@official:general-purpose",
  );

  const key = createPluginAgentStateId("acme@official", "Explore");
  assert.equal(createPluginAgentStateId("acme@official", "Explore"), key, "同输入必须稳定同键");
  assert.equal(
    createPluginAgentStateId("acme@official", "EXPLORE"),
    key,
    "frontmatter 里的大小写不同不能分裂成两个覆盖键",
  );
  assert.equal(createPluginAgentStateId("acme@official", "Explore").startsWith("plugin:"), true);
});

test("createPluginAgentStateId 只归一化裸名，pluginId 原样入键", () => {
  assert.equal(
    createPluginAgentStateId("acme@official", "  Explore  "),
    "plugin:acme@official:explore",
  );
  assert.equal(
    createPluginAgentStateId("acme@official", "\tExplore\n"),
    "plugin:acme@official:explore",
  );

  assert.equal(
    createPluginAgentStateId(" Acme@Official ", "Explore"),
    "plugin: Acme@Official :explore",
    "pluginId 不 trim 不小写：带空白或大小写不一致的插件 id 会拼出对不上的键",
  );
  assert.equal(
    createPluginAgentStateId("acme@official", "   "),
    "plugin:acme@official:",
    "裸名为空白时不报错，键以冒号结尾",
  );

  assert.notEqual(
    createPluginAgentStateId("acme@official", "explore"),
    createPluginAgentStateId("other@official", "explore"),
  );
  assert.notEqual(
    createPluginAgentStateId("acme@official", "explore"),
    createPluginAgentStateId("acme@official", "reviewer"),
  );
});

test("createPluginAgentStateId 产出的键正是覆盖解析器接受的键", () => {
  const key = createPluginAgentStateId("acme@official", "Explore");
  const parsed = parsePluginSubagentModelSelectionOverrides({
    [key]: LEGAL_SELECTION,
  });

  assert.deepEqual(Object.keys(parsed), [key]);
});

test("createAgentStateId 生成 <source>:<scope>:<小写名字>", () => {
  assert.equal(
    createAgentStateId({ name: "general-purpose", scope: "built-in", source: "built-in" }),
    "built-in:built-in:general-purpose",
  );
  assert.equal(
    createAgentStateId({ name: "Explore", scope: "workspace", source: "user" }),
    "user:workspace:explore",
  );
  assert.equal(
    createAgentStateId({ name: "reviewer", scope: "user", source: "plugin" }),
    "plugin:user:reviewer",
  );

  const key = createAgentStateId({ name: "Explore", scope: "workspace", source: "user" });
  assert.equal(
    createAgentStateId({ name: "Explore", scope: "workspace", source: "user" }),
    key,
    "同一份状态文件每次读取必须落到同一个键",
  );
});

test("createAgentStateId 只归一化名字：大小写与空白统一，source 与 scope 原样透传", () => {
  assert.equal(
    createAgentStateId({ name: "  Explore  ", scope: "workspace", source: "user" }),
    "user:workspace:explore",
  );
  assert.equal(
    createAgentStateId({ name: "ExPlOrE", scope: "user", source: "user" }),
    "user:user:explore",
  );
  assert.equal(
    createAgentStateId({ name: "   ", scope: "user", source: "user" }),
    "user:user:",
    "纯空白名字不报错也不回退，键以冒号结尾",
  );

  assert.equal(
    createAgentStateId({ name: "x", scope: "bogus" as AgentScope, source: "user" }),
    "user:bogus:x",
    "scope 只有类型约束：越界值不会被静默改写，也不会补默认值",
  );

  assert.notEqual(
    createAgentStateId({ name: "explore", scope: "user", source: "user" }),
    createAgentStateId({ name: "explore", scope: "workspace", source: "user" }),
  );
  assert.notEqual(
    createAgentStateId({ name: "explore", scope: "user", source: "user" }),
    createAgentStateId({ name: "explore", scope: "user", source: "plugin" }),
  );
});

test("运行时导出面只有三个值成员，其余导出都只是类型", async () => {
  const moduleNamespace = (await import("../src/subagents-types.js")) as unknown as Record<
    string,
    unknown
  >;

  for (const valueName of [
    "parsePluginSubagentModelSelectionOverrides",
    "createPluginAgentStateId",
    "createAgentStateId",
  ]) {
    assert.equal(typeof moduleNamespace[valueName], "function", `「${valueName}」应是运行时函数`);
  }

  for (const typeOnlyName of [
    "AgentSummary",
    "AgentDiagnostic",
    "AgentsListResult",
    "SubAgentConfig",
    "AgentCreateParams",
    "BuiltInSubagentModelSelectionOverrides",
    "PluginSubagentModelSelectionOverrides",
  ]) {
    assert.equal(
      Object.hasOwn(moduleNamespace, typeOnlyName),
      false,
      `「${typeOnlyName}」是纯类型导出，消费者只能用 import type 引入`,
    );
  }
});
