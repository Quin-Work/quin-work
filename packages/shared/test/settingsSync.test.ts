import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import ts from "typescript";

import * as settingsSyncModule from "../src/settings-sync.js";

/**
 * `packages/shared/src/settings-sync.ts` 的契约：外部 Agent（Claude Code / Codex / Goose …）
 * 设置导入的载荷形状——发现结果、选择项、逐类别导入结果与首启提示状态。
 *
 * 这个模块里**没有任何运行时值**：整份文件只有 `export type` / `export interface`，编译产物是
 * 空的。所以它的可观察契约只能在编译期核对，判定方式是真调用 TypeScript 编译器（与
 * `pnpm typecheck` 同一实现）对内存中的夹具做全量诊断，夹具不落盘。
 *
 * 守三类事实：
 * 1. **字面量词表**：agent / category / scope / skipReason 这些字符串是服务层与 UI 之间的载荷
 *    （desktop 侧经 IPC、远程侧经 RPC），UI 侧再用 `key.split(":")` + `as` 断言还原（见
 *    `packages/ui/src/hooks/useSettingsSync.ts` 的 `buildStateSelections`），这条路径上没有编译期
 *    保护；词表增删改就是协议变更，必须逐个钉住。
 * 2. **主路径可拼装**：合法载荷必须能按声明拼出来——先有合法基准，下面的越界负例才有意义。
 * 3. **越界必被拒**：越界字面量、未知字段、缺必填字段、错的基本类型都要被检查器拒绝。
 *
 * 写负例时注意 `@ts-expect-error` 的落位：它只吃掉**下一行**的诊断，而多行对象字面量的类型
 * 错误报在出错的属性行上、多行类型别名的错误报在约束子句那一行上，指令写错位置会变成
 * TS2578（未使用的指令）而错误照样抛出。
 */

const fixtureDirectory = path.dirname(fileURLToPath(import.meta.url));

/** 与 `tsconfig.base.json` 对齐，外加 `strict`；`types: []` 让夹具不依赖 Node/DOM 全局。 */
const compilerOptions: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2024,
  lib: ["lib.es2024.d.ts"],
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  strict: true,
  skipLibCheck: true,
  verbatimModuleSyntax: true,
  isolatedModules: true,
  noUncheckedIndexedAccess: true,
  noEmit: true,
  types: [],
};

interface FixtureDiagnostic {
  code: number;
  line: number;
  message: string;
}

function diagnoseFixture(source: string): FixtureDiagnostic[] {
  const fileName = path.join(fixtureDirectory, "__settingsSyncTypeFixture.ts");
  const host = ts.createCompilerHost(compilerOptions, true);
  const readSourceFile: ts.CompilerHost["getSourceFile"] = host.getSourceFile.bind(host);
  host.getSourceFile = (candidate, languageVersion, onError, shouldCreateNewSourceFile) =>
    path.resolve(candidate) === path.resolve(fileName)
      ? ts.createSourceFile(candidate, source, languageVersion, true)
      : readSourceFile(candidate, languageVersion, onError, shouldCreateNewSourceFile);
  const program = ts.createProgram([fileName], compilerOptions, host);
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => ({
    code: diagnostic.code,
    line:
      diagnostic.file && diagnostic.start !== undefined
        ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1
        : 0,
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
  }));
}

/** 诊断里带上夹具原文，`@ts-expect-error` 放错行时能直接从失败信息里看出来。 */
function formatDiagnostics(source: string, diagnostics: readonly FixtureDiagnostic[]): string {
  const lines = source.split("\n");
  return diagnostics
    .map(
      (item) =>
        `TS${item.code} 第 ${item.line} 行：${item.message}\n    ${lines[item.line - 1] ?? ""}`,
    )
    .join("\n");
}

function assertNoDiagnostics(source: string, context: string): void {
  const diagnostics = diagnoseFixture(source);
  assert.deepEqual(diagnostics, [], `${context}：\n${formatDiagnostics(source, diagnostics)}`);
}

