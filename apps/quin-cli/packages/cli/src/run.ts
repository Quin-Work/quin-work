import { existsSync } from "node:fs";
import { selectPosixSandboxBackend } from "@quin/adapters/sandbox";
import { extractDisallowedToolsArgs, parseGlobalArgs } from "./arguments.js";
import { resolveBrowserStateSelection, validateBrowserStateFlags } from "./browser-state-option.js";
import { createNodeLoggerFactory } from "@quin/adapters";
import { summarizeSandboxWorkspaces } from "@quin/adapters";
import {
  loadManagedPolicy,
  mergeManagedPolicy,
  readPreferencesValuesForPolicy,
  readRegistryValuesForPolicy,
} from "@quin/adapters/config";
import {
  localImageWorkflowExists,
  localVideoWorkflowExists,
  resolveLocalImageWorkflowPath,
  resolveLocalVideoWorkflowPath,
} from "@quin/bootstrap";

import { createConfig, resolvePath } from "@quin/adapters/config";
import { resolveSandboxCopiesRootDir } from "./sandbox-command.js";
import {
  createOsKeychain,
  createWindowsLowIntegritySandbox,
  isKoffiLoadable,
} from "@quin/adapters";
import {
  enforcedSandboxAxesOf,
  probeSandboxCapabilities,
  resolveSandboxProfile,
} from "@quin/contracts";
import { getRuntimeInfo, type PresentationSurface } from "@quin/core";
import { color, formatJson, supportsColor } from "@quin/core";
import { getQuinCopy, isUiLocale, type UiLocale } from "@quin/i18n";
import type { ToolSearchMode } from "@quin/contracts";
import type { RunContext, GlobalOptions, GlobalOutputFormat } from "@quin/shared-types";
import {
  applyCliRuntimeEnvSanitization,
  loadCliDotenv,
  prepareCliRuntimeEnv,
  shouldLoadCliDotenvForProtocolServer,
} from "./env.js";
import { formatBytes } from "./format-bytes.js";
import { formatCliHelp } from "./help.js";
import { runHooksCommand } from "./hooks-trust-command.js";
import { detectCliLocale } from "./locale.js";
import { loadBootstrapModule } from "./bootstrap-loader.js";
import { runEmbeddedSearchCli } from "./internal-search/embedded-search-cli.js";
import { runCommandsCommand } from "./commands-command.js";
import { resolveCliCwd } from "./cwd.js";
import { runLoginCommand, runLogoutCommand } from "./login-command.js";
import { CLI_COMMAND_NAME, CLI_PROCESS_NAME } from "./process-name.js";
import { isPluginHostInvocation, runPluginHostCommand } from "./plugin-host-command.js";
import { isDwfChildInvocation, runDwfChildCommand } from "./dwf-child-command.js";
import { runPrompt } from "./prompt-command.js";
import { runPluginsCommand, type PluginsCommandFlags } from "./plugins-command.js";
import { runSandboxCommand } from "./sandbox-command.js";
import { runPolicyCommand } from "./policy-command.js";
import { runSkillsCommand } from "./skills-command.js";
import { runEvolutionCommand } from "./evolution-command.js";
import { normalizeBotAllowUsers, runBotCommand } from "./bot-command.js";
import { runMemoryCommand } from "./memory-command.js";
import { runUsageCommand } from "./usage-command.js";
import { runImportCommand } from "./import-command.js";
import { runTuiCommand } from "./tui-command.js";
import {
  DEFAULT_CLI_WORKFLOW_MODE,
  normalizeWorkflowModeOption,
  WORKFLOW_MODE_SCOPE_ERROR,
} from "./workflow-mode.js";
import type {
  CliPermissionMode,
  CliResumeRequest,
  CliTargetRequest,
  RunDependencies,
} from "./cli-types.js";

export type { RunDependencies } from "./cli-types.js";

declare const __CLI_VERSION__: string | undefined;

const version = typeof __CLI_VERSION__ === "string" ? __CLI_VERSION__ : "0.0.0";

const EMPTY_TARGET_ERROR = "--target requires non-empty text.";
const DEFAULT_HEADLESS_PROMPT_MODE: CliPermissionMode = "yolo";
const FORCE_MCS_SCOPE_ERROR = "--force-mcs can only be used with --prompt, --target, or tui.";
const TOOLSEARCH_SCOPE_ERROR =
  "--toolsearch-mode can only be used with --prompt, --target, or tui.";
const TOOLSEARCH_INVALID_ERROR = "--toolsearch-mode must be one of auto, native, local, off.";
const AGENT_ALWAYS_BACKGROUND_SCOPE_ERROR =
  "--agent-always-background can only be used with --prompt, --target, or tui.";
const AGENT_ALWAYS_BACKGROUND_VALUE_ERROR = "--agent-always-background must be one of on, off.";
const TOTAL_TOKENS_REMINDER_SCOPE_ERROR =
  "--total-tokens-reminder can only be used with --prompt, --target, or tui.";
const TOTAL_TOKENS_REMINDER_VALUE_ERROR = "--total-tokens-reminder must be one of on, off.";
const TARGET_REPLACE_REQUIRES_TARGET_ERROR = "--target-replace requires --target.";
const TARGET_CONFLICTS_WITH_PROMPT_ERROR =
  '--target cannot be used with --prompt. Use either --target <objective> or --prompt "/goal <objective>".';
