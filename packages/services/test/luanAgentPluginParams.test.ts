import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

/**
 * Agent 插件 / 定时任务的参数契约（`src/agent-runtime/luanAgentPluginParams.ts`）。
 *
 * 这个文件只有 `export interface`，编译产物是空模块：它的全部契约活在类型层，运行时没有任何
 * 东西可以断言。而仓库的 `pnpm typecheck` 只包含 `src`（见 `packages/services/tsconfig.json`
 * 的 `include: ["src"]`），test 目录里的类型断言不会被任何流水线执行 —— 所以这里用 TypeScript
 * 编译器 API 现场建一个 program，把「哪些形状能构造、哪些会被拒」变成 node:test 里会变红的断言。
 *
 * 编译器读的是磁盘上真实的模块文件与真实的 `@luan/shared` 类型图（`ModelSelection`、
 * `LuanAutomationScheduleRule`、`LuanAgentMcpServer`、`LuanMcpListMode` 都是真类型，不是替身）；
 * 只有 fixture 源码本身在内存里，不会往仓库写文件。
 */

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const MODULE_FILE = path.resolve(TEST_DIR, "../src/agent-runtime/luanAgentPluginParams.ts");
const MODULE_SPECIFIER = "../src/agent-runtime/luanAgentPluginParams.js";

/** 每个 fixture 都按测试文件同样的相对路径导入模块，先证明编译器的解析链路是通的。 */
const IMPORT_HEADER = `import type {
  LuanAgentAddPluginMarketplaceParams,
  LuanAgentAutomationIdParams,
  LuanAgentCancelPluginOperationParams,
  LuanAgentConfigurePluginParams,
  LuanAgentCreateAutomationParams,
  LuanAgentDeleteAutomationRunParams,
  LuanAgentDescribePluginParams,
  LuanAgentInstallPluginParams,
  LuanAgentListMcpServerStatusesParams,
  LuanAgentPluginReferenceCatalogParams,
  LuanAgentPluginViewParams,
  LuanAgentRemovePluginMarketplaceParams,
  LuanAgentResetPluginConfigParams,
  LuanAgentResolveSuggestedPluginReferenceParams,
  LuanAgentRestoreBuiltinPluginParams,
  LuanAgentSetAutomationEnabledParams,
  LuanAgentSetPluginEnabledParams,
  LuanAgentSkillReferenceCatalogParams,
  LuanAgentUninstallPluginParams,
  LuanAgentUpdateAutomationParams,
  LuanAgentUpdatePluginMarketplaceParams,
  LuanAgentUpdatePluginParams,
  LuanAgentValidatePluginParams,
  LuanAgentWorkspaceTarget,
} from "${MODULE_SPECIFIER}";
`;

