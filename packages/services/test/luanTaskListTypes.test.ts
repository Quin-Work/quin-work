import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

/**
 * Luan task 列表契约（session/luanTaskListTypes.ts）。
 *
 * 该模块只有 `export type` / `export interface`，运行时导入拿到的是空模块：
 * 它唯一的可观察行为就是**编译器接受或拒绝哪些形状**。因此这里用 TypeScript
 * 编译器 API 在内存里编译一段样例源码（不落盘），以「合法样本零诊断」证明基准
 * 合法、以「非法样本报出指定错误码」钉住边界；编译开关与 tsconfig.base.json、
 * packages/services/tsconfig.json 的严格配置一致（strict / nodenext / skipLibCheck）。
 *
 * 两条防假通过措施：
 * 1. 每条负例都有一个结构相同的合法孪生样本（缺字段的孪生是完整对象、越界的孪生是
 *    同字段合法对象），负例报错时说明是结构性拒绝，而不是整段样例根本没编译成功。
 * 2. 单独断言探针解析到被测模块本体、且契约类型名一个不少——否则导入失效会让类型
 *    退化成 any，负例全部“通过”得毫无意义。
 */

const MODULE_IMPORT_SPECIFIER = "../src/session/luanTaskListTypes.js";
const MODULE_FILE_SUFFIX = "packages/services/src/session/luanTaskListTypes.ts";
const PROBE_FILE_NAME = "__luanTaskListTypes.probe.ts";

/** 模块对外的契约类型名；探针逐个 import，缺一个都会让守卫用例失败。 */
const CONTRACT_TYPE_NAMES = [
  "LuanGroupedTaskRef",
  "LuanGroupedTaskView",
  "LuanGroupedTaskViewNode",
  "LuanGroupedTaskViewOrderInput",
  "LuanGroupedTaskViewQuery",
  "LuanGroupedTaskViewStructure",
  "LuanGroupedTaskViewStructureMember",
  "LuanGroupedTaskViewStructureTopOrder",
  "LuanGroupedTaskViewTopLevelNodeRef",
  "LuanTaskGroup",
  "LuanTaskGroupColor",
  "LuanTaskListKind",
  "LuanTaskListQuery",
  "LuanTaskListResult",
  "LuanTaskListItem",
  "LuanTaskListSortBy",
  "LuanTaskListWorkspaceScope",
  "LuanWorkspaceEventSubscriptionParams",
] as const;

const PROBE_PRELUDE = [
  "import type {",
  ...CONTRACT_TYPE_NAMES.map((name) => `  ${name},`),
  `} from "${MODULE_IMPORT_SPECIFIER}";`,
  "",
].join("\n");

const COMPILER_OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2024,
  lib: ["lib.es2024.d.ts"],
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  strict: true,
  noUncheckedIndexedAccess: true,
  verbatimModuleSyntax: true,
  isolatedModules: true,
  skipLibCheck: true,
  noEmit: true,
  types: ["node"],
};

interface RejectedOutcome {
  /** 允许出现的错误码，多一个都算失败。 */
  codes: number[];
  /** 诊断消息里必须提到的标识符（只在编译器确实会点名时声明）。 */
  mentions?: string[];
}

interface TypeCase {
  title: string;
  code: string;
  expect: "clean" | RejectedOutcome;
}

