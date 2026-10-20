import assert from "node:assert/strict";
import test from "node:test";
import {
  quinMessageWithPartsSchema,
  quinSessionSettingsStateSchema,
  type QuinMessageWithParts,
  type QuinSessionSettingsState,
} from "@quin/shared";
import {
  MODEL_CONFIG_ID,
  MODE_CONFIG_ID,
  THOUGHT_LEVEL_CONFIG_ID,
  formatModelPickerValue,
  formatTaskMetaModelSelectionFromSnapshot,
  getQuinAgentAvailableModes,
  normalizeAvailableQuinMode,
  settingsToConfigOptions,
} from "../src/agent-runtime/quinConfigOptions.js";

/**
 * Agent runtime 会话配置选单的投影面（`quinConfigOptions.ts`）。
 *
 * 这一层是两个边界：UI/configOptions 的**展示态**，以及 task meta 的**历史恢复 hint**。
 * 它们都只输出字符串，出错时不会抛异常，只会在用户界面上悄悄显示成另一个东西，
 * 所以这里钉住三类不变量：
 *
 * 1. **展示格式**：模型展示值用 `providerId/modelId[$档位]`，`$` 是唯一档位分隔符——
 *    如果退回冒号，OpenRouter 的 `:free` 模型 ID 会在草稿选择时被静默截断。
 * 2. **事实源唯一**：mode 白名单只有 shared 一份，四项 `build/edit/plan/yolo` 都要在，
 *    edit 缺席就会把用户刚选的模式覆盖回 build。
 * 3. **恢复优先级**：task meta 取**最近一条消息实际用的模型**，而不是 settings 里的默认值。
 */

const SESSION_ID = "sess-quin-config-options";

/** 模型选项在协议里必须带完整 properties；测试只关心 reasoning 投影，其余用最简合法值。 */
const MODEL_PROPERTIES = {
  inputFormat: {
    supportsText: true,
    supportsImage: false,
    supportsVideo: false,
    supportsAudio: false,
    supportsPdf: false,
  },
  outputFormat: { supportsText: true },
} as const;

let messageSeq = 0;

type ModelRef = {
  providerId: string;
  modelId: string;
  options?: { reasoningLevel?: string };
};

type AvailableModelFixture = {
  ref: ModelRef;
  label: string;
  providerLabel?: string;
  description?: string;
  reasoning?: {
    levels: { value: string; label: string; description?: string }[];
    defaultLevel?: string;
  };
};

/** 用真实 schema 构造 settings，顺带证明样本本身是合法协议输入。 */
function settingsFixture(input: {
  current?: ModelRef;
  available?: AvailableModelFixture[];
  mode?: QuinSessionSettingsState["mode"]["current"];
  thoughtLevel?: QuinSessionSettingsState["thoughtLevel"];
}): QuinSessionSettingsState {
  return quinSessionSettingsStateSchema.parse({
    model: {
      current: input.current,
      available: (input.available ?? []).map((model) => ({
        ...model,
        properties: MODEL_PROPERTIES,
      })),
    },
    thoughtLevel: input.thoughtLevel ?? { enabled: false, available: [] },
    mode: { current: input.mode ?? "build" },
  });
}

/**
 * 构造一条助手消息。被测算的只有 `info.model`；`parts` 用一个最小合法的 step-start，
 * 让样本是完整的协议消息而不是半截对象。
 */
function messageFixture(model?: ModelRef): QuinMessageWithParts {
  messageSeq += 1;
  const messageId = `msg-${messageSeq}`;
  return quinMessageWithPartsSchema.parse({
    info: {
      messageId,
      sessionId: SESSION_ID,
      role: "assistant",
      time: { created: 1_000 + messageSeq },
      parentMessageId: "parent-1",
      agent: "quin",
      ...(model ? { model } : {}),
      path: { cwd: "D:/ws", root: "D:/ws" },
      tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
    },
    parts: [
      {
        partId: `part-${messageSeq}`,
        sessionId: SESSION_ID,
        messageId,
        type: "step-start",
      },
    ],
  });
}

function findOption(
  settings: QuinSessionSettingsState,
  id: string,
): NonNullable<ReturnType<typeof settingsToConfigOptions>[number]> {
  const option = settingsToConfigOptions(settings).find((candidate) => candidate.id === id);
  assert.ok(option, `configOptions 里应存在 id 为 ${id} 的项`);
  return option;
}