/** 函数体内的形状就是被钉住的契约；每个 fixture 编译成独立虚拟文件，互不干扰。 */
const FIXTURES = {
  // ---- 合法基准 ----
  workspaceTargetMinimal: `const params: LuanAgentWorkspaceTarget = { workspacePath: "D:/ws" };`,
  workspaceTargetRemote: `const params: LuanAgentWorkspaceTarget = { workspacePath: "D:/ws", workspaceIdentity: "remote-a", remoteSessionId: "rs-1" };`,
  workspaceTargetExplicitUndefined: `const params: LuanAgentWorkspaceTarget = { workspacePath: "D:/ws", workspaceIdentity: undefined, remoteSessionId: undefined };`,
  pluginViewScopes: `const asUser: LuanAgentPluginViewParams = { workspacePath: "D:/ws", configScope: "user" };
const asWorkspace: LuanAgentPluginViewParams = { workspacePath: "D:/ws", configScope: "workspace" };`,
  cancelMinimal: `const params: LuanAgentCancelPluginOperationParams = { operationId: "op-1" };`,
  marketplaceLocatorOptional: `const updateMarketplace: LuanAgentUpdatePluginMarketplaceParams = { workspacePath: "D:/ws" };
const uninstall: LuanAgentUninstallPluginParams = { workspacePath: "D:/ws" };
const updatePlugin: LuanAgentUpdatePluginParams = { workspacePath: "D:/ws" };`,
  catalogSessionOptional: `const workspacePluginCatalog: LuanAgentPluginReferenceCatalogParams = { workspacePath: "D:/ws" };
const sessionPluginCatalog: LuanAgentPluginReferenceCatalogParams = { workspacePath: "D:/ws", sessionId: "s-1" };
const workspaceSkillCatalog: LuanAgentSkillReferenceCatalogParams = { workspacePath: "D:/ws" };
const sessionSkillCatalog: LuanAgentSkillReferenceCatalogParams = { workspacePath: "D:/ws", sessionId: "s-1" };`,
  resolveSuggestedCombinations: `const desktopToWeb: LuanAgentResolveSuggestedPluginReferenceParams = { workspacePath: "D:/ws", stableId: "s", operationId: "o", clientMode: "desktop-continuous", deliveryKind: "web-remote-replayable" };
const webToDesktop: LuanAgentResolveSuggestedPluginReferenceParams = { workspacePath: "D:/ws", stableId: "s", operationId: "o", clientMode: "web-remote-replayable", deliveryKind: "desktop-continuous" };`,
  configureArbitraryOptions: `const params: LuanAgentConfigurePluginParams = { workspacePath: "D:/ws", pluginId: "p", scope: "workspace", dryRun: true, clearOptionKeys: ["k1", "k2"], options: { nested: { a: 1 }, list: [1, "x"], none: null } };`,
  listMcpServers: `const withoutMode: LuanAgentListMcpServerStatusesParams = { workspacePath: "D:/ws" };
const connectMode: LuanAgentListMcpServerStatusesParams = { workspacePath: "D:/ws", mode: "connect" };
const stdioServers: LuanAgentListMcpServerStatusesParams = { workspacePath: "D:/ws", mode: "status", mcpServers: [{ name: "n", command: "cmd", args: ["-y"], env: [{ name: "A", value: "B" }] }] };
const httpServers: LuanAgentListMcpServerStatusesParams = { workspacePath: "D:/ws", mcpServers: [{ name: "n", type: "http", url: "https://example.com/mcp", headers: [{ name: "A", value: "B" }] }] };`,
  createAutomationFull: `const params: LuanAgentCreateAutomationParams = { workspacePath: "D:/ws", title: "t", cronExpr: "0 9 * * *", prompt: "p", relativeDelayMinutes: 10, mode: "build", recurring: true, maxRuns: 3, endAt: 1700000000000, modelSelection: { providerId: "zai", modelId: "glm-4.6" }, scheduleRule: { unit: "weekly", interval: 2, hour: 9, minute: 30, anchorAt: 1, weekdays: [1, 3, 5] } };`,
  updateAutomationPartial: `const clearAll: LuanAgentUpdateAutomationParams = { workspacePath: "D:/ws", automationId: "a", title: "t", cronExpr: "0 9 * * *", prompt: "p", modelSelection: null, mode: null, recurring: false, maxRuns: null, endAt: null, scheduleRule: null, scheduleEditedByUser: true };
const onlySchedule: LuanAgentUpdateAutomationParams = { workspacePath: "D:/ws", automationId: "a", scheduleRule: { unit: "monthly", interval: 1, hour: 8, minute: 0, anchorAt: 1, monthDays: [1, 15] } };`,
  automationAdminParams: `const automationId: LuanAgentAutomationIdParams = { workspacePath: "D:/ws", automationId: "a" };
const setEnabled: LuanAgentSetAutomationEnabledParams = { workspacePath: "D:/ws", automationId: "a", enabled: false };
const deleteRun: LuanAgentDeleteAutomationRunParams = { workspacePath: "D:/ws", runId: "r-1" };`,
  marketplaceWriteParams: `const add: LuanAgentAddPluginMarketplaceParams = { workspacePath: "D:/ws", source: "https://example.com/m.json", dryRun: true, operationId: "op" };
const remove: LuanAgentRemovePluginMarketplaceParams = { workspacePath: "D:/ws", marketplace: "m" };`,
  pluginLifecycleParams: `const install: LuanAgentInstallPluginParams = { workspacePath: "D:/ws", marketplace: "m", pluginName: "p", scope: "workspace", dryRun: true, operationId: "op" };
const uninstall: LuanAgentUninstallPluginParams = { workspacePath: "D:/ws", marketplace: "m", pluginId: "p", pluginName: "n", removeCache: true };
const setEnabled: LuanAgentSetPluginEnabledParams = { workspacePath: "D:/ws", pluginId: "p", enabled: true, scope: "user", operationId: "op" };
const restoreBuiltin: LuanAgentRestoreBuiltinPluginParams = { workspacePath: "D:/ws", pluginId: "p" };
const describe: LuanAgentDescribePluginParams = { workspacePath: "D:/ws", marketplace: "m", pluginName: "p" };
const validateWithSource: LuanAgentValidatePluginParams = { workspacePath: "D:/ws", marketplace: "m", pluginName: "p", source: "https://example.com/m.json" };
const resetConfig: LuanAgentResetPluginConfigParams = { workspacePath: "D:/ws", pluginId: "p", scope: "workspace" };`,

  // ---- 应被拒的形状 ----
  viewEmpty: `const params: LuanAgentPluginViewParams = {};`,
  targetMissingPath: `const params: LuanAgentWorkspaceTarget = { workspaceIdentity: "i" };`,
  targetPathNumber: `const params: LuanAgentWorkspaceTarget = { workspacePath: 42 };`,
  targetUnknownField: `const params: LuanAgentWorkspaceTarget = { workspacePath: "D:/ws", bogusField: 1 };`,
  cancelWithWorkspacePath: `const params: LuanAgentCancelPluginOperationParams = { operationId: "op", workspacePath: "D:/ws" };`,
  configScopeOutOfRange: `const params: LuanAgentPluginViewParams = { workspacePath: "D:/ws", configScope: "global" };`,
  addMissingSource: `const params: LuanAgentAddPluginMarketplaceParams = { workspacePath: "D:/ws", dryRun: true };`,
  configureMissingOptions: `const params: LuanAgentConfigurePluginParams = { workspacePath: "D:/ws", pluginId: "p" };`,
  configureOptionsNumber: `const params: LuanAgentConfigurePluginParams = { workspacePath: "D:/ws", pluginId: "p", options: 123 };`,
  configureClearOptionKeysElement: `const params: LuanAgentConfigurePluginParams = { workspacePath: "D:/ws", pluginId: "p", options: {}, clearOptionKeys: ["k", 1] };`,
  setPluginEnabledString: `const params: LuanAgentSetPluginEnabledParams = { workspacePath: "D:/ws", pluginId: "p", enabled: "true" };`,
  resolveSuggestedDeliveryKindOutOfRange: `const params: LuanAgentResolveSuggestedPluginReferenceParams = { workspacePath: "D:/ws", stableId: "s", operationId: "o", clientMode: "desktop-continuous", deliveryKind: "desktop-relay" };`,
  resolveSuggestedMissingStableId: `const params: LuanAgentResolveSuggestedPluginReferenceParams = { workspacePath: "D:/ws", operationId: "o", clientMode: "desktop-continuous", deliveryKind: "desktop-continuous" };`,
  createEndAtString: `const params: LuanAgentCreateAutomationParams = { workspacePath: "D:/ws", title: "t", cronExpr: "c", prompt: "p", endAt: "2026-01-01" };`,
  createEndAtNull: `const params: LuanAgentCreateAutomationParams = { workspacePath: "D:/ws", title: "t", cronExpr: "c", prompt: "p", endAt: null };`,
  createScheduleRuleNull: `const params: LuanAgentCreateAutomationParams = { workspacePath: "D:/ws", title: "t", cronExpr: "c", prompt: "p", scheduleRule: null };`,
  createMaxRunsString: `const params: LuanAgentCreateAutomationParams = { workspacePath: "D:/ws", title: "t", cronExpr: "c", prompt: "p", maxRuns: "5" };`,
  createMissingPrompt: `const params: LuanAgentCreateAutomationParams = { workspacePath: "D:/ws", title: "t", cronExpr: "c" };`,
  createUnknownField: `const params: LuanAgentCreateAutomationParams = { workspacePath: "D:/ws", title: "t", cronExpr: "c", prompt: "p", bogusField: 1 };`,
  createScheduleRuleUnitOutOfRange: `const params: LuanAgentCreateAutomationParams = { workspacePath: "D:/ws", title: "t", cronExpr: "c", prompt: "p", scheduleRule: { unit: "secondly", interval: 1, hour: 0, minute: 0, anchorAt: 1 } };`,
  mcpModeOutOfRange: `const params: LuanAgentListMcpServerStatusesParams = { workspacePath: "D:/ws", mode: "all" };`,
  mcpHttpMissingHeaders: `const params: LuanAgentListMcpServerStatusesParams = { workspacePath: "D:/ws", mcpServers: [{ name: "n", type: "http", url: "https://example.com/mcp" }] };`,
  automationIdMissing: `const params: LuanAgentAutomationIdParams = { workspacePath: "D:/ws" };`,
  runIdMissing: `const params: LuanAgentDeleteAutomationRunParams = { workspacePath: "D:/ws" };`,
  describeMissingPluginName: `const params: LuanAgentDescribePluginParams = { workspacePath: "D:/ws", marketplace: "m" };`,
  installScopeOutOfRange: `const params: LuanAgentInstallPluginParams = { workspacePath: "D:/ws", marketplace: "m", pluginName: "p", scope: "global" };`,
  installMissingMarketplace: `const params: LuanAgentInstallPluginParams = { workspacePath: "D:/ws", pluginName: "p" };`,
  installPluginNameNumber: `const params: LuanAgentInstallPluginParams = { workspacePath: "D:/ws", marketplace: "m", pluginName: 7 };`,
  resetMissingPluginId: `const params: LuanAgentResetPluginConfigParams = { workspacePath: "D:/ws" };`,
  restoreMissingPluginId: `const params: LuanAgentRestoreBuiltinPluginParams = { workspacePath: "D:/ws" };`,
  removeMissingMarketplace: `const params: LuanAgentRemovePluginMarketplaceParams = { workspacePath: "D:/ws" };`,
  updateAutomationUnknownField: `const params: LuanAgentUpdateAutomationParams = { workspacePath: "D:/ws", automationId: "a", bogusField: 1 };`,
} satisfies Record<string, string>;

