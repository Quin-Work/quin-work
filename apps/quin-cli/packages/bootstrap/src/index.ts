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
  ListQuinSessionsOptions,
  PromptInput,
  ResolveLatestSessionOptions,
  ResumeOptions,
  RunQuinProtocolAgentOptions,
  SendInputOptions,
  SendInputResult,
  SetLocaleResult,
  SteerTurnOptions,
  SubmitPromptOptions,
  UserPromptInput,
  QuinApp,
  QuinAppOptions,
  QuinModelOption,
} from "./app/types.js";
export * from "./auth-login.js";
export {
  inspectQuinCustomCommand,
  listQuinCustomCommands,
  loadQuinCustomCommand,
} from "./custom-commands.js";
export type {
  InspectQuinCustomCommandOptions,
  ListQuinCustomCommandsOptions,
  QuinCustomCommandInspection,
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
export {
  createPluginStartupBudget,
  createPluginStartupPreparation,
} from "./plugin-startup-budget/index.js";
export type {
  PluginStartupBudget,
  PluginStartupBudgetOptions,
  PluginStartupPreparation,
  PluginStartupPreparationOptions,
} from "./plugin-startup-budget/index.js";
export type { ProcessProviderRegistryRuntimeOptions } from "./app/process-provider-registry-runtime.js";
export {
  addQuinPluginMarketplace,
  getQuinPluginsOverview,
  installQuinMarketplacePlugin,
  listQuinPlugins,
  removeQuinPluginMarketplace,
  resolveQuinPlugins,
  setQuinPluginEnabled,
  setQuinPluginHookTrust,
  uninstallQuinMarketplacePlugin,
  updateQuinMarketplacePlugin,
  updateQuinPluginMarketplace,
  validateQuinPluginPath,
} from "./plugins.js";
export type {
  AddQuinMarketplaceOptions,
  InstallQuinMarketplacePluginOptions,
  ListQuinPluginsOptions,
  RemoveQuinMarketplaceOptions,
  ResolveQuinPluginsOptions,
  SetQuinPluginEnabledOptions,
  SetQuinPluginEnabledResult,
  SetQuinPluginHookTrustOptions,
  SetQuinPluginHookTrustResult,
  UninstallQuinMarketplacePluginOptions,
  UpdateQuinMarketplaceOptions,
  UpdateQuinMarketplacePluginOptions,
  ValidateQuinPluginPathOptions,
  QuinAvailablePluginData,
  QuinInstalledPluginData,
  QuinMarketplaceSummaryData,
  QuinMarketplaceUpdateData,
  QuinPluginInstallData,
  QuinPluginUpdateData,
  QuinPluginsOverviewData,
} from "./plugins.js";
export { runQuinProtocolAgent } from "./quin-protocol-entrypoint.js";
// Exposed for the CLI's --output-format stream-json: it needs the same event
// shape the protocol server emits, rather than inventing a second one.
export { mapSessionEvent } from "./quin-protocol/session-mapper.js";
export type { SessionTranscriptMessage, SessionTranscriptPart } from "./session-transcript.js";
export { recostQuinModelUsage, recostModelUsage } from "./usage-recost.js";
export { exportQuinModelUsage, exportModelUsage } from "./usage-export.js";
export type {
  ExportQuinModelUsageOptions,
  QuinModelUsageExportResult,
  ModelUsageExportInput,
  ModelUsageExportResult,
} from "./usage-export.js";
export type {
  QuinModelUsageRecostReport,
  ModelUsageRecostReport,
  RecostQuinModelUsageOptions,
  RecostModelUsageInput,
} from "./usage-recost.js";
export { listQuinSessions, resolveLatestSession } from "./sessions.js";
export { inspectQuinSkill, listQuinSkills } from "./skills.js";
export type {
  InspectQuinSkillOptions,
  ListQuinSkillsOptions,
  QuinSkillInspection,
} from "./skills.js";
// Exposed for the CLI's headless slash routing: it must decide "is this a real
// custom command?" with the *same* reserved-name gate the app facade's
// customCommandPromptResolver applies, or the two disagree and a reserved name
// reaches the model as literal prompt text. See prompt-command.ts.
export { isReservedQuinSlashCommandName } from "./slash-command-surface.js";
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
// 工作区 MCP 信任审查：`inspect` 出待确认项，`decide` 持久授权，`guard` 包住 MCP lease。
// CLI/协议入口的授权动作都走同一份 authority，避免各处自造摘要口径。
export { createWorkspaceMcpTrust } from "./workspace-mcp-trust/index.js";
export type {
  WorkspaceMcpAdmissionUpdatedPayload,
  WorkspaceMcpTrustContract,
  WorkspaceMcpTrustGuardedPort,
  WorkspaceMcpTrustReview,
} from "./workspace-mcp-trust/index.js";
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
