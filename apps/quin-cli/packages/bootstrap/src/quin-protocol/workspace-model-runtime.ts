/* eslint-disable max-lines -- workspace 模型协议与兼容请求处理仍集中在本文件。 */
import { createInMemorySessionEventStore } from "@quin/adapters/storage";
import type { ModelSelection } from "@quin/contracts";
import {
  offPeakLifecycleNotificationSchema,
  QUIN_REPLY_LANGUAGE_REQUEST_TIMEOUT_MS,
  quinProviderDiscoverModelsParamsSchema,
  quinProviderTestModelConnectivityParamsSchema,
  quinSessionReadReplyLanguageResultSchema,
  quinProtocolMethods,
  quinWorkspaceReadPresentationParamsSchema,
  type QuinWorkspaceRef,
} from "@quin/shared";
import { V4_NOTIFICATIONS } from "@quin/shared/quin-protocol-v4";
import type { QuinApp, QuinAppOptions } from "../app/types.js";
import { listProtocolSlashCommands } from "./slash-commands.js";
import {
  parseParams,
  protocolTraceFromTraceContext,
  type QuinProtocolAgentServerContext,
  type QuinProtocolSessionRecord,
} from "./server-types.js";
import { runSessionModelConfigMutation } from "../quin-protocol-v4/model-config-mutation.js";
import { createProviderRuntimeHeadersPort } from "./provider-runtime-headers.js";

export async function readWorkspacePresentation(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
) {
  const params = parseParams(quinWorkspaceReadPresentationParamsSchema, rawParams);
  return {
    workspace: params.workspace,
    mode: "build" as const,
    slashCommands: await listProtocolSlashCommands({
      // 灰度门是 Host 判定的 workspace 级事实，目录装配读进程缓存。
      dynamicWorkflowEnabled: context.appRuntimePreferences.dynamicWorkflowEnabled,
      env: context.deps.env,
      logger: context.logger,
      workingDirectory: params.workspace.workspacePath,
    }),
  };
}

export async function testProviderModelConnectivity(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
  abortSignal?: AbortSignal,
) {
  const params = parseParams(quinProviderTestModelConnectivityParamsSchema, rawParams);
  // 旧 Personal Config 跨进程 watcher 可能永久漏掉原子写事件；连接测试若不先
  // 主动刷新，会反复查询旧 Registry。这里复用正式 Registry refresh，不旁路创建配置事实。
  await context.deps.refreshProviderRegistry?.("provider-connectivity");
  const active = Array.from(context.sessions.values()).find(
    (record) => record.workspace.workspaceKey === params.workspace.workspaceKey,
  );
  const app =
    active?.app ??
    (await createWorkspaceQuinApp(context, params.workspace, {
      env: context.deps.env,
      eventStore: createInMemorySessionEventStore(),
      runtimeConfig: { workingDirectory: params.workspace.workspacePath },
      sessionStore: context.deps.sessionStore,
      version: context.deps.version,
    }));
  try {
    await app.testModelConnectivity(
      { selection: params.selection as ModelSelection },
      { abortSignal },
    );
    return { success: true as const };
  } finally {
    if (!active) await app.close?.();
  }
}

/**
 * 端点模型探测（FR-3.3）。
 *
 * 与连接测试同一套 Host 复用逻辑（有活跃 workspace 就用它的 app，否则临时建一个并关掉）：
 * 探测只读 provider 配置，不碰会话状态，所以两种路径都不改变任何事实。
 */
export async function discoverProviderModels(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
  abortSignal?: AbortSignal,
) {
  const params = parseParams(quinProviderDiscoverModelsParamsSchema, rawParams);
  // 与连接测试同因：跨进程 watcher 可能漏掉个人配置的原子写事件，先主动刷新。
  await context.deps.refreshProviderRegistry?.("provider-model-discovery");
  const active = Array.from(context.sessions.values()).find(
    (record) => record.workspace.workspaceKey === params.workspace.workspaceKey,
  );
  const app =
    active?.app ??
    (await createWorkspaceQuinApp(context, params.workspace, {
      env: context.deps.env,
      eventStore: createInMemorySessionEventStore(),
      runtimeConfig: { workingDirectory: params.workspace.workspacePath },
      sessionStore: context.deps.sessionStore,
      version: context.deps.version,
    }));
  try {
    const discover = app.discoverProviderModels;
    if (!discover) throw new Error("当前的 Host 没有提供模型探测能力。");
    return await discover(
      {
        providerId: params.providerId,
        ...(params.protocol === undefined ? {} : { protocol: params.protocol }),
      },
      abortSignal === undefined ? {} : { abortSignal },
    );
  } finally {
    if (!active) await app.close?.();
  }
}