const TYPE_CASES: TypeCase[] = [
  {
    title: "分组色枚举的每个取值都能赋值，穷举映射缺一即失败",
    expect: "clean",
    code: `const allGroupColors: Record<LuanTaskGroupColor, true> = {
  gray: true,
  red: true,
  orange: true,
  yellow: true,
  green: true,
  blue: true,
  purple: true,
};`,
  },
  {
    title: "分组对象完整形状合法",
    expect: "clean",
    code: `const group: LuanTaskGroup = {
  id: "g-1",
  title: "今天",
  color: "blue",
  createdAt: 1,
  updatedAt: 2,
};`,
  },
  {
    title: "分组色取枚举外的字面量被拒",
    expect: { codes: [2322], mentions: ["pink"] },
    code: `const groupWithUnknownColor: LuanTaskGroup = {
  id: "g-1",
  title: "今天",
  color: "pink",
  createdAt: 1,
  updatedAt: 2,
};`,
  },
  {
    title: "分组对象缺必需时间戳被拒",
    expect: { codes: [2739], mentions: ["createdAt", "updatedAt"] },
    code: `const groupWithoutStamps: LuanTaskGroup = { id: "g-1", title: "今天", color: "gray" };`,
  },
  {
    title: "分组对象带契约外字段被拒",
    expect: { codes: [2353], mentions: ["pinned"] },
    code: `const groupWithExtraField: LuanTaskGroup = {
  id: "g-1",
  title: "今天",
  color: "gray",
  createdAt: 1,
  updatedAt: 2,
  pinned: true,
};`,
  },
  {
    title: "列表查询主路径合法：search 与 limit 可省略，scope 只给路径也可",
    expect: "clean",
    code: `const scope: LuanTaskListWorkspaceScope = {
  workspacePath: "/w",
  workspaceIdentity: "remote:/w",
  workspacePurpose: "project",
};
const listQuery: LuanTaskListQuery = {
  kind: "timeline",
  workspaceScopes: [scope, { workspacePath: "/w2" }],
  sortBy: "updated",
  search: "报告",
  limit: 20,
};
const listQueryWithoutOptional: LuanTaskListQuery = {
  kind: "active",
  workspaceScopes: [],
  sortBy: "created",
};`,
  },
  {
    title: "列表查询 kind 取枚举外字面量被拒",
    expect: { codes: [2322], mentions: ["running"] },
    code: `const listQueryWithBadKind: LuanTaskListQuery = {
  kind: "running",
  workspaceScopes: [],
  sortBy: "created",
};`,
  },
  {
    title: "列表查询 sortBy 取枚举外字面量被拒",
    expect: { codes: [2322], mentions: ["name"] },
    code: `const listQueryWithBadSort: LuanTaskListQuery = {
  kind: "active",
  workspaceScopes: [],
  sortBy: "name",
};`,
  },
  {
    title: "列表查询缺 sortBy 被拒",
    expect: { codes: [2741], mentions: ["sortBy"] },
    code: `const listQueryWithoutSort: LuanTaskListQuery = { kind: "active", workspaceScopes: [] };`,
  },
  {
    title: "列表查询带未知参数被拒",
    expect: { codes: [2353], mentions: ["offset"] },
    code: `const listQueryWithOffset: LuanTaskListQuery = {
  kind: "active",
  workspaceScopes: [],
  sortBy: "created",
  offset: 5,
};`,
  },
  {
    title: "workspace scope 缺 workspacePath 被拒，identity 不能替代路径",
    expect: { codes: [2741], mentions: ["workspacePath"] },
    code: `const scopeWithoutPath: LuanTaskListWorkspaceScope = { workspaceIdentity: "remote:/w" };`,
  },
  {
    title: "task 列表项合法：meta 必需字段齐备，搜索片段可省略",
    expect: "clean",
    code: `const listItem: LuanTaskListItem = {
  taskId: "t-1",
  traceId: "trace-1",
  title: "写测试",
  workspacePath: "/w",
  createdAt: 1,
  updatedAt: 2,
  mode: "auto",
  searchSnippet: "写测试",
  searchSnippets: ["写测试", "测试"],
};
const listItemWithoutSnippets: LuanTaskListItem = {
  taskId: "t-2",
  traceId: "trace-2",
  title: "无片段",
  workspacePath: "/w",
  createdAt: 1,
  updatedAt: 2,
  mode: "build",
};`,
  },
  {
    title: "task 列表项缺 meta 必需字段被拒",
    expect: { codes: [2322], mentions: ["traceId"] },
    code: `const listItemWithoutTrace: LuanTaskListItem = {
  taskId: "t-3",
  title: "缺 traceId",
  workspacePath: "/w",
  createdAt: 1,
  updatedAt: 2,
  mode: "auto",
};`,
  },
  {
    title: "task 列表项 searchSnippets 传单个字符串而非数组被拒",
    expect: { codes: [2322] },
    code: `const listItemWithBadSnippets: LuanTaskListItem = {
  taskId: "t-4",
  traceId: "trace-4",
  title: "片段类型错",
  workspacePath: "/w",
  createdAt: 1,
  updatedAt: 2,
  mode: "auto",
  searchSnippets: "写测试",
};`,
  },
  {
    title: "列表结果合法：空结果也能表达，total 与 hasMore 类型受约束",
    expect: "clean",
    code: `const emptyListResult: LuanTaskListResult = { items: [], total: 0, hasMore: false };`,
  },
  {
    title: "列表结果 hasMore 传字符串被拒",
    expect: { codes: [2322] },
    code: `const listResultWithStringFlag: LuanTaskListResult = { items: [], total: 0, hasMore: "no" };`,
  },
  {
    title: "grouped 原始结构合法：sortOrder 允许 null 与 0，identity 可省略",
    expect: "clean",
    code: `const structure: LuanGroupedTaskViewStructure = {
  groups: [{ id: "g-1", title: "今天", color: "green", createdAt: 1, updatedAt: 2 }],
  members: [
    {
      groupId: "g-1",
      workspaceKey: "/w",
      workspacePath: "/w",
      taskId: "t-1",
      sortOrder: null,
      addedAt: 10,
    },
    {
      groupId: "g-1",
      workspaceKey: "remote:/w",
      workspacePath: "/w",
      workspaceIdentity: "remote:/w",
      taskId: "t-2",
      sortOrder: 0,
      addedAt: 11,
    },
  ],
  topLevelOrders: [
    { type: "group", groupId: "g-1", sortOrder: 1 },
    { type: "task", workspaceKey: "/w", taskId: "t-9", sortOrder: 2 },
  ],
};`,
  },
  {
    title: "grouped 原始结构允许三个集合全空",
    expect: "clean",
    code: `const emptyStructure: LuanGroupedTaskViewStructure = {
  groups: [],
  members: [],
  topLevelOrders: [],
};`,
  },
  {
    title: "顶层序的 task 形态缺 workspaceKey 被拒",
    expect: { codes: [2322], mentions: ["workspaceKey"] },
    code: `const bareTaskOrder: LuanGroupedTaskViewStructureTopOrder = {
  type: "task",
  taskId: "t-1",
  sortOrder: 1,
};`,
  },
  {
    title: "顶层序的 group 形态缺 sortOrder 被拒",
    expect: { codes: [2322], mentions: ["sortOrder"] },
    code: `const groupOrderWithoutSort: LuanGroupedTaskViewStructureTopOrder = { type: "group", groupId: "g-1" };`,
  },
  {
    title: "顶层序 type 取未知取值被拒",
    expect: { codes: [2322] },
    code: `const unknownKindOrder: LuanGroupedTaskViewStructureTopOrder = {
  type: "workspace",
  groupId: "g-1",
  sortOrder: 1,
};`,
  },
  {
    title: "视图节点两种形态合法：group 带 tasks，task 可省略 sortOrder",
    expect: "clean",
    code: `const groupNode: LuanGroupedTaskViewNode = {
  type: "group",
  group: { id: "g-1", title: "今天", color: "yellow", createdAt: 1, updatedAt: 2 },
  tasks: [
    {
      taskId: "t-1",
      traceId: "trace-1",
      title: "任务",
      workspacePath: "/w",
      createdAt: 1,
      updatedAt: 2,
      mode: "plan",
    },
  ],
  sortOrder: 3,
};
const taskNode: LuanGroupedTaskViewNode = {
  type: "task",
  task: {
    taskId: "t-2",
    traceId: "trace-2",
    title: "任务",
    workspacePath: "/w",
    createdAt: 1,
    updatedAt: 2,
    mode: "edit",
  },
};
const view: LuanGroupedTaskView = { nodes: [groupNode, taskNode] };
const viewWithoutNodes: LuanGroupedTaskView = { nodes: [] };`,
  },
  {
    title: "视图节点混用 group 与 task 字段被拒",
    expect: { codes: [2353], mentions: ["group"] },
    code: `const mixedNode: LuanGroupedTaskViewNode = {
  type: "task",
  task: {
    taskId: "t-2",
    traceId: "trace-2",
    title: "任务",
    workspacePath: "/w",
    createdAt: 1,
    updatedAt: 2,
    mode: "edit",
  },
  group: { id: "g-1", title: "今天", color: "yellow", createdAt: 1, updatedAt: 2 },
  tasks: [],
};`,
  },
  {
    title: "视图节点 sortOrder 传字符串被拒",
    expect: { codes: [2322] },
    code: `const badOrderNode: LuanGroupedTaskViewNode = {
  type: "task",
  task: {
    taskId: "t-3",
    traceId: "trace-3",
    title: "任务",
    workspacePath: "/w",
    createdAt: 1,
    updatedAt: 2,
    mode: "edit",
  },
  sortOrder: "1",
};`,
  },
  {
    title: "顶层节点引用两种形态合法：group 只给 groupId，task 只给任务引用",
    expect: "clean",
    code: `const taskRef: LuanGroupedTaskRef = {
  workspacePath: "/w",
  workspaceIdentity: "remote:/w",
  taskId: "t-1",
};
const groupNodeRef: LuanGroupedTaskViewTopLevelNodeRef = { type: "group", groupId: "g-1" };
const taskNodeRef: LuanGroupedTaskViewTopLevelNodeRef = { type: "task", task: taskRef };`,
  },
  {
    title: "顶层 task 引用缺少嵌套 task 对象被拒",
    expect: { codes: [2561], mentions: ["taskId"] },
    code: `const flattenedRef: LuanGroupedTaskViewTopLevelNodeRef = { type: "task", taskId: "t-1" };`,
  },
  {
    title: "grouped 排序输入合法：顶层节点与组内成员引用都接受",
    expect: "clean",
    code: `const orderInput: LuanGroupedTaskViewOrderInput = {
  workspaceScopes: [{ workspacePath: "/w" }],
  topLevelNodes: [
    { type: "group", groupId: "g-1" },
    { type: "task", task: { workspacePath: "/w", taskId: "t-1" } },
  ],
  groups: [{ groupId: "g-1", taskRefs: [{ workspacePath: "/w", taskId: "t-1" }] }],
};`,
  },
  {
    title: "grouped 视图查询合法：includeAllWorkspaces 可省略也可显式 true",
    expect: "clean",
    code: `const viewQuery: LuanGroupedTaskViewQuery = { workspaceScopes: [], includeAllWorkspaces: true };
const viewQueryWithoutFlag: LuanGroupedTaskViewQuery = { workspaceScopes: [{ workspacePath: "/w" }] };`,
  },
  {
    title: "workspace 事件订阅参数只给路径即合法，identity 可选",
    expect: "clean",
    code: `const localSubscription: LuanWorkspaceEventSubscriptionParams = { workspacePath: "/w" };
const remoteSubscription: LuanWorkspaceEventSubscriptionParams = {
  workspacePath: "/w",
  workspaceIdentity: "remote:/w",
};`,
  },
  {
    title: "workspace 事件订阅参数缺 workspacePath 被拒",
    expect: { codes: [2741], mentions: ["workspacePath"] },
    code: `const subscriptionWithoutPath: LuanWorkspaceEventSubscriptionParams = {
  workspaceIdentity: "remote:/w",
};`,
  },
];