const TYPE_IMPORTS = `import type {
  SettingsSyncAgent,
  SettingsSyncAgentSummary,
  SettingsSyncCategory,
  SettingsSyncCategorySummary,
  SettingsSyncClaudeAgentsFileCopyResult,
  SettingsSyncClaudeAgentsFileMigrationStatus,
  SettingsSyncCommandImportResult,
  SettingsSyncCommandSkipReason,
  SettingsSyncDiscoveryResult,
  SettingsSyncFirstRunPromptState,
  SettingsSyncImportMode,
  SettingsSyncImportResult,
  SettingsSyncMcpServerImportResult,
  SettingsSyncMcpServerSkipReason,
  SettingsSyncPluginImportResult,
  SettingsSyncPluginSkipReason,
  SettingsSyncProgressEvent,
  SettingsSyncSelection,
  SettingsSyncSkillImportResult,
  SettingsSyncSkillSkipReason,
  SettingsSyncSourceCommandSummary,
  SettingsSyncSourceMcpServerSummary,
  SettingsSyncSourcePluginSummary,
  SettingsSyncSourceRootSummary,
  SettingsSyncSourceScope,
  SettingsSyncSourceSkillSummary,
  SettingsSyncTaskImportResult,
} from "../src/settings-sync.js";
`;

/** 主路径：把发现结果、选择项、进度事件和四类导入结果按声明完整拼一遍。 */
const VALID_PAYLOAD_FIXTURE = `${TYPE_IMPORTS}
const importableSkill: SettingsSyncSourceSkillSummary = {
  name: "brainstorming",
  path: "/home/u/.claude/skills/brainstorming",
  importable: true,
  version: "1.2.3",
};
const skippedSkill: SettingsSyncSourceSkillSummary = {
  name: "dup",
  path: "/home/u/.claude/skills/dup",
  importable: false,
  skipReason: "sameNameExists",
};
const command: SettingsSyncSourceCommandSummary = {
  name: "review",
  path: "/home/u/.claude/commands/review.md",
  importable: false,
  skipReason: "targetExists",
  description: "代码审查",
  argumentHint: "<path>",
};
const plugin: SettingsSyncSourcePluginSummary = {
  name: "shop",
  path: "/home/u/.claude/plugins/shop",
  importable: true,
  version: "0.0.1",
};
const mcpServer: SettingsSyncSourceMcpServerSummary = {
  name: "github",
  path: "/home/u/.claude.json",
  importable: false,
  skipReason: "sameNameExists",
};
const globalRoot: SettingsSyncSourceRootSummary = {
  scope: "global",
  path: "/home/u/.claude",
  discoveredCount: 4,
  importableCount: 2,
  skippedCount: 2,
  skills: [importableSkill, skippedSkill],
  commands: [command],
  plugins: [plugin],
  mcpServers: [mcpServer],
};
const projectRoot: SettingsSyncSourceRootSummary = {
  scope: "project",
  path: "/home/u/work/.claude",
  discoveredCount: 1,
  importableCount: 1,
  skills: [importableSkill],
};
const skillsCategory: SettingsSyncCategorySummary = {
  category: "skills",
  discoveredCount: 4,
  importableCount: 2,
  skippedCount: 2,
  sourcePaths: ["/home/u/.claude/skills", "/home/u/work/.claude/skills"],
  sourceRoots: [globalRoot, projectRoot],
  selectedByDefault: true,
};
const mcpCategory: SettingsSyncCategorySummary = {
  category: "mcpServers",
  discoveredCount: 1,
  importableCount: 0,
  selectedByDefault: false,
};
const claudeSummary: SettingsSyncAgentSummary = {
  agent: "claudeCode",
  discovered: true,
  categories: [skillsCategory, mcpCategory],
};
const codexSummary: SettingsSyncAgentSummary = {
  agent: "codexCli",
  discovered: false,
  categories: [],
};
const discovery: SettingsSyncDiscoveryResult = { agents: [claudeSummary, codexSummary] };

const fullSelection: SettingsSyncSelection = {
  agent: "codexCli",
  category: "commands",
  sourceScope: "global",
  targetScope: "project",
  importMode: "symlink",
  skillPaths: ["/home/u/.claude/skills/brainstorming"],
  commandPaths: ["/home/u/.claude/commands/review.md"],
  pluginPaths: [],
  mcpServerPaths: ["/home/u/.claude.json"],
};
const selectionWithoutOptionals: SettingsSyncSelection = { agent: "quin", category: "skills" };

const progress: SettingsSyncProgressEvent = {
  total: 4,
  completed: 2,
  currentAgent: "openCode",
  currentCategory: "plugins",
  successCount: 1,
  skippedCount: 1,
  failedCount: 0,
};
const emptyProgress: SettingsSyncProgressEvent = {
  total: 0,
  completed: 0,
  successCount: 0,
  skippedCount: 0,
  failedCount: 0,
};

const importedSkill: SettingsSyncSkillImportResult = {
  name: "brainstorming",
  path: "/home/u/.claude/skills/brainstorming",
  sourceScope: "global",
  status: "imported",
  version: "1.2.3",
};
const skippedCommand: SettingsSyncCommandImportResult = {
  name: "review",
  path: "/home/u/.claude/commands/review.md",
  sourceScope: "global",
  status: "skipped",
  skipReason: "targetExists",
};
const failedPlugin: SettingsSyncPluginImportResult = {
  name: "shop",
  path: "/home/u/.claude/plugins/shop",
  sourceScope: "project",
  status: "failed",
};
const importedMcpServer: SettingsSyncMcpServerImportResult = {
  name: "github",
  path: "/home/u/.claude.json",
  sourceScope: "global",
  status: "imported",
};
const skillsTask: SettingsSyncTaskImportResult = {
  agent: "goose",
  category: "skills",
  status: "success",
  importedCount: 1,
  skippedCount: 0,
  failedCount: 0,
  skillResults: [importedSkill],
};
const commandsTask: SettingsSyncTaskImportResult = {
  agent: "qwenCode",
  category: "commands",
  status: "skipped",
  importedCount: 0,
  skippedCount: 1,
  failedCount: 0,
  commandResults: [skippedCommand],
};
const pluginsTask: SettingsSyncTaskImportResult = {
  agent: "roo",
  category: "plugins",
  status: "failed",
  importedCount: 0,
  skippedCount: 0,
  failedCount: 1,
  pluginResults: [failedPlugin],
};
const mcpTask: SettingsSyncTaskImportResult = {
  agent: "agents",
  category: "mcpServers",
  status: "success",
  importedCount: 1,
  skippedCount: 0,
  failedCount: 0,
  mcpServerResults: [importedMcpServer],
};
const importResult: SettingsSyncImportResult = {
  successCount: 1,
  skippedCount: 1,
  failedCount: 1,
  taskResults: [skillsTask, commandsTask, pluginsTask, mcpTask],
};

const migrationStatus: SettingsSyncClaudeAgentsFileMigrationStatus = {
  sourcePath: "/home/u/.claude/CLAUDE.md",
  targetPath: "/home/u/.claude/AGENTS.md",
  sourceExists: true,
  targetExists: false,
  supported: false,
  unavailableReason: "missingSource",
};
const copyResult: SettingsSyncClaudeAgentsFileCopyResult = {
  sourcePath: "/home/u/.claude/CLAUDE.md",
  targetPath: "/home/u/.claude/AGENTS.md",
  status: "copied",
  overwritten: true,
  skippedReason: "targetExists",
};
const firstRunPrompt: SettingsSyncFirstRunPromptState = { handled: false };
export { discovery, fullSelection, selectionWithoutOptionals, progress, emptyProgress, importResult, migrationStatus, copyResult, firstRunPrompt };
`;

