import type { TuiReadClipboardImage, TuiWriteClipboardText } from "@quin/tui";
import type { UiLocale } from "@quin/i18n";
import type { Logger } from "@quin/contracts";
import type {
  createManagedCdpBrowserRuntime,
  ManagedCdpBrowserRuntimeOptions,
} from "@quin/adapters/browser";
import type {
  createDefaultProviderEndpointRoutingPort,
  createModelAdapter,
  createQuinApp,
  CreateDefaultProviderEndpointRoutingPortOptions,
  CreateModelAdapterOptions,
  inspectQuinSkill,
  inspectWorkspaceHookTrust,
  grantWorkspaceHookTrust,
  revokeWorkspaceHookTrustCli,
  inspectQuinCustomCommand,
  InspectQuinCustomCommandOptions,
  InspectQuinSkillOptions,
  loginQuinCli,
  loginBigmodelCodingPlan,
  LoginBigmodelCodingPlanOptions,
  LoginQuinCliOptions,
  listQuinCustomCommands,
  ListQuinCustomCommandsOptions,
  loadQuinCustomCommand,
  listQuinSessions,
  listQuinSkills,
  ListQuinSessionsOptions,
  ListQuinSkillsOptions,
  logoutQuinCli,
  LogoutQuinCliOptions,
  resolveLatestSession,
  ResolveLatestSessionOptions,
  RunQuinProtocolAgentOptions,
  prepareQuinTelemetryEnv,
  startProcessProviderRegistryRuntime,
  shutdownQuinTelemetry,
  QuinAppOptions,
} from "@quin/bootstrap";
import type { CliEnv, DotenvLoadResult, LoadCliDotenvOptions } from "./env.js";
import type { PluginsCommandOverrides } from "./plugins-command.js";
import type { CliShutdownProcess } from "./shutdown.js";
import type { resolveWorkspaceGitBranch } from "./tui-workspace-git.js";

export type BootstrapModule = typeof import("@quin/bootstrap");

export interface RunDependencies extends PluginsCommandOverrides {
  protocolLifecycle?: RunQuinProtocolAgentOptions["lifecycle"];
  protocolInput?: NodeJS.ReadableStream;
  createManagedCdpBrowserRuntime?: (
    options?: ManagedCdpBrowserRuntimeOptions,
  ) => ReturnType<typeof createManagedCdpBrowserRuntime>;
  createModelAdapter?: (
    options?: CreateModelAdapterOptions,
  ) => ReturnType<typeof createModelAdapter>;
  createProviderEndpointRoutingPort?: (
    options: CreateDefaultProviderEndpointRoutingPortOptions,
  ) => ReturnType<typeof createDefaultProviderEndpointRoutingPort>;
  createQuinApp?: (
    options?: QuinAppOptions,
  ) => Awaited<ReturnType<typeof createQuinApp>> | ReturnType<typeof createQuinApp>;
  /**
   * Session-event shaper for --output-format stream-json. Defaults to the
   * bootstrap module's, which is also what the protocol server uses; injectable
   * so a caller that supplies its own `createQuinApp` (tests, embedders) can
   * still stream, since the bootstrap module is not loaded on that path.
   */
  mapSessionEvent?: BootstrapModule["mapSessionEvent"];
  cwd?: () => string;
  /**
   * 时钟注入：只给 `quin sandbox copies` 的"过期"判定用——那是命令层唯一需要"现在几点"的地方，
   * 而它的用例必须能在不等待 14 天的前提下验证过期分支。
   * 名字带前缀是因为 `RunDependencies` 的继承链上已经有别的 `now`（返回 `Date`），
   * 同名会让两处注入互相污染。
   */
  sandboxCopiesNow?: () => number;
  /** 副本根目录注入（测试用）；缺省由 `resolveSandboxCopiesRootDir(workingDirectory)` 推导。 */
  sandboxCopiesRootDir?: string;
  env?: CliEnv;
  inspectSkill?: (options: InspectQuinSkillOptions) => ReturnType<typeof inspectQuinSkill>;
  inspectWorkspaceHookTrust?: typeof inspectWorkspaceHookTrust;
  grantWorkspaceHookTrust?: typeof grantWorkspaceHookTrust;
  revokeWorkspaceHookTrustCli?: typeof revokeWorkspaceHookTrustCli;
  inspectCustomCommand?: (
    options: InspectQuinCustomCommandOptions,
  ) => ReturnType<typeof inspectQuinCustomCommand>;
  loginQuinCli?: (options?: LoginQuinCliOptions) => ReturnType<typeof loginQuinCli>;
  loginBigmodelCodingPlan?: (
    options?: LoginBigmodelCodingPlanOptions,
  ) => ReturnType<typeof loginBigmodelCodingPlan>;
  loadDotenv?: (options?: LoadCliDotenvOptions) => DotenvLoadResult;
  prepareQuinTelemetryEnv?: typeof prepareQuinTelemetryEnv;
  projectConfigPath?: string;
  listSessions?: (options: ListQuinSessionsOptions) => ReturnType<typeof listQuinSessions>;
  listCustomCommands?: (
    options: ListQuinCustomCommandsOptions,
  ) => ReturnType<typeof listQuinCustomCommands>;
  loadCustomCommand?: (
    options: InspectQuinCustomCommandOptions,
  ) => ReturnType<typeof loadQuinCustomCommand>;
  // headless slash 路由要和 app facade 的保留名 gate 用同一个判据；默认取 bootstrap 的，
  // 注入点只为让单测不必拉起整个 bootstrap 模块。见 prompt-command.ts。
  isReservedSlashCommandName?: BootstrapModule["isReservedQuinSlashCommandName"];
  listSkills?: (options: ListQuinSkillsOptions) => ReturnType<typeof listQuinSkills>;
  logger?: Logger;
  readClipboardImage?: TuiReadClipboardImage;
  writeClipboardText?: TuiWriteClipboardText;
  resolveLatestSession?: (
    options: ResolveLatestSessionOptions,
  ) => ReturnType<typeof resolveLatestSession>;
  resolveWorkspaceGitBranch?: typeof resolveWorkspaceGitBranch;
  logoutQuinCli?: (options?: LogoutQuinCliOptions) => ReturnType<typeof logoutQuinCli>;
  runQuinProtocolAgent?: (options?: RunQuinProtocolAgentOptions) => Promise<void>;
  runTui?: typeof import("@quin/tui").runTui;
  skipUserConfig?: boolean;
  userConfigPath?: string;
  exitProcess?: (code: number) => void;
  shutdownCleanupTimeoutMs?: number;
  shutdownProcess?: CliShutdownProcess;
  startProcessProviderRegistryRuntime?: typeof startProcessProviderRegistryRuntime;
  shutdownQuinTelemetry?: typeof shutdownQuinTelemetry;
}

export type CliPermissionMode = "build" | "plan" | "edit" | "yolo" | "guarded";
export type CliRuntimeMode = CliPermissionMode | "auto";

export interface CliModeState {
  current?: CliRuntimeMode;
  override?: CliPermissionMode;
}

export interface CliTargetRequest {
  objective: string;
  replaceExisting: boolean;
}

export type ModeCapableApp = Awaited<ReturnType<typeof createQuinApp>> & {
  getMode?: () => CliRuntimeMode;
  setLocale?: (locale: UiLocale) => Promise<{ locale: "en-US" | "zh-CN" }>;
  setMode?: (mode: CliRuntimeMode) => Promise<{ mode: CliRuntimeMode }>;
};

export interface CliResumeRequest {
  continueSession: boolean;
  resumeSessionId?: string;
}
