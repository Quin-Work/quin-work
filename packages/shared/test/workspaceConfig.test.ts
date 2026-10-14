import assert from "node:assert/strict";
import test from "node:test";
import {
  parseWorkspaceConfigTopic,
  workspaceConfigDeltaSchema,
  workspaceConfigOptionSchema,
  workspaceConfigSelectValueSchema,
  workspaceConfigSnapshotSchema,
  workspaceConfigStateSchema,
  workspaceConfigTopic,
  workspaceSlashCommandSchema,
} from "../src/luan-protocol-v4/workspace-config.js";

/**
 * workspace 级配置目录 topic（`packages/shared/src/luan-protocol-v4/workspace-config.ts`）的可观察契约。
 *
 * 模块本身没有业务逻辑：两个 topic key 构造/解析函数 + 一组 zod schema——它们是配置目录
 * 与 slash 目录在 host 与 UI 之间的唯一线上闸门。断言按三层：
 *
 * 1. **topic key 是双射但不是全射**：`workspaceConfigTopic` 原样拼接、`parseWorkspaceConfigTopic`
 *    原样切片，两边都不 trim、不折叠斜杠；但空 id 例外——构造得出 `workspace-config/`，
 *    解析却回 `null`，而快照 schema 并不禁止空 `workspaceId`。这是本模块唯一一处 addresing 缺口，
 *    单独钉住以免哪天被当成「实现 bug」顺手改掉。
 * 2. **对象是 strip 不是 strict**：与 v4 里不少模块的 strict 对象不同，这里未知键被**静默剥离**
 *    而不是拒收——读方对 additive 演进不设闸，代价是新字段在 parse 后消失。两侧都断言。
 * 3. **可选字段的缺席 ≠ 空值**：`modelThoughtLevels` 缺席表示能力未知、空数组表示已知无档位；
 *    同时 `null` 不等于缺席（`.optional()` 不收 null），负例里都覆盖。
 *
 * 每个负例都先有同结构的合法基准，并把「被指责的字段 + 原因」一并断言
 * （`failureReasons`）：只断 `success === false` 的话，负例可能因为别的原因失败而假通过。
 */

type ParseLike = { success: boolean; error?: unknown };

/** 失败时被指责的字段与原因（`<字段路径>:<zod code>`），用来把负例钉死在预期的失败上。 */
function failureReasons(result: ParseLike): string[] {
  if (result.success) return ["<success>"];
  const error = result.error as { issues: { path: PropertyKey[]; code: string }[] };
  return error.issues.map(
    (issue) => `${issue.path.map(String).join(".") || "<root>"}:${issue.code}`,
  );
}

/** 合法基准先过：基准自己被拒时把原因打出来，免得负例「因为别的原因」失败而假通过。 */
function assertAccepted(result: ParseLike): void {
  assert.equal(result.success, true, `合法基准被拒：${failureReasons(result).join("，")}`);
}

function without(input: Record<string, unknown>, key: string): Record<string, unknown> {
  const copy = { ...input };
  delete copy[key];
  return copy;
}

/** 最小合法 option：id / name / type / currentValue 四件套。 */
function configOption(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { id: "model", name: "Model", type: "select", currentValue: "gpt-5", ...overrides };
}

/** 最小合法 slash 命令：name 与 description 均必填。 */
function slashCommand(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { name: "clear", description: "清空上下文", ...overrides };
}

/** 最小合法 topic 载荷：两个目录都空。 */
function configState(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { configOptions: [], slashCommands: [], ...overrides };
}

/** 最小合法快照：协议版本 1 + workspace 身份 + host 代际 + 空目录。 */
function configSnapshot(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    protocolVersion: 1,
    workspaceId: "ws-1",
    logEpoch: "epoch-1",
    config: configState(),
    ...overrides,
  };
}

test("topic key 构造：固定前缀加原样拼接的 workspaceId", () => {
  assert.equal(workspaceConfigTopic("ws-1"), "workspace-config/ws-1");
  assert.equal(workspaceConfigTopic("a/b"), "workspace-config/a/b");
  assert.equal(workspaceConfigTopic("团队/工作区"), "workspace-config/团队/工作区");
  // 空 id 也会拼出前缀本身——解析侧拒绝它，见下面「空 workspaceId」那条。
  assert.equal(workspaceConfigTopic(""), "workspace-config/");
});

