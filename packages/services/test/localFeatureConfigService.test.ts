import assert from "node:assert/strict";
import test from "node:test";
import {
  LUAN_DYNAMIC_WORKFLOW_MODE_ENV,
  ServiceChannels,
  type DynamicWorkflowMode,
} from "@luan/shared";
import type { ModelSelectionView } from "@luan/provider";
import { ILocalFeatureConfigService } from "../src/features/localFeatureConfig.js";
import {
  LUAN_OFF_PEAK_TASKS_ENV,
  createLocalFeatureConfigService,
} from "../src/features/localFeatureConfigService.js";

/**
 * 本机功能灰度面（官方灰度开关下线后的替代口径）。
 *
 * 这一层的价值全在"缺省是什么"与"读不到算什么"，所以用例盯的是：
 *   ① **未设** → 关闭 / 缺省快照（原来是"远端请求失败 fail-closed"，换源后必须同一结果，
 *      否则未配置的部署升级后会突然出现一个它没有能力承载的功能）；
 *   ② **合法值** → 显式覆盖（override / enabled），且闲时任务同时带回本机模型白名单；
 *   ③ **非法值** → 落到缺省，**不抛**（环境变量写错不该让入口或建会话路径报错）；
 *   ④ **forceRefresh** → 不改变结果（本地口径没有可绕过的缓存）。
 */

const MODEL_SELECTION_VIEW_WITH_MODELS: ModelSelectionView = {
  providers: [
    {
      config: {},
      models: [{ config: {}, modelId: "bigmodel-coding-plan-glm-4.6" }],
      providerId: "bigmodel",
      providerName: "BigModel",
      templateId: "bigmodel",
    },
  ],
  revision: 7,
} as unknown as ModelSelectionView;

const EMPTY_MODEL_SELECTION_VIEW: ModelSelectionView = {
  providers: [],
  revision: 0,
} as unknown as ModelSelectionView;

function createService(
  env: Record<string, string | undefined>,
  modelSelectionView: ModelSelectionView = MODEL_SELECTION_VIEW_WITH_MODELS,
  onRead: () => void = () => {},
) {
  return createLocalFeatureConfigService({
    env,
    resolveModelSelectionView: async () => {
      onRead();
      return modelSelectionView;
    },
  });
}

test("闲时任务：未设 LUAN_OFF_PEAK_TASKS → 关闭（与旧口径的 fail-closed 同一结果）", async () => {
  const config = await createService({}).getOffPeakClientConfig();
  assert.equal(config.enabled, false);
  // 关闭不等于"没有模型视图"：白名单照常带出去，入口只由 enabled 决定。
  assert.equal(config.modelSelectionView, MODEL_SELECTION_VIEW_WITH_MODELS);
});

test("闲时任务：设成真值 → 打开，并带回注入端口的模型白名单", async () => {
  for (const value of ["1", "true", "yes"]) {
    const service = createService({ [LUAN_OFF_PEAK_TASKS_ENV]: value });
    const config = await service.getOffPeakClientConfig();
    assert.equal(config.enabled, true, `${value} 应当算真`);
    assert.equal(config.modelSelectionView.providers.length, 1);
  }
});

test("闲时任务：取值容差与 readBoolean 一致（0/false/空白为假，其余非空为真）", async () => {
  const cases: ReadonlyArray<readonly [string, boolean]> = [
    ["0", false],
    ["false", false],
    ["  FALSE  ", false],
    ["0 ", false],
    [" ", false],
    ["1", true],
    ["on", true],
  ];
  for (const [value, expected] of cases) {
    const service = createService({ [LUAN_OFF_PEAK_TASKS_ENV]: value });
    const config = await service.getOffPeakClientConfig();
    assert.equal(config.enabled, expected, `${JSON.stringify(value)} 的判定`);
  }
});

test("闲时任务：白名单为空 → 关闭（曝光开也建不出任务，不能放行一个空入口）", async () => {
  const service = createService({ [LUAN_OFF_PEAK_TASKS_ENV]: "1" }, EMPTY_MODEL_SELECTION_VIEW);
  const config = await service.getOffPeakClientConfig();
  assert.equal(config.enabled, false);
  assert.deepEqual(config.modelSelectionView.providers, []);
});

test("闲时任务：模型端口读失败 → 不抛，按空白名单收敛为关闭", async () => {
  const service = createLocalFeatureConfigService({
    env: { [LUAN_OFF_PEAK_TASKS_ENV]: "1" },
    resolveModelSelectionView: async () => {
      throw new Error("registry not ready");
    },
  });
  const config = await service.getOffPeakClientConfig();
  assert.equal(config.enabled, false);
  assert.deepEqual(config.modelSelectionView.providers, []);
});

test("动态工作流：未设 LUAN_DYNAMIC_WORKFLOW_MODE → 缺省 disabled/default", async () => {
  const service = createService({});
  assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
    enabled: false,
    mode: "disabled",
    source: "default",
  });
});

test("动态工作流：合法取值域 → override 快照（只有 disabled 不算启用）", async () => {
  const cases: ReadonlyArray<readonly [DynamicWorkflowMode, boolean]> = [
    ["disabled", false],
    ["onDemand", true],
    ["alwaysOn", true],
  ];
  for (const [mode, enabled] of cases) {
    const service = createService({ [LUAN_DYNAMIC_WORKFLOW_MODE_ENV]: mode });
    assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
      enabled,
      mode,
      source: "override",
    });
  }
});

test("动态工作流：非法值 / 空值 → 回落缺省且不抛", async () => {
  for (const value of ["alwayson", "on", "enabled", "", "   ", "1"]) {
    const service = createService({ [LUAN_DYNAMIC_WORKFLOW_MODE_ENV]: value });
    assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
      enabled: false,
      mode: "disabled",
      source: "default",
    });
  }
});

test("forceRefresh 不改变结果：本地口径没有可绕过的缓存", async () => {
  let reads = 0;
  const service = createService(
    { [LUAN_OFF_PEAK_TASKS_ENV]: "1", [LUAN_DYNAMIC_WORKFLOW_MODE_ENV]: "alwaysOn" },
    MODEL_SELECTION_VIEW_WITH_MODELS,
    () => {
      reads += 1;
    },
  );
  const offPeak = await service.getOffPeakClientConfig();
  const offPeakRefresh = await service.getOffPeakClientConfig({ forceRefresh: true });
  const workflow = await service.getDynamicWorkflowClientConfig();
  const workflowRefresh = await service.getDynamicWorkflowClientConfig({ forceRefresh: true });

  assert.deepEqual(offPeakRefresh, offPeak);
  assert.deepEqual(workflowRefresh, workflow);
  // 每次都重新读端口：forceRefresh 与首次读取同义，不代表命中缓存。
  assert.equal(reads, 2);
});

test("描述符挂在 local-feature-config 通道上（Host / ProxyChannel / UI 三方共用同一个名字）", () => {
  assert.equal(ILocalFeatureConfigService.channelName, ServiceChannels.LocalFeatureConfig);
  assert.equal(ServiceChannels.LocalFeatureConfig, "local-feature-config");
});