/** 边界：可选字段整片省略、显式空数组、以及各词表的每个成员。 */
const BOUNDARY_FIXTURE = `${TYPE_IMPORTS}
const minimalRoot: SettingsSyncSourceRootSummary = {
  scope: "project",
  path: "/home/u/work/.claude",
  discoveredCount: 0,
  importableCount: 0,
};
const explicitEmptyRoot: SettingsSyncSourceRootSummary = {
  scope: "global",
  path: "/home/u/.claude",
  discoveredCount: 0,
  importableCount: 0,
  skippedCount: 0,
  skills: [],
  commands: [],
  plugins: [],
  mcpServers: [],
};
const minimalCategory: SettingsSyncCategorySummary = {
  category: "providers",
  discoveredCount: 0,
  importableCount: 0,
  selectedByDefault: false,
};
const everyAgent: readonly SettingsSyncAgent[] = [
  "quin",
  "claudeCode",
  "codexCli",
  "openCode",
  "openClaw",
  "augment",
  "continue",
  "goose",
  "qwenCode",
  "qode",
  "qodeCn",
  "windsurf",
  "trae",
  "traeCn",
  "kiroCli",
  "roo",
  "codeBuddy",
  "workbuddy",
  "reasonix",
  "agents",
];
const everyCategory: readonly SettingsSyncCategory[] = [
  "providers",
  "skills",
  "commands",
  "plugins",
  "mcpServers",
];
const everyScope: readonly SettingsSyncSourceScope[] = ["global", "project"];
const everyImportMode: readonly SettingsSyncImportMode[] = ["copy", "symlink"];
const everySkillSkipReason: readonly SettingsSyncSkillSkipReason[] = ["targetExists", "sameNameExists"];
const everyMcpSkipReason: readonly SettingsSyncMcpServerSkipReason[] = ["sameNameExists"];
const copySkippedWithoutTarget: SettingsSyncClaudeAgentsFileCopyResult = {
  sourcePath: "/home/u/.claude/CLAUDE.md",
  targetPath: "/home/u/.claude/AGENTS.md",
  status: "skipped",
  overwritten: false,
  skippedReason: "missingSource",
};
export { minimalRoot, explicitEmptyRoot, minimalCategory, everyAgent, everyCategory, everyScope, everyImportMode, everySkillSkipReason, everyMcpSkipReason, copySkippedWithoutTarget };
`;

