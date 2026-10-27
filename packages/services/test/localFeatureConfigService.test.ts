import assert from "node:assert/strict";
import test from "node:test";
import {
  QUIN_DYNAMIC_WORKFLOW_MODE_ENV,
  ServiceChannels,
  type DynamicWorkflowMode,
} from "@quin/shared";
import type { ModelSelectionView } from "@quin/provider";
import { ILocalFeatureConfigService } from "../src/features/localFeatureConfig.js";
import {
  QUIN_OFF_PEAK_TASKS_ENV,
  createLocalFeatureConfigService,
} from "../src/features/localFeatureConfigService.js";

/**
 * 本机功能开关面（官方灰度开关下线后的替代口径）。
 *
 * 这一层的价值在「提供 / 用户选择」两层语义与失败收敛：
 *   ① 闲时任务已下线：`enabled` 恒为 false，形状保持稳定；
 *   ② 动态工作流：env override > 本机缺省 offer=onDemand，再应用用户选择；
 *   ③ 用户选择永远生效，disabled 只是默认值——与上游 `applyDynamicWorkflowUserMode` 同一不变量；
 *   ④ 任何读失败都不抛：动态工作流按跟随 offer。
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

interface CreateServiceOptions {
  /** 用户设置里的动态工作流选择；undefined 表示未注入读取端口。 */
  userWorkflowMode?: DynamicWorkflowMode;
  /** 模拟设置服务读取失败。 */
  failUserReads?: boolean;
  onRead?: () => void;
}

function createService(
  env: Record<string, string | undefined>,
  modelSelectionView: ModelSelectionView = MODEL_SELECTION_VIEW_WITH_MODELS,
  options: CreateServiceOptions = {},
) {
  const hasUserReads = options.failUserReads || options.userWorkflowMode !== undefined;
  return createLocalFeatureConfigService({
    env,
    resolveModelSelectionView: async () => {
      options.onRead?.();
      return modelSelectionView;
    },
    ...(hasUserReads
      ? {
          resolveUserDynamicWorkflowMode: async () => {
            if (options.failUserReads) throw new Error("settings unavailable");
            return options.userWorkflowMode;
          },
        }
      : {}),
  });
}

test("闲时任务已下线：无论 env 与用户开关如何，enabled 恒为 false", async () => {
  for (const env of [{}, { [QUIN_OFF_PEAK_TASKS_ENV]: "1" }, { [QUIN_OFF_PEAK_TASKS_ENV]: "0" }]) {
    const config = await createService(env).getOffPeakClientConfig();
    assert.equal(config.enabled, false);
    // 形状保持稳定：旧客户端仍能解析模型视图。
    assert.equal(config.modelSelectionView, MODEL_SELECTION_VIEW_WITH_MODELS);
  }
});

test("闲时任务已下线：模型端口读失败也不抛，白名单收敛为空", async () => {
  const service = createLocalFeatureConfigService({
    env: { [QUIN_OFF_PEAK_TASKS_ENV]: "1" },
    resolveModelSelectionView: async () => {
      throw new Error("registry not ready");
    },
  });
  const config = await service.getOffPeakClientConfig();
  assert.equal(config.enabled, false);
  assert.deepEqual(config.modelSelectionView.providers, []);
});

test("动态工作流：未设 env → 本机缺省 offer=onDemand，默认可见", async () => {
  const service = createService({});
  assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
    enabled: true,
    mode: "onDemand",
    source: "default",
    offeredMode: "onDemand",
  });
});

test("动态工作流：合法取值域 → override 快照（只有 disabled 不算启用）", async () => {
  const cases: ReadonlyArray<readonly [DynamicWorkflowMode, boolean]> = [
    ["disabled", false],
    ["onDemand", true],
    ["alwaysOn", true],
  ];
  for (const [mode, enabled] of cases) {
    const service = createService({ [QUIN_DYNAMIC_WORKFLOW_MODE_ENV]: mode });
    assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
      enabled,
      mode,
      source: "override",
      offeredMode: mode,
    });
  }
});

test("动态工作流：非法值 / 空值 → 回落本机缺省且不抛", async () => {
  for (const value of ["alwayson", "on", "enabled", "", "   ", "1"]) {
    const service = createService({ [QUIN_DYNAMIC_WORKFLOW_MODE_ENV]: value });
    assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
      enabled: true,
      mode: "onDemand",
      source: "default",
      offeredMode: "onDemand",
    });
  }
});

test("动态工作流：用户选择覆盖 offer，并保留 offeredMode 供设置页显示默认项", async () => {
  const service = createService({}, MODEL_SELECTION_VIEW_WITH_MODELS, {
    userWorkflowMode: "alwaysOn",
  });
  assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
    enabled: true,
    mode: "alwaysOn",
    source: "default",
    offeredMode: "onDemand",
    userMode: "alwaysOn",
  });
});

test("动态工作流：提供的默认是 disabled 时用户选择照样把功能打开", async () => {
  const service = createService(
    { [QUIN_DYNAMIC_WORKFLOW_MODE_ENV]: "disabled" },
    MODEL_SELECTION_VIEW_WITH_MODELS,
    { userWorkflowMode: "alwaysOn" },
  );
  assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
    enabled: true,
    mode: "alwaysOn",
    source: "override",
    offeredMode: "disabled",
    userMode: "alwaysOn",
  });
});

test("动态工作流：用户选择 disabled 时仍保留 offer，设置页仍可见", async () => {
  const service = createService({}, MODEL_SELECTION_VIEW_WITH_MODELS, {
    userWorkflowMode: "disabled",
  });
  assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
    enabled: false,
    mode: "disabled",
    source: "default",
    offeredMode: "onDemand",
    userMode: "disabled",
  });
});

test("动态工作流：用户选择读取失败 → 跟随 offer，不把功能关掉", async () => {
  const service = createService({}, MODEL_SELECTION_VIEW_WITH_MODELS, {
    failUserReads: true,
  });
  assert.deepEqual(await service.getDynamicWorkflowClientConfig(), {
    enabled: true,
    mode: "onDemand",
    source: "default",
    offeredMode: "onDemand",
  });
});

test("forceRefresh 不改变结果：本地口径没有可绕过的缓存", async () => {
  let reads = 0;
  const service = createService(
    { [QUIN_OFF_PEAK_TASKS_ENV]: "1", [QUIN_DYNAMIC_WORKFLOW_MODE_ENV]: "alwaysOn" },
    MODEL_SELECTION_VIEW_WITH_MODELS,
    {
      onRead: () => {
        reads += 1;
      },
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