const BROWSER_EXECUTABLE_REQUIRES_HEADLESS_ERROR =
  "--browser-executable requires --browser-use=headless.";
const BROWSER_USE_SCOPE_ERROR =
  "--browser-use=headless can only be used with --prompt, --target, or tui.";
const SURFACE_SCOPE_ERROR =
  "--surface can only be used with --prompt, --target, app-server, or agent-server.";
const MEMORY_BENCH_SCOPE_ERROR = "--memory-bench can only be used with -p/--prompt.";

const pluginsCommandFlags = (
  values: ReturnType<typeof parseGlobalArgs>["values"],
): PluginsCommandFlags => ({
  ...(values.all === true ? { all: true } : {}),
  ...(values.available === true ? { available: true } : {}),
  ...(values["keep-data"] === true ? { keepData: true } : {}),
  ...(typeof values.scope === "string" ? { scope: values.scope } : {}),
  ...(Array.isArray(values.sparse) ? { sparse: values.sparse as string[] } : {}),
});

const commandName = (positionals: string[]): string => positionals[0] ?? "tui";

const isForceMcsSupportedInvocation = (input: {
  positionals: string[];
  prompt?: string;
  targetRequest?: CliTargetRequest;
}): boolean =>
  typeof input.prompt === "string" ||
  input.targetRequest !== undefined ||
  commandName(input.positionals) === "tui";

const isPresentationSurfaceSupportedInvocation = (input: {
  positionals: string[];
  prompt?: string;
  targetRequest?: CliTargetRequest;
}): boolean => {
  const command = commandName(input.positionals);
  return (
    typeof input.prompt === "string" ||
    input.targetRequest !== undefined ||
    command === "app-server" ||
    command === "agent-server"
  );
};

const globalOptions = (
  values: ReturnType<typeof parseGlobalArgs>["values"],
  locale: UiLocale | undefined,
  detectedLocale: GlobalOptions["detectedLocale"],
  browserUse: GlobalOptions["browserUse"],
  browserExecutable: GlobalOptions["browserExecutable"],
  outputFormat: GlobalOptions["outputFormat"],
): GlobalOptions => {
  return {
    browserExecutable,
    browserUse,
    detectedLocale,
    force: values.force === true,
    json: values.json === true,
    locale,
    ...(values["memory-bench"] === true ? { memoryBench: true } : {}),
    noColor: values["no-color"] === true,
    ...(outputFormat ? { outputFormat } : {}),
    verbose: values.verbose === true,
  };
};

const OUTPUT_FORMATS: readonly GlobalOutputFormat[] = ["text", "json", "stream-json"];

/**
 * Validate --output-format. Rejecting an unknown value matters more than it
 * looks: a caller that misspells it would otherwise get plain text back and
 * silently parse nothing.
 */
const normalizeOutputFormat = (value: string | undefined): GlobalOutputFormat | undefined => {
  if (value === undefined) return undefined;
  if ((OUTPUT_FORMATS as readonly string[]).includes(value)) return value as GlobalOutputFormat;
  throw new Error(
    `--output-format must be one of ${OUTPUT_FORMATS.join(", ")} (received: ${value}).`,
  );
};

const normalizeLocaleOption = (value: string | undefined): UiLocale | undefined => {
  if (value === undefined) return undefined;
  if (isUiLocale(value)) return value;
  throw new Error(getQuinCopy().cli.errors.localeUnsupported(value));
};

const normalizePromptMode = (value: string | undefined): CliPermissionMode | undefined => {
  if (value === undefined) return undefined;
  const mode = value.toLowerCase();
  if (
    mode === "build" ||
    mode === "plan" ||
    mode === "edit" ||
    mode === "yolo" ||
    mode === "guarded"
  )
    return mode;
  throw new Error(
    `Unsupported --mode value: ${value}. Supported modes: build, edit, plan, yolo, guarded.`,
  );
};

const normalizeBrowserUse = (value: string | undefined): GlobalOptions["browserUse"] => {
  if (value === undefined) return undefined;
  if (value.toLowerCase() === "headless") return "headless";
  throw new Error(`Unsupported --browser-use value: ${value}. Supported value: headless.`);
};

const normalizePresentationSurface = (value: string | undefined): PresentationSurface => {
  if (value === undefined || value.toLowerCase() === "terminal") return "terminal";
  if (value.toLowerCase() === "desktop") return "quin_desktop";
  throw new Error(`Unsupported --surface value: ${value}. Supported surfaces: terminal, desktop.`);
};

const normalizeTargetRequest = (
  values: ReturnType<typeof parseGlobalArgs>["values"],
): CliTargetRequest | undefined => {
  const rawTarget = values.target as string | undefined;
  const replaceExisting = values["target-replace"] === true;
  if (rawTarget === undefined) {
    if (replaceExisting) {
      throw new Error(TARGET_REPLACE_REQUIRES_TARGET_ERROR);
    }
    return undefined;
  }

  const objective = rawTarget.trim();
  if (objective.length === 0) {
    throw new Error(EMPTY_TARGET_ERROR);
  }

  return {
    objective,
    replaceExisting,
  };
};