type FixtureName = keyof typeof FIXTURES;

type Diagnostic = { readonly code: number; readonly message: string };

/** 与 `packages/services/tsconfig.json` 对齐；`lib` 只有一份，避免靠库差异掩盖问题。 */
const COMPILER_OPTIONS: ts.CompilerOptions = {
  strict: true,
  target: ts.ScriptTarget.ES2024,
  lib: ["lib.es2025.d.ts"],
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  types: ["node"],
  verbatimModuleSyntax: true,
  isolatedModules: true,
  noUncheckedIndexedAccess: true,
  skipLibCheck: true,
  noEmit: true,
};

function normalizeKey(fileName: string): string {
  return fileName.replaceAll("\\", "/").toLowerCase();
}

function fixtureFilePath(name: string): string {
  return path.join(TEST_DIR, `__luanAgentPluginParams_${name}.ts`);
}

/** fixture 只在内存里：`fileExists`/`readFile`/`getSourceFile` 三个口子插进去即可。 */
function createFixtureHost(lookup: ReadonlyMap<string, string>): ts.CompilerHost {
  const host = ts.createCompilerHost(COMPILER_OPTIONS);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  const getSourceFile = host.getSourceFile.bind(host);

  host.fileExists = (fileName) => lookup.has(normalizeKey(fileName)) || fileExists(fileName);
  host.readFile = (fileName) => lookup.get(normalizeKey(fileName)) ?? readFile(fileName);
  host.getSourceFile = (fileName, languageVersionOrOptions, onError, shouldCreateNewSourceFile) => {
    const source = lookup.get(normalizeKey(fileName));
    if (source !== undefined) {
      return ts.createSourceFile(fileName, source, languageVersionOrOptions, true);
    }
    return getSourceFile(fileName, languageVersionOrOptions, onError, shouldCreateNewSourceFile);
  };
  return host;
}

