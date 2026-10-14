import assert from "node:assert/strict";
import test from "node:test";
import {
  createModelSelectionService,
  createProviderSettingsService,
  type ProviderSettingsConnectivityRequest,
  type ProviderSettingsConnectivityTester,
  type ProviderSettingsConnectivityTestInput,
} from "../src/model-provider/providerFacadeServices.js";

/**
 * Provider 设置 / 模型选择 Facade 的服务层包装（providerFacadeServices.ts）。
 *
 * 这一层对上层许下三个可观察的承诺：
 * 1. **准备顺序**：每个公开方法先 `await ensureReady()`，再碰 Facade；
 * 2. **连通性资格**：测试器只在「等该 Provider 的操作完成 → 读公共视图 → Provider 与 Model 都可用」之后
 *    才被调用；未装配测试器必须显式报错，不能把没接线的测试跑成成功；
 * 3. **选择视图 revision 单调**：内部 revision 只取已见最大值，并随 configuredDefault、input 一起下发给
 *    Facade；dispose 是取消边界，在飞的异步重建不再推给订阅者。
 */

type SettingsService = ReturnType<typeof createProviderSettingsService>;
type SettingsFacade = Parameters<typeof createProviderSettingsService>[0];
type SettingsView = Awaited<ReturnType<SettingsFacade["getView"]>>;
type ConnectivityResult = Awaited<ReturnType<ProviderSettingsConnectivityTester>>;

type SelectionFacade = Parameters<typeof createModelSelectionService>[0];
type SelectionView = ReturnType<SelectionFacade["getView"]>;
type ConfiguredDefault = NonNullable<Parameters<SelectionFacade["getView"]>[0]>;
type ConfiguredDefaultSource = NonNullable<Parameters<typeof createModelSelectionService>[2]>;

/** 等待一次宏任务，让 emit 触发的异步视图重建落地。 */
const flush = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 0));
};

interface ModelStub {
  readonly modelId: string;
  readonly enabled: boolean;
  readonly executable: boolean;
  readonly issues: readonly unknown[];
}

interface ProviderStub {
  readonly providerId: string;
  readonly enabled: boolean;
  readonly executable: boolean;
  readonly models: readonly ModelStub[];
}

const settingsView = (providers: readonly ProviderStub[], revision = 1): SettingsView =>
  ({ revision, providerTemplates: [], providerOrder: [], providers }) as unknown as SettingsView;

const availableModel = (overrides: Partial<ModelStub> = {}): ModelStub => ({
  modelId: "m",
  enabled: true,
  executable: true,
  issues: [],
  ...overrides,
});

/** 合法样本：Provider 与 Model 都已进入 Registry，无 issues。 */
const availableProvider = (overrides: Partial<ProviderStub> = {}): ProviderStub => ({
  providerId: "p",
  enabled: true,
  executable: true,
  models: [availableModel()],
  ...overrides,
});

const CONNECTIVITY_REQUEST: ProviderSettingsConnectivityRequest = {
  workspacePath: "/ws",
  providerId: "p",
  modelId: "m",
};

const PROVIDER_UNAVAILABLE: ConnectivityResult = {
  success: false,
  error: {
    code: "provider-unavailable",
    message: "This provider is currently unavailable for connectivity testing.",
  },
};

const MODEL_UNAVAILABLE: ConnectivityResult = {
  success: false,
  error: {
    code: "model-unavailable",
    message: "This model is currently unavailable for connectivity testing.",
  },
};

interface SettingsFacadeStub {
  readonly facade: SettingsFacade;
  readonly calls: string[];
  readonly mutations: unknown[][];
  setView(view: SettingsView): void;
  emit(view: SettingsView): void;
}

/** 只实现被测路径真正会碰的 Facade 方法，其余用断言不到的地方保持缺省。 */
function createSettingsFacadeStub(trace: string[] = []): SettingsFacadeStub {
  const listeners = new Set<(view: SettingsView) => void>();
  const mutations: unknown[][] = [];
  let current = settingsView([]);

  const facade = {
    onDidChange: (listener: (event: SettingsView) => void) => {
      listeners.add(listener);
      trace.push("onDidChange");
      return () => {
        listeners.delete(listener);
        trace.push("unsubscribe");
      };
    },
    getView: () => {
      trace.push("getView");
      return current;
    },
    refresh: (reason: string) => {
      trace.push(`refresh:${reason}`);
      return Promise.resolve(current);
    },
    addPersonalModel: (...args: unknown[]) => {
      trace.push("addPersonalModel");
      mutations.push(args);
      return Promise.resolve(current);
    },
    waitForProviderOperations: (providerId: string) => {
      trace.push(`waitForProviderOperations:${providerId}`);
      return Promise.resolve();
    },
  };

  return {
    facade: facade as unknown as SettingsFacade,
    calls: trace,
    mutations,
    setView: (view) => {
      current = view;
    },
    emit: (view) => {
      for (const listener of listeners) listener(view);
    },
  };
}

