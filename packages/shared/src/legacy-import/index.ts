// @brand-check-exempt: 本模块以 ZCode 数据目录为输入源，必须提到 ZCode 才能工作（PRD 3.8）。
/**
 * 一次性导入的核心实现（PRD-Luan-Work.md 3.8）。
 *
 * 放在 `@luan/shared` 的子路径而不是某个上层包：CLI 子工作区与顶层 packages 互不依赖，
 * 共同可达的只有本包；本模块用 node:fs，因此**不走根入口**（根入口必须 browser-safe），
 * 与 `workspace-hook-mutation` 等 node 实现同属「子路径导出」这一既有约定。
 */
export {
  BINARY_EXTENSIONS,
  CLI_SUBPATH_ALLOWLIST,
  CREDENTIAL_PREFIXES,
  TEXT_SUBSTITUTIONS,
  TOP_LEVEL_ALLOWLIST,
  buildPlan,
  describeEntry,
  describeError,
  directorySize,
  isCredentialPath,
  isTextFile,
  pathExists,
  type PlanEntry,
} from "./plan.js";

export {
  IMPORT_CONFLICT_MODES,
  IMPORT_SNAPSHOT_DIRNAME,
  LEGACY_DATA_DIRNAME,
  createSnapshot,
  resolveImportConflictMode,
  resolveLegacyImportSourceDir,
  resolveLuanDataDir,
  restoreSnapshot,
  runImport,
  validateImportSource,
  type ImportConflictMode,
  type ImportReport,
  type LuanDataDirEnv,
  type RunImportParams,
} from "./run.js";