test("topic key 与 workspaceId 互为逆：含斜杠、空格与中文的 id 都能原样往返", () => {
  for (const workspaceId of ["ws-1", "a/b", "团队/工作区", "ws 1", "..", "ws/子/目录"]) {
    assert.equal(
      parseWorkspaceConfigTopic(workspaceConfigTopic(workspaceId)),
      workspaceId,
      `id=${workspaceId} 往返后应当原样保留`,
    );
  }
  // 不同 id 不共享 key（否则广播会串台）。
  assert.notEqual(workspaceConfigTopic("ws-1"), workspaceConfigTopic("ws-1x"));
  assert.notEqual(
    parseWorkspaceConfigTopic("workspace-config/ws-1"),
    parseWorkspaceConfigTopic("workspace-config/ws-2"),
  );
});

test("解析只认小写前缀，且要求 id 非空", () => {
  // 合法基准先过，后面的 null 才说明问题出在前缀/id 上而不是别处。
  assert.equal(parseWorkspaceConfigTopic("workspace-config/ws-1"), "ws-1");

  assert.equal(parseWorkspaceConfigTopic("workspace-config/"), null);
  assert.equal(parseWorkspaceConfigTopic("workspace-config"), null);
  assert.equal(parseWorkspaceConfigTopic("workspace-configs/ws-1"), null);
  assert.equal(parseWorkspaceConfigTopic("xworkspace-config/ws-1"), null);
  assert.equal(parseWorkspaceConfigTopic("/workspace-config/ws-1"), null);
  assert.equal(parseWorkspaceConfigTopic("WORKSPACE-CONFIG/ws-1"), null);
  assert.equal(parseWorkspaceConfigTopic(""), null);
});

test("解析不做 trim 与规范化：空白与重复斜杠原样落在 id 里", () => {
  assert.equal(parseWorkspaceConfigTopic("workspace-config/ws-1"), "ws-1");
  assert.equal(parseWorkspaceConfigTopic("workspace-config/ ws-1 "), " ws-1 ");
  assert.equal(parseWorkspaceConfigTopic("workspace-config/ "), " ");
  assert.equal(parseWorkspaceConfigTopic("workspace-config/\t"), "\t");
  assert.equal(parseWorkspaceConfigTopic("workspace-config//ws-1"), "/ws-1");
});

test("空 workspaceId：快照 schema 放行，但 topic 层无法寻址", () => {
  assertAccepted(workspaceConfigSnapshotSchema.safeParse(configSnapshot()));

  // 字符串字段没有最小长度约束：空 workspaceId 与空 logEpoch 都算合法快照。
  const emptyIds = configSnapshot({ workspaceId: "", logEpoch: "" });
  assert.equal(workspaceConfigSnapshotSchema.safeParse(emptyIds).success, true);
  assert.equal(workspaceConfigSnapshotSchema.parse(emptyIds).workspaceId, "");

  // 但它拼出来的 topic key 解析不回来——这一对不对称是本模块的已知缺口。
  assert.equal(workspaceConfigTopic(""), "workspace-config/");
  assert.equal(parseWorkspaceConfigTopic(workspaceConfigTopic("")), null);
});

test("合法快照基准：configOptions 与 slashCommands 全量就位端到端通过", () => {
  const snapshotInput = configSnapshot({
    config: configState({
      configOptions: [
        configOption({
          description: "模型选择",
          category: "model",
          currentValue: "gpt-5",
          options: [
            {
              value: "gpt-5",
              name: "GPT-5",
              description: "旗舰",
              origin: "native",
              modelProviderId: "openai",
              modelProviderName: "OpenAI",
              modelThoughtLevels: ["low", "high"],
              modelDefaultThoughtLevel: "low",
            },
            { value: "claude", name: "Claude", origin: "injected" },
          ],
        }),
        { id: "sandbox", name: "沙箱", type: "boolean", currentValue: true },
      ],
      slashCommands: [
        slashCommand({ inputHint: "/clear", source: "builtin" }),
        slashCommand({ name: "review", description: "代码审查", source: "custom" }),
      ],
    }),
  });

  assertAccepted(workspaceConfigSnapshotSchema.safeParse(snapshotInput));

  const parsed = workspaceConfigSnapshotSchema.parse(snapshotInput);
  assert.equal(parsed.config.configOptions[0]?.currentValue, "gpt-5");
  assert.equal(parsed.config.configOptions[0]?.options?.[0]?.modelDefaultThoughtLevel, "low");
  assert.deepEqual(parsed.config.configOptions[0]?.options?.[0]?.modelThoughtLevels, [
    "low",
    "high",
  ]);
  assert.equal(parsed.config.configOptions[1]?.currentValue, true);
  assert.equal(parsed.config.slashCommands[0]?.source, "builtin");
  assert.equal(parsed.config.slashCommands[1]?.name, "review");
});