interface ConnectivityHarness {
  readonly service: SettingsService;
  readonly calls: string[];
  readonly testerInputs: ProviderSettingsConnectivityTestInput[];
  readonly testerResult: ConnectivityResult;
  setView(view: SettingsView): void;
}

function createConnectivityHarness(
  initial: SettingsView,
  testerResult: ConnectivityResult = { success: true },
): ConnectivityHarness {
  const stub = createSettingsFacadeStub();
  stub.setView(initial);
  const testerInputs: ProviderSettingsConnectivityTestInput[] = [];
  const service = createProviderSettingsService(
    stub.facade,
    async () => {
      stub.calls.push("ensureReady");
    },
    async (input) => {
      stub.calls.push("tester");
      testerInputs.push(input);
      return testerResult;
    },
  );
  return { service, calls: stub.calls, testerInputs, testerResult, setView: stub.setView };
}

function lastTesterInput(harness: ConnectivityHarness): ProviderSettingsConnectivityTestInput {
  const input = harness.testerInputs.at(-1);
  assert.ok(input, "测试器没有被调用");
  return input;
}

test("每个方法都先 await ensureReady，再原样转发给 Facade", async () => {
  const trace: string[] = [];
  const stub = createSettingsFacadeStub(trace);
  const view = settingsView([availableProvider()]);
  stub.setView(view);
  const service = createProviderSettingsService(stub.facade, async () => {
    trace.push("ensureReady");
  });

  assert.equal(await service.refresh("manual"), view);
  assert.deepEqual(trace, ["ensureReady", "refresh:manual"]);

  trace.length = 0;
  const config = { modelId: "m2", temperature: 0.2 };
  await service.addPersonalModel("p", "m2", config as never, true);
  assert.deepEqual(trace, ["ensureReady", "addPersonalModel"]);
  assert.deepEqual(stub.mutations, [["p", "m2", config, true]]);
});

test("onDidChange 透传 Facade 事件，dispose 时只退订一次", () => {
  const trace: string[] = [];
  const stub = createSettingsFacadeStub(trace);
  const service = createProviderSettingsService(stub.facade);
  const received: SettingsView[] = [];
  const subscription = service.onDidChange((view) => received.push(view));

  const event = settingsView([availableProvider({ enabled: false })], 2);
  stub.emit(event);
  assert.deepEqual(received, [event]);

  subscription.dispose();
  assert.deepEqual(trace, ["onDidChange", "unsubscribe"]);

  stub.emit(settingsView([availableProvider()], 3));
  assert.deepEqual(received, [event]);
});

test("未装配连通性测试器：明确报错，既不等待 Provider 操作也不读视图", async () => {
  const trace: string[] = [];
  const stub = createSettingsFacadeStub(trace);
  const service = createProviderSettingsService(stub.facade, async () => {
    trace.push("ensureReady");
  });

  await assert.rejects(
    () => service.testModelConnectivity(CONNECTIVITY_REQUEST),
    new Error("当前 Environment 未装配模型连通性测试能力"),
  );
  assert.deepEqual(trace, ["ensureReady"]);
});

test("连通性主路径：等操作完成 → 读视图校验资格 → 把完整请求交给测试器", async () => {
  const harness = createConnectivityHarness(settingsView([availableProvider()]));

  const result = await harness.service.testModelConnectivity({
    ...CONNECTIVITY_REQUEST,
    workspaceIdentity: "identity-1",
  });

  assert.deepEqual(harness.calls, [
    "ensureReady",
    "waitForProviderOperations:p",
    "getView",
    "tester",
  ]);
  assert.deepEqual(harness.testerInputs, [
    {
      workspacePath: "/ws",
      workspaceIdentity: "identity-1",
      providerId: "p",
      modelId: "m",
    },
  ]);
  assert.equal(result, harness.testerResult);
});