/**
 * 这几组字段之间没有互斥约束：`status` 不约束 `skipReason`，`status: success` 不约束失败计数，
 * `supported: false` 不约束 `unavailableReason`——它们不是可辨识联合，自相矛盾的载荷照样能编过。
 */
const INDEPENDENT_FIELDS_FIXTURE = `${TYPE_IMPORTS}
const importedButStillCarriesSkipReason: SettingsSyncSkillImportResult = {
  name: "brainstorming",
  path: "/home/u/.claude/skills/brainstorming",
  sourceScope: "global",
  status: "imported",
  skipReason: "targetExists",
};
const failedButStillCarriesSkipReason: SettingsSyncPluginImportResult = {
  name: "shop",
  path: "/home/u/.claude/plugins/shop",
  sourceScope: "project",
  status: "failed",
  skipReason: "sameNameExists",
  version: "0.0.1",
};
const successTaskWithFailures: SettingsSyncTaskImportResult = {
  agent: "roo",
  category: "plugins",
  status: "success",
  importedCount: 0,
  skippedCount: 0,
  failedCount: 1,
  pluginResults: [
    {
      name: "shop",
      path: "/home/u/.claude/plugins/shop",
      sourceScope: "project",
      status: "failed",
    },
  ],
};
const supportedButUnavailable: SettingsSyncClaudeAgentsFileMigrationStatus = {
  sourcePath: "/home/u/.claude/CLAUDE.md",
  targetPath: "/home/u/.claude/AGENTS.md",
  sourceExists: true,
  targetExists: true,
  supported: true,
  unavailableReason: "missingSource",
};
export { importedButStillCarriesSkipReason, failedButStillCarriesSkipReason, successTaskWithFailures, supportedButUnavailable };
`;

/**
 * 词表精确性：`Equal` 双向相等，多一个成员或少一个成员都必须被判定为不一致。
 *
 * 每条钉子写成单行：类型别名的约束错误报在含 `Equal<…>` 的那一行，指令必须紧贴它。
 */