interface ProbeDiagnostic {
  code: number;
  line: number;
  message: string;
}

interface ProbeLocation {
  start: number;
  end: number;
}

function normalizePath(fileName: string | undefined): string {
  return (fileName ?? "").replace(/\\/g, "/");
}

function countLines(text: string): number {
  return text.split("\n").length;
}

function describeDiagnostic(diagnostic: ProbeDiagnostic): string {
  return `${diagnostic.code}@${diagnostic.line}: ${diagnostic.message}`;
}

/**
 * 把全部样例拼成一份内存源码后交给编译器；只收集探针文件自身的诊断，
 * 依赖包（@luan/shared 等）的错误与本模块契约无关。
 */
function compileProbe(cases: TypeCase[]): {
  diagnostics: ProbeDiagnostic[];
  locations: Map<string, ProbeLocation>;
  moduleFile: ts.SourceFile | undefined;
  checker: ts.TypeChecker;
} {
  const testDirectory = dirname(fileURLToPath(import.meta.url));
  const probePath = resolve(dirname(testDirectory), "test", PROBE_FILE_NAME).replace(/\\/g, "/");

  let source = PROBE_PRELUDE;
  const locations = new Map<string, ProbeLocation>();
  for (const item of cases) {
    const start = countLines(source);
    source += `${item.code}\n`;
    locations.set(item.title, { start, end: countLines(source) - 1 });
  }

  const host = ts.createCompilerHost(COMPILER_OPTIONS, true);
  const defaultGetSourceFile = host.getSourceFile.bind(host);
  host.fileExists = (fileName) => fileName === probePath || ts.sys.fileExists(fileName);
  host.readFile = (fileName) => (fileName === probePath ? source : ts.sys.readFile(fileName));
  host.getSourceFile = (fileName, languageVersion, onError, shouldCreateNewSourceFile) =>
    fileName === probePath
      ? ts.createSourceFile(fileName, source, languageVersion, true, ts.ScriptKind.TS)
      : defaultGetSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile);

  const program = ts.createProgram([probePath], COMPILER_OPTIONS, host);
  const diagnostics = ts
    .getPreEmitDiagnostics(program)
    .filter(
      (diagnostic) => diagnostic.file && normalizePath(diagnostic.file.fileName) === probePath,
    )
    .map((diagnostic) => ({
      code: diagnostic.code,
      line:
        (diagnostic.file as ts.SourceFile).getLineAndCharacterOfPosition(diagnostic.start ?? 0)
          .line + 1,
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, " | "),
    }));

  return {
    diagnostics,
    locations,
    moduleFile: program
      .getSourceFiles()
      .find((file) => normalizePath(file.fileName).endsWith(MODULE_FILE_SUFFIX)),
    checker: program.getTypeChecker(),
  };
}