test("主路径：未绑定模型的展示值是空串", () => {
  assert.equal(formatModelPickerValue(undefined), "");
});

test("主路径：展示值以斜杠拼接 providerId 与 modelId", () => {
  assert.equal(formatModelPickerValue({ providerId: "zai", modelId: "glm-4.6" }), "zai/glm-4.6");
});

test("不变量：modelId 里的冒号段原样保留，不被当成档位分隔符截断", () => {
  const value = formatModelPickerValue({
    providerId: "openrouter",
    modelId: "z-ai/glm-4.5:free",
  });
  assert.equal(value, "openrouter/z-ai/glm-4.5:free");
  assert.equal(value.endsWith(":free"), true);
});

test("主路径：带 reasoningLevel 时用 $ 追加在模型 ID 之后", () => {
  assert.equal(
    formatModelPickerValue({
      providerId: "zai",
      modelId: "glm-4.6",
      options: { reasoningLevel: "high" },
    }),
    "zai/glm-4.6$high",
  );
});

test("边界：reasoningLevel 为空串时不追加分隔符（非空串的行为见上一条）", () => {
  assert.equal(
    formatModelPickerValue({
      providerId: "zai",
      modelId: "glm-4.6",
      options: { reasoningLevel: "" },
    }),
    "zai/glm-4.6",
  );
});

test("主路径：三个配置项 id 与 UI 读取的 wire 契约一致", () => {
  assert.equal(MODEL_CONFIG_ID, "model");
  assert.equal(MODE_CONFIG_ID, "mode");
  assert.equal(THOUGHT_LEVEL_CONFIG_ID, "thought_level");
});

test("基准：白名单内的四种模式原样返回", () => {
  for (const mode of ["build", "edit", "plan", "yolo"] as const) {
    assert.equal(normalizeAvailableQuinMode(mode), mode);
  }
});

test("负例：协议合法但不在白名单的 auto 被归一到 build（同结构白名单输入见上一条）", () => {
  assert.equal(normalizeAvailableQuinMode("auto"), "build");
});

test("主路径：可用模式包含 guarded，且顺序固定为 build/guarded/plan/yolo", () => {
  const modes = getQuinAgentAvailableModes();
  assert.deepEqual(
    modes.map((mode) => mode.id),
    ["build", "guarded", "plan", "yolo"],
  );
  for (const mode of modes) {
    assert.equal(mode.name.length > 0, true);
  }
});

test("不变量：每次调用返回可自由修改的副本，改不动事实源", () => {
  const modes = getQuinAgentAvailableModes();
  const buildMode = modes.find((mode) => mode.id === "build");
  assert.ok(buildMode);
  buildMode.name = "被调用方改写的名字";
  modes.push({ id: "injected", name: "注入的模式" });

  const refreshed = getQuinAgentAvailableModes();
  assert.equal(refreshed.length, 4);
  assert.equal(refreshed.find((mode) => mode.id === "build")?.name, "Ask before changes");
  assert.equal(
    refreshed.some((mode) => mode.id === "injected"),
    false,
  );
});

test("主路径：始终先输出 model 再输出 mode，未启用思考档位时不输出 thought_level", () => {
  const options = settingsToConfigOptions(
    settingsFixture({ current: { providerId: "zai", modelId: "glm-4.6" } }),
  );
  assert.deepEqual(
    options.map((option) => option.id),
    ["model", "mode"],
  );
  assert.deepEqual(
    options.map((option) => option.type),
    ["select", "select"],
  );
});

test("边界：未绑定当前模型时 currentValue 为空串且候选为空", () => {
  const modelConfig = findOption(settingsFixture({}), MODEL_CONFIG_ID);
  assert.equal(modelConfig.currentValue, "");
  assert.deepEqual(modelConfig.options, []);
});

test("不变量：mode 项的当前值与候选都来自同一份白名单", () => {
  const modeConfig = findOption(settingsFixture({ mode: "edit" }), MODE_CONFIG_ID);
  assert.equal(modeConfig.currentValue, "edit");
  assert.deepEqual(
    modeConfig.options?.map((option) => option.value),
    ["build", "guarded", "plan", "yolo"],
  );
});

test("负例：会话处于 auto 模式时 mode 项回落成 build（白名单内模式的基准见上一条）", () => {
  assert.equal(findOption(settingsFixture({ mode: "auto" }), MODE_CONFIG_ID).currentValue, "build");
});