const VOCABULARY_PIN_FIXTURE = `${TYPE_IMPORTS}
type ExpectTrue<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

const AGENTS = [
  "quin",
  "claudeCode",
  "codexCli",
  "openCode",
  "openClaw",
  "augment",
  "continue",
  "goose",
  "qwenCode",
  "qode",
  "qodeCn",
  "windsurf",
  "trae",
  "traeCn",
  "kiroCli",
  "roo",
  "codeBuddy",
  "workbuddy",
  "reasonix",
  "agents",
] as const;
const CATEGORIES = ["providers", "skills", "commands", "plugins", "mcpServers"] as const;
const SCOPES = ["global", "project"] as const;
const IMPORT_MODES = ["copy", "symlink"] as const;
const TASK_STATUSES = ["success", "skipped", "failed"] as const;
const IMPORT_STATUSES = ["imported", "skipped", "failed"] as const;
const SKIP_REASONS = ["targetExists", "sameNameExists"] as const;

type AgentVocabulary = ExpectTrue<Equal<SettingsSyncAgent, (typeof AGENTS)[number]>>;
type CategoryVocabulary = ExpectTrue<Equal<SettingsSyncCategory, (typeof CATEGORIES)[number]>>;
type SourceScopeVocabulary = ExpectTrue<Equal<SettingsSyncSourceScope, (typeof SCOPES)[number]>>;
type ImportModeVocabulary = ExpectTrue<Equal<SettingsSyncImportMode, (typeof IMPORT_MODES)[number]>>;
type TaskStatusVocabulary = ExpectTrue<Equal<SettingsSyncTaskImportResult["status"], (typeof TASK_STATUSES)[number]>>;
type SkillImportStatusVocabulary = ExpectTrue<Equal<SettingsSyncSkillImportResult["status"], (typeof IMPORT_STATUSES)[number]>>;
type CommandImportStatusVocabulary = ExpectTrue<Equal<SettingsSyncCommandImportResult["status"], (typeof IMPORT_STATUSES)[number]>>;
type PluginImportStatusVocabulary = ExpectTrue<Equal<SettingsSyncPluginImportResult["status"], (typeof IMPORT_STATUSES)[number]>>;
type McpImportStatusVocabulary = ExpectTrue<Equal<SettingsSyncMcpServerImportResult["status"], (typeof IMPORT_STATUSES)[number]>>;
type SkillSkipReasonVocabulary = ExpectTrue<Equal<SettingsSyncSkillSkipReason, (typeof SKIP_REASONS)[number]>>;
type CommandSkipReasonVocabulary = ExpectTrue<Equal<SettingsSyncCommandSkipReason, (typeof SKIP_REASONS)[number]>>;
type PluginSkipReasonVocabulary = ExpectTrue<Equal<SettingsSyncPluginSkipReason, (typeof SKIP_REASONS)[number]>>;
type McpSkipReasonVocabulary = ExpectTrue<Equal<SettingsSyncMcpServerSkipReason, "sameNameExists">>;
type MigrationUnavailableReason = ExpectTrue<Equal<SettingsSyncClaudeAgentsFileMigrationStatus["unavailableReason"], "missingSource" | undefined>>;
type CopySkippedReason = ExpectTrue<Equal<SettingsSyncClaudeAgentsFileCopyResult["skippedReason"], "missingSource" | "targetExists" | undefined>>;
type CopyStatusVocabulary = ExpectTrue<Equal<SettingsSyncClaudeAgentsFileCopyResult["status"], "copied" | "skipped">>;
type FirstRunPromptShape = ExpectTrue<Equal<SettingsSyncFirstRunPromptState, { handled: boolean }>>;

// @ts-expect-error 词表少一个 agent 时必须判定为不一致
type AgentVocabularyTooShort = ExpectTrue<Equal<SettingsSyncAgent, "quin" | "claudeCode">>;
// @ts-expect-error 词表多一个 scope 时必须判定为不一致
type SourceScopeVocabularyTooLong = ExpectTrue<Equal<SettingsSyncSourceScope, "global" | "project" | "session">>;
// @ts-expect-error MCP 的 skipReason 不能放宽成 skills 那套 targetExists | sameNameExists
type McpSkipReasonVocabularyTooLoose = ExpectTrue<Equal<SettingsSyncMcpServerSkipReason, "targetExists" | "sameNameExists">>;
// @ts-expect-error 迁移不可用原因只有 missingSource，放宽成缺失或已存在必须被拒绝
type MigrationUnavailableReasonTooLoose = ExpectTrue<Equal<SettingsSyncClaudeAgentsFileMigrationStatus["unavailableReason"], "missingSource" | "targetExists" | undefined>>;
// @ts-expect-error 首启状态只有 handled 一个字段，多字段必须判定为不一致
type FirstRunPromptShapeTooWide = ExpectTrue<Equal<SettingsSyncFirstRunPromptState, { handled: boolean; prompted: boolean }>>;

export type { AgentVocabulary, CategoryVocabulary, SourceScopeVocabulary, ImportModeVocabulary, TaskStatusVocabulary, SkillImportStatusVocabulary, CommandImportStatusVocabulary, PluginImportStatusVocabulary, McpImportStatusVocabulary, SkillSkipReasonVocabulary, CommandSkipReasonVocabulary, PluginSkipReasonVocabulary, McpSkipReasonVocabulary, MigrationUnavailableReason, CopySkippedReason, CopyStatusVocabulary, FirstRunPromptShape, AgentVocabularyTooShort, SourceScopeVocabularyTooLong, McpSkipReasonVocabularyTooLoose, MigrationUnavailableReasonTooLoose, FirstRunPromptShapeTooWide };
`;