const buildHeadlessTargetCommand = (targetRequest: CliTargetRequest): string =>
  targetRequest.replaceExisting
    ? `/goal replace ${targetRequest.objective}`
    : `/goal ${targetRequest.objective}`;

const writeHelp = (
  stdout: NodeJS.WriteStream,
  locale?: UiLocale,
  detectedLocale?: GlobalOptions["detectedLocale"],
): void => {
  stdout.write(formatCliHelp(version, locale, detectedLocale));
};

/**
 * `PATH` 上有没有可执行文件。只做"存在且可执行"判断——**不做**真正的能力探测：
 * bwrap 存在但内核不允许 user namespace 是另一回事，那种情况会在真正执行时暴露出来。
 */
function isExecutableOnPath(name: string): boolean {
  const separator = process.platform === "win32" ? ";" : ":";
  for (const dir of (process.env.PATH ?? "").split(separator)) {
    if (!dir) continue;
    try {
      if (existsSync(`${dir}/${name}`)) return true;
    } catch {
      // 目录读不了就跳过。
    }
  }
  return false;
}

const runDoctor = (ctx: RunContext, options: GlobalOptions, workingDirectory: string): number => {
  const runtime = getRuntimeInfo();
  // 沙箱档位（FR-6.5）：doctor 是用户问"现在到底有什么保护"的地方，所以这里必须**同时**
  // 说出档位、**每个轴现在靠什么机制拦**、以及拦不住的原因。只说档位会让人以为网络已被拦住
  // ——那正是 NOTICE.md 拒绝做的事。
  const sandbox = (() => {
    // `skipManagedPolicy`：doctor 要能在"策略坏了"时仍然给出诊断，因此这里不合并策略
    // （策略的生效情况由下面 `managedPolicy` 那一块单独读取并显示）。其它命令保持 fail-closed。
    const config = createConfig({ skipManagedPolicy: true, workingDirectory });
    const resolved = resolveSandboxProfile(config.config.sandbox.presets);
    const capabilities = probeSandboxCapabilities({
      // koffi 能否加载决定 Windows 上是否真有 Job Object；这是运行期事实，不能靠平台名推断。
      koffiAvailable: isKoffiLoadable(),
      platform: runtime.platform,
    });
    const enforcedAxes = enforcedSandboxAxesOf(capabilities);
    // 只在**档位声称了限制**时才说"没强制"：`process=allow` 本来就没要求什么，
    // 给它挂一句 "not enforced yet" 是噪音（用户会以为哪里坏了）。
    const axisLine = (axis: "filesystem" | "network" | "process") => {
      const restrictive =
        resolved.profile[axis] !== "allow" && resolved.profile[axis] !== "unrestricted";
      const enforced = enforcedAxes.includes(axis);
      const suffix = restrictive && !enforced ? " (not enforced yet)" : "";
      return `${axis}=${resolved.profile[axis]}${suffix}`;
    };
    return {
      capabilities: {
        filesystem: {
          mechanism: capabilities.filesystem.mechanism,
          note: capabilities.filesystem.note,
        },
        network: { mechanism: capabilities.network.mechanism, note: capabilities.network.note },
        platform: capabilities.platform,
        process: { mechanism: capabilities.process.mechanism, note: capabilities.process.note },
      },
      enforcedAxes: [...enforcedAxes],
      mechanisms: [capabilities.filesystem, capabilities.network, capabilities.process].map(
        (entry) => entry.note,
      ),
      notEnforced: (["network", "process"] as const).filter(
        (axis) => resolved.profile[axis] === "deny" && !enforcedAxes.includes(axis),
      ),
      presets: [...config.config.sandbox.presets],
      // 逐轴展开成字面量：`SandboxProfile` 是只读接口，直接塞进 JsonValue 会缺索引签名。
      profile: {
        filesystem: resolved.profile.filesystem,
        network: resolved.profile.network,
        process: resolved.profile.process,
      },
      summary: [axisLine("filesystem"), axisLine("network"), axisLine("process")].join(" "),
    };
  })();
  const payload = {
    // 沙箱工作副本（FR-6.2）：副本按工作区落盘、每份是整棵源码树，所以"有几份、占多少、
    // 几份过期"是用户真正需要看见的数字。这里**只清点不删除**——诊断命令不该有破坏性副作用，
    // 清理由显式操作（`pruneSandboxWorkspaces` / 设置页）触发。
    // 托管策略（FR-9.11）：管理员要能一眼看到"这台机器上有策略、强制了什么"，
    // 用户要知道"为什么某个开关改不动"。三种状态（没有/生效/坏了）必须分得开——
    // "坏了"尤其不能显示成"没有"。
    managedPolicy: (() => {
      // 三种状态（没有/生效/坏了）必须分得开——"坏了"尤其不能显示成"没有"。
      // 用**未缓存**的读取 + 显式合并：doctor 是排障入口，需要看到**当下**的磁盘状态
      // （进程级缓存会让"改了文件为什么不生效"变成一个假象）。
      try {
        const loaded = loadManagedPolicy({
          env: process.env,
          registryValues: readRegistryValuesForPolicy,
          preferenceValues: readPreferencesValuesForPolicy,
        });
        if (loaded.kind === "none")
          return { applied: [], kind: "none" as const, path: null, reason: null };
        if (loaded.kind === "invalid") {
          return {
            applied: [],
            kind: "invalid" as const,
            path: loaded.path,
            reason: loaded.reason,
          };
        }
        const applied = mergeManagedPolicy(
          createConfig({ skipManagedPolicy: true, workingDirectory }).config,
          loaded.policy,
        ).applied;
        return {
          applied: applied.map((entry) => ({ by: entry.by, from: entry.from, to: entry.to })),
          kind: "loaded" as const,
          path: loaded.path,
          reason: null,
        };
      } catch (error) {
        return {
          applied: [],
          kind: "invalid" as const,
          path: null,
          reason: error instanceof Error ? error.message : String(error),
        };
      }
    })(),
    // 本地生成的工作流模板（FR-15.2 / FR-15.4）：用户按引导放文件之前，本地 provider 会
    // 一直失败（fail-closed）。doctor 把**路径**和**在不在**一起说出来，省掉一轮猜。
    localWorkflows: (() => {
      const storageDir = createConfig({ skipManagedPolicy: true, workingDirectory }).config.storage
        .dir;
      // 用与装配层**同一个** `resolvePath`：自己在这里展开 `~` 与相对路径迟早会与它漂移，
      // 而漂移的表现是"doctor 说模板不在这里、实际生成时又能读到"。
      const root = storageDir ? resolvePath(storageDir) : undefined;
      if (!root) return { image: null, video: null };
      return {
        image: {
          exists: localImageWorkflowExists(root),
          path: resolveLocalImageWorkflowPath(root),
        },
        video: {
          exists: localVideoWorkflowExists(root),
          path: resolveLocalVideoWorkflowPath(root),
        },
      };
    })(),
    sandboxWorkspaces: (() => {
      // 与 `quin sandbox copies` 用同一份推导：两处写法不一致的表现是"命令说没有副本、磁盘却在涨"。
      const rootDir = resolveSandboxCopiesRootDir(workingDirectory);
      const summary = summarizeSandboxWorkspaces({ now: Date.now(), rootDir });
      return {
        count: summary.count,
        keepCount: summary.keepList.length,
        rootDir,
        staleCount: summary.staleCount,
        totalBytes: summary.totalBytes,
      };
    })(),
    cli: {
      name: CLI_COMMAND_NAME,
      processName: CLI_PROCESS_NAME,
      version,
    },
    runtime: {
      arch: runtime.arch,
      cwd: workingDirectory,
      execPath: runtime.execPath,
      node: runtime.node,
      platform: runtime.platform,
      processTitle: process.title,
      sea: runtime.sea,
    },
    packaging: {
      default: "node-bundle",
      sea: "optional",
    },
    // 凭据保护（FR-6.13）：只报**后端能力**，不在这里创建密钥——诊断命令不该有写副作用
    // （真正生成随机密钥发生在首次使用凭据时）。
    credentialProtection: (() => {
      const keychain = createOsKeychain({ platform: runtime.platform });
      return { backend: keychain.backend, note: keychain.note };
    })(),
    // OS 沙箱后端（FR-6.2 / FR-6.3 / FR-6.4）：机制**有没有**与"今天拦不拦"是两件事，分开说清楚。
    // 只探测可用性，不创建令牌、不执行命令（诊断命令不该有副作用）。
    sandboxBackend: (() => {
      if (process.platform === "win32") {
        const backend = createWindowsLowIntegritySandbox();
        return {
          available: backend.available,
          name: "windows-low-integrity",
          ...(backend.unavailableReason ? { reason: backend.unavailableReason } : {}),
        };
      }
      if (process.platform === "darwin" || process.platform === "linux") {
        const posix = selectPosixSandboxBackend({
          platform: process.platform,
          // 只按"文件在不在、能不能执行"判断；真正的限制效果要在该平台上验证。
          seatbeltAvailable: existsSync("/usr/bin/sandbox-exec"),
          bubblewrapAvailable: isExecutableOnPath("bwrap"),
        });
        return posix === undefined
          ? {
              available: false,
              name: process.platform === "darwin" ? "seatbelt" : "bubblewrap",
              reason:
                process.platform === "darwin"
                  ? "未找到 /usr/bin/sandbox-exec"
                  : "未在 PATH 上找到 bwrap（多数发行版可 `apt install bubblewrap`）",
            }
          : { available: true, name: posix };
      }
      return { available: false, name: "none", reason: `未支持的平台：${process.platform}` };
    })(),
    sandbox,
  };

  if (options.json) {
    ctx.stdout.write(formatJson(payload));
    return 0;
  }

  const colors = supportsColor(ctx.stdout, options.noColor);
  ctx.stdout.write(`${color.bold("quin doctor", colors)}\n`);
  ctx.stdout.write(`version: ${payload.cli.version}\n`);
  ctx.stdout.write(`process: ${payload.runtime.processTitle}\n`);
  ctx.stdout.write(`node: ${payload.runtime.node}\n`);
  ctx.stdout.write(`platform: ${payload.runtime.platform}/${payload.runtime.arch}\n`);
  ctx.stdout.write(`sea: ${payload.runtime.sea ? "yes" : "no"} (${payload.packaging.sea})\n`);
  ctx.stdout.write(`default artifact: ${payload.packaging.default}\n`);
  // 档位、**每个轴靠什么机制拦**、以及拦不住的原因一起说：只说 `network=deny` 会让人
  // 以为进程出不去了。
  ctx.stdout.write(`sandbox: ${payload.sandbox.summary}\n`);
  ctx.stdout.write(`sandbox presets: ${payload.sandbox.presets.join(", ") || "(none)"}\n`);
  for (const note of payload.sandbox.mechanisms) {
    ctx.stdout.write(`  - ${note}\n`);
  }
  if (payload.localWorkflows.image && payload.localWorkflows.video) {
    const line = (label: string, entry: { exists: boolean; path: string }) =>
      `local ${label} workflow: ${entry.exists ? "present" : "missing"} at ${entry.path}
`;
    ctx.stdout.write(line("image", payload.localWorkflows.image));
    ctx.stdout.write(line("video (experimental)", payload.localWorkflows.video));
  }
  ctx.stdout.write(
    payload.managedPolicy.kind === "none"
      ? "managed policy: none\n"
      : payload.managedPolicy.kind === "invalid"
        ? `managed policy: INVALID at ${payload.managedPolicy.path} — ${payload.managedPolicy.reason}\n`
        : `managed policy: ${payload.managedPolicy.applied.length} enforced value(s) from ${payload.managedPolicy.path}\n` +
          payload.managedPolicy.applied
            .map((entry) => `  - ${entry.by}: ${entry.from || "(unset)"} -> ${entry.to}\n`)
            .join(""),
  );
  ctx.stdout.write(
    payload.sandboxWorkspaces.count === 0
      ? "sandbox workspace copies: none\n"
      : `sandbox workspace copies: ${payload.sandboxWorkspaces.count} (${formatBytes(payload.sandboxWorkspaces.totalBytes)}; ` +
          `${payload.sandboxWorkspaces.staleCount} stale, ${payload.sandboxWorkspaces.keepCount} pinned) at ${payload.sandboxWorkspaces.rootDir}\n`,
  );
  ctx.stdout.write(`credential protection: ${payload.credentialProtection.backend}\n`);
  ctx.stdout.write(`  - ${payload.credentialProtection.note}\n`);
  // 措辞要与事实一致：接线**已经**完成（会话在沙箱工作副本里运行时生效），不要再写 "not wired"。
  ctx.stdout.write(
    payload.sandboxBackend.available
      ? `sandbox os backend: ${payload.sandboxBackend.name} (available; 会话在沙箱工作副本中运行时生效)\n`
      : `sandbox os backend: ${payload.sandboxBackend.name} unavailable${payload.sandboxBackend.reason ? ` — ${payload.sandboxBackend.reason}` : ""}\n`,
  );

  if (options.verbose) {
    ctx.stdout.write(`execPath: ${payload.runtime.execPath}\n`);
    ctx.stdout.write(`cwd: ${payload.runtime.cwd}\n`);
  }

  return 0;
};