test("不变量：模型候选的 value 与 currentValue 用同一套展示格式", () => {
  const current: ModelRef = {
    providerId: "zai",
    modelId: "glm-4.6",
    options: { reasoningLevel: "high" },
  };
  const available: AvailableModelFixture[] = [
    { ref: current, label: "GLM 4.6" },
    { ref: { providerId: "openrouter", modelId: "z-ai/glm-4.5:free" }, label: "GLM 4.5 Free" },
  ];
  const modelConfig = findOption(settingsFixture({ current, available }), MODEL_CONFIG_ID);

  assert.equal(modelConfig.currentValue, formatModelPickerValue(current));
  assert.deepEqual(
    modelConfig.options?.map((option) => option.value),
    available.map((model) => formatModelPickerValue(model.ref)),
  );
  assert.equal(
    modelConfig.options?.some((option) => option.value === modelConfig.currentValue),
    true,
    "当前模型必须能在候选里被选中，否则选单会显示成空选态",
  );
});

test("主路径：有 providerLabel 时写它，缺失时回落到 providerId", () => {
  const modelConfig = findOption(
    settingsFixture({
      available: [
        {
          ref: { providerId: "openrouter", modelId: "z-ai/glm-4.5:free" },
          label: "GLM 4.5 Free",
          providerLabel: "OpenRouter",
          description: "免费额度",
        },
        { ref: { providerId: "zai", modelId: "glm-4.6" }, label: "GLM 4.6" },
      ],
    }),
    MODEL_CONFIG_ID,
  );

  assert.equal(modelConfig.options?.[0]?.modelProviderId, "openrouter");
  assert.equal(modelConfig.options?.[0]?.modelProviderName, "OpenRouter");
  assert.equal(modelConfig.options?.[0]?.description, "免费额度");
  assert.equal(modelConfig.options?.[1]?.modelProviderId, "zai");
  assert.equal(modelConfig.options?.[1]?.modelProviderName, "zai");
  assert.equal(modelConfig.options?.[1]?.description, undefined);
});

test("不变量：档位表被完整透出，但默认档位必须落在档位表内", () => {
  const modelConfig = findOption(
    settingsFixture({
      available: [
        {
          ref: { providerId: "zai", modelId: "glm-4.6" },
          label: "GLM 4.6",
          reasoning: {
            levels: [
              { value: "low", label: "Low" },
              { value: "high", label: "High" },
            ],
            defaultLevel: "high",
          },
        },
        {
          ref: { providerId: "zai", modelId: "glm-4.6-air" },
          label: "GLM 4.6 Air",
          reasoning: { levels: [], defaultLevel: "high" },
        },
        { ref: { providerId: "zai", modelId: "glm-4.5" }, label: "GLM 4.5" },
      ],
    }),
    MODEL_CONFIG_ID,
  );

  assert.deepEqual(modelConfig.options?.[0]?.modelThoughtLevels, ["low", "high"]);
  assert.equal(modelConfig.options?.[0]?.modelDefaultThoughtLevel, "high");
  // 空档位表表示已知没有档位，必须保留为空数组；默认档位不在表内则不许写出去。
  assert.deepEqual(modelConfig.options?.[1]?.modelThoughtLevels, []);
  assert.equal(modelConfig.options?.[1]?.modelDefaultThoughtLevel, undefined);
  // 完全没有 reasoning 能力时两个字段都不该出现。
  assert.equal(modelConfig.options?.[2]?.modelThoughtLevels, undefined);
  assert.equal(modelConfig.options?.[2]?.modelDefaultThoughtLevel, undefined);
});

test("主路径：思考档位表按输入顺序透出，current 优先于 defaultLevel", () => {
  const thoughtLevel = findOption(
    settingsFixture({
      thoughtLevel: {
        enabled: true,
        current: "off",
        defaultLevel: "high",
        available: [
          { value: "off", label: "Off" },
          { value: "high", label: "High", description: "高强度推理" },
        ],
      },
    }),
    THOUGHT_LEVEL_CONFIG_ID,
  );

  assert.equal(thoughtLevel.currentValue, "off");
  assert.deepEqual(
    thoughtLevel.options?.map((option) => option.value),
    ["off", "high"],
  );
  assert.equal(thoughtLevel.options?.[1]?.name, "High");
  assert.equal(thoughtLevel.options?.[1]?.description, "高强度推理");
});