/**
 * 越界负例：每条 `@ts-expect-error` 都紧贴检查器报错的那一行——单行语句写在语句上方，
 * 多行字面量里的越界值写在属性行上方。若某处不再被拒绝，指令会变成 TS2578 而断言失败。
 */
const REJECTED_PAYLOAD_FIXTURE = `${TYPE_IMPORTS}
// @ts-expect-error 越界字面量：agent 不在词表里
const badAgent: SettingsSyncSelection = { agent: "notAnAgent", category: "skills" };
// @ts-expect-error 近似写法也是越界的：这条串会参与 split(":") 还原
const badAgentCase: SettingsSyncSelection = { agent: "claude_code", category: "skills" };
// @ts-expect-error 大小写变体是另一条串，同样是越界
const badCategory: SettingsSyncSelection = { agent: "quin", category: "Skills" };
// @ts-expect-error 未知字段：多余属性不被接受
const unknownField: SettingsSyncSelection = { agent: "quin", category: "skills", extra: 1 };
// @ts-expect-error 缺必填字段：selectedByDefault 不能省略
const missingRequired: SettingsSyncCategorySummary = {
  category: "skills",
  discoveredCount: 0,
  importableCount: 0,
};
const mcpSkipReason: SettingsSyncSourceMcpServerSummary = {
  name: "github",
  path: "/home/u/.claude.json",
  importable: false,
  // @ts-expect-error 跨类别套用 skipReason：MCP 只有 sameNameExists
  skipReason: "targetExists",
};
const badScope: SettingsSyncSourceRootSummary = {
  // @ts-expect-error 越界 scope：没有 user 这一档
  scope: "user",
  path: "/home/u/.claude",
  discoveredCount: 0,
  importableCount: 0,
};
const badTaskStatus: SettingsSyncTaskImportResult = {
  agent: "roo",
  category: "commands",
  // @ts-expect-error 任务状态越界：imported 是逐条结果的状态，不是任务状态
  status: "imported",
  importedCount: 0,
  skippedCount: 0,
  failedCount: 0,
};
const badCountType: SettingsSyncCategorySummary = {
  category: "skills",
  // @ts-expect-error 计数必须是 number，不接受数字字符串
  discoveredCount: "3",
  importableCount: 0,
  selectedByDefault: true,
};
const badMigrationReason: SettingsSyncClaudeAgentsFileMigrationStatus = {
  sourcePath: "/home/u/.claude/CLAUDE.md",
  targetPath: "/home/u/.claude/AGENTS.md",
  sourceExists: true,
  targetExists: true,
  supported: false,
  // @ts-expect-error 迁移不可用原因只有 missingSource，没有 targetExists
  unavailableReason: "targetExists",
};
const badCopyStatus: SettingsSyncClaudeAgentsFileCopyResult = {
  sourcePath: "/home/u/.claude/CLAUDE.md",
  targetPath: "/home/u/.claude/AGENTS.md",
  // @ts-expect-error 复制结果状态只有 copied | skipped
  status: "done",
  overwritten: false,
};
// @ts-expect-error handled 必须是 boolean
const badFirstRunPrompt: SettingsSyncFirstRunPromptState = { handled: "yes" };
const badNested: SettingsSyncDiscoveryResult = {
  agents: [
    {
      agent: "quin",
      discovered: true,
      categories: [
        {
          category: "skills",
          discoveredCount: 0,
          importableCount: 0,
          // @ts-expect-error 嵌套数组元素里的错也必须在，不能只看顶层
          selectedByDefault: "true",
        },
      ],
    },
  ],
};
export { badAgent, badAgentCase, badCategory, unknownField, missingRequired, mcpSkipReason, badScope, badTaskStatus, badCountType, badMigrationReason, badCopyStatus, badFirstRunPrompt, badNested };
`;