test("workspaceIdentity 边界：缺失或空串不注入字段，有值时带空白原样透传", async () => {
  const harness = createConnectivityHarness(settingsView([availableProvider()]));

  await harness.service.testModelConnectivity({
    ...CONNECTIVITY_REQUEST,
    workspaceIdentity: "  identity-1  ",
  });
  assert.deepEqual(harness.testerInputs, [
    {
      workspacePath: "/ws",
      workspaceIdentity: "  identity-1  ",
      providerId: "p",
      modelId: "m",
    },
  ]);

  for (const workspaceIdentity of [undefined, ""]) {
    const result = await harness.service.testModelConnectivity({
      ...CONNECTIVITY_REQUEST,
      workspaceIdentity,
    });
    assert.equal(result, harness.testerResult);
    assert.equal(
      Object.hasOwn(lastTesterInput(harness), "workspaceIdentity"),
      false,
      `workspaceIdentity=${String(workspaceIdentity)} 时不该出现该字段`,
    );
  }
  assert.equal(harness.testerInputs.length, 3);
});

test("Provider 缺失或禁用：合法样本先通过，破坏 Provider 后报 provider-unavailable", async () => {
  const harness = createConnectivityHarness(settingsView([availableProvider()]));
  assert.deepEqual(await harness.service.testModelConnectivity(CONNECTIVITY_REQUEST), {
    success: true,
  });

  harness.setView(settingsView([]));
  assert.deepEqual(
    await harness.service.testModelConnectivity(CONNECTIVITY_REQUEST),
    PROVIDER_UNAVAILABLE,
  );

  harness.setView(settingsView([availableProvider({ enabled: false })]));
  assert.deepEqual(
    await harness.service.testModelConnectivity(CONNECTIVITY_REQUEST),
    PROVIDER_UNAVAILABLE,
  );

  assert.equal(harness.testerInputs.length, 1, "不可用的 Provider 不该进入测试器");
});

test("Model 缺失、禁用、有 issues 或未进 Registry：合法样本先通过，破坏 Model 后报 model-unavailable", async () => {
  const harness = createConnectivityHarness(settingsView([availableProvider()]));
  const request: ProviderSettingsConnectivityRequest = { ...CONNECTIVITY_REQUEST, modelId: "m2" };
  harness.setView(
    settingsView([availableProvider({ models: [availableModel({ modelId: "m2" })] })]),
  );
  assert.deepEqual(await harness.service.testModelConnectivity(request), { success: true });

  const broken: Array<readonly [string, ProviderStub]> = [
    ["缺失", availableProvider({ models: [] })],
    ["禁用", availableProvider({ models: [availableModel({ modelId: "m2", enabled: false })] })],
    ["有 issues", availableProvider({ models: [availableModel({ modelId: "m2", issues: [{}] })] })],
    [
      "未进 Registry",
      availableProvider({ models: [availableModel({ modelId: "m2", executable: false })] }),
    ],
  ];
  for (const [label, provider] of broken) {
    harness.setView(settingsView([provider]));
    assert.deepEqual(
      await harness.service.testModelConnectivity(request),
      MODEL_UNAVAILABLE,
      `${label} 的 Model 应报 model-unavailable`,
    );
  }

  assert.equal(harness.testerInputs.length, 1, "不可用的 Model 不该进入测试器");
});

test("判定顺序：Provider 未进 Registry 且 Model 自身也有问题时，先报 model-unavailable", async () => {
  const harness = createConnectivityHarness(settingsView([availableProvider()]));
  assert.deepEqual(await harness.service.testModelConnectivity(CONNECTIVITY_REQUEST), {
    success: true,
  });

  harness.setView(
    settingsView([
      availableProvider({
        executable: false,
        models: [availableModel({ executable: false, issues: [{}] })],
      }),
    ]),
  );
  assert.deepEqual(
    await harness.service.testModelConnectivity(CONNECTIVITY_REQUEST),
    MODEL_UNAVAILABLE,
  );

  harness.setView(settingsView([availableProvider({ executable: false })]));
  assert.deepEqual(
    await harness.service.testModelConnectivity(CONNECTIVITY_REQUEST),
    PROVIDER_UNAVAILABLE,
  );
});