const runQuinProtocolCommand = async (
  ctx: RunContext,
  options: GlobalOptions,
  deps: RunDependencies,
  presentationSurface: PresentationSurface,
  prepareStorageOnly = false,
): Promise<number> => {
  try {
    const env = prepareCliRuntimeEnv(deps.env ?? process.env);
    const workingDirectory = (deps.cwd ?? process.cwd)();
    // 打包态 app-server 是 desktop host 的内部协议子进程。
    // 如果这里继续从 workspace 向上读取用户 .env，读文件失败或环境污染会在协议建立前
    // 直接退出，外层只能看到 Quin agent transport closed。
    const dotenvResult = shouldLoadCliDotenvForProtocolServer(env)
      ? (deps.loadDotenv ?? loadCliDotenv)({
          cwd: workingDirectory,
          env,
        })
      : {
          keys: [],
          loaded: false,
        };
    applyCliRuntimeEnvSanitization(env);

    if (dotenvResult.error) {
      throw new Error(`Failed to load environment file: ${dotenvResult.path}`, {
        cause: dotenvResult.error,
      });
    }

    const runProtocolAgent =
      deps.runQuinProtocolAgent ?? (await loadBootstrapModule()).runQuinProtocolAgent;
    await runProtocolAgent({
      lifecycle: deps.protocolLifecycle,
      cwd: workingDirectory,
      env,
      input: deps.protocolInput ?? ctx.stdin,
      output: ctx.stdout,
      presentationSurface,
      prepareStorageOnly,
      version,
    });
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`Error: ${message}\n`);
    if (options.verbose && error instanceof Error && error.stack) {
      ctx.stderr.write(`${error.stack}\n`);
    }
    return 1;
  }
};

