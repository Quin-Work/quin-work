// Bootstrap public API surface.

export * from "./app/create-app.js";
// 本地生成工作流模板的路径与存在性（FR-15.2 / FR-15.4）：doctor 用它给出"还差一步"的提示。
export {
  localImageWorkflowExists,
  localVideoWorkflowExists,
  resolveLocalImageWorkflowPath,
  resolveLocalVideoWorkflowPath,
} from "./app/local-image-workflow.js";
export type {
  ListLuanSessionsOptions,
  PromptInput,
  ResolveLatestSessionOptions,
  ResumeOptions,
  RunLuanProtocolAgentOptions,
  SendInputOptions,
  SendInputResult,
  SetLocaleResult,
  SteerTurnOptions,
  SubmitPromptOptions,
  UserPromptInput,
  LuanApp,
  LuanAppOptions,
  LuanModelOption,
} from "./app/types.js";
export * from "./auth-login.js";
export {
  inspectLuanCustomCommand,
  listLuanCustomCommands,
  loadLuanCustomCommand,
} from "./custom-commands.js";
export type {
  InspectLuanCustomCommandOptions,
  ListLuanCustomCommandsOptions,
  LuanCustomCommandInspection,
} from "./custom-commands.js";
export { createModelAdapter } from "./model-factory.js";
export type { CreateModelAdapterOptions } from "./model-factory.js";
export {
  createDefaultProviderEndpointRoutingPort,
  resolveProcessProviderEndpointRoutingPort,
} from "./provider-endpoint-routing.js";
export type {
  CreateDefaultProviderEndpointRoutingPortOptions,
  ResolveProcessProviderEndpointRoutingPortOptions,
} from "./provider-endpoint-routing.js";
export { startProcessProviderRegistryRuntime } from "./app/process-provider-registry-runtime.js";
export type { ProcessProviderRegistryRuntimeOptions } from "./app/process-provider-registry-runtime.js";
export {
  addLuanPluginMarketplace,
  getLuanPluginsOverview,
  installLuanMarketplacePlugin,
  listLuanPlugins,
  removeLuanPluginMarketplace,
  resolveLuanPlugins,
  setLuanPluginEnabled,
  setLuanPluginHookTrust,
  uninstallLuanMarketplacePlugin,
  updateLuanMarketplacePlugin,
  updateLuanPluginMarketplace,
  validateLuanPluginPath,
} from "./plugins.js";
export type {
  AddLuanMarketplaceOptions,
  InstallLuanMarketplacePluginOptions,
  ListLuanPluginsOptions,
  RemoveLuanMarketplaceOptions,
  ResolveLuanPluginsOptions,
  SetLuanPluginEnabledOptions,
  SetLuanPluginEnabledResult,
  SetLuanPluginHookTrustOptions,
  SetLuanPluginHookTrustResult,
  UninstallLuanMarketplacePluginOptions,
  UpdateLuanMarketplaceOptions,
  UpdateLuanMarketplacePluginOptions,
  ValidateLuanPluginPathOptions,
  LuanAvailablePluginData,
  LuanInstalledPluginData,
  LuanMarketplaceSummaryData,
  LuanMarketplaceUpdateData,
  LuanPluginInstallData,
  LuanPluginUpdateData,
  LuanPluginsOverviewData,
} from "./plugins.js";
export { runLuanProtocolAgent } from "./luan-protocol-entrypoint.js";
// Exposed for the CLI's --output-format stream-json: it needs the same event
// shape the protocol server emits, rather than inventing a second one.
export { mapSessionEvent } from "./luan-protocol/session-mapper.js";
export { prepareLuanTelemetryEnv, shutdownLuanTelemetry } from "./telemetry-bootstrap.js";
export type { SessionTranscriptMessage, SessionTranscriptPart } from "./session-transcript.js";
export { recostLuanModelUsage, recostModelUsage } from "./usage-recost.js";
export { exportLuanModelUsage, exportModelUsage } from "./usage-export.js";
export type {
  ExportLuanModelUsageOptions,
  LuanModelUsageExportResult,
  ModelUsageExportInput,
  ModelUsageExportResult,
} from "./usage-export.js";
export type {
  LuanModelUsageRecostReport,
  ModelUsageRecostReport,
  RecostLuanModelUsageOptions,
  RecostModelUsageInput,
} from "./usage-recost.js";
export { listLuanSessions, resolveLatestSession } from "./sessions.js";
export { inspectLuanSkill, listLuanSkills } from "./skills.js";
export type {
  InspectLuanSkillOptions,
  ListLuanSkillsOptions,
  LuanSkillInspection,
} from "./skills.js";
// Exposed for the CLI's headless slash routing: it must decide "is this a real
// custom command?" with the *same* reserved-name gate the app facade's
// customCommandPromptResolver applies, or the two disagree and a reserved name
// reaches the model as literal prompt text. See prompt-command.ts.
export { isReservedLuanSlashCommandName } from "./slash-command-surface.js";
export {
  grantWorkspaceHookTrust,
  inspectWorkspaceHookTrust,
  revokeWorkspaceHookTrustCli,
} from "./workspace-hook-trust-cli.js";
export type {
  WorkspaceHookTrustCliItem,
  WorkspaceHookTrustCliStatus,
  WorkspaceHookTrustCliTarget,
} from "./workspace-hook-trust-cli.js";
export {
  clearMemory,
  deleteMemoryFiles,
  exportMemory,
  listMemoryFiles,
  readMemoryFile,
  resolveMemoryPathInsideRoot,
  writeMemoryExport,
  type MemoryFileEntry,
} from "./memory-export.js";