export async function createWorkspaceQuinApp(
  context: QuinProtocolAgentServerContext,
  workspace: QuinWorkspaceRef,
  options: Omit<QuinAppOptions, "providerRegistry">,
): Promise<QuinApp> {
  const providerRuntimeHeadersPort =
    options.providerRuntimeHeadersPort ?? createProviderRuntimeHeadersPort(context, workspace);
  const readReplyLanguage = options.readReplyLanguage ?? createReplyLanguageReader(context);
  return context.deps.createQuinApp({
    ...options,
    readReplyLanguage,
    // 闲时执行生命周期：app 已补好 sessionId，这里只做协议校验后原样上行。
    // 端口/宿主缺席时不装配，runtime 照常推进，只是没有上行观测。
    onOffPeakLifecycleEvent: (event) =>
      context.notify({
        method: V4_NOTIFICATIONS.offPeakLifecycle,
        params: offPeakLifecycleNotificationSchema.parse(event),
      }),
    includeVisualize: true,
    platform: context.deps.platform,
    providerRuntimeHeadersPort,
    runtimeConfig: {
      ...options.runtimeConfig,
      // createQuinApp 会把 workingDirectory 规范化为执行 cwd。把协议入口的
      // workspacePath 单独注入 runtime，session 持久化才能保留本地 workspaceKey 的路径表示。
      workspacePath: workspace.workspacePath,
      // 远端 session 是 shared-host CUA 的第二层隔离边界：不能只传 workspacePath/identity，
      // 否则同一远端 workspace 的不同 attachment 会复用 Accessibility frame/action 状态。
      // 放在这个 helper 里而不是各调用点，是为了两条 session 创建路径都拿到同一份隔离键。
      ...(workspace.remoteSessionId ? { remoteSessionId: workspace.remoteSessionId } : {}),
      ...(workspace.workspaceIdentity
        ? {
            memory: {
              ...options.runtimeConfig?.memory,
              workspaceIdentity: workspace.workspaceIdentity,
            },
          }
        : {}),
      // Electron/Protocol 主会话之前没有像 CLI/TUI 那样显式开启模型流式，
      // 导致主 turn 退回 generateText 非流式请求，遇到返回 SSE 的兼容端点会按 JSON 解析失败。
      modelStreaming: options.runtimeConfig?.modelStreaming ?? "on",
    },
  });
}

/**
 * 回复语言的独立反向请求（docs/i18n/agent-reply-language.md）：Host 从内存同步应答，
 * 单独的方法与短超时让这次读取的耗时可控，不受其他反向请求排队影响。
 * 只做传输：失败原样抛出，由 core 统一跳过本次公告。
 */
export function createReplyLanguageReader(
  context: QuinProtocolAgentServerContext,
): NonNullable<QuinAppOptions["readReplyLanguage"]> {
  return async ({ sessionId, signal, traceContext }) => {
    const result = await context.requestClient(
      quinProtocolMethods.sessionReadReplyLanguage,
      { sessionId },
      quinSessionReadReplyLanguageResultSchema,
      {
        signal,
        trace: protocolTraceFromTraceContext(traceContext),
        timeoutMs: QUIN_REPLY_LANGUAGE_REQUEST_TIMEOUT_MS,
      },
    );
    return result.language;
  };
}

export function hasSessionModelProvider(
  _context: QuinProtocolAgentServerContext,
  record: Pick<QuinProtocolSessionRecord, "app" | "workspace">,
  providerId: string,
): boolean {
  return record.app.listModels().some((model) => model.ref.providerId === providerId);
}

async function ensureSessionModelAvailableUnlocked(
  context: QuinProtocolAgentServerContext,
  record: QuinProtocolSessionRecord,
): Promise<boolean> {
  // 存量模型失效时不能静默改成 Registry 第一项覆盖用户选择；失效选择保持未绑定，
  // 由恢复/Composer 的选择校验和首发门禁处理；这里不能再写入另一份默认模型事实。
  // 保留该过渡入口是为了让旧协议调用方平稳退场。
  void context;
  void record;
  return false;
}

export async function ensureSessionModelAvailable(
  context: QuinProtocolAgentServerContext,
  record: QuinProtocolSessionRecord,
): Promise<boolean> {
  return runSessionModelConfigMutation(record.app, () =>
    ensureSessionModelAvailableUnlocked(context, record),
  );
}

export function resolveSessionModelContextWindow(
  _context: QuinProtocolAgentServerContext,
  record: Pick<QuinProtocolSessionRecord, "app" | "workspace" | "restoredModelSelection">,
): number | undefined {
  // 缺档位会让恢复选择暂不绑定 Runtime，但模型身份仍可只读查询容量，不能伪造 20 万。
  const selection = record.app.runtime.getSessionModelSelection() ?? record.restoredModelSelection;
  const value = selection && record.app.getModelOption?.(selection)?.contextWindow;
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}