export const run = async (ctx: RunContext, deps: RunDependencies = {}): Promise<number> => {
  if (ctx.argv[0] === "__internal-search") {
    return runEmbeddedSearchCli(ctx.argv.slice(1), {
      cwd: (deps.cwd ?? process.cwd)(),
      stderr: ctx.stderr,
      stdin: ctx.stdin,
      stdout: ctx.stdout,
    });
  }

  if (isPluginHostInvocation(ctx.argv)) {
    return await runPluginHostCommand(ctx, ctx.argv.slice(1));
  }

  // 与 plugin host 同理，且必须同样在 parseArgs 之前：SEA 下 dwf 的沙箱子进程是本二进制的
  // 自 re-exec，argv 末位是入口文件路径——交给严格 parseArgs 只会报未知参数。
  if (isDwfChildInvocation(ctx.argv)) {
    return await runDwfChildCommand(ctx, ctx.argv.slice(1));
  }

  if (ctx.argv[0] === "hooks") {
    return await runHooksCommand(ctx, deps, version);
  }

  let parsed: ReturnType<typeof parseGlobalArgs>;
  let toolDisallowlist: readonly string[] | undefined;

  try {
    const extracted = extractDisallowedToolsArgs(ctx.argv);
    parsed = parseGlobalArgs(extracted.args);
    toolDisallowlist = extracted.toolDisallowlist;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n\n`);
    writeHelp(ctx.stderr);
    return 1;
  }

  let locale: UiLocale | undefined;
  try {
    locale = normalizeLocaleOption(parsed.values.locale as string | undefined);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n`);
    return 1;
  }

  let mode: CliPermissionMode | undefined;
  let workflowModeOption: ReturnType<typeof normalizeWorkflowModeOption>;
  let browserUse: GlobalOptions["browserUse"];
  let presentationSurface: PresentationSurface;
  try {
    mode = normalizePromptMode(parsed.values.mode as string | undefined);
    workflowModeOption = normalizeWorkflowModeOption(
      parsed.values["workflow-mode"] as string | undefined,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n`);
    return 1;
  }

  try {
    browserUse = normalizeBrowserUse(parsed.values["browser-use"] as string | undefined);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n`);
    return 1;
  }
  try {
    presentationSurface = normalizePresentationSurface(parsed.values.surface as string | undefined);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n`);
    return 1;
  }
  const browserExecutable = parsed.values["browser-executable"] as string | undefined;
  if (browserExecutable !== undefined && browserUse !== "headless") {
    ctx.stderr.write(`${BROWSER_EXECUTABLE_REQUIRES_HEADLESS_ERROR}\n`);
    return 1;
  }
  const browserStateExplicitPath = parsed.values["browser-state"] as string | undefined;
  const browserStateDisabled = parsed.values["no-browser-state"] === true;
  const browserStateError = validateBrowserStateFlags({
    browserUse,
    explicitPath: browserStateExplicitPath,
    disabled: browserStateDisabled,
  });
  if (browserStateError !== undefined) {
    ctx.stderr.write(`${browserStateError}\n`);
    return 1;
  }

  const resumeRequest: CliResumeRequest = {
    continueSession: parsed.values.continue === true,
    resumeSessionId: parsed.values.resume as string | undefined,
  };
  if (resumeRequest.continueSession && resumeRequest.resumeSessionId) {
    ctx.stderr.write("--resume and --continue cannot be used together.\n");
    return 1;
  }

  const env = prepareCliRuntimeEnv(deps.env ?? process.env);
  const detectedLocale = detectCliLocale(env);
  let outputFormat: GlobalOptions["outputFormat"];
  try {
    outputFormat = normalizeOutputFormat(parsed.values["output-format"] as string | undefined);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n`);
    return 1;
  }
  // 登录态文件在启动时就校验：用户显式指定的文件坏了必须立刻报错，不能等到第一次开浏览器。
  const browserStateResult = await resolveBrowserStateSelection({
    explicitPath: browserStateExplicitPath,
    disabled: browserStateDisabled,
    launchCwd: (deps.cwd ?? process.cwd)(),
    env,
  });
  if (!browserStateResult.ok) {
    ctx.stderr.write(`${browserStateResult.error}\n`);
    return 1;
  }
  for (const notice of browserStateResult.notices) ctx.stderr.write(`${notice}\n`);
  const options: GlobalOptions = {
    ...globalOptions(
      parsed.values,
      locale,
      detectedLocale,
      browserUse,
      browserExecutable,
      outputFormat,
    ),
    ...(browserStateResult.selection ? { browserState: browserStateResult.selection } : {}),
  };
  const forceMcs = parsed.values["force-mcs"] === true;
  // 与 core 的模式解析同一口径：native 需 Anthropic Messages 协议，由核心在能力声明不满足时报错。
  const rawToolSearchMode = parsed.values["toolsearch-mode"];
  let toolSearchMode: ToolSearchMode | undefined;
  if (rawToolSearchMode !== undefined) {
    if (
      rawToolSearchMode !== "auto" &&
      rawToolSearchMode !== "native" &&
      rawToolSearchMode !== "local" &&
      rawToolSearchMode !== "off"
    ) {
      ctx.stderr.write(`${TOOLSEARCH_INVALID_ERROR}\n`);
      return 1;
    }
    toolSearchMode = rawToolSearchMode;
  }
  const agentAlwaysBackgroundOption = parsed.values["agent-always-background"];
  if (
    agentAlwaysBackgroundOption !== undefined &&
    agentAlwaysBackgroundOption !== "on" &&
    agentAlwaysBackgroundOption !== "off"
  ) {
    ctx.stderr.write(`${AGENT_ALWAYS_BACKGROUND_VALUE_ERROR}\n`);
    return 1;
  }
  // 缺省开启：Agent 总在后台运行（07-subagent.md「ZCode 当前实现」）。
  const agentAlwaysBackground = agentAlwaysBackgroundOption !== "off";
  const totalTokensReminderOption = parsed.values["total-tokens-reminder"];
  if (
    totalTokensReminderOption !== undefined &&
    totalTokensReminderOption !== "on" &&
    totalTokensReminderOption !== "off"
  ) {
    ctx.stderr.write(`${TOTAL_TOKENS_REMINDER_VALUE_ERROR}\n`);
    return 1;
  }
  // 缺省关闭：system 不带预算行，输入收集也不追加倒数提醒（meta-user-context.md）。
  const totalTokensReminder = totalTokensReminderOption === "on";
  let targetRequest: CliTargetRequest | undefined;
  try {
    targetRequest = normalizeTargetRequest(parsed.values);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n`);
    return 1;
  }

  if (targetRequest && typeof parsed.values.prompt === "string") {
    ctx.stderr.write(`${TARGET_CONFLICTS_WITH_PROMPT_ERROR}\n`);
    return 1;
  }

  if (
    parsed.values.surface !== undefined &&
    !isPresentationSurfaceSupportedInvocation({
      positionals: parsed.positionals,
      prompt: parsed.values.prompt as string | undefined,
      targetRequest,
    })
  ) {
    ctx.stderr.write(`${SURFACE_SCOPE_ERROR}\n`);
    return 1;
  }

  if (parsed.values.help === true) {
    writeHelp(ctx.stdout, options.locale, options.detectedLocale);
    return 0;
  }

  if (parsed.values.version === true) {
    ctx.stdout.write(`${version}\n`);
    return 0;
  }

  if (
    options.memoryBench &&
    (typeof parsed.values.prompt !== "string" || parsed.positionals.length > 0)
  ) {
    ctx.stderr.write(`${MEMORY_BENCH_SCOPE_ERROR}\n`);
    return 1;
  }

  if (
    browserUse === "headless" &&
    !isForceMcsSupportedInvocation({
      positionals: parsed.positionals,
      prompt: parsed.values.prompt as string | undefined,
      targetRequest,
    })
  ) {
    ctx.stderr.write(`${BROWSER_USE_SCOPE_ERROR}\n`);
    return 1;
  }

  // app-server 的 mode 归 Host 决定（launch.md「The standalone CLI: `--workflow-mode`」），
  // 其余子命令不建会话；作用域与 --force-mcs 相同：只有 --prompt、--target 与 TUI。
  if (
    workflowModeOption !== undefined &&
    !isForceMcsSupportedInvocation({
      positionals: parsed.positionals,
      prompt: parsed.values.prompt as string | undefined,
      targetRequest,
    })
  ) {
    ctx.stderr.write(`${WORKFLOW_MODE_SCOPE_ERROR}\n`);
    return 1;
  }
  const workflowMode = workflowModeOption ?? DEFAULT_CLI_WORKFLOW_MODE;

  if (
    (forceMcs ||
      toolSearchMode !== undefined ||
      agentAlwaysBackgroundOption !== undefined ||
      totalTokensReminderOption !== undefined) &&
    !isForceMcsSupportedInvocation({
      positionals: parsed.positionals,
      prompt: parsed.values.prompt as string | undefined,
      targetRequest,
    })
  ) {
    ctx.stderr.write(
      `${
        forceMcs
          ? FORCE_MCS_SCOPE_ERROR
          : toolSearchMode !== undefined
            ? TOOLSEARCH_SCOPE_ERROR
            : agentAlwaysBackgroundOption !== undefined
              ? AGENT_ALWAYS_BACKGROUND_SCOPE_ERROR
              : TOTAL_TOKENS_REMINDER_SCOPE_ERROR
      }\n`,
    );
    return 1;
  }

  let workingDirectory: string;
  try {
    workingDirectory = resolveCliCwd({
      cwd: deps.cwd ?? process.cwd,
      requestedCwd: parsed.values.cwd as string | undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n`);
    return 1;
  }

  const commandDeps: RunDependencies = {
    ...deps,
    cwd: () => workingDirectory,
    env,
    logger:
      deps.logger ?? createNodeLoggerFactory({ env }).createLogger("quin").child({ module: "cli" }),
    loadDotenv: (dotenvOptions = {}) => {
      const dotenvResult = (deps.loadDotenv ?? loadCliDotenv)(dotenvOptions);
      applyCliRuntimeEnvSanitization(dotenvOptions.env ?? env);
      return dotenvResult;
    },
  };

  if (typeof parsed.values.prompt === "string") {
    return await runPrompt(
      ctx,
      parsed.values.prompt,
      parsed.values.attach ?? [],
      options,
      commandDeps,
      version,
      mode ?? DEFAULT_HEADLESS_PROMPT_MODE,
      resumeRequest,
      toolDisallowlist,
      forceMcs,
      presentationSurface,
      workflowMode,
      toolSearchMode,
      agentAlwaysBackground,
      totalTokensReminder,
    );
  }

  if (targetRequest) {
    return await runPrompt(
      ctx,
      buildHeadlessTargetCommand(targetRequest),
      [],
      options,
      commandDeps,
      version,
      mode,
      resumeRequest,
      toolDisallowlist,
      forceMcs,
      presentationSurface,
      workflowMode,
      toolSearchMode,
      agentAlwaysBackground,
      totalTokensReminder,
    );
  }

  switch (commandName(parsed.positionals)) {
    case "help":
      writeHelp(ctx.stdout, options.locale, options.detectedLocale);
      return 0;
    case "version":
      ctx.stdout.write(`${version}\n`);
      return 0;
    case "agent-server":
    case "app-server":
      return await runQuinProtocolCommand(
        ctx,
        options,
        commandDeps,
        presentationSurface,
        parsed.values["prepare-storage"] === true,
      );
    case "doctor":
      return runDoctor(ctx, options, workingDirectory);
    case "login":
      return await runLoginCommand(
        ctx,
        options,
        commandDeps,
        parsed.values["no-browser"] === true,
        parsed.positionals.slice(1),
      );
    case "logout":
      return await runLogoutCommand(ctx, options, commandDeps);
    case "commands":
      return await runCommandsCommand(ctx, options, commandDeps, parsed.positionals.slice(1));
    case "sandbox":
      return await runSandboxCommand(ctx, commandDeps, parsed.positionals.slice(1));
    case "policy":
      return await runPolicyCommand(ctx, commandDeps, parsed.positionals.slice(1));
    case "plugin":
    case "plugins":
      return await runPluginsCommand(
        ctx,
        options,
        commandDeps,
        parsed.positionals.slice(1),
        pluginsCommandFlags(parsed.values),
      );
    case "memory":
      return await runMemoryCommand(
        ctx,
        {
          apply: parsed.values.apply === true,
          cwd: commandDeps.cwd,
          format: parsed.values.format,
          json: parsed.values.json === true,
          limit: parsed.values.limit,
          out: parsed.values.out,
          workspace: parsed.values.workspace,
          yes: parsed.values.yes === true,
        },
        parsed.positionals.slice(1),
      );
    case "bot":
      return await runBotCommand(
        ctx,
        {
          allowUsers: normalizeBotAllowUsers(parsed.values["allow-user"]),
          aesKey: parsed.values["aes-key"],
          agentId: parsed.values["agent-id"],
          appId: parsed.values["app-id"],
          appSecret: parsed.values["app-secret"],
          callbackToken: parsed.values["callback-token"],
          cwd: commandDeps.cwd,
          json: parsed.values.json === true,
          platform: parsed.values.platform,
          port: parsed.values.port,
          signingSecret: parsed.values["signing-secret"],
          tenantId: parsed.values["tenant-id"],
          token: parsed.values.token,
          workspace: parsed.values.workspace,
        },
        parsed.positionals.slice(1),
      );
    case "skills":
      return await runSkillsCommand(ctx, options, commandDeps, parsed.positionals.slice(1));
    case "usage":
      return await runUsageCommand(ctx, options, commandDeps, parsed.positionals.slice(1), {
        apply: parsed.values.apply === true,
        format: parsed.values.format,
        json: parsed.values.json === true,
        limit: parsed.values.limit,
        out: parsed.values.out,
        since: parsed.values.since,
        what: parsed.values.what,
        until: parsed.values.until,
      });
    case "evolution":
      return await runEvolutionCommand(ctx, options, commandDeps, parsed.positionals.slice(1), {
        days: parsed.values.days,
        json: parsed.values.json === true,
        root: parsed.values.root,
        response: parsed.values.response,
        viaAgent: parsed.values["via-agent"] === true,
        force: parsed.values.force === true,
        resume: parsed.values.resume,
        enable: parsed.values.enable === true,
        disable: parsed.values.disable === true,
        behavior: parsed.values.behavior === true,
        prompts: parsed.values.prompts,
      });
    case "import":
      return await runImportCommand(ctx, options, commandDeps, {
        // @brand-check-exempt: 旗标名来自 PRD 3.8（导入源标识），这里的旧品牌字样是接口的一部分
        // `--from-zcode` 是 PRD 的写法，`--source` 是既有写法；都给时以新名字为准。
        source: parsed.values["from-zcode"] ?? parsed.values.source,
        dataDir: parsed.values["data-dir"],
        includeCredentials: parsed.values["include-credentials"] === true,
        onConflict: parsed.values["on-conflict"],
        dryRun: parsed.values["dry-run"] === true,
        rollback: parsed.values.rollback,
        json: parsed.values.json === true,
      });
    case "tui":
      return await runTuiCommand(
        ctx,
        options,
        commandDeps,
        version,
        mode,
        resumeRequest,
        toolDisallowlist,
        forceMcs,
        workflowMode,
        toolSearchMode,
        agentAlwaysBackground,
        totalTokensReminder,
      );
    default:
      ctx.stderr.write(`Unknown command: ${commandName(parsed.positionals)}\n\n`);
      writeHelp(ctx.stderr, options.locale, options.detectedLocale);
      return 1;
  }
};