const PROBE = compileProbe(TYPE_CASES);

function probeRange(title: string): ProbeLocation {
  const location = PROBE.locations.get(title);
  if (!location) {
    throw new Error(`缺少样例定位：${title}`);
  }
  return location;
}

function diagnosticsFor(title: string): ProbeDiagnostic[] {
  const range = probeRange(title);
  return PROBE.diagnostics.filter(
    (diagnostic) => diagnostic.line >= range.start && diagnostic.line <= range.end,
  );
}

test("探针解析到被测模块本体，且契约类型名一个不少", () => {
  const { moduleFile, checker } = PROBE;
  assert.ok(moduleFile, `应解析到 ${MODULE_FILE_SUFFIX}，否则断言会打在解析失败的 any 替身上`);
  const moduleSymbol = checker.getSymbolAtLocation(moduleFile) ?? moduleFile.symbol;
  assert.ok(moduleSymbol, "被测模块应有导出符号表");
  const exportedNames = new Set(
    checker.getExportsOfModule(moduleSymbol).map((symbol) => symbol.name),
  );
  const missing = CONTRACT_TYPE_NAMES.filter((name) => !exportedNames.has(name));
  assert.deepEqual(missing, [], "模块缺少这些契约类型导出");
});

test("样例源码没有语法层错误，负例只可能被类型检查拒绝", () => {
  const syntaxErrors = PROBE.diagnostics.filter((diagnostic) => diagnostic.code < 2000);
  assert.deepEqual(syntaxErrors.map(describeDiagnostic), [], "样例源码本身应可解析");
});

for (const item of TYPE_CASES) {
  if (item.expect === "clean") {
    test(item.title, () => {
      const hits = diagnosticsFor(item.title).map(describeDiagnostic);
      assert.deepEqual(hits, [], "合法样本不该产生任何编译诊断");
    });
    continue;
  }

  test(item.title, () => {
    const hits = diagnosticsFor(item.title);
    assert.ok(hits.length > 0, "该样本应被编译器拒绝，实际零诊断");
    const unexpected = hits
      .filter((diagnostic) => !item.expect.codes.includes(diagnostic.code))
      .map(describeDiagnostic);
    assert.deepEqual(unexpected, [], "出现预期之外的诊断");
    for (const mention of item.expect.mentions ?? []) {
      const mentioned = hits.some((diagnostic) => diagnostic.message.includes(mention));
      assert.ok(mentioned, `诊断应点名 ${mention}：${hits.map(describeDiagnostic).join(" ／ ")}`);
    }
  });
}