type Compilation = {
  readonly moduleDiagnostics: readonly Diagnostic[];
  readonly fixtureDiagnostics: ReadonlyMap<string, readonly Diagnostic[]>;
};

function compileFixtures(): Compilation {
  // 磁盘路径保持原始大小写（改过大小写会让同一文件被算成两个，报 error 1261），
  // 只有查表用的 key 归一化，这样编译器用任意大小写来问都能命中。
  const fixtureNames = Object.keys(FIXTURES) as FixtureName[];
  const sources = new Map(
    fixtureNames.map(
      (name) => [fixtureFilePath(name), `${IMPORT_HEADER}\n${FIXTURES[name]}\n`] as const,
    ),
  );
  const lookup = new Map(
    [...sources].map(([fileName, source]) => [normalizeKey(fileName), source] as const),
  );

  const program = ts.createProgram(
    [...sources.keys(), MODULE_FILE],
    COMPILER_OPTIONS,
    createFixtureHost(lookup),
  );
  // 找不到文件时必须直接失败：否则「0 诊断」会变成「因为根本没编译」而假通过。
  const collect = (fileName: string): Diagnostic[] => {
    const sourceFile = program.getSourceFile(fileName);
    assert.ok(sourceFile !== undefined, `编译器应解析出 ${fileName}`);
    return [
      ...program.getSyntacticDiagnostics(sourceFile),
      ...program.getSemanticDiagnostics(sourceFile),
    ].map((diagnostic) => ({
      code: diagnostic.code,
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
    }));
  };

  const fixtureDiagnostics = new Map<string, readonly Diagnostic[]>();
  for (const name of fixtureNames) {
    fixtureDiagnostics.set(name, collect(fixtureFilePath(name)));
  }
  return { moduleDiagnostics: collect(MODULE_FILE), fixtureDiagnostics };
}