test("测试器失败结果原样返回，不被包装", async () => {
  const failure: ConnectivityResult = {
    success: false,
    error: { message: "upstream 401" },
  };
  const harness = createConnectivityHarness(settingsView([availableProvider()]), failure);

  const result = await harness.service.testModelConnectivity(CONNECTIVITY_REQUEST);

  assert.equal(result, harness.testerResult);
  assert.deepEqual(result, failure);
});

interface SelectionFacadeStub {
  readonly facade: SelectionFacade;
  readonly calls: string[];
  readonly getViewArgs: unknown[][];
  setRevision(revision: number): void;
  failOnGetView(error: Error | undefined): void;
  emit(): void;
  listenerCount(): number;
}

function createSelectionFacadeStub(
  options: { revision?: number; trace?: string[] } = {},
): SelectionFacadeStub {
  const trace = options.trace ?? [];
  const listeners = new Set<(view: SelectionView) => void>();
  const getViewArgs: unknown[][] = [];
  let revision = options.revision ?? 1;
  let failure: Error | undefined;

  const facade = {
    onDidChange: (listener: (view: SelectionView) => void) => {
      listeners.add(listener);
      trace.push("onDidChange");
      return () => {
        listeners.delete(listener);
        trace.push("unsubscribe");
      };
    },
    getView: (...args: unknown[]) => {
      trace.push("getView");
      getViewArgs.push(args);
      if (failure) throw failure;
      return { revision, providers: [] } as unknown as SelectionView;
    },
  };

  return {
    facade: facade as unknown as SelectionFacade,
    calls: trace,
    getViewArgs,
    setRevision: (next) => {
      revision = next;
    },
    failOnGetView: (error) => {
      failure = error;
    },
    emit: () => {
      const view = { revision, providers: [] } as unknown as SelectionView;
      for (const listener of listeners) listener(view);
    },
    listenerCount: () => listeners.size,
  };
}

interface ConfiguredDefaultStub {
  readonly source: ConfiguredDefaultSource;
  readCount(): number;
  notify(): void;
  listenerCount(): number;
}

function createConfiguredDefaultStub(options: {
  selection?: ConfiguredDefault;
  trace?: string[];
}): ConfiguredDefaultStub {
  const trace = options.trace ?? [];
  const listeners = new Set<() => void>();
  let reads = 0;

  const source = {
    read: async () => {
      reads += 1;
      trace.push("source:read");
      return options.selection;
    },
    onDidChange: (listener: () => void) => {
      listeners.add(listener);
      trace.push("source:onDidChange");
      return () => {
        listeners.delete(listener);
        trace.push("source:unsubscribe");
      };
    },
  };

  return {
    source,
    readCount: () => reads,
    notify: () => {
      for (const listener of listeners) listener();
    },
    listenerCount: () => listeners.size,
  };
}

test("主路径：每次读视图都先 ensureReady、重新读 configuredDefault，再把它下发给 Facade", async () => {
  const selection: ConfiguredDefault = { providerId: "p", modelId: "m" };
  const trace: string[] = [];
  const facadeStub = createSelectionFacadeStub({ revision: 3, trace });
  const defaults = createConfiguredDefaultStub({ selection, trace });
  const service = createModelSelectionService(
    facadeStub.facade,
    async () => {
      trace.push("ensureReady");
    },
    defaults.source,
  );
  trace.length = 0;

  const view = await service.getView();

  assert.deepEqual(trace, ["ensureReady", "source:read", "getView", "getView"]);
  assert.equal(view.revision, 3);
  assert.equal(defaults.readCount(), 1);
});

test("视图 revision 只增不减，并随 configuredDefault 与 input 一起下发", async () => {
  const selection: ConfiguredDefault = { providerId: "p", modelId: "m" };
  const facadeStub = createSelectionFacadeStub({ revision: 5 });
  const defaults = createConfiguredDefaultStub({ selection });
  const service = createModelSelectionService(facadeStub.facade, undefined, defaults.source);

  await service.getView();
  assert.deepEqual(facadeStub.getViewArgs, [[selection], [selection, 5, undefined]]);

  facadeStub.setRevision(9);
  const input = { selection: null };
  await service.getView(input);
  assert.deepEqual(facadeStub.getViewArgs.slice(2), [[selection], [selection, 9, input]]);

  facadeStub.setRevision(2);
  await service.getView();
  assert.deepEqual(facadeStub.getViewArgs.slice(4), [[selection], [selection, 9, undefined]]);
});