/** 活体对照：同样的三处越界，不加指令时必须被报出来，否则整套判定等于空转。 */
const LIVE_CHECKER_CONTROL_FIXTURE = `${TYPE_IMPORTS}
const literal: SettingsSyncSelection = { agent: "notAnAgent", category: "skills" };
const unknownField: SettingsSyncSelection = { agent: "quin", category: "skills", extra: 1 };
const missing: SettingsSyncCategorySummary = {
  category: "skills",
  discoveredCount: 0,
  importableCount: 0,
};
export { literal, unknownField, missing };
`;

test("运行时契约：这个模块不带任何运行时值，import 后拿到的命名空间是空的", () => {
  assert.deepEqual(
    Object.keys(settingsSyncModule),
    [],
    "settings-sync 只有类型导出，运行时不应该有任何命名导出",
  );
  assert.equal("default" in settingsSyncModule, false, "不应该有默认导出");
});

test("主路径：完整发现结果、选择项与四类导入结果按声明拼装后类型检查零诊断", () => {
  assertNoDiagnostics(VALID_PAYLOAD_FIXTURE, "合法载荷不应有任何诊断");
});

test("边界：可选字段整片省略、显式空数组与各词表的每个成员都被接受", () => {
  assertNoDiagnostics(BOUNDARY_FIXTURE, "省略可选字段、空数组与全部字面量成员都应合法");
});

test("边界：status、failedCount、supported 等字段之间没有互斥约束，自相矛盾的载荷也能编过", () => {
  assertNoDiagnostics(
    INDEPENDENT_FIELDS_FIXTURE,
    "这些字段当前不是可辨识联合：status/skipReason、success/failedCount、supported/unavailableReason 之间都没有互斥约束",
  );
});

test("词表精确性：agent、category、scope、skipReason 等字面量集合多一个少一个都会被判定为不一致", () => {
  assertNoDiagnostics(VOCABULARY_PIN_FIXTURE, "钉子失效或某个字面量集合已变动");
});

/** `@ts-expect-error` 只吃下一行的诊断：去掉这些指令后应当剩下等量的真实错误。 */
const EXPECT_ERROR_DIRECTIVE = "// @ts-expect-error";

function stripExpectErrorDirectives(source: string): string {
  return source
    .split("\n")
    .filter((line) => !line.trimStart().startsWith(EXPECT_ERROR_DIRECTIVE))
    .join("\n");
}

function countExpectErrorDirectives(source: string): number {
  return source.split("\n").filter((line) => line.trimStart().startsWith(EXPECT_ERROR_DIRECTIVE))
    .length;
}

test("负例：越界字面量、未知字段、缺必填字段、错的基本类型与嵌套层错都被拒绝", () => {
  assertNoDiagnostics(
    REJECTED_PAYLOAD_FIXTURE,
    "每个 @ts-expect-error 都应命中，出现 TS2578 说明该处已不再被拒绝",
  );

  // 反证同一条夹具：抽掉指令后必须剩下等量错误，说明每条指令都对应一处真实拒绝，
  // 而不是「指令写多了、用例其实早就编过」。
  const directiveCount = countExpectErrorDirectives(REJECTED_PAYLOAD_FIXTURE);
  assert.equal(directiveCount, 13, "负例条数应保持 13 处，减用例要显式改这里");
  const unsuppressedSource = stripExpectErrorDirectives(REJECTED_PAYLOAD_FIXTURE);
  const unsuppressed = diagnoseFixture(unsuppressedSource);
  assert.equal(
    unsuppressed.length,
    directiveCount,
    `抽掉指令后应恰好剩下 ${directiveCount} 条错误：\n${formatDiagnostics(unsuppressedSource, unsuppressed)}`,
  );
});

test("活体对照：不加指令的同样越界必须被检查器报出，证明判定不是空转", () => {
  const diagnostics = diagnoseFixture(LIVE_CHECKER_CONTROL_FIXTURE);
  assert.deepEqual(
    diagnostics.map((item) => item.code).sort((left, right) => left - right),
    [2322, 2353, 2741],
    `越界字面量、未知字段、缺必填字段应分别报错：\n${formatDiagnostics(LIVE_CHECKER_CONTROL_FIXTURE, diagnostics)}`,
  );
  assert.match(
    formatDiagnostics(LIVE_CHECKER_CONTROL_FIXTURE, diagnostics),
    /SettingsSyncAgent/,
    "报错里应出现来自 settings-sync 的类型名，证明检查器确实读到了该模块的声明",
  );
});