let cached: Compilation | undefined;

function compilation(): Compilation {
  cached ??= compileFixtures();
  return cached;
}

function diagnosticsFor(name: FixtureName): readonly Diagnostic[] {
  const found = compilation().fixtureDiagnostics.get(name);
  assert.ok(found !== undefined, `fixture ${name} 应参与编译`);
  return found;
}

function describeDiagnostics(diagnostics: readonly Diagnostic[]): string {
  return diagnostics.map((entry) => `${entry.code}: ${entry.message}`).join(" / ") || "无诊断";
}

/** 合法基准：必须 0 诊断，否则下面的负例可能是「因为别的原因失败」而假通过。 */
function assertAccepted(...names: readonly FixtureName[]): void {
  for (const name of names) {
    const diagnostics = diagnosticsFor(name);
    assert.deepEqual(
      diagnostics.map((entry) => entry.code),
      [],
      `${name} 应是合法样本，实际 ${describeDiagnostics(diagnostics)}`,
    );
  }
}

/** 负例：既要被拒，也要落在预期的那条规则上（错误码 + 报错里点名的字段）。 */
function assertRejected(name: FixtureName, expectedCode: number, expectedName?: string): void {
  const diagnostics = diagnosticsFor(name);
  assert.ok(
    diagnostics.length > 0,
    `${name} 应被类型检查拒绝，实际 ${describeDiagnostics(diagnostics)}`,
  );
  assert.ok(
    diagnostics.some((entry) => entry.code === expectedCode),
    `${name} 应报 ${expectedCode}，实际 ${describeDiagnostics(diagnostics)}`,
  );
  if (expectedName !== undefined) {
    assert.ok(
      diagnostics.some((entry) => entry.message.includes(expectedName)),
      `${name} 的报错应点名 ${expectedName}，实际 ${describeDiagnostics(diagnostics)}`,
    );
  }
}

test("主路径：参数模块可以被导入，且运行时不导出任何值", async () => {
  const runtime = await import("../src/agent-runtime/luanAgentPluginParams.js");
  assert.deepEqual(
    Object.keys(runtime),
    [],
    "该文件只放类型声明；出现运行时出口说明有校验或常量被塞进了参数契约",
  );
});

test("基准：真实模块在编译器 API 下零诊断（证明后面的拒绝不是环境噪声）", () => {
  const diagnostics = compilation().moduleDiagnostics;
  assert.deepEqual(
    diagnostics.map((entry) => entry.code),
    [],
    `luanAgentPluginParams.ts 自身应无诊断，实际 ${describeDiagnostics(diagnostics)}`,
  );
});

test("主路径：workspace target 只要 workspacePath，两个远程字段可省略", () => {
  assertAccepted("workspaceTargetMinimal");
  assertAccepted("workspaceTargetRemote");
});

test("边界：远程字段显式传 undefined 与省略等价", () => {
  assertAccepted("workspaceTargetMinimal");
  assertAccepted("workspaceTargetExplicitUndefined");
});

test("负例：缺 workspacePath 被拒（同结构基准见上一条）", () => {
  assertAccepted("workspaceTargetMinimal");
  assertRejected("targetMissingPath", 2741, "workspacePath");
  assertRejected("viewEmpty", 2741, "workspacePath");
});

test("负例：workspacePath 必须是字符串", () => {
  assertAccepted("workspaceTargetMinimal");
  assertRejected("targetPathNumber", 2322);
});

test("负例：未知字段因多余属性检查被拒，参数类型没有 index signature 兜底", () => {
  assertAccepted("workspaceTargetMinimal");
  assertRejected("targetUnknownField", 2353, "bogusField");
  assertAccepted("createAutomationFull");
  assertRejected("createUnknownField", 2353, "bogusField");
  assertAccepted("updateAutomationPartial");
  assertRejected("updateAutomationUnknownField", 2353, "bogusField");
});

test("主路径：configScope 只有 user 与 workspace 两个取值", () => {
  assertAccepted("pluginViewScopes");
});

test("负例：configScope 取 global 被拒", () => {
  assertAccepted("pluginViewScopes");
  assertRejected("configScopeOutOfRange", 2322);
});