test("边界：无 current 时用档位表里的 defaultLevel", () => {
  const thoughtLevel = findOption(
    settingsFixture({
      thoughtLevel: {
        enabled: true,
        defaultLevel: "high",
        available: [
          { value: "off", label: "Off" },
          { value: "high", label: "High" },
        ],
      },
    }),
    THOUGHT_LEVEL_CONFIG_ID,
  );

  assert.equal(thoughtLevel.currentValue, "high");
});

test("边界：无 current 且没有 defaultLevel 时取档位表首项", () => {
  const thoughtLevel = findOption(
    settingsFixture({
      thoughtLevel: {
        enabled: true,
        available: [
          { value: "off", label: "Off" },
          { value: "high", label: "High" },
        ],
      },
    }),
    THOUGHT_LEVEL_CONFIG_ID,
  );

  assert.equal(thoughtLevel.currentValue, "off");
});

test("负例：defaultLevel 不在档位表里时退回首项（同结构合法 defaultLevel 见上一条）", () => {
  const thoughtLevel = findOption(
    settingsFixture({
      thoughtLevel: {
        enabled: true,
        defaultLevel: "ghost",
        available: [
          { value: "off", label: "Off" },
          { value: "high", label: "High" },
        ],
      },
    }),
    THOUGHT_LEVEL_CONFIG_ID,
  );

  assert.equal(thoughtLevel.currentValue, "off");
  assert.equal(
    thoughtLevel.options?.some((option) => option.value === "ghost"),
    false,
  );
});

test("边界：enabled 但档位表为空时仍输出该项，currentValue 为空串、候选为空数组", () => {
  const thoughtLevel = findOption(
    settingsFixture({ thoughtLevel: { enabled: true, available: [] } }),
    THOUGHT_LEVEL_CONFIG_ID,
  );

  assert.equal(thoughtLevel.currentValue, "");
  assert.deepEqual(thoughtLevel.options, []);
});

test("负例：enabled 为 false 时思考档位项整体不出现（enabled 为 true 的基准见主路径）", () => {
  const options = settingsToConfigOptions(
    settingsFixture({
      thoughtLevel: {
        enabled: false,
        current: "high",
        available: [{ value: "high", label: "High" }],
      },
    }),
  );

  assert.equal(
    options.some((option) => option.id === THOUGHT_LEVEL_CONFIG_ID),
    false,
  );
  assert.deepEqual(
    options.map((option) => option.id),
    ["model", "mode"],
  );
});

test("主路径：最近一条带模型的消息优先于 settings 里的当前模型", () => {
  const value = formatTaskMetaModelSelectionFromSnapshot({
    messages: [
      messageFixture({ providerId: "zai", modelId: "glm-4.5" }),
      messageFixture({ providerId: "openrouter", modelId: "z-ai/glm-4.5:free" }),
    ],
    settings: settingsFixture({ current: { providerId: "zai", modelId: "default" } }),
  });

  assert.equal(value, "openrouter/z-ai/glm-4.5:free");
});

test("不变量：从尾部往前找，跳过没有模型的消息", () => {
  const value = formatTaskMetaModelSelectionFromSnapshot({
    messages: [
      messageFixture({ providerId: "zai", modelId: "from-message" }),
      messageFixture(),
      messageFixture(),
    ],
    settings: settingsFixture({ current: { providerId: "zai", modelId: "from-settings" } }),
  });

  assert.equal(value, "zai/from-message");
});

test("边界：消息里全都没有模型时回落到 settings 的当前模型", () => {
  const value = formatTaskMetaModelSelectionFromSnapshot({
    messages: [messageFixture()],
    settings: settingsFixture({ current: { providerId: "zai", modelId: "glm-4.6" } }),
  });

  assert.equal(value, "zai/glm-4.6");
});

test("负例：消息与 settings 都没有模型时返回空串（同结构带模型的输入见上一条）", () => {
  const value = formatTaskMetaModelSelectionFromSnapshot({
    messages: [messageFixture(), messageFixture()],
    settings: settingsFixture({}),
  });

  assert.equal(value, "");
});

test("不变量：消息模型带档位时一并带出，沿用展示格式", () => {
  const value = formatTaskMetaModelSelectionFromSnapshot({
    messages: [
      messageFixture({
        providerId: "zai",
        modelId: "glm-4.6",
        options: { reasoningLevel: "high" },
      }),
    ],
    settings: settingsFixture({}),
  });

  assert.equal(value, "zai/glm-4.6$high");
});