test("未知字段被静默剥离而不是拒收：读方对 additive 演进不设闸", () => {
  assertAccepted(workspaceConfigSnapshotSchema.safeParse(configSnapshot()));

  const withFuture = configSnapshot({ futureField: 1 });
  assert.equal(workspaceConfigSnapshotSchema.safeParse(withFuture).success, true);
  const parsed = workspaceConfigSnapshotSchema.parse(withFuture);
  assert.deepEqual(Object.keys(parsed), ["protocolVersion", "workspaceId", "logEpoch", "config"]);
  assert.equal("futureField" in parsed, false);

  // 剥离是逐层的：嵌套的 select value 与 option 上的未知键同样不会留在结果里。
  assert.deepEqual(
    Object.keys(
      workspaceConfigSelectValueSchema.parse({
        value: "gpt-5",
        name: "GPT-5",
        futureField: 1,
        modelThoughtLevels: [],
      }),
    ),
    ["value", "name", "modelThoughtLevels"],
  );
  assert.deepEqual(
    Object.keys(workspaceConfigOptionSchema.parse(configOption({ futureField: 1 }))),
    ["id", "name", "type", "currentValue"],
  );
});

test("可选字段缺席与空数组不同义：modelThoughtLevels 缺席即 undefined", () => {
  const minimal = workspaceConfigSelectValueSchema.safeParse({ value: "gpt-5", name: "GPT-5" });
  assertAccepted(minimal);
  assert.equal(
    workspaceConfigSelectValueSchema.parse({ value: "gpt-5", name: "GPT-5" }).modelThoughtLevels,
    undefined,
  );

  const knownNone = workspaceConfigSelectValueSchema.parse({
    value: "gpt-5",
    name: "GPT-5",
    modelThoughtLevels: [],
  });
  assert.equal(Array.isArray(knownNone.modelThoughtLevels), true);
  assert.deepEqual(knownNone.modelThoughtLevels, []);

  const full = workspaceConfigSelectValueSchema.parse({
    value: "gpt-5",
    name: "GPT-5",
    origin: "native",
    modelProviderId: "openai",
    modelProviderName: "OpenAI",
    modelThoughtLevels: ["low"],
    modelDefaultThoughtLevel: "low",
  });
  assert.equal(full.origin, "native");
  assert.equal(full.modelProviderId, "openai");
  assert.equal(full.modelProviderName, "OpenAI");

  // 负例：档位表只收字符串，来源只收 native / injected。
  assert.deepEqual(
    failureReasons(
      workspaceConfigSelectValueSchema.safeParse({
        value: "gpt-5",
        name: "GPT-5",
        modelThoughtLevels: [1],
      }),
    ),
    ["modelThoughtLevels.0:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(
      workspaceConfigSelectValueSchema.safeParse({
        value: "gpt-5",
        name: "GPT-5",
        origin: "plugin",
      }),
    ),
    ["origin:invalid_value"],
  );
  assert.deepEqual(
    failureReasons(workspaceConfigSelectValueSchema.safeParse({ value: 1, name: "GPT-5" })),
    ["value:invalid_type"],
  );
});