test("主路径：取消插件操作只按 operationId 定位，不需要 workspace", () => {
  assertAccepted("cancelMinimal");
});

test("负例：取消参数带上 workspacePath 被拒（它没有继承 workspace target，基准见上一条）", () => {
  assertAccepted("cancelMinimal");
  assertRejected("cancelWithWorkspacePath", 2353, "workspacePath");
});

test("主路径：marketplace 定位字段全部可选，update 与 uninstall 只给 workspacePath 也合法", () => {
  assertAccepted("marketplaceLocatorOptional");
  assertAccepted("marketplaceWriteParams");
});

test("负例：remove marketplace 缺 marketplace、add marketplace 缺 source 被拒", () => {
  assertAccepted("marketplaceWriteParams");
  assertRejected("removeMissingMarketplace", 2741, "marketplace");
  assertRejected("addMissingSource", 2741, "source");
});

test("主路径：plugin 与 skill catalog 的 sessionId 省略（当前目录）或给出（会话快照）都合法", () => {
  assertAccepted("catalogSessionOptional");
});

test("主路径：resolveSuggested 的 clientMode 与 deliveryKind 可自由组合，不做跨字段约束", () => {
  assertAccepted("resolveSuggestedCombinations");
});

test("负例：deliveryKind 越界、缺 stableId 被拒", () => {
  assertAccepted("resolveSuggestedCombinations");
  assertRejected("resolveSuggestedDeliveryKindOutOfRange", 2322);
  assertRejected("resolveSuggestedMissingStableId", 2741, "stableId");
});

test("主路径：configure 的 options 接受任意嵌套值，含 null 与混合数组", () => {
  assertAccepted("configureArbitraryOptions");
});

test("负例：options 缺失或不是对象、clearOptionKeys 元素类型错都被拒", () => {
  assertAccepted("configureArbitraryOptions");
  assertRejected("configureMissingOptions", 2741, "options");
  assertRejected("configureOptionsNumber", 2322);
  assertRejected("configureClearOptionKeysElement", 2322);
});

test("主路径：mcp servers 的 mode 是 connect 与 status，stdio 与 http 两种成员形状都能传", () => {
  assertAccepted("listMcpServers");
});

test("负例：mode 取 all 被拒，http 成员缺 headers 被拒", () => {
  assertAccepted("listMcpServers");
  assertRejected("mcpModeOutOfRange", 2322);
  assertRejected("mcpHttpMissingHeaders", 2322);
});

test("主路径：create automation 接受全量字段，scheduleRule 用 shared 的真实规则类型", () => {
  assertAccepted("createAutomationFull");
});

test("负例：create automation 缺 prompt、scheduleRule.unit 越界、数值字段给字符串都被拒", () => {
  assertAccepted("createAutomationFull");
  assertRejected("createMissingPrompt", 2741, "prompt");
  assertRejected("createScheduleRuleUnitOutOfRange", 2322);
  assertRejected("createMaxRunsString", 2322);
  assertRejected("createEndAtString", 2322);
});

test("不变量：create 的可选字段不接受 null，清空语义只属于 update", () => {
  assertAccepted("createAutomationFull");
  assertRejected("createEndAtNull", 2322);
  assertRejected("createScheduleRuleNull", 2322);
  assertAccepted("updateAutomationPartial");
});

test("主路径：update automation 用 null 表示清空，只给一个字段也算合法", () => {
  assertAccepted("updateAutomationPartial");
});

test("主路径：其余管理参数的最小形状", () => {
  assertAccepted("automationAdminParams");
  assertAccepted("pluginLifecycleParams");
});

test("负例：管理参数缺必填字段被拒，报错点名缺失字段", () => {
  assertAccepted("automationAdminParams");
  assertAccepted("pluginLifecycleParams");
  assertRejected("automationIdMissing", 2741, "automationId");
  assertRejected("runIdMissing", 2741, "runId");
  assertRejected("resetMissingPluginId", 2741, "pluginId");
  assertRejected("restoreMissingPluginId", 2741, "pluginId");
  assertRejected("describeMissingPluginName", 2741, "pluginName");
  assertRejected("installMissingMarketplace", 2741, "marketplace");
});

test("负例：管理参数的类型错与枚举越界被拒", () => {
  assertAccepted("pluginLifecycleParams");
  assertRejected("setPluginEnabledString", 2322);
  assertRejected("installPluginNameNumber", 2322);
  assertRejected("installScopeOutOfRange", 2322);
});
