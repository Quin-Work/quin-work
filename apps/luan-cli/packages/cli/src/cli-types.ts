import type { TuiReadClipboardImage, TuiWriteClipboardText } from "@luan/tui";
import type { UiLocale } from "@luan/i18n";
import type { Logger } from "@luan/contracts";
import type {
  createManagedCdpBrowserRuntime,
  ManagedCdpBrowserRuntimeOptions,
} from "@luan/adapters/browser";
import type {
  createDefaultProviderEndpointRoutingPort,
  createModelAdapter,
  createLuanApp,
  CreateDefaultProviderEndpointRoutingPortOptions,
  CreateModelAdapterOptions,
  inspectLuanSkill,
  inspectWorkspaceHookTrust,
  grantWorkspaceHookTrust,
  revokeWorkspaceHookTrustCli,
  inspectLuanCustomCommand,
  InspectLuanCustomCommandOptions,
  InspectLuanSkillOptions,
  loginLuanCli,
  loginBigmodelCodingPlan,
  LoginBigmodelCodingPlanOptions,
  LoginLuanCliOptions,
  listLuanCustomCommands,
  ListLuanCustomCommandsOptions,
  loadLuanCustomCommand,
  listLuanSessions,
  listLuanSkills,
  ListLuanSessionsOptions,
  ListLuanSkillsOptions,
  logoutLuanCli,
  LogoutLuanCliOptions,
  resolveLatestSession,
  ResolveLatestSessionOptions,
  RunLuanProtocolAgentOptions,
  prepareLuanTelemetryEnv,
  startProcessProviderRegistryRuntime,
  shutdownLuanTelemetry,
  LuanAppOptions,
} from "@luan/bootstrap";
import type { CliEnv, DotenvLoadResult, LoadCliDotenvOptions } from "./env.js";
import type { PluginsCommandOverrides } from "./plugins-command.js";
import type { CliShutdownProcess } from "./shutdown.js";
import type { resolveWorkspaceGitBranch } from "./tui-workspace-git.js";

export type BootstrapModule = typeof import("@luan/bootstrap");

export interface RunDependencies extends PluginsCommandOverrides {
  protocolLifecycle?: RunLuanProtocolAgentOptions["lifecycle"];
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
  createLuanApp?: (
    options?: LuanAppOptions,
  ) => Awaited<ReturnType<typeof createLuanApp>> | ReturnType<typeof createLuanApp>;
  /**
   * Session-event shaper for --output-format stream-json. Defaults to the
   * bootstrap module's, which is also what the protocol server uses; injectable
   * so a caller that supplies its own `createLuanApp` (tests, embedders) can
   * still stream, since the bootstrap module is not loaded on that path.
   */
  mapSessionEvent?: BootstrapModule["mapSessionEvent"];
  cwd?: () => string;
  /**
   * 时钟注入：只给 `luan sandbox copies` 的"过期"判定用——那是命令层唯一需要"现在几点"的地方，
   * 而它的用例必须能在不等待 14 天的前提下验证过期分支。
   * 名字带前缀是因为 `RunDependencies` 的继承链上已经有别的 `now`（返回 `Date`），
   * 同名会让两处注入互相污染。
   */
  sandboxCopiesNow?: () => number;
  /** 副本根目录注入（测试用）；缺省由 `resolveSandboxCopiesRootDir(workingDirectory)` 推导。 */
  sandboxCopiesRootDir?: string;
  env?: CliEnv;
  inspectSkill?: (options: InspectLuanSkillOptions) => ReturnType<typeof inspectLuanSkill>;
  inspectWorkspaceHookTrust?: typeof inspectWorkspaceHookTrust;
  grantWorkspaceHookTrust?: typeof grantWorkspaceHookTrust;
  revokeWorkspaceHookTrustCli?: typeof revokeWorkspaceHookTrustCli;
  inspectCustomCommand?: (
    options: InspectLuanCustomCommandOptions,
  ) => ReturnType<typeof inspectLuanCustomCommand>;
  loginLuanCli?: (options?: LoginLuanCliOptions) => ReturnType<typeof loginLuanCli>;
  loginBigmodelCodingPlan?: (
    options?: LoginBigmodelCodingPlanOptions,
  ) => ReturnType<typeof loginBigmodelCodingPlan>;
  loadDotenv?: (options?: LoadCliDotenvOptions) => DotenvLoadResult;
  prepareLuanTelemetryEnv?: typeof prepareLuanTelemetryEnv;
  projectConfigPath?: string;
  listSessions?: (options: ListLuanSessionsOptions) => ReturnType<typeof listLuanSessions>;
  listCustomCommands?: (
    options: ListLuanCustomCommandsOptions,
  ) => ReturnType<typeof listLuanCustomCommands>;
  loadCustomCommand?: (
    options: InspectLuanCustomCommandOptions,
  ) => ReturnType<typeof loadLuanCustomCommand>;
  // headless slash 路由要和 app facade 的保留名 gate 用同一个判据；默认取 bootstrap 的，
  // 注入点只为让单测不必拉起整个 bootstrap 模块。见 prompt-command.ts。
  isReservedSlashCommandName?: BootstrapModule["isReservedLuanSlashCommandName"];
  listSkills?: (options: ListLuanSkillsOptions) => ReturnType<typeof listLuanSkills>;
  logger?: Logger;
  readClipboardImage?: TuiReadClipboardImage;
  writeClipboardText?: TuiWriteClipboardText;
  resolveLatestSession?: (
    options: ResolveLatestSessionOptions,
  ) => ReturnType<typeof resolveLatestSession>;
  resolveWorkspaceGitBranch?: typeof resolveWorkspaceGitBranch;
  logoutLuanCli?: (options?: LogoutLuanCliOptions) => ReturnType<typeof logoutLuanCli>;
  runLuanProtocolAgent?: (options?: RunLuanProtocolAgentOptions) => Promise<void>;
  runTui?: typeof import("@luan/tui").runTui;
  skipUserConfig?: boolean;
  userConfigPath?: string;
  exitProcess?: (code: number) => void;
  shutdownCleanupTimeoutMs?: number;
  shutdownProcess?: CliShutdownProcess;
  startProcessProviderRegistryRuntime?: typeof startProcessProviderRegistryRuntime;
  shutdownLuanTelemetry?: typeof shutdownLuanTelemetry;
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

export type ModeCapableApp = Awaited<ReturnType<typeof createLuanApp>> & {
  getMode?: () => CliRuntimeMode;
  setLocale?: (locale: UiLocale) => Promise<{ locale: "en-US" | "zh-CN" }>;
  setMode?: (mode: CliRuntimeMode) => Promise<{ mode: CliRuntimeMode }>;
};

export interface CliResumeRequest {
  continueSession: boolean;
  resumeSessionId?: string;
}