test("Facade 变更：revision 递增，并把重建后的视图推给订阅者", async () => {
  const facadeStub = createSelectionFacadeStub({ revision: 4 });
  const service = createModelSelectionService(facadeStub.facade);
  const received: SelectionView[] = [];
  service.onDidChange((view) => received.push(view));

  await service.getView();
  facadeStub.emit();
  await flush();

  assert.equal(received.length, 1);
  assert.equal(received[0]?.revision, 4);
  assert.deepEqual(facadeStub.getViewArgs.at(-1), [undefined, 5, undefined]);
});

test("configuredDefault 变更也触发重建，dispose 时退订两个来源", async () => {
  const facadeStub = createSelectionFacadeStub({ revision: 1 });
  const defaults = createConfiguredDefaultStub({ selection: { providerId: "p", modelId: "m" } });
  const service = createModelSelectionService(facadeStub.facade, undefined, defaults.source);
  const received: SelectionView[] = [];
  service.onDidChange((view) => received.push(view));

  assert.equal(defaults.listenerCount(), 1);
  defaults.notify();
  await flush();
  assert.deepEqual(
    received.map((view) => view.revision),
    [1],
  );

  service.dispose();
  assert.equal(defaults.listenerCount(), 0);
  assert.equal(facadeStub.listenerCount(), 0);
});

test("单个订阅者退订不影响其他订阅者", async () => {
  const facadeStub = createSelectionFacadeStub({ revision: 1 });
  const service = createModelSelectionService(facadeStub.facade);
  const received: string[] = [];
  const first = service.onDidChange(() => received.push("first"));
  const second = service.onDidChange(() => received.push("second"));

  first.dispose();
  facadeStub.emit();
  await flush();
  assert.deepEqual(received, ["second"]);

  second.dispose();
  facadeStub.emit();
  await flush();
  assert.deepEqual(received, ["second"]);

  service.dispose();
});

test("dispose：幂等退订、之后读视图抛错，且 ensureReady 仍在抛错前执行", async () => {
  const trace: string[] = [];
  const facadeStub = createSelectionFacadeStub({ trace });
  const defaults = createConfiguredDefaultStub({ trace });
  const service = createModelSelectionService(
    facadeStub.facade,
    async () => {
      trace.push("ensureReady");
    },
    defaults.source,
  );
  const received: SelectionView[] = [];
  service.onDidChange((view) => received.push(view));

  service.dispose();
  service.dispose();

  assert.deepEqual(
    facadeStub.calls.filter((call) => call === "unsubscribe"),
    ["unsubscribe"],
  );
  assert.deepEqual(
    trace.filter((call) => call === "source:unsubscribe"),
    ["source:unsubscribe"],
  );
  assert.equal(defaults.listenerCount(), 0);

  facadeStub.emit();
  await flush();
  assert.deepEqual(received, []);

  trace.length = 0;
  await assert.rejects(() => service.getView(), new Error("ModelSelectionService 已 dispose"));
  assert.deepEqual(trace, ["ensureReady"]);
});

test("dispose 是取消边界：变更已触发但重建在 dispose 之后才完成时不再推送", async () => {
  let release = (): void => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const facadeStub = createSelectionFacadeStub({ revision: 1 });
  const service = createModelSelectionService(facadeStub.facade, () => gate);
  const received: SelectionView[] = [];
  service.onDidChange((view) => received.push(view));

  facadeStub.emit();
  service.dispose();
  release();
  await flush();

  assert.deepEqual(received, []);
});

test("视图重建失败：只记一条 warn，不再推送，也不产生未处理的失败", async () => {
  const facadeStub = createSelectionFacadeStub({ revision: 1 });
  const service = createModelSelectionService(facadeStub.facade);
  const received: SelectionView[] = [];
  service.onDidChange((view) => received.push(view));

  facadeStub.emit();
  await flush();
  assert.equal(received.length, 1, "基准样本：视图正常时必须推送给订阅者");

  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    warnings.push(args.map((arg) => String(arg)).join(" "));
  };
  try {
    facadeStub.failOnGetView(new Error("registry 已释放"));
    facadeStub.emit();
    await flush();
  } finally {
    console.warn = originalWarn;
  }

  assert.equal(received.length, 1);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0] ?? "", /ModelSelection View 刷新失败: Error: registry 已释放/);
  service.dispose();
});