test("option 的 type 与 currentValue 是闭合集合：合法基准先过，越界一格被拒", () => {
  assertAccepted(workspaceConfigOptionSchema.safeParse(configOption()));
  assertAccepted(
    workspaceConfigOptionSchema.safeParse({
      id: "sandbox",
      name: "沙箱",
      type: "boolean",
      currentValue: true,
    }),
  );
  // 空 options 数组合法：catalog 已知没有候选项。
  assertAccepted(workspaceConfigOptionSchema.safeParse(configOption({ options: [] })));

  assert.deepEqual(
    failureReasons(workspaceConfigOptionSchema.safeParse(configOption({ type: "multi" }))),
    ["type:invalid_value"],
  );
  assert.deepEqual(
    failureReasons(workspaceConfigOptionSchema.safeParse(configOption({ currentValue: 3 }))),
    ["currentValue:invalid_union"],
  );
  assert.deepEqual(
    failureReasons(
      workspaceConfigOptionSchema.safeParse({ id: "model", name: "Model", type: "select" }),
    ),
    ["currentValue:invalid_union"],
  );
  assert.deepEqual(
    failureReasons(workspaceConfigOptionSchema.safeParse(without(configOption(), "id"))),
    ["id:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(
      workspaceConfigOptionSchema.safeParse(configOption({ options: [{ value: "x" }] })),
    ),
    ["options.0.name:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(workspaceConfigOptionSchema.safeParse(configOption({ options: null }))),
    ["options:invalid_type"],
  );
});

test("slash 命令 description 必填，null 与缺席同样非法", () => {
  assertAccepted(workspaceSlashCommandSchema.safeParse(slashCommand()));
  assertAccepted(
    workspaceSlashCommandSchema.safeParse(slashCommand({ source: "custom", inputHint: "/x" })),
  );
  // 边界：空描述是合法字符串（只是没有信息量），不是「缺省」。
  assertAccepted(workspaceSlashCommandSchema.safeParse(slashCommand({ description: "" })));

  assert.deepEqual(failureReasons(workspaceSlashCommandSchema.safeParse({ name: "clear" })), [
    "description:invalid_type",
  ]);
  assert.deepEqual(
    failureReasons(workspaceSlashCommandSchema.safeParse(slashCommand({ description: null }))),
    ["description:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(workspaceSlashCommandSchema.safeParse(slashCommand({ description: 1 }))),
    ["description:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(workspaceSlashCommandSchema.safeParse(slashCommand({ inputHint: null }))),
    ["inputHint:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(workspaceSlashCommandSchema.safeParse(slashCommand({ source: "plugin" }))),
    ["source:invalid_value"],
  );
});

test("快照：protocolVersion 只认字面量 1，config 必须整体就位", () => {
  assertAccepted(workspaceConfigSnapshotSchema.safeParse(configSnapshot()));

  assert.deepEqual(
    failureReasons(workspaceConfigSnapshotSchema.safeParse(configSnapshot({ protocolVersion: 2 }))),
    ["protocolVersion:invalid_value"],
  );
  assert.deepEqual(
    failureReasons(
      workspaceConfigSnapshotSchema.safeParse(configSnapshot({ protocolVersion: "1" })),
    ),
    ["protocolVersion:invalid_value"],
  );
  assert.deepEqual(
    failureReasons(workspaceConfigSnapshotSchema.safeParse(without(configSnapshot(), "config"))),
    ["config:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(workspaceConfigSnapshotSchema.safeParse(configSnapshot({ config: null }))),
    ["config:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(workspaceConfigSnapshotSchema.safeParse(configSnapshot({ workspaceId: 7 }))),
    ["workspaceId:invalid_type"],
  );
});

test("topic 载荷需要两个目录同时就位：整体替换，不做字段级增量", () => {
  assertAccepted(workspaceConfigStateSchema.safeParse(configState()));
  assertAccepted(workspaceConfigSnapshotSchema.safeParse(configSnapshot()));

  assert.deepEqual(
    failureReasons(workspaceConfigStateSchema.safeParse(without(configState(), "slashCommands"))),
    ["slashCommands:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(workspaceConfigStateSchema.safeParse(configState({ configOptions: {} }))),
    ["configOptions:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(
      workspaceConfigStateSchema.safeParse(
        configState({ configOptions: [configOption({ id: 1 })] }),
      ),
    ),
    ["configOptions.0.id:invalid_type"],
  );
});

test("delta 只有 config.updated 一个 op：未知 op 被拒且 safeParse 不抛异常", () => {
  const delta = { op: "config.updated", config: configState({ configOptions: [configOption()] }) };
  assertAccepted(workspaceConfigDeltaSchema.safeParse(delta));
  assert.equal(workspaceConfigDeltaSchema.parse(delta).op, "config.updated");

  // 新版本写方发来的未知 op 必须走「判失败」而不是「抛异常」，否则读方的解码循环会崩。
  assert.doesNotThrow(() => {
    workspaceConfigDeltaSchema.safeParse({ op: "config.deleted" });
  });
  assert.deepEqual(failureReasons(workspaceConfigDeltaSchema.safeParse({ op: "config.deleted" })), [
    "op:invalid_union",
  ]);
  assert.deepEqual(
    failureReasons(
      workspaceConfigDeltaSchema.safeParse({ op: "CONFIG.UPDATED", config: delta.config }),
    ),
    ["op:invalid_union"],
  );
  assert.deepEqual(failureReasons(workspaceConfigDeltaSchema.safeParse({ config: delta.config })), [
    "op:invalid_union",
  ]);
  assert.deepEqual(
    failureReasons(workspaceConfigDeltaSchema.safeParse({ op: 1, config: delta.config })),
    ["op:invalid_union"],
  );
  assert.deepEqual(failureReasons(workspaceConfigDeltaSchema.safeParse({ op: "config.updated" })), [
    "config:invalid_type",
  ]);
  assert.deepEqual(
    failureReasons(workspaceConfigDeltaSchema.safeParse({ op: "config.updated", config: null })),
    ["config:invalid_type"],
  );
  assert.deepEqual(failureReasons(workspaceConfigDeltaSchema.safeParse("config.updated")), [
    "<root>:invalid_type",
  ]);
});
