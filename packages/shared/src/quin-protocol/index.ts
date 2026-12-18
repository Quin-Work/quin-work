import { requestVerificationReasons } from "../request-security-edition/verification-policy.js";
// App Control 反向 RPC 的协议词表（扩展经 Window Host 控制会话）；与上游同构地从协议索引转出。
export * from "../app-control/contract.js";
import { quinProtocolTraceSchema } from "./trace.js";
// Bot 反向回复的名字解析/待澄清结果与 App、CLI 使用同一严格 schema。
export { channelReplyRequestSchema, channelReplyResultSchema } from "../channel-mention.js";
export { quinProtocolTraceSchema, type QuinProtocolTrace } from "./trace.js";
import {
  databaseMigrationFactsSchema,
  databaseStartupErrorCodeSchema,
  databaseStartupErrorDetailsSchema,
} from "../database-startup.js";
import { externalSessionImportSourceSchema } from "../externalImportSources.js";
import {
  MCP_APPS_APP_TOOLS_MAX_PER_INSTANCE,
  MCP_APPS_APP_TOOL_CALL_ID_MAX_CHARS,
  MCP_APPS_APP_TOOL_ERROR_MESSAGE_MAX_CHARS,
  mcpAppsAppToolCallResultSchema,
  mcpAppsAppToolDescriptorSchema,
} from "../mcp-apps/appTools.js";
import { mcpAppsSamplingParamsSchema, mcpAppsSamplingResultSchema } from "../mcp-apps/sampling.js";
import { mcpAppInstanceSchema } from "../mcp-apps/instance.js";
export { conversationQuoteSchema, conversationQuotesSchema } from "../conversationSelection.js";
/* oxlint-disable eslint(max-lines) -- Quin Work Protocol schema 需要单文件导出，方便 app 与 agent 共享同一份协议契约。 */
// ── 旧协议删除边界──────────────────────
// 剩余 ~257 个导出：旧 Quin Protocol 方法契约、请求/响应/事件 schema、
// session/workspace state snapshot 投影等（承重类型已迁 quin-protocol-legacy-types.ts）。
// 已连根删除的死词（词表+schema+两侧实现）：session/steer、session/rewind、
// session/rewindCascade、session/previewFileRewind、session/applyFileRewind、
// prompt/enhance 全簇（含 promptEnhanceResult 通知）、plugins/marketplace/list；
// session/fork 客户端链已删（op+schema 留存 = v4 forkSessionAtMessage 钩子消费）。
// 消费者：services 旧栈（quinProtocolClient/quinAgent/quinAgentService/quinSession*）、
// CLI bootstrap 旧协议 server（quin-protocol/server-operations、plugins、session-mapper 等）、
// UI 旧投影（quinSessionProjection 等读路径）。
// 上述旧协议 client/server 组删除时，本文件整体删除。
// 注：外部零消费 schema 多为存活 schema 联合的内部依赖，随宿主文件一起处理，勿单删。
import { z } from "zod";
import { accountProviderUnavailableReasonSchema } from "../account-provider-state.js";
// 工作区 MCP 声明的审核视图：agent 侧 workspace-mcp-trust 生成，mcp/list 的
// workspaceTrust 投影与设置页授权入口共用同一形状，摘要口径不会在两处漂移。
import { workspaceMcpTrustReviewSchema } from "../workspace-mcp-trust.js";
import { bashOutputDisplaySchema } from "../bash-output-display.js";
import { quinAutomationBotDeliveryTargetSchema } from "../bots.js";
import { executionOutputPreviewSchema } from "../execution-output-preview.js";
import { completeModelPropertiesDataSchema } from "../model-config.js";
import { modelExecutionSchema } from "../model-execution.js";
import { modelSelectionSchema } from "../model-selection.js";
import { APP_USAGE_RANGES, appUsageSnapshotSchema } from "../usage-stats.js";
import { DYNAMIC_WORKFLOW_MODES } from "../dynamic-workflow-feature.js";
import { errorAttributionSchema } from "../quin-protocol-v4/snapshot.js";
// 后台详情共享精简的只读响应 schema，不携带命令或计时元数据。
export * from "../background-bash-output.js";
export * from "../process-diagnostic.js";
export { attachmentSourceKindSchema, type AttachmentSourceKind } from "../attachment-source.js";
import { PROTOCOL_V4_LIMITS } from "../quin-protocol-v4/core.js";

export const quinTopicResourceReadParamsSchema = z
  .object({
    requestId: z.string().min(1).max(256),
    taskId: z.string().min(1).max(256),
    inputId: z.string().min(1).max(256),
    authorizationId: z.string().min(1).max(256),
    messageId: z.string().min(1).max(256),
    resourceIndex: z.number().int().nonnegative(),
  })
  .strict();
export const quinTopicResourceReadResultSchema = z
  .object({
    ref: z.string().min(1),
    fileName: z.string().min(1).max(1024),
    mime: z.string().min(1).max(256),
    bytes: z.number().int().min(0).max(PROTOCOL_V4_LIMITS.attachmentMaxBytes),
  })
  .strict();
export const quinTopicResourceCancelParamsSchema = z
  .object({
    requestId: z.string().min(1).max(256),
    taskId: z.string().min(1).max(256),
  })
  .strict();
export const quinTopicResourceCancelResultSchema = z.object({ cancelled: z.boolean() }).strict();
export type QuinTopicResourceReadParams = z.infer<typeof quinTopicResourceReadParamsSchema>;
export type QuinTopicResourceReadResult = z.infer<typeof quinTopicResourceReadResultSchema>;
export { activeWorkSummarySchema, type ActiveWorkSummary } from "../quin-protocol-v4/snapshot.js";
// browser-use 命令/结果契约单一来源：agent 构造、协议校验和 main executor 共用同一 schema。
import {
  browserBackendListResultSchema,
  browserSessionContextKindSchema,
} from "../browser-use/backend.js";
import { browserClientModeSchema, browserCommandSchema } from "../browser-use/commands.js";
import { browserCommandResultSchema } from "../browser-use/result.js";
import { OFFICIAL_MCP_AUTH_PORT_FAILURE_REASONS } from "../official-mcp-auth.js";
import {
  integratedTerminalShellSelectionSchema,
  replyLanguageSchema,
} from "../validationAppSettings.js";
import { appToolSearchModeSchema } from "../app-runtime-preferences.js";
import {
  quinDeliveryKindSchema,
  quinInteractionRequestOriginSchema,
  quinMessagePartSchema,
  quinMessageVisibilitySchema,
  quinMessageWithPartsSchema,
  quinSyntheticUserMessageSourceSchema as legacyQuinSyntheticUserMessageSourceSchema,
  quinPermissionDecisionSchema,
  quinPermissionResponseSchema,
  quinPermissionUpdateSchema,
  quinSessionApiRetryStatusSchema,
  quinSessionContextUsageSchema,
  quinSessionGoalSchema,
  quinSessionGoalVerificationSchema,
  quinSessionGoalVerificationTimelineSchema,
  quinSessionInfoSchema,
  quinSessionKindSchema,
  quinSessionModeSchema,
  quinSessionRuntimeStateSchema,
  quinSessionStatusSchema,
  quinToolStateSchema,
  quinWorkspaceRefSchema,
} from "../quin-protocol-legacy-types.js";
import { quinTaskModeSchema } from "../quin-task-mode-schema.js";

export * from "../localTtft.js";
export {
  hookExecutionProjectionSchema,
  hookInvocationRowSchema,
  type HookExecutionProjection,
  type HookInvocationRow,
} from "../quin-protocol-v4/rows.js";

export const QUIN_PROTOCOL_NAME = "Quin Work Protocol" as const;
export const QUIN_PROTOCOL_VERSION = 1 as const;
// V4 wire 与 legacy 主协议并存；禁止为了 V4 physical framing 改写 legacy 版本。
export const QUIN_PROTOCOL_V4_WIRE_VERSION = 3 as const;
export const quinRuntimeCapabilitiesSchema = z.object({
  /**
   * CLI 认识 v4 命令信封的 `pluginDiscoveryUi`，并据此把 SearchPlugins /
   * SuggestPluginInstall 暴露给模型（docs/plugins/agent-plugin-discovery.md）。
   * Host 只有见到 true 才在该连接的输入上注入这个键。
   */
  pluginDiscoveryUi: z.boolean().optional(),
  independentPlanState: z.boolean().optional(),
  /** CLI 接受/转发结构化 `genUiContext`（页面状态）；缺失等价于 false。 */
  genUiContext: z.boolean().optional(),
  /**
   * CLI 能按持久化父链给出会话的目录归属（`session/list` 的 `directorySessionId`）。
   * 只由协商过本能力的 CLI 回报；旧 CLI 缺席 = Host 不得沿父链回溯目录。
   */
  sessionDirectorySource: z.boolean().optional(),
  /**
   * CLI 支持「会话 cwd 与 workspace 不同」：createSession.cwd / worktreeCreation、
   * forkAssistant.targetCwd、按持久化 cwd 冷恢复（docs/git/worktree.md §9.3）。
   * 旧 CLI 会静默丢弃这些字段，Host 据此决定是否开放 worktree 入口。
   */
  worktreeCwd: z.boolean().optional(),
  /**
   * CLI 支持扩展进程作为输入来源（extension-host §16）。旧 CLI 不认这个来源，
   * Host 据此决定扩展能否向会话注入输入。
   */
  extensionInputSource: z.boolean().optional(),
});
/**
 * Host 侧能力上报参数。协商必须先于发布：CLI 严格校验本方法参数，
 * 未经协商就下发的新字段会让旧进程整条请求失败。
 */
export const quinRuntimeCapabilitiesParamsSchema = z
  .object({
    hostCapabilities: z
      .object({
        sessionDirectorySource: z.boolean().optional(),
        /** Host 声明理解 worktree cwd；CLI 只在协商后才回报该能力。 */
        worktreeCwd: z.boolean().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export const quinProtocolErrorCodes = {
  sessionUnavailable: -32004,
} as const;

const nonEmptyString = z.string().trim().min(1);
const jsonObjectSchema = z.record(z.string(), z.unknown());
const timestampMsSchema = z.number().int().nonnegative();
const protocolInstantSchema = z.union([timestampMsSchema, nonEmptyString, z.date()]);

// Tool result display 不受模型文本 budget 约束；Node REPL 图片必须在 Agent/App 协议边界
// 做严格限长，避免截图把 continuous 或 replayable 消息扩成无界载荷。
export const quinNodeReplImageToolResultDisplaySchema = z
  .object({
    kind: z.literal("node_repl_images"),
    images: z
      .array(
        z
          .object({
            base64: z
              .string()
              .min(1)
              .max(200 * 1024),
            mimeType: z.string().regex(/^image\/[a-z0-9.+-]+$/iu),
          })
          .strict(),
      )
      .min(1)
      .max(2),
    truncated: z.boolean().optional(),
    source: z.literal("browser_turn_end").optional(),
  })
  .strict();

// 同理：CreateWorkflow 的类型检查诊断也是 display 通道，必须在协议边界限长，
// 避免大量诊断把 continuous/replayable 消息扩成无界载荷。
// causalityGraph 在工具输出边界已限长，这里镜像同一组上界（与 v4 rows 保持一致）。
// 图的词汇表刻意很小：step 卡片 + actor 车道 + 一种箭头（runs after，`back` 只标回边）+
// 返回物标记。分析器的 kind / certainty / exact / region 不进载荷。
// 名字只在运行时成形（`` agent(`研究员${i + 1}`) ``）时静态能拿到的形状：第一个洞之前的
// 字面量（head）与最后一个洞之后的字面量（tail）。至少一个在场，两者都已 trim 且含实义字符。
// Bug 修复：这两个字段随 0a8b059f40 落进 contracts 与 v4 镜像，v3 这份漏改——.strict()
// 之下带插值名的工作流会让整个 display 验证失败、图整块消失，所以这里必须与 v4 逐字段对齐。
const quinWorkflowNamePatternSchema = z
  .object({
    head: z.string().min(1).max(128).optional(),
    tail: z.string().min(1).max(128).optional(),
  })
  .strict();

// 一条边 = runs after；step 边与阶段边同形，`back` 只标循环回边。
const quinWorkflowEdgeSchema = z
  .object({
    from: z.string().min(1).max(64),
    to: z.string().min(1).max(64),
    back: z.literal(true).optional(),
  })
  .strict();

const quinCreateWorkflowCausalityGraphDisplaySchema = z
  .object({
    steps: z
      .array(
        z
          .object({
            id: z.string().min(1).max(64),
            // `hole`：开着的留白自己的站点（docs/dynamic-workflow/presentation.md「Holes on the timeline」）；镜像 v4。
            kind: z.enum(["ask", "world-read", "hole"]),
            label: z.string().min(1).max(128),
            // 内联 `agent()` receiver 让 label 落到兜底串时，那个名字的静态形状。
            labelPattern: quinWorkflowNamePatternSchema.optional(),
            line: z.number().int().positive().optional(),
            column: z.number().int().positive().optional(),
            lane: z.string().min(1).max(64),
            lanes: z.array(z.string().min(1).max(64)).max(32).optional(),
            // 展开自的站点 id，只出现在 may-set 车道展开的拷贝上（实时叠加的关联键）；
            // 加字段是 additive 的，不带它的旧载荷照常通过 .strict()。
            source: z.string().min(1).max(64).optional(),
            // 作者用 `phase("…")` 标记划入的阶段。
            // 与图的 phases / phaseEdges / exits 同进同退：全在场或全缺席。
            phase: z.string().min(1).max(64).optional(),
            repeat: z.enum(["stack", "serial"]).optional(),
            // 这个站点是某次补全写进来的：值是那个留白的站点 id；镜像 v4。
            fill: z.string().min(1).max(64).optional(),
          })
          .strict(),
      )
      .max(64),
    lanes: z
      .array(
        z
          .object({
            id: z.string().min(1).max(64),
            name: z.string().min(1).max(128).optional(),
            // `name` 缺席而 agent() 首参是带洞的模板串时的静态形状；与 name 互斥。
            namePattern: quinWorkflowNamePatternSchema.optional(),
            line: z.number().int().positive().optional(),
            column: z.number().int().positive().optional(),
          })
          .strict(),
      )
      .max(32),
    // 参与者与交接；镜像 v4。
    participants: z
      .array(
        z
          .object({
            id: z.string().min(1).max(64),
            phase: z.string().min(1).max(64),
            lane: z.string().min(1).max(64),
            steps: z.array(z.string().min(1).max(64)).min(1).max(64),
            member: z
              .object({
                index: z.number().int().nonnegative(),
                of: z.number().int().positive(),
              })
              .strict()
              .optional(),
            many: z.literal(true).optional(),
          })
          .strict(),
      )
      .max(64),
    handoffs: z
      .array(
        quinWorkflowEdgeSchema
          .extend({
            types: z.array(z.string().min(1).max(128)).min(1).max(8).optional(),
          })
          .strict(),
      )
      .max(256),
    // 阶段词汇表：作者施加的分组结构，主画面以它为节点。与 phaseEdges / exits / Step.phase
    // 全有或全无——零标记脚本全缺席，UI 据此退回 step/车道视图。零成员阶段也在表里。
    // `unphased` 无 name，显示名由 UI 本地化。
    phases: z
      .array(
        z
          .object({
            id: z.string().min(1).max(64),
            name: z.string().min(1).max(128).optional(),
            line: z.number().int().positive().optional(),
            column: z.number().int().positive().optional(),
            // 进入本阶段时还在跑的其他阶段（它们的 strand 尚未 join），阶段表序，不含自己，
            // 为空时缺席。是节点事实而不是边——控制没有从那里转移过来，所以不进 phaseEdges。
            // 时间轴据此把相邻阶段折成一条分叉的「带」，侧栏迷你轨道画成双线段。
            alongside: z.array(z.string().min(1).max(64)).min(1).max(32).optional(),
            // 这个阶段是某次补全写进来的：值是那个留白的站点 id；镜像 v4。
            fill: z.string().min(1).max(64).optional(),
          })
          .strict(),
      )
      .max(32)
      .optional(),
    phaseEdges: z.array(quinWorkflowEdgeSchema).max(128).optional(),
    // 阶段流（docs/dynamic-workflow/presentation.md「Streams」）：两端互为 alongside 的 data 边，
    // 只有 {from, to}——不是 runs after，不进 phaseEdges、不带 back。与词汇表同进同退。
    phaseStreams: z
      .array(
        z
          .object({
            from: z.string().min(1).max(64),
            to: z.string().min(1).max(64),
          })
          .strict(),
      )
      .max(128)
      .optional(),
    // 还开着的留白，源码序（docs/dynamic-workflow/authoring.md「Holes」）；镜像 v4。
    holes: z
      .array(
        z
          .object({
            siteId: z.string().min(1).max(64),
            name: z.string().min(1).max(128),
            type: z.string().min(1).max(128),
            phase: z.string().min(1).max(64).optional(),
            tail: z.boolean().optional(),
          })
          .strict(),
      )
      .max(32)
      .optional(),
    // 控制流可在其后正常完成的阶段（阶段视图的「阶段 → 返回物」箭头）；组内可为空数组。
    exits: z.array(z.string().min(1).max(64)).max(32).optional(),
    sink: z.array(z.string().min(1).max(64)).max(64).optional(),
    truncated: z.boolean().optional(),
  })
  .strict();

export const quinCreateWorkflowToolResultDisplaySchema = z
  .object({
    kind: z.literal("create_workflow"),
    ok: z.boolean(),
    errorCount: z.number().int().nonnegative(),
    diagnostics: z
      .array(
        z
          .object({
            line: z.number().int().nonnegative(),
            column: z.number().int().nonnegative(),
            code: z.number().int().nonnegative(),
            message: z.string().min(1).max(2_048),
          })
          .strict(),
      )
      .max(100),
    causalityGraph: quinCreateWorkflowCausalityGraphDisplaySchema.optional(),
    truncated: z.boolean().optional(),
    // FillWorkflowHole 行补的是哪处留白（docs/dynamic-workflow/presentation.md「The fill row」）；镜像 v4。
    // 修复原因：dwf-recursive 只给 contracts 与 v4 加了留白字段，v3 的 .strict() 拒掉整条 tool.updated，
    // 桌面端 v3 订阅于是把含留白的 CreateWorkflow / FillWorkflowHole 结果当无效事件丢掉。
    fill: z
      .object({
        siteId: z.string().min(1).max(64),
        name: z.string().min(1).max(128),
        draftPath: z.string().min(1).max(1_024).optional(),
        line: z.number().int().positive().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const quinToolResultObjectSchema = jsonObjectSchema.superRefine((result, context) => {
  const display = result.display;
  if (typeof display !== "object" || display === null || Array.isArray(display)) {
    return;
  }
  const kind = (display as Record<string, unknown>).kind;
  const schemaByKind: Record<string, z.ZodTypeAny> = {
    node_repl_images: quinNodeReplImageToolResultDisplaySchema,
    create_workflow: quinCreateWorkflowToolResultDisplaySchema,
    bash_output: bashOutputDisplaySchema,
  };
  const schema = typeof kind === "string" ? schemaByKind[kind] : undefined;
  if (!schema) return;
  const parsed = schema.safeParse(display);
  if (parsed.success) return;
  for (const issue of parsed.error.issues) {
    context.addIssue({ ...issue, path: ["display", ...issue.path] });
  }
});

export const quinProtocolRequestIdSchema = z.union([z.string(), z.number().int()]);
export type QuinProtocolRequestId = z.infer<typeof quinProtocolRequestIdSchema>;

// 远程历史附件仅通过现有连接的私有反向频道传输，单块保持在 RPC 帧预算内。
export const TOPIC_RESOURCE_RELAY_CHUNK_BYTES = 384 * 1024;
export const TOPIC_RESOURCE_RELAY_CHANNEL = "host-topic-resource";
export const quinTopicResourceRelayRequestSchema = quinTopicResourceReadParamsSchema
  .extend({
    workspacePath: z.string().min(1).max(4096),
    workspaceIdentity: z.string().min(1).max(4096),
    remoteSessionId: z.string().min(1).max(256),
    trace: quinProtocolTraceSchema.optional(),
  })
  .strict();
export type QuinTopicResourceRelayRequest = z.infer<typeof quinTopicResourceRelayRequestSchema>;
export const quinTopicResourceRelayKeySchema = quinTopicResourceCancelParamsSchema;
export const quinTopicResourceRelayChunkRequestSchema = quinTopicResourceRelayKeySchema
  .extend({
    index: z.number().int().nonnegative(),
  })
  .strict();
export const quinTopicResourceRelayMetadataSchema = z
  .object({
    fileName: z.string().min(1).max(1024),
    mime: z.string().min(1).max(256),
    bytes: z.number().int().min(0).max(PROTOCOL_V4_LIMITS.attachmentMaxBytes),
    totalChunks: z
      .number()
      .int()
      .min(0)
      .max(Math.ceil(PROTOCOL_V4_LIMITS.attachmentMaxBytes / TOPIC_RESOURCE_RELAY_CHUNK_BYTES)),
    checksum: z.string().regex(/^sha256:[a-f0-9]{64}$/),
  })
  .strict();
export const quinTopicResourceRelayChunkSchema = z
  .object({
    dataBase64: z.string().max((TOPIC_RESOURCE_RELAY_CHUNK_BYTES / 3) * 4),
  })
  .strict();

export const quinProtocolRequestSchema = z
  .object({
    id: quinProtocolRequestIdSchema,
    method: nonEmptyString,
    params: z.unknown().optional(),
    trace: quinProtocolTraceSchema.optional(),
  })
  .strict();
export type QuinProtocolRequest = z.infer<typeof quinProtocolRequestSchema>;

export const quinProtocolNotificationSchema = z
  .object({
    method: nonEmptyString,
    params: z.unknown().optional(),
    trace: quinProtocolTraceSchema.optional(),
  })
  .strict();
export type QuinProtocolNotification = z.infer<typeof quinProtocolNotificationSchema>;

export const quinProtocolResponseSchema = z
  .object({
    id: quinProtocolRequestIdSchema,
    result: z.unknown(),
  })
  .strict();
export type QuinProtocolResponse = z.infer<typeof quinProtocolResponseSchema>;

export const quinProtocolErrorSchema = z
  .object({
    id: quinProtocolRequestIdSchema,
    error: z
      .object({
        code: z.number().int(),
        message: nonEmptyString,
        data: z.unknown().optional(),
      })
      .strict(),
  })
  .strict();
export type QuinProtocolError = z.infer<typeof quinProtocolErrorSchema>;

export const quinProtocolMessageSchema = z.union([
  quinProtocolRequestSchema,
  quinProtocolNotificationSchema,
  quinProtocolResponseSchema,
  quinProtocolErrorSchema,
]);
export type QuinProtocolMessage = z.infer<typeof quinProtocolMessageSchema>;

export const quinProtocolNotifications = {
  storageStartup: "startup/storageState",
  providerRuntimeHeadersCancelled: "interaction/providerRuntimeHeadersCancelled",
  pluginOperationProgress: "plugins/operationProgress",
  processNetworkRequests: "process/networkRequests",
} as const;

/** 启动控制面独立于 task stream；数据库身份不可携带路径/凭据。 */
export const quinStorageStartupStateSchema = z
  .object({
    schemaVersion: z.literal(1),
    attemptId: z.string().min(1).max(128),
    sequence: z.number().int().positive(),
    databaseId: z.string().min(1).max(128),
    databaseKind: z.enum(["session", "tasks-index"]),
    phase: z.enum(["checking", "waiting_for_lock", "migrating", "committing", "ready", "failed"]),
    // 包含锁内、版本 SQL 之前的可选 lastAppliedMigrationId；旧通知仍可解析。
    migration: databaseMigrationFactsSchema.optional(),
    elapsedMs: z.number().nonnegative().finite(),
    completed: z.number().int().nonnegative().optional(),
    total: z.number().int().nonnegative().optional(),
    errorCode: databaseStartupErrorCodeSchema.optional(),
    ...databaseStartupErrorDetailsSchema.shape,
  })
  .strict()
  .superRefine((state, context) => {
    if (state.phase === "failed" && !state.errorCode)
      context.addIssue({
        code: "custom",
        message: "failed requires errorCode",
      });
  });
export type QuinStorageStartupState = z.infer<typeof quinStorageStartupStateSchema>;

export const quinProcessChildProcessesParamsSchema = z.object({}).strict();
export const quinProcessChildProcessSchema = z
  .object({
    pid: z.number().int().positive(),
    serverName: nonEmptyString,
    mcpSource: z.enum(["builtin", "plugin", "custom"]),
    /** 官方/第三方插件的插件名（`plugin:<name>:<key>` 的 name，或官方 host MCP 对应插件）；custom 无 */
    pluginName: nonEmptyString.optional(),
  })
  .strict();
export const quinProcessChildProcessesResultSchema = z
  .object({
    processes: z.array(quinProcessChildProcessSchema).max(10_000),
  })
  .strict();
export type QuinProcessChildProcess = z.infer<typeof quinProcessChildProcessSchema>;
export type QuinProcessChildProcessesResult = z.infer<typeof quinProcessChildProcessesResultSchema>;

export type QuinDeliveryKind = z.infer<typeof quinDeliveryKindSchema>;
// TurnStarted 与持久 message 必须共用同一来源词表；否则 live event 能通过而 cold
// message 在 app/agent 边界被拒绝，造成 continuous/replayable 语义分叉。
// 持久消息与输入沿用同一 source schema；agent_listing_delta 只作 provider context，不触发新 turn。
const quinTurnInputSourceSchema = legacyQuinSyntheticUserMessageSourceSchema;
export const quinSessionPersistenceSchema = z.enum(["immediate", "deferred"]);
export type QuinSessionPersistence = z.infer<typeof quinSessionPersistenceSchema>;
export type QuinWorkspaceRef = z.infer<typeof quinWorkspaceRefSchema>;
export const quinPermissionOptionSchema = z
  .object({
    optionId: nonEmptyString,
    kind: nonEmptyString,
    name: nonEmptyString,
    description: z.string().optional(),
    response: quinPermissionResponseSchema,
  })
  .strict();

const quinProtocolMcpEntrySchema = z
  .object({
    name: nonEmptyString,
    value: z.string(),
  })
  .strict();

const quinProtocolMcpOAuthSchema = z.union([
  z
    .object({
      type: z.literal("client_credentials"),
      clientId: nonEmptyString,
      clientSecret: nonEmptyString,
      clientName: nonEmptyString.optional(),
      scope: z.string().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("authorization_code"),
      clientId: nonEmptyString.optional(),
      clientSecret: nonEmptyString.optional(),
      clientName: nonEmptyString.optional(),
      redirectPath: nonEmptyString.optional(),
      scope: z.string().optional(),
    })
    .strict(),
]);

export const quinProtocolMcpServerSchema = z.union([
  z
    .object({
      name: nonEmptyString,
      command: nonEmptyString,
      args: z.array(z.string()),
      env: z.array(quinProtocolMcpEntrySchema),
      isolation: z.enum(["session", "workspace"]).optional(),
      protocolVersion: z.enum(["legacy", "auto", "2026-07-28"]).optional(),
      timeoutMs: z.number().int().positive().optional(),
    })
    .strict(),
  z
    .object({
      name: nonEmptyString,
      type: z.enum(["http", "sse"]),
      url: nonEmptyString,
      headers: z.array(quinProtocolMcpEntrySchema),
      oauth: quinProtocolMcpOAuthSchema.optional(),
      isolation: z.enum(["session", "workspace"]).optional(),
      protocolVersion: z.enum(["legacy", "auto", "2026-07-28"]).optional(),
      timeoutMs: z.number().int().positive().optional(),
    })
    .strict(),
]);
export type QuinProtocolMcpServer = z.infer<typeof quinProtocolMcpServerSchema>;

export const quinMcpServerStatusKindSchema = z.enum([
  "connecting",
  "connected",
  "disabled",
  "disconnected",
  "failed",
  "untrusted",
]);
export const MCP_SERVER_FAILURE_KINDS = [
  "config_invalid",
  "runtime_unavailable",
  "process_start_failed",
  "network_unreachable",
  "connection_timeout",
  "protocol_negotiation_failed",
  "tool_list_failed",
  "unexpected_disconnect",
  "oauth_authorization_failed",
  "official_origin_untrusted",
  "not_authenticated",
  "coding_plan_required",
  "server_not_found",
  "server_unavailable",
  "rate_limited",
  "server_internal_error",
  "protocol_error",
  "status_unavailable",
  "connection_failed",
] as const;
export const mcpServerFailureKindSchema = z.enum(MCP_SERVER_FAILURE_KINDS);
export type McpServerFailureKind = z.infer<typeof mcpServerFailureKindSchema>;
export const quinMcpServerStatusSnapshotSchema = z
  .object({
    status: quinMcpServerStatusKindSchema,
    transport: z.enum(["stdio", "http", "sse"]),
    toolCount: z.number().int().nonnegative(),
    updatedAt: nonEmptyString,
    error: z.string().optional(),
    failureKind: mcpServerFailureKindSchema.optional(),
    serverRequestId: nonEmptyString.optional(),
    protocolEra: z.enum(["legacy", "modern"]).optional(),
    authorization: z
      .object({
        type: z.literal("oauth_authorization_code"),
        authorizationUrl: nonEmptyString,
        startedAt: nonEmptyString,
      })
      .strict()
      .optional(),
    /**
     * 工作区声明审核视图（仅工作区来源的行有值）。
     *
     * 状态为 `untrusted` 时它就是「信任 / 拒绝」按钮的数据来源：摘要原样回传，
     * 声明内容只来自这里已脱敏的 `display`，前端不重读原始配置。
     */
    workspaceTrust: workspaceMcpTrustReviewSchema.optional(),
  })
  .strict();
export type QuinMcpServerStatusSnapshot = z.infer<typeof quinMcpServerStatusSnapshotSchema>;

export const quinMcpListModeSchema = z.enum(["connect", "status"]);
export type QuinMcpListMode = z.infer<typeof quinMcpListModeSchema>;

export const quinMcpListParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    mcpServers: z.array(quinProtocolMcpServerSchema).optional(),
    mode: quinMcpListModeSchema.default("connect"),
  })
  .strict();
export const quinMcpListResultSchema = z
  .object({
    statuses: z.record(z.string(), quinMcpServerStatusSnapshotSchema),
  })
  .strict();
export type QuinMcpListResult = z.infer<typeof quinMcpListResultSchema>;

// 插件 UI：UI 发起的 MCP 资源读取与工具调用，
// 按 pluginId 限定 server 归属，agent 侧 fail closed。
export const quinMcpUiOpenInstanceParamsSchema = z
  .object({
    accountContext: z.string().max(256).optional(),
    workspace: quinWorkspaceRefSchema,
    sessionId: nonEmptyString,
    pluginId: nonEmptyString,
    serverName: nonEmptyString,
    scopeId: nonEmptyString.max(4096),
    resourceUri: nonEmptyString.max(2048),
    ownerWebContentsId: z.number().int().positive(),
  })
  .strict();
export const quinMcpUiOpenInstanceResultSchema = mcpAppInstanceSchema;
export type QuinMcpUiOpenInstanceParams = z.infer<typeof quinMcpUiOpenInstanceParamsSchema>;
const quinMcpUiPluginScopeShape = {
  instance: mcpAppInstanceSchema,

  workspace: quinWorkspaceRefSchema,
  sessionId: nonEmptyString,
  pluginId: nonEmptyString,
  serverName: nonEmptyString,
};
export const quinMcpUiCloseInstanceParamsSchema = z
  .object({ ...quinMcpUiPluginScopeShape, onlyIfIdle: z.boolean().optional() })
  .strict();
export const quinMcpUiCloseInstanceResultSchema = z.object({ closed: z.boolean() }).strict();
export const quinMcpReadResourceParamsSchema = z
  .object({ ...quinMcpUiPluginScopeShape, uri: nonEmptyString.max(2048) })
  .strict();
export type QuinMcpReadResourceParams = z.infer<typeof quinMcpReadResourceParamsSchema>;
export const quinMcpResourceContentSchema = z
  .object({
    uri: z.string(),
    mimeType: z.string().optional(),
    text: z.string().optional(),
    blob: z.string().optional(),
    _meta: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
export const quinMcpReadResourceResultSchema = z
  .object({ contents: z.array(quinMcpResourceContentSchema) })
  .strict();
export type QuinMcpReadResourceResult = z.infer<typeof quinMcpReadResourceResultSchema>;

/**
 * 插件页面发起的 `resources/read` 代理。
 * 与 `mcp/readResource`（宿主取 ui:// HTML）参数同形，但结果去掉 `_meta`、受 8 MiB 与 mimeType 白名单约束。
 */
export const quinMcpUiReadResourceParamsSchema = quinMcpReadResourceParamsSchema;
export type QuinMcpUiReadResourceParams = z.infer<typeof quinMcpUiReadResourceParamsSchema>;
export const quinMcpUiResourceContentSchema = z
  .object({
    uri: z.string(),
    mimeType: z.string().optional(),
    text: z.string().optional(),
    blob: z.string().optional(),
  })
  .strict();
export const quinMcpUiReadResourceResultSchema = z
  .object({ contents: z.array(quinMcpUiResourceContentSchema) })
  .strict();
export type QuinMcpUiReadResourceResult = z.infer<typeof quinMcpUiReadResourceResultSchema>;

export const quinMcpUiSamplingParamsSchema = z
  .object({
    ...quinMcpUiPluginScopeShape,
    operationId: nonEmptyString.max(128),
    request: mcpAppsSamplingParamsSchema,
  })
  .strict();
export const quinMcpUiCancelSamplingParamsSchema = z
  .object({
    ...quinMcpUiPluginScopeShape,
    operationId: nonEmptyString.max(128),
  })
  .strict();
export const quinMcpUiSamplingResultSchema = mcpAppsSamplingResultSchema;
export type QuinMcpUiSamplingParams = z.infer<typeof quinMcpUiSamplingParamsSchema>;
export type QuinMcpUiCancelSamplingParams = z.infer<typeof quinMcpUiCancelSamplingParamsSchema>;

export const quinMcpUiCallToolParamsSchema = z
  .object({
    ...quinMcpUiPluginScopeShape,
    toolName: nonEmptyString,
    arguments: z.record(z.string(), z.unknown()).optional(),
    /** 宿主生成的调用 id，配合 `mcp/uiCancelCall` 取消进行中的调用。 */
    callId: nonEmptyString.max(128),
  })
  .strict();
export type QuinMcpUiCallToolParams = z.infer<typeof quinMcpUiCallToolParamsSchema>;
/** 取消页面发起的工具调用（卡片卸载、会话切换）；agent 侧 abort 到 MCP client。 */
export const quinMcpUiCancelCallParamsSchema = z
  .object({ ...quinMcpUiPluginScopeShape, callId: nonEmptyString.max(128) })
  .strict();
export type QuinMcpUiCancelCallParams = z.infer<typeof quinMcpUiCancelCallParamsSchema>;
export const quinMcpUiCancelCallResultSchema = z.object({ cancelled: z.boolean() }).strict();
export type QuinMcpUiCancelCallResult = z.infer<typeof quinMcpUiCancelCallResultSchema>;
/** 页面发起的 resources/list、resources/templates/list、subscribe、unsubscribe 代理。 */
export const quinMcpUiListResourcesParamsSchema = z
  .object({
    ...quinMcpUiPluginScopeShape,
    cursor: nonEmptyString.max(2048).optional(),
  })
  .strict();
export type QuinMcpUiListResourcesParams = z.infer<typeof quinMcpUiListResourcesParamsSchema>;
const quinMcpUiResourceDescriptorSchema = z
  .object({
    uri: z.string(),
    name: z.string().optional(),
    title: z.string().optional(),
    description: z.string().optional(),
    mimeType: z.string().optional(),
    // MCP Resource 的标准字段；规范把资源级 csp / prefersBorder 放在这里，宿主读 HTML 项缺 _meta 时回退用。
    _meta: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
export const quinMcpUiListResourcesResultSchema = z
  .object({
    resources: z.array(quinMcpUiResourceDescriptorSchema),
    nextCursor: z.string().optional(),
  })
  .strict();
export type QuinMcpUiListResourcesResult = z.infer<typeof quinMcpUiListResourcesResultSchema>;
export const quinMcpUiListResourceTemplatesResultSchema = z
  .object({
    resourceTemplates: z.array(
      z
        .object({
          uriTemplate: z.string(),
          name: z.string().optional(),
          title: z.string().optional(),
          description: z.string().optional(),
          mimeType: z.string().optional(),
        })
        .strict(),
    ),
    nextCursor: z.string().optional(),
  })
  .strict();
export type QuinMcpUiListResourceTemplatesResult = z.infer<
  typeof quinMcpUiListResourceTemplatesResultSchema
>;
/** 订阅者身份 = 会话 + 沙箱作用域 + 实例代际（initId）；dispose 只退订本代际，新实例不受影响。 */
export const quinMcpUiResourceSubscriptionParamsSchema = z
  .object({
    ...quinMcpUiPluginScopeShape,
    scopeId: nonEmptyString.max(256),
    generation: z.number().int().nonnegative(),
    uri: nonEmptyString.max(2048),
  })
  .strict();
export type QuinMcpUiResourceSubscriptionParams = z.infer<
  typeof quinMcpUiResourceSubscriptionParamsSchema
>;
export const quinMcpUiResourceSubscriptionResultSchema = z.object({}).strict();
/**
 * App-Provided Tools：实例身份 = 会话 + 沙箱作用域 + 代际（与资源订阅同一三元组）。
 * 登记按实例整体替换；调用认领 / 回传按 callId 幂等。
 */
const quinMcpUiAppToolInstanceShape = {
  ...quinMcpUiPluginScopeShape,
  scopeId: nonEmptyString.max(256),
  generation: z.number().int().nonnegative(),
};
export const quinMcpUiRegisterAppToolsParamsSchema = z
  .object({
    ...quinMcpUiAppToolInstanceShape,
    tools: z.array(mcpAppsAppToolDescriptorSchema).max(MCP_APPS_APP_TOOLS_MAX_PER_INSTANCE),
  })
  .strict();
export type QuinMcpUiRegisterAppToolsParams = z.infer<typeof quinMcpUiRegisterAppToolsParamsSchema>;
export const quinMcpUiRegisterAppToolsResultSchema = z
  .object({
    tools: z.array(z.object({ name: z.string(), modelName: z.string() }).strict()),
  })
  .strict();
export type QuinMcpUiRegisterAppToolsResult = z.infer<typeof quinMcpUiRegisterAppToolsResultSchema>;
export const quinMcpUiUnregisterAppToolsParamsSchema = z
  .object(quinMcpUiAppToolInstanceShape)
  .strict();
export type QuinMcpUiUnregisterAppToolsParams = z.infer<
  typeof quinMcpUiUnregisterAppToolsParamsSchema
>;
export const quinMcpUiUnregisterAppToolsResultSchema = z
  .object({ removed: z.number().int().nonnegative() })
  .strict();
export type QuinMcpUiUnregisterAppToolsResult = z.infer<
  typeof quinMcpUiUnregisterAppToolsResultSchema
>;
export const quinMcpUiClaimAppToolCallParamsSchema = z
  .object({
    ...quinMcpUiAppToolInstanceShape,
    callId: nonEmptyString.max(MCP_APPS_APP_TOOL_CALL_ID_MAX_CHARS),
  })
  .strict();
export type QuinMcpUiClaimAppToolCallParams = z.infer<typeof quinMcpUiClaimAppToolCallParamsSchema>;
export const quinMcpUiAppToolAcceptedResultSchema = z.object({ accepted: z.boolean() }).strict();
export type QuinMcpUiAppToolAcceptedResult = z.infer<typeof quinMcpUiAppToolAcceptedResultSchema>;
export const quinMcpUiResolveAppToolCallParamsSchema = z
  .object({
    ...quinMcpUiAppToolInstanceShape,
    callId: nonEmptyString.max(MCP_APPS_APP_TOOL_CALL_ID_MAX_CHARS),
    result: mcpAppsAppToolCallResultSchema.optional(),
    error: z
      .object({
        message: z.string().max(MCP_APPS_APP_TOOL_ERROR_MESSAGE_MAX_CHARS),
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine((value) => (value.result === undefined) !== (value.error === undefined), {
    message: "exactly one of result or error is required",
  });
export type QuinMcpUiResolveAppToolCallParams = z.infer<
  typeof quinMcpUiResolveAppToolCallParamsSchema
>;
export const quinMcpUiCallToolResultSchema = z
  .object({
    content: z.array(z.record(z.string(), z.unknown())),
    structuredContent: z.unknown().optional(),
    isError: z.boolean().optional(),
    _meta: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
export type QuinMcpUiCallToolResult = z.infer<typeof quinMcpUiCallToolResultSchema>;

export const quinSessionImportMessageSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z.string(),
    timestamp: timestampMsSchema.optional(),
  })
  .strict();
export type QuinSessionImportMessage = z.infer<typeof quinSessionImportMessageSchema>;

export const quinSessionImportHistorySchema = z.discriminatedUnion("source", [
  z
    .object({
      // 所有外部编码工具（Claude Code / Codex / Kimi Code / …）共用这一份形状：
      // CLI 侧除 `sharedContext` 外都走同一条通用历史导入路径，只是来源标签不同。
      source: externalSessionImportSourceSchema,
      title: z.string().optional(),
      createdAt: timestampMsSchema.optional(),
      updatedAt: timestampMsSchema.optional(),
      messages: z.array(quinSessionImportMessageSchema).min(1),
    })
    .strict(),
  z
    .object({
      source: z.literal("sharedContext"),
      title: z.string().trim().min(1),
      createdAt: timestampMsSchema.optional(),
      markdown: z.string().min(1),
      provenance: z
        .object({
          shareId: z.string().trim().min(1),
          contextId: z.string().trim().min(1).optional(),
          shareUrl: z.string().url().optional(),
          status: z.enum(["pending", "reserved", "attached", "discarded"]).optional(),
          projectionSha256: z.string().regex(/^[0-9a-f]{64}$/u),
          artifactSetSha256: z.string().regex(/^[0-9a-f]{64}$/u),
          formatterVersion: z.literal(1),
          markdownSha256: z.string().regex(/^[0-9a-f]{64}$/u),
          installedArtifacts: z.array(
            z
              .object({
                artifactId: z.string().trim().min(1),
                workspaceRelativePath: z.string().trim().min(1),
              })
              .strict(),
          ),
        })
        .strict(),
    })
    .strict(),
]);
export type QuinSessionImportHistory = z.infer<typeof quinSessionImportHistorySchema>;

export const quinThoughtLevelOptionSchema = z
  .object({
    value: nonEmptyString,
    label: nonEmptyString,
    description: z.string().optional(),
  })
  .strict();
export const quinModelReasoningOptionsSchema = z
  .object({
    levels: z.array(quinThoughtLevelOptionSchema),
    defaultLevel: nonEmptyString.optional(),
  })
  .strict();
export type QuinModelReasoningOptions = z.infer<typeof quinModelReasoningOptionsSchema>;

export const quinModelFormatPropertiesSchema = completeModelPropertiesDataSchema.pick({
  inputFormat: true,
  outputFormat: true,
});
export type QuinModelFormatProperties = z.infer<typeof quinModelFormatPropertiesSchema>;

export const quinModelOptionSchema = z
  .object({
    ref: modelSelectionSchema,
    label: nonEmptyString,
    providerLabel: nonEmptyString.optional(),
    description: z.string().optional(),
    contextWindow: z.number().int().positive().optional(),
    maxOutputTokens: z.number().int().positive().optional(),
    reasoning: quinModelReasoningOptionsSchema.optional(),
    properties: quinModelFormatPropertiesSchema,
    disabledReason: z.string().optional(),
  })
  .strict();
export type QuinModelOption = z.infer<typeof quinModelOptionSchema>;

export const quinAccountAccessSchema = z.discriminatedUnion("planKind", [
  z
    .object({
      type: z.literal("zhipu-account"),
      family: z.enum(["zai", "bigmodel"]),
      planKind: z.literal("start-plan"),
    })
    .strict(),
  z
    .object({
      type: z.literal("zhipu-account"),
      family: z.enum(["zai", "bigmodel"]),
      planKind: z.literal("individual-coding-plan"),
    })
    .strict(),
  z
    .object({
      type: z.literal("zhipu-account"),
      family: z.enum(["zai", "bigmodel"]),
      planKind: z.literal("team-coding-plan"),
      productId: nonEmptyString,
      organizationId: nonEmptyString,
      projectId: nonEmptyString,
    })
    .strict(),
]);
export type QuinAccountAccess = z.infer<typeof quinAccountAccessSchema>;

/** Active Model 固定的账号访问类别；当前商品和 Team scope 由账号服务在请求期解析。 */
export const quinProviderAccountAccessSchema = z
  .object({
    type: z.literal("zhipu-account"),
    accountType: z.enum(["zai", "bigmodel"]),
    // `highspeed` 指加速卡这一账号访问类别（隐藏 Provider + 免签网关），与模型名
    // GLM-5.1-Highspeed 无关，仅字面重合。见 docs/highspeed/highspeed-access-mode-migration.md。
    mode: z.enum([
      "start-plan",
      "individual-coding-plan",
      "team-coding-plan",
      "off-peak",
      "highspeed",
    ]),
    entitled: z.boolean(),
  })
  .strict();
export type QuinProviderAccountAccess = z.infer<typeof quinProviderAccountAccessSchema>;

export type QuinSessionMode = z.infer<typeof quinSessionModeSchema>;
export type QuinSessionKind = z.infer<typeof quinSessionKindSchema>;
export type QuinSessionGoal = z.infer<typeof quinSessionGoalSchema>;

export const quinSessionTodoItemSchema = z
  .object({
    content: nonEmptyString,
    status: z.enum(["pending", "in_progress", "completed"]),
    priority: z.enum(["high", "medium", "low"]),
  })
  .strict();
export const quinSessionGoalStatsSchema = z
  .object({
    timeUsedSeconds: z.number().int().nonnegative(),
    tokensUsed: z.number().int().nonnegative(),
    tokenBudget: z.number().int().positive().nullable(),
    contextUsed: z.number().int().nonnegative(),
    contextWindow: z.number().int().nonnegative(),
    toolCallCount: z.number().int().nonnegative(),
    iterationCount: z.number().int().nonnegative(),
  })
  .strict();
export type QuinSessionGoalStats = z.infer<typeof quinSessionGoalStatsSchema>;
export type QuinSessionGoalVerification = z.infer<typeof quinSessionGoalVerificationSchema>;
export type QuinSessionGoalVerificationTimeline = z.infer<
  typeof quinSessionGoalVerificationTimelineSchema
>;

export const quinSessionTodoGroupSchema = z
  .object({
    id: nonEmptyString,
    source: z.enum(["goal_iteration", "session"]),
    goalIteration: z.number().int().positive().optional(),
    targetId: nonEmptyString.optional(),
    startedAt: timestampMsSchema.optional(),
    updatedAt: timestampMsSchema.optional(),
    todos: z.array(quinSessionTodoItemSchema),
  })
  .strict();
export type QuinSessionTodoGroup = z.infer<typeof quinSessionTodoGroupSchema>;

export const quinSessionSettingsStateSchema = z
  .object({
    model: z
      .object({
        // 未绑定是合法恢复状态；不能为满足协议而伪造模型或阻断历史读取。
        current: modelSelectionSchema.optional(),
        available: z.array(quinModelOptionSchema),
        lastUsed: modelSelectionSchema.optional(),
      })
      .strict(),
    thoughtLevel: z
      .object({
        enabled: z.boolean(),
        current: nonEmptyString.optional(),
        defaultLevel: nonEmptyString.optional(),
        available: z.array(quinThoughtLevelOptionSchema),
      })
      .strict(),
    mode: z
      .object({
        current: quinSessionModeSchema,
      })
      .strict(),
    permission: z
      .object({
        mode: quinSessionModeSchema.optional(),
        rulesRevision: z.number().int().nonnegative().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type QuinSessionSettingsState = z.infer<typeof quinSessionSettingsStateSchema>;
export const quinPendingPermissionSchema = z
  .object({
    requestId: nonEmptyString,
    toolCallId: nonEmptyString,
    toolName: nonEmptyString,
    reason: z.string(),
    riskLevel: z.enum(["low", "medium", "high", "critical"]),
    input: z.unknown().optional(),
    origin: quinInteractionRequestOriginSchema.optional(),
    options: z.array(quinPermissionOptionSchema).min(1),
    requestedAt: timestampMsSchema,
  })
  .strict();
export type QuinPendingPermission = z.infer<typeof quinPendingPermissionSchema>;

export const quinActiveToolCallSchema = z
  .object({
    toolCallId: nonEmptyString,
    toolName: nonEmptyString,
    status: z.enum(["pending", "running", "completed", "failed", "denied"]),
    startedAt: timestampMsSchema.optional(),
  })
  .strict();
export type QuinActiveToolCall = z.infer<typeof quinActiveToolCallSchema>;

export const quinSessionProjectionSchema = z
  .object({
    sessionId: nonEmptyString,
    status: quinSessionStatusSchema,
    mode: quinSessionModeSchema,
    turnCount: z.number().int().nonnegative(),
    totalTokenCount: z.number().int().nonnegative(),
    contextUsed: z.number().int().nonnegative(),
    contextWindow: z.number().int().nonnegative(),
    currentTurnId: nonEmptyString.optional(),
    pendingPermissions: z.array(quinPendingPermissionSchema),
    activeToolCalls: z.array(quinActiveToolCallSchema),
    backgroundJobs: z.array(jsonObjectSchema),
    target: quinSessionGoalSchema.nullable().optional(),
    lastError: z
      .object({
        type: nonEmptyString,
        code: nonEmptyString.optional(),
        message: nonEmptyString,
        detail: z.string().optional(),
        attribution: errorAttributionSchema.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type QuinSessionProjection = z.infer<typeof quinSessionProjectionSchema>;
export type QuinToolState = z.infer<typeof quinToolStateSchema>;
export const quinSlashCommandSchema = z
  .object({
    name: nonEmptyString,
    description: z.string(),
    inputHint: z.string().optional(),
    source: z.enum(["builtin", "custom"]).optional(),
  })
  .strict();
export type QuinSessionApiRetryStatus = z.infer<typeof quinSessionApiRetryStatusSchema>;
export type QuinSessionContextUsage = z.infer<typeof quinSessionContextUsageSchema>;
export const quinModelStreamingKindSchema = z.enum([
  "start",
  "finish",
  "error",
  "text_start",
  "text_delta",
  "text_end",
  "reasoning_start",
  "reasoning_delta",
  "reasoning_end",
  "tool_input_start",
  "tool_input_delta",
  "tool_input_end",
  "tool_call",
]);
export const quinModelStreamingEventPayloadSchema = z
  .object({
    assistantMessageId: z.string().optional(),
    delta: z.string().optional(),
    done: z.boolean().optional(),
    input: z.unknown().optional(),
    kind: quinModelStreamingKindSchema,
    partId: z.string().optional(),
    providerExecuted: z.boolean().optional(),
    toolCallId: z.string().optional(),
    toolName: z.string().optional(),
  })
  .strict();
export const quinSessionStateSnapshotSchema = z
  .object({
    protocol: z
      .object({
        name: z.literal(QUIN_PROTOCOL_NAME),
        version: z.literal(QUIN_PROTOCOL_VERSION),
      })
      .strict(),
    session: quinSessionInfoSchema,
    settings: quinSessionSettingsStateSchema,
    projection: quinSessionProjectionSchema,
    runtime: quinSessionRuntimeStateSchema,
    messages: z.array(quinMessageWithPartsSchema),
    goalStats: quinSessionGoalStatsSchema.optional(),
    todos: z.array(quinSessionTodoItemSchema).optional(),
    todoGroups: z.array(quinSessionTodoGroupSchema).optional(),
    slashCommands: z.array(quinSlashCommandSchema).optional(),
  })
  .strict();
export type QuinSessionStateSnapshot = z.infer<typeof quinSessionStateSnapshotSchema>;

export const quinEventEnvelopeSchema = z
  .object({
    eventId: nonEmptyString,
    sessionId: nonEmptyString,
    turnId: nonEmptyString.optional(),
    seq: z.number().int().nonnegative(),
    traceId: nonEmptyString.optional(),
    timestamp: timestampMsSchema,
    deliveryKind: quinDeliveryKindSchema.optional(),
  })
  .strict();

const quinComputerUseOperationEventBaseSchema = z
  .object({
    eventId: nonEmptyString,
    sequenceNumber: z.number().int().nonnegative(),
    sessionId: nonEmptyString,
    timestamp: timestampMsSchema,
  })
  .strict();

const quinComputerUseTurnStartedEventSchema = quinComputerUseOperationEventBaseSchema.extend({
  kind: z.literal("turn-started"),
  turnId: nonEmptyString,
});
const quinComputerUseTurnCompletedEventSchema = quinComputerUseOperationEventBaseSchema.extend({
  kind: z.literal("turn-completed"),
  turnId: nonEmptyString,
});
const quinComputerUseTurnFailedEventSchema = quinComputerUseOperationEventBaseSchema.extend({
  kind: z.literal("turn-failed"),
  turnId: nonEmptyString,
});
const quinComputerUseToolScheduledEventSchema = quinComputerUseOperationEventBaseSchema.extend({
  kind: z.literal("tool-scheduled"),
  turnId: nonEmptyString,
  toolCallId: nonEmptyString,
  toolName: nonEmptyString,
  // 这个 cell 是否在用 Computer Use。只表达布尔事实，不再携带动作名——旧的
  // operationAction 靠从模型源码里抽取动作名得到，SDK 面一变就整体失配（见
  // bootstrap/src/quin-protocol/computer-use-operation-event.ts 的 usesComputerUse）。
  // 只挂在 scheduled 上：ToolCallStartedPayload 没有 input，start 时已拿不到模型源码。
  computerUse: z.literal(true).optional(),
});
const quinComputerUseToolStartedEventSchema = quinComputerUseOperationEventBaseSchema.extend({
  kind: z.literal("tool-started"),
  turnId: nonEmptyString.optional(),
  toolCallId: nonEmptyString,
  toolName: nonEmptyString.optional(),
});
const quinComputerUseSessionClosedEventSchema = quinComputerUseOperationEventBaseSchema.extend({
  kind: z.literal("session-closed"),
});

export const quinComputerUseOperationEventSchema = z.discriminatedUnion("kind", [
  quinComputerUseTurnStartedEventSchema,
  quinComputerUseTurnCompletedEventSchema,
  quinComputerUseTurnFailedEventSchema,
  quinComputerUseToolScheduledEventSchema,
  quinComputerUseToolStartedEventSchema,
  quinComputerUseSessionClosedEventSchema,
]);
export type QuinComputerUseOperationEvent = z.infer<typeof quinComputerUseOperationEventSchema>;

export const quinSessionEventTypeSchema = z.enum([
  "session.created",
  "session.resumed",
  "session.updated",
  "session.titleUpdated",
  "session.closed",
  "turn.started",
  "turn.steerQueued",
  "turn.steerDrained",
  "turn.completed",
  "turn.failed",
  "message.upserted",
  "message.removed",
  "part.started",
  "part.delta",
  "part.upserted",
  "part.removed",
  "model.streaming",
  "tool.updated",
  "permission.requested",
  "permission.resolved",
  "userInput.requested",
  "userInput.resolved",
  "checkpoint.created",
  "rewind.triggered",
  "streamRecovery.updated",
]);
export type QuinSessionEventType = z.infer<typeof quinSessionEventTypeSchema>;

export const quinProtocolErrorDetailSchema = z
  .object({
    type: nonEmptyString,
    message: nonEmptyString,
    stack: z.string().optional(),
    code: z.string().optional(),
    detail: z.string().optional(),
    underlyingErrorMessage: z.string().optional(),
    underlyingErrorDetail: z.string().optional(),
    attribution: errorAttributionSchema.optional(),
    retryable: z.boolean().optional(),
    data: z.unknown().optional(),
  })
  .strict();
export const quinSessionCreatedEventPayloadSchema = z
  .object({
    mode: quinSessionModeSchema,
    contextWindow: z.number().int().nonnegative(),
  })
  .strict();
export const quinSessionResumedEventPayloadSchema = z
  .object({
    directory: nonEmptyString,
    interruptedToolCount: z.number().int().nonnegative(),
    messageCount: z.number().int().nonnegative(),
    partCount: z.number().int().nonnegative(),
    recoveredCompactTimelineCount: z.number().int().nonnegative().optional(),
    recoveredSteerInputCount: z.number().int().nonnegative().optional(),
    resumedTodoCount: z.number().int().nonnegative().optional(),
  })
  .strict();
export const quinSessionTitleUpdatedEventPayloadSchema = z
  .object({
    messageID: nonEmptyString.optional(),
    previousTitle: z.string(),
    source: z.enum(["default", "first_input", "generated", "custom"]),
    title: z.string(),
  })
  .strict();
export const quinTurnStartedEventPayloadSchema = z
  .object({
    // CLI 的高精度执行时间可含小数；漏声明会使 strict 校验丢弃整条开始事件，Bot 因此无法清空上一轮回复。
    executionStartedAt: z.number().nonnegative().optional(),
    turnNumber: z.number().int().nonnegative(),
    input: z.string(),
    inputId: nonEmptyString.optional(),
    queryId: nonEmptyString.optional(),
    inputSource: quinTurnInputSourceSchema.optional(),
    inputVisibility: quinMessageVisibilitySchema.optional(),
    executionKind: z.enum(["agent", "controlOnly"]).optional(),
    targetId: nonEmptyString.optional(),
    messageId: nonEmptyString.optional(),
    foregroundExecutionId: nonEmptyString.optional(),
    intent: jsonObjectSchema.optional(),
    originMeta: jsonObjectSchema.optional(),
    // runtime 会透传后台唤醒来源，strict schema 必须同步声明以免丢弃整条事件。
    backgroundSource: z.enum(["bash", "subagent"]).optional(),
    attachments: z.array(jsonObjectSchema).optional(),
  })
  .strict();
const quinTurnSteerSourceSchema = z.enum(["plan_approval_feedback", "workflow_refine_feedback"]);
const quinTurnSteerCommandKindSchema = z.enum(["sendText", "sendGoalCommand", "compact"]);
const quinTurnSteerDeliverySchema = z.enum(["queue", "guide"]);

export const quinTurnSteerQueuedEventPayloadSchema = z
  .object({
    pendingInputId: nonEmptyString,
    inputId: nonEmptyString.optional(),
    queryId: nonEmptyString.optional(),
    input: z.string(),
    inputPreview: z.string(),
    inputSize: z.number().int().nonnegative(),
    commandKind: quinTurnSteerCommandKindSchema.optional(),
    source: quinTurnSteerSourceSchema.optional(),
    toolDisallowlist: z.array(nonEmptyString).optional(),
    delivery: quinTurnSteerDeliverySchema.optional(),
    targetTurnId: nonEmptyString,
    queueLength: z.number().int().nonnegative(),
    intent: jsonObjectSchema.optional(),
  })
  .strict();
export const quinTurnSteerDrainedEventPayloadSchema = z
  .object({
    pendingInputIds: z.array(nonEmptyString),
    queryIds: z.array(nonEmptyString).optional(),
    targetTurnId: nonEmptyString,
    injectedMessageIds: z.array(nonEmptyString),
    drainedInputs: z
      .array(
        z
          .object({
            pendingInputId: nonEmptyString,
            messageId: nonEmptyString,
            text: z.string(),
            delivery: quinTurnSteerDeliverySchema.optional(),
            intent: jsonObjectSchema.optional(),
            toolDisallowlist: z.array(nonEmptyString).optional(),
          })
          .strict(),
      )
      .optional(),
  })
  .strict();
export const quinTurnCompletedEventPayloadSchema = z
  .object({
    response: z.string(),
    tokenCount: z.number().int().nonnegative(),
    usage: z.unknown().optional(),
    toolCallCount: z.number().int().nonnegative(),
    historyRoundCount: z.number().int().nonnegative().optional(),
    duration: z.number().nonnegative(),
    // runtime turn.completed 会附带 cacheStats，协议 schema 之前漏掉该字段。
    // strict 校验失败会让桌面端丢掉终态事件，表现为消息已完成但 UI 一直没有回复。
    cacheStats: z
      .object({
        totalMessages: z.number().int().nonnegative(),
        cachedMessages: z.number().int().nonnegative(),
        lastCacheHit: z.boolean(),
        cacheReadTokens: z.number().int().nonnegative().optional(),
      })
      .strict()
      .optional(),
    inputId: nonEmptyString.optional(),
    resultType: z.enum([
      "success",
      // "cancelled": 用户主动中断属于正常结束，复用 turn.completed 上报，避免被映射成 turn.failed。
      "cancelled",
      "error_max_turns",
      "error_max_budget",
      "error_during_execution",
      "error_max_tool_calls",
    ]),
    backgroundSubagentResultConsumed: z.boolean().optional(),
  })
  .strict();
export const quinTurnFailedEventPayloadSchema = z
  .object({
    error: quinProtocolErrorDetailSchema,
    turnPhase: z.string(),
    inputId: nonEmptyString.optional(),
    backgroundSubagentResultConsumed: z.boolean().optional(),
  })
  .strict();
export const quinMessageUpsertedEventPayloadSchema = z
  .object({
    content: z.string(),
    attachments: z.array(z.unknown()).optional(),
    toolCalls: z.array(z.unknown()).optional(),
    type: z.string().optional(),
    compactBoundary: z.unknown().optional(),
  })
  .strict();
export const quinMessageRemovedEventPayloadSchema = z
  .object({
    messageId: nonEmptyString,
    reason: z.string().optional(),
  })
  .strict();
export const quinMessagePartDeltaEventPayloadSchema = z
  .object({
    messageId: nonEmptyString,
    partId: nonEmptyString,
    field: z.enum(["text", "reasoning", "input", "output"]).optional(),
    delta: z.string(),
  })
  .strict();
export const quinMessagePartUpsertedEventPayloadSchema = z
  .object({
    part: quinMessagePartSchema,
  })
  .strict();
export const quinMessagePartRemovedEventPayloadSchema = z
  .object({
    messageId: nonEmptyString,
    partId: nonEmptyString,
    reason: z.string().optional(),
  })
  .strict();
const quinToolCallBasePayloadSchema = z
  .object({
    toolCallId: nonEmptyString,
    toolName: z.string().optional(),
    parentToolCallId: nonEmptyString.optional(),
    source: z.enum(["subagent"]).optional(),
    agentId: nonEmptyString.optional(),
    agentType: nonEmptyString.optional(),
    // subagent mirror 会携带后台归因；strict schema 漏字段会让 session/event 整条被丢弃。
    background: z.boolean().optional(),
    childSessionId: nonEmptyString.optional(),
    childToolCallId: nonEmptyString.optional(),
    description: z.string().optional(),
  })
  .strict();

export const quinToolUpdatedEventPayloadSchema = z.discriminatedUnion("kind", [
  quinToolCallBasePayloadSchema
    .extend({
      kind: z.literal("scheduled"),
      // 修复：CLI 调度事件已携带所属消息 ID；漏声明会让严格校验丢弃整条事件。
      assistantMessageId: nonEmptyString.optional(),
      toolName: nonEmptyString,
      input: z.unknown().optional(),
      inputByteLength: z.number().int().nonnegative().optional(),
      inputOmitted: z.boolean().optional(),
      inputRef: z.literal("model_stream").optional(),
      dependencies: z.array(nonEmptyString).optional(),
      parallelGroupIndex: z.number().int().nonnegative().optional(),
      canRunParallel: z.boolean().optional(),
      schedule: jsonObjectSchema.optional(),
    })
    .strict(),
  quinToolCallBasePayloadSchema
    .extend({
      kind: z.literal("started"),
      startedAt: protocolInstantSchema,
    })
    .strict(),
  quinToolCallBasePayloadSchema
    .extend({
      kind: z.literal("progress"),
      elapsedMs: z.number().nonnegative().optional(),
      pid: z.number().int().optional(),
      stdoutBytes: z.number().int().nonnegative().optional(),
      stderrBytes: z.number().int().nonnegative().optional(),
      outputBytes: z.number().int().nonnegative().optional(),
      outputPreview: executionOutputPreviewSchema.optional(),
      stdoutTail: z.string().optional(),
      stderrTail: z.string().optional(),
    })
    .strict(),
  quinToolCallBasePayloadSchema
    .extend({
      kind: z.literal("result"),
      result: quinToolResultObjectSchema,
      duration: z.number().nonnegative(),
    })
    .strict(),
  quinToolCallBasePayloadSchema
    .extend({
      kind: z.literal("error"),
      error: quinProtocolErrorDetailSchema,
    })
    .strict(),
  z
    .object({
      kind: z.literal("batch"),
      toolCallIds: z.array(nonEmptyString),
      successCount: z.number().int().nonnegative(),
      errorCount: z.number().int().nonnegative(),
    })
    .strict(),
  quinToolCallBasePayloadSchema
    .extend({
      kind: z.literal("raw"),
      payload: jsonObjectSchema,
    })
    .strict(),
]);
export const quinPermissionRequestedEventPayloadSchema = z
  .object({
    requestId: nonEmptyString.optional(),
    toolCallId: nonEmptyString,
    toolName: nonEmptyString,
    riskLevel: z.enum(["low", "medium", "high", "critical"]),
    reason: z.string(),
    input: z.unknown(),
    suggestedPermissionUpdates: z.array(quinPermissionUpdateSchema).optional(),
    approvalMode: z.literal("user-once").optional(),
    origin: quinInteractionRequestOriginSchema.optional(),
    options: z.array(quinPermissionOptionSchema).min(1),
    childSessionId: nonEmptyString.optional(),
    background: z.boolean().optional(),
  })
  .strict();
export const quinPermissionResolvedEventPayloadSchema = z
  .object({
    requestId: nonEmptyString.optional(),
    toolCallId: nonEmptyString,
    toolName: nonEmptyString.optional(),
    decision: quinPermissionDecisionSchema.optional(),
    reason: z.string().optional(),
    modifiedInput: z.unknown().optional(),
    inputSummary: z.unknown().optional(),
    childSessionId: nonEmptyString.optional(),
    background: z.boolean().optional(),
  })
  .strict();
export const quinUserInputRequestedEventPayloadSchema = z
  .object({
    requestId: nonEmptyString,
    prompt: z.string(),
    inputType: z.enum(["text", "choice", "confirm"]).optional(),
    choices: z.array(z.string()).optional(),
  })
  .strict();
export const quinUserInputResolvedEventPayloadSchema = z
  .object({
    requestId: nonEmptyString,
    value: z.unknown().optional(),
    cancelled: z.boolean().optional(),
  })
  .strict();
export const quinSessionClosedEventPayloadSchema = z
  .object({
    reason: z.string().optional(),
  })
  .strict();

function quinSessionEventEnvelopeFor<T extends QuinSessionEventType>(
  type: T,
  payload: z.ZodTypeAny,
) {
  return quinEventEnvelopeSchema.extend({
    type: z.literal(type),
    payload: payload.optional(),
  });
}

export const quinSessionEventSchema = z.discriminatedUnion("type", [
  quinSessionEventEnvelopeFor("session.created", quinSessionCreatedEventPayloadSchema),
  quinSessionEventEnvelopeFor("session.resumed", quinSessionResumedEventPayloadSchema),
  quinSessionEventEnvelopeFor("session.updated", jsonObjectSchema),
  quinSessionEventEnvelopeFor("session.titleUpdated", quinSessionTitleUpdatedEventPayloadSchema),
  quinSessionEventEnvelopeFor("session.closed", quinSessionClosedEventPayloadSchema),
  quinSessionEventEnvelopeFor("turn.started", quinTurnStartedEventPayloadSchema),
  quinSessionEventEnvelopeFor("turn.steerQueued", quinTurnSteerQueuedEventPayloadSchema),
  quinSessionEventEnvelopeFor("turn.steerDrained", quinTurnSteerDrainedEventPayloadSchema),
  quinSessionEventEnvelopeFor("turn.completed", quinTurnCompletedEventPayloadSchema),
  quinSessionEventEnvelopeFor("turn.failed", quinTurnFailedEventPayloadSchema),
  quinSessionEventEnvelopeFor("message.upserted", quinMessageUpsertedEventPayloadSchema),
  quinSessionEventEnvelopeFor("message.removed", quinMessageRemovedEventPayloadSchema),
  quinSessionEventEnvelopeFor("part.started", quinMessagePartUpsertedEventPayloadSchema),
  quinSessionEventEnvelopeFor("part.delta", quinMessagePartDeltaEventPayloadSchema),
  quinSessionEventEnvelopeFor("part.upserted", quinMessagePartUpsertedEventPayloadSchema),
  quinSessionEventEnvelopeFor("part.removed", quinMessagePartRemovedEventPayloadSchema),
  quinSessionEventEnvelopeFor("model.streaming", quinModelStreamingEventPayloadSchema),
  quinSessionEventEnvelopeFor("tool.updated", quinToolUpdatedEventPayloadSchema),
  quinSessionEventEnvelopeFor("permission.requested", quinPermissionRequestedEventPayloadSchema),
  quinSessionEventEnvelopeFor("permission.resolved", quinPermissionResolvedEventPayloadSchema),
  quinSessionEventEnvelopeFor("userInput.requested", quinUserInputRequestedEventPayloadSchema),
  quinSessionEventEnvelopeFor("userInput.resolved", quinUserInputResolvedEventPayloadSchema),
  quinSessionEventEnvelopeFor("checkpoint.created", jsonObjectSchema),
  quinSessionEventEnvelopeFor("rewind.triggered", jsonObjectSchema),
  quinSessionEventEnvelopeFor("streamRecovery.updated", jsonObjectSchema),
]);
export type QuinSessionEvent = z.infer<typeof quinSessionEventSchema>;

export const quinSessionEventsResultSchema = z
  .object({
    events: z.array(quinSessionEventSchema),
  })
  .strict();
export const quinSessionMessagesResultSchema = z
  .object({
    messages: z.array(quinMessageWithPartsSchema),
  })
  .strict();
export const quinStateUpdatedNotificationSchema = z
  .object({
    type: z.literal("state.updated"),
    scope: z.enum(["server", "workspace", "session"]),
    workspace: quinWorkspaceRefSchema.optional(),
    sessionId: nonEmptyString.optional(),
    revision: z.number().int().nonnegative(),
    reason: z.string().optional(),
    patch: z.unknown(),
  })
  .strict();
export type QuinStateUpdatedNotification = z.infer<typeof quinStateUpdatedNotificationSchema>;

export const quinSessionSubscribeParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    deliveryKind: quinDeliveryKindSchema,
    afterSeq: z.number().int().nonnegative().optional(),
    includeSnapshot: z.boolean().default(false),
  })
  .strict();
export type QuinSessionSubscribeParams = z.infer<typeof quinSessionSubscribeParamsSchema>;

export const quinSessionSubscribeResultSchema = z
  .object({
    sessionId: nonEmptyString,
    eventSeq: z.number().int().nonnegative(),
    events: z.array(quinSessionEventSchema),
    snapshot: quinSessionStateSnapshotSchema.optional(),
  })
  .strict();
export const quinSessionListResultSchema = z
  .object({
    sessions: z.array(quinSessionInfoSchema),
  })
  .strict();

const quinSessionSubagentBaseSchema = z
  .object({
    childSessionId: nonEmptyString,
    agentId: nonEmptyString.optional(),
    toolCallId: nonEmptyString.optional(),
    subagentType: nonEmptyString,
    title: nonEmptyString,
    summary: z.string().optional(),
    startedAt: z.number().int().nonnegative().optional(),
    endedAt: z.number().int().nonnegative().optional(),
  })
  .strict();

export const quinSessionRunningSubagentSchema = quinSessionSubagentBaseSchema.extend({
  status: z.enum(["running", "waiting", "blocked"]),
});
export type QuinSessionRunningSubagent = z.infer<typeof quinSessionRunningSubagentSchema>;

export const quinSessionEndedSubagentSchema = quinSessionSubagentBaseSchema.extend({
  status: z.enum(["success", "failed", "cancelled", "lost"]),
});
export type QuinSessionEndedSubagent = z.infer<typeof quinSessionEndedSubagentSchema>;

export const quinSessionSubagentsResultSchema = z
  .object({
    revision: z.number().int().nonnegative(),
    childSessionIds: z.array(nonEmptyString),
    running: z.array(quinSessionRunningSubagentSchema),
    ended: z
      .object({
        total: z.number().int().nonnegative(),
        items: z.array(quinSessionEndedSubagentSchema),
        nextCursor: nonEmptyString.optional(),
      })
      .strict(),
  })
  .strict();
export type QuinSessionSubagentsResult = z.infer<typeof quinSessionSubagentsResultSchema>;
/** 服务端 feature key 的取值域在协议里的 zod 形态（packages/shared/src/dynamic-workflow-feature.ts）。 */
export const quinDynamicWorkflowModeSchema = z.enum(DYNAMIC_WORKFLOW_MODES);

export const quinSessionCreateParamsSchema = z
  .object({
    // 附加工作目录不是权限层：只影响环境 prompt 与 skill/agent/命令的发现根。
    additionalDirectories: z.array(nonEmptyString).max(256).optional(),
    sessionId: nonEmptyString.optional(),
    workspace: quinWorkspaceRefSchema,
    parentSessionId: nonEmptyString.optional(),
    mode: quinSessionModeSchema.optional(),
    model: modelSelectionSchema.optional(),
    persistence: quinSessionPersistenceSchema.optional(),
    thoughtLevel: nonEmptyString.optional(),
    titleGenerationEnabled: z.boolean().optional(),
    mcpServers: z.array(quinProtocolMcpServerSchema).optional(),
    toolAllowlist: z.array(nonEmptyString).optional(),
    toolDenylist: z.array(nonEmptyString).optional(),
    importedHistory: quinSessionImportHistorySchema.optional(),
    // host 只按本地服务装配/远程/端形态决定是否注册工具，不读取灰度；
    // 缺省不下发 = 不注册；灰度与套餐准入在实际创建的 Host handler 校验。
    offPeakToolEnabled: z.boolean().optional(),
    // 动态工作流灰度：与 offPeakToolEnabled 同一
    // 模式——host 裁决后下发，缺省不下发 = 不注册工作流工具簇（fail-closed）。
    dynamicWorkflowEnabled: z.boolean().optional(),
    // 灰度 mode 随布尔同行下发（launch.md「On demand: activation」）：`onDemand` 让 CLI 把十个
    // 工具推迟到会话首次 `/workflow` 才注册；缺席 = 按布尔行事（alwaysOn），供旧 Host 配对。
    dynamicWorkflowMode: quinDynamicWorkflowModeSchema.optional(),
  })
  .strict();
export type QuinSessionCreateParams = z.infer<typeof quinSessionCreateParamsSchema>;

export const quinSessionResumeParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    workspace: quinWorkspaceRefSchema.optional(),
    // attachment 的附加目录随冷恢复一起还原；缺省等价于不追加目录。
    additionalDirectories: z.array(nonEmptyString).max(256).optional(),
    // 旧 session 尚无 runtime/model_selection entry 时，由同 task 的索引元数据提供迁移 hint。
    thoughtLevel: nonEmptyString.optional(),
    mcpServers: z.array(quinProtocolMcpServerSchema).optional(),
    // 冷恢复重建 runtime 时必须沿用 create 的工具面约束（否则会绕过 allow/deny，尤其 CUA 会话）。
    toolAllowlist: z.array(nonEmptyString).optional(),
    toolDenylist: z.array(nonEmptyString).optional(),
    // 与 create 同语义；resume 不带会导致冷恢复丢 Off-Peak 工具面。
    offPeakToolEnabled: z.boolean().optional(),
    // 与 create 同语义；resume 不带会导致冷恢复丢工作流工具簇。
    dynamicWorkflowEnabled: z.boolean().optional(),
    dynamicWorkflowMode: quinDynamicWorkflowModeSchema.optional(),
  })
  .strict();
export type QuinSessionResumeParams = z.infer<typeof quinSessionResumeParamsSchema>;

export const quinSessionListParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema.optional(),
    // 显式身份查询包含隐藏会话；普通列表仍只返回主任务，避免索引修复激活 runtime。
    sessionIds: z.array(nonEmptyString).min(1).max(64).optional(),
    includeArchived: z.boolean().default(false),
    limit: z.number().int().positive().optional(),
  })
  .strict();
export type QuinSessionListParams = z.infer<typeof quinSessionListParamsSchema>;

export const quinSessionSubagentsParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    endedCursor: nonEmptyString.optional(),
    endedLimit: z.number().int().positive().max(100).default(20),
  })
  .strict();
export type QuinSessionSubagentsParams = z.infer<typeof quinSessionSubagentsParamsSchema>;

export const quinUsageStatsParamsSchema = z
  .object({
    range: z.enum(APP_USAGE_RANGES),
    timeZone: z.string().optional(),
  })
  .strict();
export const quinUsageStatsResultSchema = appUsageSnapshotSchema;
export const quinTaskTokenUsageParamsSchema = z
  .object({
    sessionId: nonEmptyString,
  })
  .strict();
export const quinTaskTokenUsageResultSchema = z
  .object({
    sessionId: nonEmptyString,
    totalTokens: z.number().int().nonnegative(),
    inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
    reasoningTokens: z.number().int().nonnegative(),
    cacheCreationTokens: z.number().int().nonnegative(),
    cacheReadTokens: z.number().int().nonnegative(),
    modelRequestCount: z.number().int().nonnegative(),
    modelErrorCount: z.number().int().nonnegative(),
    inputBaselineBySource: z.record(z.string(), z.number().int().nonnegative()),
  })
  .strict();
export type QuinTaskTokenUsageResult = z.infer<typeof quinTaskTokenUsageResultSchema>;

export const quinSessionReadParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    deliveryKind: quinDeliveryKindSchema.optional(),
    messageLimit: z.number().int().positive().optional(),
    afterSeq: z.number().int().nonnegative().optional(),
    // "index"：仅 task index resync 使用，返回剥离 tool/reasoning/data URL 大载荷的同结构 snapshot，
    // 结果禁止回写 UI 状态；缺省等同 "full"。
    contentProfile: z.enum(["full", "index"]).optional(),
  })
  .strict();
export type QuinSessionReadParams = z.infer<typeof quinSessionReadParamsSchema>;

export const quinSessionMessagesParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    afterMessageId: nonEmptyString.optional(),
    limit: z.number().int().positive().optional(),
  })
  .strict();
export type QuinSessionMessagesParams = z.infer<typeof quinSessionMessagesParamsSchema>;

export const quinSessionEventsParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    afterSeq: z.number().int().nonnegative().optional(),
    limit: z.number().int().positive().optional(),
  })
  .strict();
export type QuinSessionEventsParams = z.infer<typeof quinSessionEventsParamsSchema>;

export const quinSessionRuntimePreferencesScopeSchema = z.enum([
  "runtime-materialization",
  "user-execution",
]);
export type QuinSessionRuntimePreferencesScope = z.infer<
  typeof quinSessionRuntimePreferencesScopeSchema
>;

// subagents/readRuntimeConfig 返回 Host 已解析的完整快照或显式内置回退，不再传 Markdown。
export {
  subagentRuntimeConfigSchema,
  type SubagentRuntimeConfig,
} from "../subagent-runtime-config.js";
export const quinSubagentsReadRuntimeConfigParamsSchema = z
  .object({ sessionId: nonEmptyString })
  .strict();

// session/readReplyLanguage：CLI 收集输入附件时读取 Agent 回复语言设置（docs/i18n/agent-reply-language.md）。
// Host 从内存同步应答；没有设置或不支持该设置的 Host（远端、Web）回答 null。值是 Host 级的，不带 workspace。
export const QUIN_REPLY_LANGUAGE_REQUEST_TIMEOUT_MS = 2_000;
export const quinSessionReadReplyLanguageParamsSchema = z
  .object({ sessionId: nonEmptyString })
  .strict();
export const quinSessionReadReplyLanguageResultSchema = z
  .object({ language: replyLanguageSchema.nullable() })
  .strict();

export const QUIN_SESSION_RUNTIME_PREFERENCES_REQUEST_TIMEOUT_MS = 15_000;

export const quinSessionRequestRuntimePreferencesParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    scope: quinSessionRuntimePreferencesScopeSchema,
    // CLI 依据持久化父链给出目录归属会话；目标 sessionId 仍保留子会话身份。
    // 缺席 = Host 按 sessionId 直查，行为与协商前一致。
    directorySessionId: nonEmptyString.optional(),
  })
  .strict();
export type QuinSessionRequestRuntimePreferencesParams = z.infer<
  typeof quinSessionRequestRuntimePreferencesParamsSchema
>;

export const DEFAULT_QUIN_MODEL_CONTEXT_BUDGET_STRATEGY = "preflight-v1" as const;

// 3.12.2：legacy 仅为旧协议接收兼容；Runtime 一律归一为上面的共享默认策略。
export const quinModelContextBudgetStrategySchema = z.enum(["legacy", "preflight-v1"]);
export type QuinModelContextBudgetStrategy = z.infer<typeof quinModelContextBudgetStrategySchema>;

export const quinSessionRuntimePreferencesResultSchema = z
  .object({
    // 附加工作目录由 Host 按 attachment 决议；缺席等价于没有附加目录。
    additionalDirectories: z.array(nonEmptyString).max(256).optional(),
    nativeSearchEnhancementsEnabled: z.boolean(),
    // 兼容旧 Host：缺席时视作 off，保持完整工具目录的既有行为。
    toolSearchMode: appToolSearchModeSchema.default("off"),
    // token 预算提醒；旧 Host 缺席即关闭。CLI 只在创建或冷恢复 runtime 时读取。
    totalTokensReminderEnabled: z.boolean().default(false),
    // Agent 是否总在后台运行；旧 Host 缺席即按产品缺省开启。CLI 只在创建或冷恢复 runtime 时读取。
    agentAlwaysBackgroundEnabled: z.boolean().default(true),
    subagentRuntimeConfigEnabled: z.boolean().optional(),
    memoryEnabled: z.boolean().default(false),
    askUserQuestionAutoResolutionEnabled: z.boolean().default(true),
    integratedTerminalShell: integratedTerminalShellSelectionSchema.optional(),
    // 兼容旧 Host：缺少字段时在协议解析边界使用当前默认策略。
    modelContextBudgetStrategy: quinModelContextBudgetStrategySchema.default(
      DEFAULT_QUIN_MODEL_CONTEXT_BUDGET_STRATEGY,
    ),
  })
  .strict();
export type QuinSessionRuntimePreferencesResult = z.infer<
  typeof quinSessionRuntimePreferencesResultSchema
>;

/**
 * App 在提交 prompt 前只读采集的 IAB 可见状态。该字段只用于 provider-visible
 * ambient context，不进入用户可见 transcript；内容有界，禁止携带页面正文或凭据。
 */
export const quinBrowserAmbientContextSchema = z
  .object({
    tabCount: z.number().int().positive().max(100),
    currentUrl: z.string().trim().min(1).max(4096).optional(),
  })
  .strict();
export type QuinBrowserAmbientContext = z.infer<typeof quinBrowserAmbientContextSchema>;

export const quinSessionSendParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    modelSelection: modelSelectionSchema.optional(),
    modelExecution: modelExecutionSchema.optional(),
    inputId: nonEmptyString.optional(),
    queryId: nonEmptyString.optional(),
    content: z.string(),
    attachments: z.array(jsonObjectSchema).optional(),
    browserAmbientContext: quinBrowserAmbientContextSchema.optional(),
    expectedRevision: z.number().int().nonnegative().optional(),
    expectedProviderRevision: nonEmptyString.optional(),
    automationId: nonEmptyString.optional(),
    offPeakTaskId: nonEmptyString.optional(),
    offPeakRunType: z.enum(["init", "resume"]).optional(),
    botDeliveryTarget: quinAutomationBotDeliveryTargetSchema.optional(),
    toolDenylist: z.array(nonEmptyString).optional(),
  })
  .strict()
  .superRefine((payload, context) => {
    if (payload.automationId && payload.offPeakTaskId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "automationId and offPeakTaskId are mutually exclusive",
      });
    }
    if (payload.offPeakRunType && !payload.offPeakTaskId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "offPeakRunType requires offPeakTaskId",
        path: ["offPeakRunType"],
      });
    }
    if (payload.modelExecution && !payload.modelSelection) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "modelExecution requires modelSelection",
        path: ["modelExecution"],
      });
    }
  });
export const quinSessionSendResultSchema = z
  .object({
    sessionId: nonEmptyString,
    accepted: z.literal(true),
    stateRevision: z.number().int().nonnegative(),
  })
  .strict();
export type QuinSessionSendResult = z.infer<typeof quinSessionSendResultSchema>;

export const quinSessionHistoryTargetSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("turn"),
      turnIndex: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("message"),
      messageId: nonEmptyString,
    })
    .strict(),
  z
    .object({
      kind: z.literal("checkpoint"),
      checkpointId: nonEmptyString,
    })
    .strict(),
  z
    .object({
      kind: z.literal("latestCheckpoint"),
    })
    .strict(),
]);
export type QuinSessionHistoryTarget = z.infer<typeof quinSessionHistoryTargetSchema>;

export const quinSessionForkParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    target: quinSessionHistoryTargetSchema.default({
      kind: "latestCheckpoint",
    }),
    expectedRevision: z.number().int().nonnegative().optional(),
  })
  .strict();
export type QuinSessionForkParams = z.infer<typeof quinSessionForkParamsSchema>;

export const quinSessionForkResultSchema = z
  .object({
    forkedSessionId: nonEmptyString,
    parentSessionId: nonEmptyString.optional(),
    targetMessageId: nonEmptyString.optional(),
    targetCheckpointId: nonEmptyString.optional(),
    response: z.string(),
    snapshot: quinSessionStateSnapshotSchema,
  })
  .strict();
export type QuinSessionForkResult = z.infer<typeof quinSessionForkResultSchema>;

export const quinSessionCompactParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    inputId: nonEmptyString.optional(),
    instructions: z.string().optional(),
    expectedRevision: z.number().int().nonnegative().optional(),
  })
  .strict();
export type QuinSessionCompactParams = z.infer<typeof quinSessionCompactParamsSchema>;

export const quinSessionCompactResultSchema = z
  .object({
    response: z.string(),
    snapshot: quinSessionStateSnapshotSchema,
    compact: z
      .object({
        state: z.enum(["accepted", "already_running"]),
        inputId: nonEmptyString.optional(),
        operationId: nonEmptyString.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type QuinSessionCompactResult = z.infer<typeof quinSessionCompactResultSchema>;

export const quinSessionGoalActionSchema = z.enum([
  "show",
  "set",
  "replace",
  "pause",
  "resume",
  "clear",
]);
export type QuinSessionGoalAction = z.infer<typeof quinSessionGoalActionSchema>;

export const quinSessionGoalParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    inputId: nonEmptyString.optional(),
    action: quinSessionGoalActionSchema,
    objective: z.string().optional(),
    expectedRevision: z.number().int().nonnegative().optional(),
  })
  .strict();
export type QuinSessionGoalParams = z.infer<typeof quinSessionGoalParamsSchema>;

export const quinSessionGoalResultSchema = z
  .object({
    response: z.string(),
    snapshot: quinSessionStateSnapshotSchema,
    startedTurn: z.boolean().optional(),
  })
  .strict();
export type QuinSessionGoalResult = z.infer<typeof quinSessionGoalResultSchema>;

export const quinSessionStopParamsSchema = z
  .object({
    sessionId: nonEmptyString,
  })
  .strict();
const quinBackgroundTaskInfoStatusSchema = z.enum([
  "running",
  "completed",
  "failed",
  "timed_out",
  "cancelled",
  "spawn_error",
  "lost",
]);

export const quinBackgroundTaskInfoSchema = z
  .object({
    taskId: nonEmptyString,
    toolCallId: nonEmptyString.optional(),
    toolName: nonEmptyString.optional(),
    taskKind: z.enum(["bash", "subagent"]).optional(),
    blocked: z.boolean().optional(),
    blockedReason: z.string().optional(),
    cancellable: z.boolean().optional(),
    cancelRequestedAt: protocolInstantSchema.optional(),
    command: z.string().optional(),
    description: z.string().optional(),
    status: quinBackgroundTaskInfoStatusSchema,
    pid: z.number().int().positive().optional(),
    startedAt: protocolInstantSchema.optional(),
    completedAt: protocolInstantSchema.optional(),
    outputPath: z.string().optional(),
    stderrPersistedOutputPath: z.string().optional(),
    stdoutPersistedOutputPath: z.string().optional(),
    outputBytes: z.number().int().nonnegative().optional(),
    outputTruncated: z.boolean().optional(),
    outputTail: z.string().optional(),
    stderrBytes: z.number().int().nonnegative().optional(),
    stderrTail: z.string().optional(),
    stdoutBytes: z.number().int().nonnegative().optional(),
    stdoutTail: z.string().optional(),
    terminalId: nonEmptyString.optional(),
  })
  .strict();
export const quinSessionCancelBackgroundTaskParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    taskId: nonEmptyString,
  })
  .strict();
export type QuinSessionCancelBackgroundTaskParams = z.infer<
  typeof quinSessionCancelBackgroundTaskParamsSchema
>;

export const quinSessionCancelBackgroundTaskResultSchema = z
  .object({
    cancelled: z.boolean(),
    reason: z.string().optional(),
    snapshot: quinBackgroundTaskInfoSchema.optional(),
    status: quinBackgroundTaskInfoStatusSchema,
    taskId: nonEmptyString,
  })
  .strict();
export type QuinSessionCancelBackgroundTaskResult = z.infer<
  typeof quinSessionCancelBackgroundTaskResultSchema
>;

export const quinSessionSetModelParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    model: modelSelectionSchema,
    expectedRevision: z.number().int().nonnegative().optional(),
    persistAsWorkspaceLastUsed: z.boolean().default(true),
  })
  .strict();
export type QuinSessionSetModelParams = z.infer<typeof quinSessionSetModelParamsSchema>;

export const quinSessionSetThoughtLevelParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    thoughtLevel: nonEmptyString.optional(),
    expectedRevision: z.number().int().nonnegative().optional(),
    persistAsWorkspaceLastUsed: z.boolean().default(true),
  })
  .strict();
export type QuinSessionSetThoughtLevelParams = z.infer<
  typeof quinSessionSetThoughtLevelParamsSchema
>;

export const quinSessionSetModeParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    mode: quinSessionModeSchema,
    expectedRevision: z.number().int().nonnegative().optional(),
  })
  .strict();
export type QuinSessionSetModeParams = z.infer<typeof quinSessionSetModeParamsSchema>;

export const quinSessionCloseParamsSchema = z
  .object({
    sessionId: nonEmptyString,
    expectedPersistence: quinSessionPersistenceSchema.optional(),
  })
  .strict();
export type QuinSessionCloseParams = z.infer<typeof quinSessionCloseParamsSchema>;
export const quinSessionCloseResultSchema = z
  .object({
    closed: z.boolean().optional(),
  })
  .strict();
export type QuinSessionCloseResult = z.infer<typeof quinSessionCloseResultSchema>;
/**
 * 卸载 cwd 位于 directory 内的全部驻留会话；任一会话忙时全部不卸载
 * （docs/git/worktree.md §8.3）。随 worktreeCwd 能力提供。
 */
export const quinSessionReleaseUnderDirectoryParamsSchema = z
  .object({ directory: nonEmptyString })
  .strict();
export type QuinSessionReleaseUnderDirectoryParams = z.infer<
  typeof quinSessionReleaseUnderDirectoryParamsSchema
>;
export const quinSessionReleaseUnderDirectoryResultSchema = z
  .object({
    released: z.array(nonEmptyString),
    /** 忙的会话；非空时 released 必为空（全部不卸载）。 */
    busy: z.array(nonEmptyString),
  })
  .strict();
export type QuinSessionReleaseUnderDirectoryResult = z.infer<
  typeof quinSessionReleaseUnderDirectoryResultSchema
>;
export const quinWorkspaceReadPresentationParamsSchema = z
  .object({ workspace: quinWorkspaceRefSchema })
  .strict();
export const quinWorkspacePresentationSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    mode: quinSessionModeSchema,
    slashCommands: z.array(quinSlashCommandSchema),
  })
  .strict();
export type QuinWorkspacePresentation = z.infer<typeof quinWorkspacePresentationSchema>;
const workspaceHookSha256DigestSchema = z.string().regex(/^[a-f0-9]{64}$/u);
export const quinWorkspaceHookTrustGrantParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    bundleDigest: workspaceHookSha256DigestSchema,
    hookDeclarationDigest: workspaceHookSha256DigestSchema,
  })
  .strict();
export type QuinWorkspaceHookTrustGrantParams = z.infer<
  typeof quinWorkspaceHookTrustGrantParamsSchema
>;
export const quinWorkspaceHookTrustGrantReasonCodeSchema = z.enum([
  "workspace_hooks_blocked_by_policy",
  "workspace_hooks_bundle_changed",
  "workspace_hooks_snapshot_mismatch",
  "workspace_hooks_policy_requires_pretrust",
  "workspace_hooks_trust_store_corrupt",
  "workspace_hooks_config_unreadable",
  // 入口脚本不存在或无法读取，没有可审核的内容（D24）。
  "workspace_hook_script_unavailable",
  // 远端（手机远控 / 非本地窗口）只读：预信任等于授权本项目 Hook 脚本在本机执行，
  // 只能由本机桌面用户做出；读信任状态不受限。
  // 与 `quinPluginsSetHookTrustReasonCodeSchema` 的同名原因码同一口径。
  "workspace_hook_trust_remote_read_only",
]);
export type QuinWorkspaceHookTrustGrantReasonCode = z.infer<
  typeof quinWorkspaceHookTrustGrantReasonCodeSchema
>;
export const quinWorkspaceHookTrustGrantResultSchema = z
  .object({
    accepted: z.boolean(),
    reasonCode: quinWorkspaceHookTrustGrantReasonCodeSchema.optional(),
  })
  .strict();
export type QuinWorkspaceHookTrustGrantResult = z.infer<
  typeof quinWorkspaceHookTrustGrantResultSchema
>;
/**
 * 读工作区 MCP 声明的审核列表。
 *
 * 只读、不连接 MCP；返回每个声明的最新摘要与持久授权状态，UI 用它渲染
 * 「待信任 / 已信任」并拿到可回传的 `declarationDigest`。
 */
export const quinWorkspaceMcpTrustInspectParamsSchema = z
  .object({ workspace: quinWorkspaceRefSchema })
  .strict();
export type QuinWorkspaceMcpTrustInspectParams = z.infer<
  typeof quinWorkspaceMcpTrustInspectParamsSchema
>;
export const quinWorkspaceMcpTrustInspectResultSchema = z
  .object({ reviews: z.record(z.string(), workspaceMcpTrustReviewSchema) })
  .strict();
export type QuinWorkspaceMcpTrustInspectResult = z.infer<
  typeof quinWorkspaceMcpTrustInspectResultSchema
>;
/**
 * 提交一次工作区 MCP 信任决定。
 *
 * `workspace.workspaceIdentity` 与 `serverName`、`declarationDigest`、`trusted`
 * 共同定位一条持久授权；摘要必须是 inspect 里的当前值，不符即拒绝。
 */
export const quinWorkspaceMcpTrustSetParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    serverName: nonEmptyString,
    declarationDigest: z.string().regex(/^[a-f0-9]{64}$/u),
    trusted: z.boolean(),
  })
  .strict();
export type QuinWorkspaceMcpTrustSetParams = z.infer<typeof quinWorkspaceMcpTrustSetParamsSchema>;
/**
 * 公开稳定原因码：声明已变化（需要重新确认）或信任服务不可用。
 *
 * 不透传底层异常文本——配置绝对路径与用户名不能越过 Agent/Host 边界。
 */
export const quinWorkspaceMcpTrustSetReasonCodeSchema = z.enum([
  "workspace_mcp_declaration_changed",
  "workspace_mcp_trust_unavailable",
  // 远端（手机远控 / 非本地窗口）只读：授权后项目 MCP server 会真正连接并运行，
  // 等于允许本机执行第三方声明的进程，只能由本机桌面用户做出；读审核状态不受限。
  // 与 `quinWorkspaceHookTrustGrantReasonCodeSchema` 的同名原因码同一口径。
  "workspace_mcp_trust_remote_read_only",
]);
export type QuinWorkspaceMcpTrustSetReasonCode = z.infer<
  typeof quinWorkspaceMcpTrustSetReasonCodeSchema
>;
export const quinWorkspaceMcpTrustSetResultSchema = z
  .object({
    accepted: z.boolean(),
    reasonCode: quinWorkspaceMcpTrustSetReasonCodeSchema.optional(),
  })
  .strict();
export type QuinWorkspaceMcpTrustSetResult = z.infer<typeof quinWorkspaceMcpTrustSetResultSchema>;
const quinWorkspaceModelToolCallSchema = z
  .object({
    id: nonEmptyString,
    name: nonEmptyString,
    input: z.unknown(),
  })
  .strict();
const quinWorkspaceModelMessageSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("system"), content: z.string() }).strict(),
  z.object({ role: z.literal("user"), content: z.string() }).strict(),
  z
    .object({
      role: z.literal("assistant"),
      content: z.string(),
      toolCalls: z.array(quinWorkspaceModelToolCallSchema).optional(),
    })
    .strict(),
  z
    .object({
      role: z.literal("tool"),
      content: z.string(),
      toolCallId: nonEmptyString,
      toolName: nonEmptyString,
      isError: z.boolean().optional(),
    })
    .strict(),
]);
const quinWorkspaceModelToolSchema = z
  .object({
    name: nonEmptyString,
    description: z.string().optional(),
    inputSchema: z.record(z.string(), z.unknown()),
  })
  .strict();

export const quinWorkspaceGenerateTextParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    selection: modelSelectionSchema,
    prompt: nonEmptyString.optional(),
    messages: z.array(quinWorkspaceModelMessageSchema).min(1).optional(),
    tools: z.array(quinWorkspaceModelToolSchema).optional(),
    querySource: nonEmptyString,
    maxOutputTokens: z.number().int().positive().optional(),
    operationId: nonEmptyString.optional(),
  })
  .strict()
  .refine((value) => value.prompt !== undefined || value.messages !== undefined, {
    message: "prompt 或 messages 至少需要提供一个",
  });
export const quinWorkspaceGenerateTextResultSchema = z
  .object({
    text: z.string(),
    selection: modelSelectionSchema,
    toolCalls: z.array(quinWorkspaceModelToolCallSchema).optional(),
    // 可选以兼容仍在运行的旧 app-server；新 CLI 始终返回结构化结束原因。
    finishReason: z.string().optional(),
    usage: z
      .object({
        inputTokens: z.number().nonnegative().optional(),
        outputTokens: z.number().nonnegative().optional(),
        totalTokens: z.number().nonnegative().optional(),
        cacheReadTokens: z.number().nonnegative().optional(),
        cacheWriteTokens: z.number().nonnegative().optional(),
        reasoningTokens: z.number().nonnegative().optional(),
        serverToolUse: z
          .object({
            webSearchRequests: z.number().nonnegative().optional(),
            webFetchRequests: z.number().nonnegative().optional(),
          })
          .strict()
          .optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type QuinWorkspaceGenerateTextParams = z.infer<typeof quinWorkspaceGenerateTextParamsSchema>;
export type QuinWorkspaceModelMessage = z.infer<typeof quinWorkspaceModelMessageSchema>;
export type QuinWorkspaceModelTool = z.infer<typeof quinWorkspaceModelToolSchema>;
export type QuinWorkspaceGenerateTextResult = z.infer<typeof quinWorkspaceGenerateTextResultSchema>;
export const quinWorkspaceCancelGenerateTextParamsSchema = z
  .object({ operationId: nonEmptyString })
  .strict();
export const quinWorkspaceCancelGenerateTextResultSchema = z
  .object({ operationId: nonEmptyString, cancelled: z.boolean() })
  .strict();

export const quinProviderTestModelConnectivityParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    selection: modelSelectionSchema,
  })
  .strict();
export const quinProviderTestModelConnectivityResultSchema = z
  .object({ success: z.literal(true) })
  .strict();
export type QuinProviderTestModelConnectivityParams = z.infer<
  typeof quinProviderTestModelConnectivityParamsSchema
>;
export type QuinProviderTestModelConnectivityResult = z.infer<
  typeof quinProviderTestModelConnectivityResultSchema
>;

/**
 * 端点模型探测（FR-3.3）：一次只读探询，不改任何配置。
 *
 * 与"连接测试"分开：连接测试要一次真实推理（花 token、要档位），
 * 而探测只是问端点"你有哪些模型"——刚填完 baseUrl 的用户想先看列表，
 * 不为这个付一次调用。
 */
export const quinProviderDiscoverModelsParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    providerId: nonEmptyString,
    /** 缺省按 baseUrl 推断（带 /v1 → OpenAI 形状，否则 Ollama 原生）。 */
    protocol: z.enum(["openai-models", "ollama-tags"]).optional(),
  })
  .strict();
export const quinProviderDiscoverModelsResultSchema = z
  .object({
    /**
     * 逐个模型的能力标注（FR-3.4，仅 Ollama 的 /api/show 会给出）。
     * **optional**：OpenAI 兼容端点没有等价接口；旧 host 也不带这个字段。
     */
    details: z
      .record(
        nonEmptyString,
        z
          .object({
            contextWindow: z.number().int().positive().optional(),
            supportsImage: z.boolean().optional(),
            supportsToolCall: z.boolean().optional(),
          })
          .strict(),
      )
      .optional(),
    endpoint: nonEmptyString,
    models: z.array(nonEmptyString),
    protocol: z.enum(["openai-models", "ollama-tags"]),
  })
  .strict();
export type QuinProviderDiscoverModelsParams = z.infer<
  typeof quinProviderDiscoverModelsParamsSchema
>;
export type QuinProviderDiscoverModelsResult = z.infer<
  typeof quinProviderDiscoverModelsResultSchema
>;

export const quinProviderUpdateAccountConfigParamsSchema = z
  .object({
    revision: nonEmptyString,
    basedOnQuinBuiltinRevision: nonEmptyString,
    // Provider Config 的字段校验由 @quin/provider 负责；协议层只约束可传输信封。
    providers: z.record(z.string(), z.unknown()),
    // 账号状态与 Overlay 必须一起传递，否则 Worker 会丢失非当前套餐的执行门禁。
    states: z.record(
      z.string(),
      z
        .object({
          availability: z.enum(["available", "pending", "unavailable", "unknown"]),
          entitled: z.boolean(),
          unavailableReason: accountProviderUnavailableReasonSchema.optional(),
          current: z.boolean().optional(),
          connectionKey: z.string().optional(),
          effectiveAt: z.number().finite().optional(),
        })
        .strict(),
    ),
  })
  .strict();
export const quinProviderUpdateAccountConfigResultSchema = z
  .object({
    // 收到账号结果不代表配套 Built-in 已到达；应用版本只能读取 Registry 快照。
    receivedRevision: nonEmptyString,
    providerCount: z.number().int().nonnegative(),
    status: z.enum(["received", "unchanged"]),
  })
  .strict();
export type QuinProviderUpdateAccountConfigResult = z.infer<
  typeof quinProviderUpdateAccountConfigResultSchema
>;
export const quinInteractionPreferencesSchema = z
  .object({
    askUserQuestionAutoResolutionEnabled: z.boolean(),
  })
  .strict();
export type QuinInteractionPreferences = z.infer<typeof quinInteractionPreferencesSchema>;

export const quinWorkspaceUpdateInteractionPreferencesParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    preferences: quinInteractionPreferencesSchema,
  })
  .strict();
export type QuinWorkspaceUpdateInteractionPreferencesParams = z.infer<
  typeof quinWorkspaceUpdateInteractionPreferencesParamsSchema
>;

export const quinWorkspaceUpdateInteractionPreferencesResultSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    askUserQuestionAutoResolutionEnabled: z.boolean(),
    snoozedInteractionCount: z.number().int().nonnegative(),
  })
  .strict();
export type QuinWorkspaceUpdateInteractionPreferencesResult = z.infer<
  typeof quinWorkspaceUpdateInteractionPreferencesResultSchema
>;

/**
 * Model I/O 的落盘策略（FR-3.7）。
 *
 * `persistEnabled` 是**总开关**：为 false 时一个字节都不写。它必须存在，否则
 * "模型 I/O 落盘默认关闭"这条要求无从表达——此前的 `fullRetentionEnabled` 只区分
 * "全量保留"与"有界保留"，两种都会写盘。
 */
export const quinModelIoPreferencesSchema = z
  .object({
    /**
     * 缺省时沿用 `fullRetentionEnabled`：升级期新旧 Host 并存，旧 Host 只发后者。
     * 用"缺省即沿用"而不是"缺省即关闭"，避免新 CLI 配上旧 Host 时把用户的诊断数据
     * 静默关掉——那是行为变化，不该由一次版本错配顺手完成。
     */
    persistEnabled: z.boolean().optional(),
    fullRetentionEnabled: z.boolean(),
  })
  .strict();
export type QuinModelIoPreferences = z.infer<typeof quinModelIoPreferencesSchema>;

export const quinWorkspaceUpdateModelIoPreferencesParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    preferences: quinModelIoPreferencesSchema,
  })
  .strict();
export type QuinWorkspaceUpdateModelIoPreferencesParams = z.infer<
  typeof quinWorkspaceUpdateModelIoPreferencesParamsSchema
>;

export const quinWorkspaceUpdateModelIoPreferencesResultSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    persistEnabled: z.boolean(),
    fullRetentionEnabled: z.boolean(),
    updatedSessionCount: z.number().int().nonnegative(),
  })
  .strict();
export type QuinWorkspaceUpdateModelIoPreferencesResult = z.infer<
  typeof quinWorkspaceUpdateModelIoPreferencesResultSchema
>;

export const quinWorkspaceUpdateOffPeakToolPolicyParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    enabled: z.boolean(),
  })
  .strict();
export type QuinWorkspaceUpdateOffPeakToolPolicyParams = z.infer<
  typeof quinWorkspaceUpdateOffPeakToolPolicyParamsSchema
>;

export const quinWorkspaceUpdateOffPeakToolPolicyResultSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    enabled: z.boolean(),
  })
  .strict();
export type QuinWorkspaceUpdateOffPeakToolPolicyResult = z.infer<
  typeof quinWorkspaceUpdateOffPeakToolPolicyResultSchema
>;

// 动态工作流灰度门禁：workspace 级事实，
// 与 Off-Peak 同一套 host→CLI 同步模式；旧 CLI method-not-found → host 降级忽略。
export const quinWorkspaceUpdateDynamicWorkflowPolicyParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    enabled: z.boolean(),
    // launch.md「On demand: activation」：mode 与布尔同行；缺席时 CLI 按布尔行事（alwaysOn）。
    mode: quinDynamicWorkflowModeSchema.optional(),
  })
  .strict();
export type QuinWorkspaceUpdateDynamicWorkflowPolicyParams = z.infer<
  typeof quinWorkspaceUpdateDynamicWorkflowPolicyParamsSchema
>;

export const quinWorkspaceUpdateDynamicWorkflowPolicyResultSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    enabled: z.boolean(),
  })
  .strict();
export type QuinWorkspaceUpdateDynamicWorkflowPolicyResult = z.infer<
  typeof quinWorkspaceUpdateDynamicWorkflowPolicyResultSchema
>;

export const quinPermissionRequestParamsSchema = z
  .object({
    requestId: nonEmptyString,
    sessionId: nonEmptyString,
    turnId: nonEmptyString.optional(),
    toolCallId: nonEmptyString,
    toolName: nonEmptyString,
    reason: z.string(),
    riskLevel: z.enum(["low", "medium", "high", "critical"]),
    input: z.unknown(),
    origin: quinInteractionRequestOriginSchema.optional(),
    options: z.array(quinPermissionOptionSchema).min(1),
  })
  .strict();
export type QuinPermissionRequestParams = z.infer<typeof quinPermissionRequestParamsSchema>;

/** Agent 请求 app 枚举当前 workspace/session 可达且已完成握手的 browser backend。 */
export const quinBrowserListParamsSchema = z
  .object({
    requestId: nonEmptyString,
    sessionId: nonEmptyString,
    turnId: nonEmptyString.optional(),
    workspaceKey: nonEmptyString,
    workspacePath: nonEmptyString,
    workspaceIdentity: nonEmptyString.optional(),
    remoteSessionId: nonEmptyString.optional(),
    clientMode: browserClientModeSchema,
    sessionContext: browserSessionContextKindSchema,
  })
  .strict();
export type QuinBrowserListParams = z.infer<typeof quinBrowserListParamsSchema>;

export const quinBrowserListResultSchema = browserBackendListResultSchema;
export type QuinBrowserListResult = z.infer<typeof quinBrowserListResultSchema>;

/** Agent 把一条 browser-use 命令发送给 app 执行。 */
export const quinBrowserExecuteParamsSchema = z
  .object({
    requestId: nonEmptyString,
    sessionId: nonEmptyString,
    turnId: nonEmptyString.optional(),
    browserId: nonEmptyString.optional(),
    browserGeneration: z.number().int().nonnegative().optional(),
    workspaceKey: nonEmptyString.optional(),
    workspacePath: nonEmptyString.optional(),
    workspaceIdentity: nonEmptyString.optional(),
    remoteSessionId: nonEmptyString.optional(),
    clientMode: browserClientModeSchema.optional(),
    sessionContext: browserSessionContextKindSchema.optional(),
    command: browserCommandSchema,
  })
  .strict();
export type QuinBrowserExecuteParams = z.infer<typeof quinBrowserExecuteParamsSchema>;

// browser command result 是 app/agent 的同源协议结果；其中 duplicate_request_id 用于在真正维护
// pending/running 生命周期的边界拒绝 correlation key 冲突，不能依赖上游 UUID 概率保证。
export const quinBrowserExecuteResultSchema = browserCommandResultSchema;
export type QuinBrowserExecuteResult = z.infer<typeof quinBrowserExecuteResultSchema>;

export const quinUserInputOptionSchema = z
  .object({
    value: nonEmptyString,
    label: nonEmptyString,
    description: z.string().optional(),
    preview: z.string().optional(),
  })
  .strict();
export const quinUserInputQuestionSchema = z
  .object({
    question: nonEmptyString,
    header: nonEmptyString,
    options: z.array(quinUserInputOptionSchema).min(1),
    multiSelect: z.boolean().optional(),
  })
  .strict();
export type QuinUserInputQuestion = z.infer<typeof quinUserInputQuestionSchema>;

export const quinUserInputRequestParamsSchema = z
  .object({
    requestId: nonEmptyString,
    sessionId: nonEmptyString,
    turnId: nonEmptyString.optional(),
    toolCallId: nonEmptyString.optional(),
    toolName: nonEmptyString.optional(),
    prompt: z.string().optional(),
    questions: z.array(quinUserInputQuestionSchema).min(1).optional(),
    input: z.unknown().optional(),
    origin: quinInteractionRequestOriginSchema.optional(),
    schema: z.unknown().optional(),
  })
  .strict();
export type QuinUserInputRequestParams = z.infer<typeof quinUserInputRequestParamsSchema>;

export const quinUserInputResponseSchema = z
  .object({
    action: z.enum(["accept", "decline", "cancel"]),
    content: jsonObjectSchema.optional(),
    reason: z.string().optional(),
  })
  .strict();
export type QuinUserInputResponse = z.infer<typeof quinUserInputResponseSchema>;

export const quinProviderRuntimeHeadersRequestReasonSchema = z.enum(requestVerificationReasons);
export const quinProviderRuntimeHeadersRequestParamsSchema = z
  .object({
    requestId: nonEmptyString,
    sessionId: nonEmptyString,
    turnId: nonEmptyString.optional(),
    workspace: quinWorkspaceRefSchema,
    modelSelection: modelSelectionSchema,
    providerId: nonEmptyString,
    accountAccess: quinProviderAccountAccessSchema.optional(),
    expectedAccountScope: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    rejectedProjectTokenFingerprint: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    reason: quinProviderRuntimeHeadersRequestReasonSchema,
  })
  .strict();
export type QuinProviderRuntimeHeadersRequestParams = z.infer<
  typeof quinProviderRuntimeHeadersRequestParamsSchema
>;

/** 请求取消只作用于同 workspace/session 的这一轮凭据刷新。 */
export const quinProviderRuntimeHeadersCancelledSchema = z
  .object({
    requestId: nonEmptyString,
    sessionId: nonEmptyString,
    workspace: quinWorkspaceRefSchema,
  })
  .strict();
export type QuinProviderRuntimeHeadersCancelled = z.infer<
  typeof quinProviderRuntimeHeadersCancelledSchema
>;

export const quinProviderRuntimeHeadersResponseSchema = z.discriminatedUnion("headersApplied", [
  z
    .object({
      headersApplied: z.literal(true),
      // 合并重接：成功必须携带当前请求的鉴权材料，不依赖旧 Registry 已被写入。
      requestAuth: z
        .object({
          apiKey: nonEmptyString.optional(),
          apiKeyId: z.string().trim().min(1).optional(),
          accountScope: z
            .string()
            .regex(/^[a-f0-9]{64}$/)
            .optional(),
          headers: z.record(nonEmptyString, nonEmptyString).optional(),
        })
        .strict(),
      errorMessage: nonEmptyString.optional(),
    })
    .strict(),
  z
    .object({
      headersApplied: z.literal(false),
      errorMessage: nonEmptyString.optional(),
    })
    .strict(),
]);
export type QuinProviderRuntimeHeadersResponse = z.infer<
  typeof quinProviderRuntimeHeadersResponseSchema
>;

// ── 官方 Server MCP 鉴权──
// Agent 进程不是用户身份权威：它把 (pluginId, mcpKey, targetOrigin) 报给 host，由 host
// 解析当前 Coding Plan 凭证并回传本次请求的身份头。请求侧不含任何秘密。
// 与 interaction/requestProviderRuntimeHeaders 同类：Agent 发起、host 自动响应、零 UI。
export const quinOfficialMcpAuthHeadersRequestParamsSchema = z
  .object({
    requestId: nonEmptyString,
    workspace: quinWorkspaceRefSchema,
    pluginId: nonEmptyString,
    mcpKey: nonEmptyString,
    targetOrigin: nonEmptyString,
  })
  .strict();
export type QuinOfficialMcpAuthHeadersRequestParams = z.infer<
  typeof quinOfficialMcpAuthHeadersRequestParamsSchema
>;

/**
 * 失败原因必须可枚举，避免调用方按文本分流；因此响应不含 errorMessage。
 *
 * `official_mcp_origin_untrusted` 是 host 侧二次校验的拒绝原因：`targetOrigin` 不等于当前
 * Quin API origin。判定只看 origin，`pluginId` / `mcpKey` 仅用于日志归属。与"未登录/无凭据"
 * 分开，才能在排查时区分"被拒绝"和"没身份"。
 */
export const quinOfficialMcpAuthFailureReasonSchema = z.enum(
  OFFICIAL_MCP_AUTH_PORT_FAILURE_REASONS,
);

export const quinOfficialMcpAuthHeadersResponseSchema = z.discriminatedUnion("ok", [
  z
    .object({
      ok: z.literal(true),
      headers: z.record(z.string(), z.string()),
    })
    .strict(),
  z
    .object({
      ok: z.literal(false),
      reason: quinOfficialMcpAuthFailureReasonSchema,
    })
    .strict(),
]);
export type QuinOfficialMcpAuthHeadersResponse = z.infer<
  typeof quinOfficialMcpAuthHeadersResponseSchema
>;

// ── Plugin management (list + enable/disable) ──
// 镜像 @quin/contracts 的 PluginMetadata, 仅保留 UI 需要的可序列化字段。
export const quinPluginOptionValueSchema = z.union([z.string(), z.number(), z.boolean()]);
export type QuinPluginOptionValue = z.infer<typeof quinPluginOptionValueSchema>;
export const quinPluginScopeSchema = z.enum(["user", "workspace"]);
export type QuinPluginScope = z.infer<typeof quinPluginScopeSchema>;
export const quinPluginHookDetailSchema = z
  .object({
    event: nonEmptyString,
    matcher: z.string().optional(),
    type: z.enum(["command", "process"]),
    command: nonEmptyString,
    args: z.array(z.string()).optional(),
    async: z.boolean().optional(),
    shell: z.union([z.literal(true), z.string()]).optional(),
    timeout: z.number().positive().optional(),
    timeoutMs: z.number().int().positive().optional(),
    statusMessage: z.string().optional(),
    sourcePath: z.string(),
    runnable: z.boolean(),
  })
  .strict();
export const quinPluginUserConfigOptionSchema = z
  .object({
    default: quinPluginOptionValueSchema.optional(),
    description: z.string().optional(),
    required: z.boolean().optional(),
    sensitive: z.boolean().optional(),
    title: z.string().optional(),
    type: z.enum(["string", "number", "boolean", "directory", "file"]).optional(),
  })
  .strict();
export type QuinPluginUserConfigOption = z.infer<typeof quinPluginUserConfigOptionSchema>;

// 组件类型与详情弹窗/市场详情共用的分组顺序保持一致：agent / command / skill / hook / mcp。
// 注意：这三个 schema 必须定义在 quinPluginInfoSchema 之前，因为后者（.strict()）的 components 字段引用了它们。
export const quinPluginComponentKindSchema = z.enum([
  "agent",
  "command",
  "skill",
  "hook",
  "mcp",
  // 插件贡献的人设（FR-19.18）：可运行能力，不只是诊断项。
  "outputStyle",
]);
export type QuinPluginComponentKind = z.infer<typeof quinPluginComponentKindSchema>;

export const quinPluginComponentItemSchema = z
  .object({
    name: nonEmptyString,
    // 描述来自组件 frontmatter（SKILL.md / command / agent）或 manifest；缺失时省略，不伪造。
    description: z.string().optional(),
  })
  .strict();
export const quinPluginComponentGroupSchema = z
  .object({
    kind: quinPluginComponentKindSchema,
    items: z.array(quinPluginComponentItemSchema),
  })
  .strict();
export type QuinPluginComponentGroup = z.infer<typeof quinPluginComponentGroupSchema>;

// FR-11 声明式 UI 贡献：纯数据契约（插件不可注入 HTML/脚本）。
// 这三个 schema 必须定义在消费它们的 `quinPluginInfoSchema` / `quinInstalledPluginSummarySchema`
// **之前**：`const` 存在暂时性死区，定义在后会让整个协议模块在求值时直接抛
// `Cannot access ... before initialization`（协议模块在同一进程内被 CLI 与 UI 共同加载）。
export const quinPluginUiItemSchema = z
  .object({ label: z.string().min(1), value: z.string().min(1) })
  .strict();
export const quinPluginUiSectionSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1).optional(),
    items: z.array(quinPluginUiItemSchema),
  })
  .strict();
export const quinPluginUiContributionsSchema = z
  .object({ settingsSections: z.array(quinPluginUiSectionSchema) })
  .strict();

/**
 * 项目 `.quin` 的 `plugins.dirs` 声明的目录插件的信任状态（规格：文档「项目目录插件信任」）。
 * pending 时插件强制停用；trusted 表示本机用户域记录命中当前声明摘要。
 */
export const quinPluginWorkspaceTrustSchema = z
  .object({
    state: z.enum(["pending", "trusted"]),
    // 插件根相对工作区目录的路径（`/` 分隔），也是信任命令的定位键。
    pluginRoot: nonEmptyString,
    declarationDigest: z.string().regex(/^[a-f0-9]{64}$/u),
  })
  .strict();
export type QuinPluginWorkspaceTrust = z.infer<typeof quinPluginWorkspaceTrustSchema>;

export const quinPluginInfoSchema = z
  .object({
    id: nonEmptyString,
    name: nonEmptyString,
    description: z.string().optional(),
    version: z.string().optional(),
    enabled: z.boolean(),
    source: nonEmptyString,
    marketplace: nonEmptyString,
    // manifest（plugin.json）的作者/主页回退字段；商店 listing 缺失时详情页信息区用它兜底。
    author: z.string().optional(),
    authorUrl: z.string().optional(),
    homepage: z.string().optional(),
    skillCount: z.number().int().nonnegative().optional(),
    skillRootCount: z.number().int().nonnegative(),
    commandRootCount: z.number().int().nonnegative(),
    // 权威组件清单（名称 + 可选描述），由 CLI 对插件根目录枚举得出，与启用态无关。
    // 详情 UI 直接展示，取代旧的「数量取协议、名称靠 UI 侧 join」脆弱方案。optional 兼容旧 payload。
    components: z.array(quinPluginComponentGroupSchema).optional(),
    declaredMcpServerNames: z.array(z.string()).optional(),
    hostMcpServerNames: z.array(z.string()).optional(),
    mcpServerNames: z.array(z.string()),
    hookDetails: z.array(quinPluginHookDetailSchema).optional(),
    /**
     * 该插件的 hook 是否获授权执行（FR-6.12）。缺省 = 该装配方没做这项判定
     * （旧 agent / 直接构造的测试数据），界面按"未知"处理而不是"未授权"。
     */
    hookTrusted: z.boolean().optional(),
    rootPath: z.string(),
    /**
     * 插件的持久数据目录（CLI 的 PluginMetadata.dataPath，与 `${QUIN_PLUGIN_DATA}` 同值）。
     * 扩展的 `ctx.extension.dataPath` 只取它，App 不自己拼路径；旧 CLI 不报告时缺省。
     */
    dataPath: z.string().optional(),
    userConfig: z.record(z.string(), quinPluginUserConfigOptionSchema).optional(),
    configuredOptions: z.record(z.string(), quinPluginOptionValueSchema).optional(),
    // 缺省表示 package 可用；missing 用于保留已声明但目标 Host 尚未物化的配置行。
    packageStatus: z.literal("missing").optional(),
    rootSource: quinPluginScopeSchema.optional(),
    enabledSource: quinPluginScopeSchema.optional(),
    optionSources: z.record(z.string(), quinPluginScopeSchema).optional(),
    // FR-11 声明式 UI 贡献（纯数据；老客户端忽略它即可）。
    ui: quinPluginUiContributionsSchema.optional(),
    // 项目 `plugins.dirs` 目录插件的信任状态；用户安装的插件不带这个字段。
    workspaceTrust: quinPluginWorkspaceTrustSchema.optional(),
  })
  .strict();
export type QuinPluginInfo = z.infer<typeof quinPluginInfoSchema>;

export const quinPluginDiagnosticSchema = z
  .object({
    code: z.string(),
    message: z.string(),
    severity: z.enum(["warning", "error"]).optional(),
    pluginId: z.string().optional(),
  })
  .strict();
export type QuinPluginDiagnostic = z.infer<typeof quinPluginDiagnosticSchema>;

export const quinPluginsListParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    configScope: quinPluginScopeSchema.optional(),
  })
  .strict();
export const quinPluginsListResultSchema = z
  .object({
    plugins: z.array(quinPluginInfoSchema),
    diagnostics: z.array(quinPluginDiagnosticSchema),
  })
  .strict();
export type QuinPluginsListResult = z.infer<typeof quinPluginsListResultSchema>;

// ── 插件 UI 面板入口──
// 工作区级只读投影：已启用插件清单 `ui.surfaces[]` 的合法条目；插件启停后 host 重新拉取。
export const quinPluginUiSurfaceSchema = z
  .object({
    pluginId: nonEmptyString,
    pluginName: nonEmptyString,
    id: nonEmptyString.max(128),
    title: z.union([nonEmptyString, z.record(z.string(), z.string())]),
    icon: z.string().optional(),
    // 运行时 namespaced server 名（plugin:<name>:<server>），可直接用于 mcp/uiReadResource。
    server: nonEmptyString,
    resourceUri: nonEmptyString.max(2048),
    availability: z.literal("session"),
  })
  .strict();
export type QuinPluginUiSurface = z.infer<typeof quinPluginUiSurfaceSchema>;
export const quinPluginsListUiSurfacesParamsSchema = z
  .object({ workspace: quinWorkspaceRefSchema })
  .strict();
export type QuinPluginsListUiSurfacesParams = z.infer<typeof quinPluginsListUiSurfacesParamsSchema>;
export const quinPluginsListUiSurfacesResultSchema = z
  .object({ surfaces: z.array(quinPluginUiSurfaceSchema) })
  .strict();
export type QuinPluginsListUiSurfacesResult = z.infer<typeof quinPluginsListUiSurfacesResultSchema>;

// ── Plugin 对话引用 catalog（docs/plugin-reference-mention.md）──
// Session-scoped 只读投影：带 sessionId → 该 Session 创建时冻结的身份 catalog；
// 不带 → workspace 当前 catalog（新建草稿 Picker）。身份与能力字段保持
// identifiers-only，不携带 rootPath/配置等；可选 icon/displayName(I18n)/description(I18n)
// 仅供 UI 展示与 Picker 搜索，不参与身份、权限或 runtime reminder。
export const quinPluginReferenceCatalogEntrySchema = z
  .object({
    // 仅 referenceCatalogWithCategory 返回；旧入口保持原结构。
    category: nonEmptyString.optional(),
    pluginId: nonEmptyString,
    name: nonEmptyString,
    marketplace: nonEmptyString,
    icon: z.string().optional(),
    // 商店 listing 的 display-only 本地化显示名投影（沿 icon 先例）：让 Picker 能按
    // 中文显示名搜索/展示；locale 解析复用 shared 的 plugin-display-name helper。
    displayName: z.string().optional(),
    displayNameI18n: z.record(z.string(), z.string()).optional(),
    // 仅供 Picker 展示，不进入能力身份或 model-only reminder。
    description: z.string().optional(),
    descriptionI18n: z.record(z.string(), z.string()).optional(),
    enabled: z.boolean(),
    // 非空 = 与其他 enabled Plugin 共享 manifest name 的 V1 fail closed 冲突：
    // Picker 禁选并展示原因，runtime 解析按 ambiguous 跳过。
    conflictingPluginIds: z.array(nonEmptyString),
    skillQualifiedNames: z.array(nonEmptyString),
    mcpServerNames: z.array(nonEmptyString),
    // 旧 Host 不投影该字段时按空数组兼容；只有新 Agent 会把它用于 reminder live 交集。
    subagentNames: z.array(nonEmptyString).default([]),
  })
  .strict();
export type QuinPluginReferenceCatalogEntry = z.infer<typeof quinPluginReferenceCatalogEntrySchema>;

export const quinPluginsReferenceCatalogParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    // 已有 Session 的 Picker 必须带 sessionId 才能拿到 session-owned catalog；
    // session 不存在时按协议错误 fail closed，禁止静默回退 workspace authority。
    sessionId: nonEmptyString.optional(),
  })
  .strict();
export type QuinPluginsReferenceCatalogParams = z.infer<
  typeof quinPluginsReferenceCatalogParamsSchema
>;
export const quinPluginsReferenceCatalogResultSchema = z
  .object({
    authority: z.enum(["session", "workspace"]),
    plugins: z.array(quinPluginReferenceCatalogEntrySchema),
  })
  .strict();
export type QuinPluginsReferenceCatalogResult = z.infer<
  typeof quinPluginsReferenceCatalogResultSchema
>;

// ── Skill 对话引用 catalog──
// 新草稿读取 workspace 当前目录；已有 Session 读取 AgentRuntime 首次 context
// 初始化时冻结的发现结果。该协议只承载 Composer 的只读引用投影，不替代 Settings
// 的 Skill 管理接口，也不持久化 runtime 快照。
export const quinSkillReferenceCatalogEntrySchema = z
  .object({
    id: nonEmptyString,
    name: nonEmptyString,
    description: z.string(),
    path: nonEmptyString,
    scope: z.enum(["workspace", "user", "plugin"]),
    enabled: z.literal(true),
    pluginName: nonEmptyString.optional(),
  })
  .strict();
export type QuinSkillReferenceCatalogEntry = z.infer<typeof quinSkillReferenceCatalogEntrySchema>;

export const quinSkillsReferenceCatalogParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    // 带 sessionId 时必须命中该进程内的 resident Session；未知 Session fail closed，
    // 禁止回退到 workspace 当前目录而把新 Skill 泄漏进旧对话。
    sessionId: nonEmptyString.optional(),
  })
  .strict();
export type QuinSkillsReferenceCatalogParams = z.infer<
  typeof quinSkillsReferenceCatalogParamsSchema
>;
export const quinSkillsReferenceCatalogResultSchema = z
  .object({
    authority: z.enum(["session", "workspace"]),
    skills: z.array(quinSkillReferenceCatalogEntrySchema),
  })
  .strict();
export type QuinSkillsReferenceCatalogResult = z.infer<
  typeof quinSkillsReferenceCatalogResultSchema
>;

// ── 已保存工作流的 GUI 中枢──
// workspace 级、无会话的五个方法，照 skills/referenceCatalog 的先例：每次调用现扫
// `<cwd>/.quin/workflows/`（挂载时快照会漏掉手改的文件）。形状与 @quin/contracts 的
// saved-workflow.ts 逐字对齐——依赖方向是 contracts → shared，所以这里结构化地再声明一遍，
// 而不是 import；两边的 strict 形状由 bootstrap 侧的协议测试互相钉住。
export const quinSavedWorkflowArgTypeSchema = z.enum(["string", "number", "boolean", "json"]);
export type QuinSavedWorkflowArgType = z.infer<typeof quinSavedWorkflowArgTypeSchema>;
export const quinSavedWorkflowArgDeclarationSchema = z
  .object({
    type: quinSavedWorkflowArgTypeSchema,
    description: z.string().optional(),
    required: z.boolean().optional(),
    default: z.unknown().optional(),
  })
  .strict();
export type QuinSavedWorkflowArgDeclaration = z.infer<typeof quinSavedWorkflowArgDeclarationSchema>;
export const quinSavedWorkflowArgsDeclarationSchema = z.record(
  z.string(),
  quinSavedWorkflowArgDeclarationSchema,
);
export type QuinSavedWorkflowArgsDeclaration = z.infer<
  typeof quinSavedWorkflowArgsDeclarationSchema
>;
export const quinSavedWorkflowMetaSchema = z
  .object({
    description: nonEmptyString,
    whenToUse: nonEmptyString.optional(),
    args: quinSavedWorkflowArgsDeclarationSchema.optional(),
  })
  .strict();
export type QuinSavedWorkflowMeta = z.infer<typeof quinSavedWorkflowMetaSchema>;
// 作用域两档：项目档落 `<cwd>/.quin/workflows/`、全局档落 agent 机器的 `~/.quin/workflows/`。作用域由文件所在目录推得，frontmatter 不存 scope。
export const quinSavedWorkflowScopeSchema = z.enum(["project", "global"]);
export type QuinSavedWorkflowScope = z.infer<typeof quinSavedWorkflowScopeSchema>;
export const quinSavedWorkflowEntrySchema = z
  .object({
    name: nonEmptyString,
    description: z.string(),
    whenToUse: z.string().optional(),
    args: quinSavedWorkflowArgsDeclarationSchema.optional(),
    scope: quinSavedWorkflowScopeSchema,
    path: nonEmptyString,
  })
  .strict();
export type QuinSavedWorkflowEntry = z.infer<typeof quinSavedWorkflowEntrySchema>;
export const quinSavedWorkflowInvalidEntrySchema = z
  .object({ path: nonEmptyString, reason: nonEmptyString })
  .strict();
export type QuinSavedWorkflowInvalidEntry = z.infer<typeof quinSavedWorkflowInvalidEntrySchema>;
/** 名字非法 / 未找到 / frontmatter 坏 / 读错——与 core store 的 resolve 失败四态逐字对应。 */
export const quinSavedWorkflowFailureReasonSchema = z.enum([
  "invalid_name",
  "not_found",
  "parse_error",
  "read_error",
]);
export type QuinSavedWorkflowFailureReason = z.infer<typeof quinSavedWorkflowFailureReasonSchema>;
const quinSavedWorkflowFailureSchema = z
  .object({
    ok: z.literal(false),
    reason: quinSavedWorkflowFailureReasonSchema,
    detail: z.string().optional(),
  })
  .strict();

export const quinWorkflowsListParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    // 缺省即 `project`（本项目档）。给 `global` 时改扫本机 `~/.quin/workflows/`；此时 `workspace`
    // 仍必填，但只是**载体运行时**——协议处理器对全局档不读它的路径。
    scope: quinSavedWorkflowScopeSchema.optional(),
  })
  .strict();
export type QuinWorkflowsListParams = z.infer<typeof quinWorkflowsListParamsSchema>;
export const quinWorkflowsListResultSchema = z
  .object({
    workflows: z.array(quinSavedWorkflowEntrySchema),
    invalid: z.array(quinSavedWorkflowInvalidEntrySchema),
    // 扫过的目录（本地绝对路径），即使目录还不存在也回：GUI 的文件监听靠它 watch。
    dir: nonEmptyString,
  })
  .strict();
export type QuinWorkflowsListResult = z.infer<typeof quinWorkflowsListResultSchema>;

export const quinWorkflowsGetParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    name: nonEmptyString,
    // 缺省 `project`；`global` 时只查本机全局根。`workspace` 语义同 list（全局档只当载体）。
    scope: quinSavedWorkflowScopeSchema.optional(),
  })
  .strict();
export type QuinWorkflowsGetParams = z.infer<typeof quinWorkflowsGetParamsSchema>;
export const quinWorkflowsGetResultSchema = z.union([
  z
    .object({
      ok: z.literal(true),
      name: nonEmptyString,
      path: nonEmptyString,
      scope: quinSavedWorkflowScopeSchema,
      meta: quinSavedWorkflowMetaSchema,
      /** 脚本本体（frontmatter 之后逐字节），即被类型检查与执行的那一份。 */
      script: z.string(),
    })
    .strict(),
  quinSavedWorkflowFailureSchema,
]);
export type QuinWorkflowsGetResult = z.infer<typeof quinWorkflowsGetResultSchema>;

export const quinWorkflowsUpdateMetaParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    name: nonEmptyString,
    meta: quinSavedWorkflowMetaSchema,
    // 缺省 `project`；`global` 时只写本机全局根那一份。`workspace` 语义同 list。
    scope: quinSavedWorkflowScopeSchema.optional(),
  })
  .strict();
export type QuinWorkflowsUpdateMetaParams = z.infer<typeof quinWorkflowsUpdateMetaParamsSchema>;
export const quinWorkflowsUpdateMetaResultSchema = z.union([
  z.object({ ok: z.literal(true), path: nonEmptyString }).strict(),
  quinSavedWorkflowFailureSchema,
]);
export type QuinWorkflowsUpdateMetaResult = z.infer<typeof quinWorkflowsUpdateMetaResultSchema>;

export const quinWorkflowsDeleteParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    name: nonEmptyString,
    // 缺省 `project`；`global` 时按 scope 选根删除（不再写死 roots[0]）。`workspace` 语义同 list。
    scope: quinSavedWorkflowScopeSchema.optional(),
  })
  .strict();
export type QuinWorkflowsDeleteParams = z.infer<typeof quinWorkflowsDeleteParamsSchema>;
export const quinWorkflowsDeleteResultSchema = z.union([
  z.object({ ok: z.literal(true), path: nonEmptyString }).strict(),
  quinSavedWorkflowFailureSchema,
]);
export type QuinWorkflowsDeleteResult = z.infer<typeof quinWorkflowsDeleteResultSchema>;

export const QUIN_WORKFLOWS_RUNS_MAX_LIMIT = 50;
export const quinWorkflowsRunsParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    /** 只要这个名字的 run（`dwf_run.name` 字面等值）；缺省即本项目全部 run。 */
    name: nonEmptyString.optional(),
    limit: z.number().int().min(1).max(QUIN_WORKFLOWS_RUNS_MAX_LIMIT),
    // 缺省 `project`：只查 `dwf_run.cwd === workspacePath` 的 run。`global` 时**不**按 cwd 过滤，
    // 跨所有项目取该名字的运行历史（全局工作流在任何项目里跑，历史因此跨 cwd）；结果行带 `cwd`
    // 供 GUI 标项目。`workspace` 语义同 list（全局档只当载体）。
    scope: quinSavedWorkflowScopeSchema.optional(),
  })
  .strict();
export type QuinWorkflowsRunsParams = z.infer<typeof quinWorkflowsRunsParamsSchema>;
// 三终态词汇：errored = 脚本之错，stopped = 被停下（可恢复）。
export const quinSavedWorkflowRunStatusSchema = z.enum([
  "pending",
  "running",
  "completed",
  "errored",
  "stopped",
]);
export type QuinSavedWorkflowRunStatus = z.infer<typeof quinSavedWorkflowRunStatusSchema>;
export const quinSavedWorkflowRunStopReasonSchema = z.enum([
  "user",
  "model",
  "provider",
  "interrupted",
  "superseded",
]);
export const quinSavedWorkflowRunSchema = z
  .object({
    runId: nonEmptyString,
    name: z.string().optional(),
    status: quinSavedWorkflowRunStatusSchema,
    // `status === "stopped"` 才在场。
    stopReason: quinSavedWorkflowRunStopReasonSchema.optional(),
    createdAt: z.number(),
    updatedAt: z.number(),
    spentTokens: z.number(),
    /** 发起它的会话与 CreateWorkflow 工具调用：有这两个才能从中枢打开实例详情。老行可缺。 */
    parentSessionId: z.string().optional(),
    toolCallId: z.string().optional(),
    args: z.record(z.string(), z.unknown()).optional(),
    // 实际运行的项目目录（`dwf_run.cwd`）。全局档的 `workflows/runs` 跨 cwd 查询，GUI 用它给
    // 每行标项目；项目档变体里它恒等于 workspacePath，GUI 可忽略。老行可缺。
    cwd: z.string().optional(),
    // 这次运行发布的**用户面产物**：中枢的运行历史行在
    // 状态词之后画一串 kind chips，详情页头部的「最近产物」条取最近一次 completed run 的这一份。
    // ⚠ 术语：这里的 artifact 是脚本经 `artifact.*` 发布给用户看的产出，不是脚本的顶层返回值。
    // 只带 chip 画得下的字段（≤ 8 件，取最新版的元数据）；字节与条目经 v4 查询按需读。
    // optional，照上面 `cwd` 的先例：老 CLI 不发，少一个键是退化不是错误。
    artifacts: z
      .array(
        z
          .object({
            id: nonEmptyString,
            kind: z.enum(["file", "markdown", "chart", "table", "metrics", "board"]),
            title: z.string().optional(),
            version: z.number(),
            contentType: z.string().optional(),
          })
          .strict(),
      )
      .max(8)
      .optional(),
  })
  .strict();
export type QuinSavedWorkflowRun = z.infer<typeof quinSavedWorkflowRunSchema>;
export const quinWorkflowsRunsResultSchema = z
  .object({
    runs: z.array(quinSavedWorkflowRunSchema),
    /** 为真时才在场：还有更多 run 没进这一页（多取一条判定，不是 length === limit）。 */
    truncated: z.literal(true).optional(),
  })
  .strict();
export type QuinWorkflowsRunsResult = z.infer<typeof quinWorkflowsRunsResultSchema>;

// workflows/move：把本机全局根的同名文件搬到 `workspace` 项目根。**只此一向**：项目→全局不是搬文件而是模型的概括（「提升为
// 全局」在该项目开新会话、经 SaveWorkflow 另存），所以没有 `to` 参数。同机同用户，rename 优先、EXDEV
// 回落 copy+unlink；逐字节搬，不改内容（frontmatter 不存 scope）；`move` 不覆盖——目标已存在即拒绝
// （覆盖是 SaveWorkflow 经确认窗才有的动作，不变式 7）。`workspace` 既是载体运行时也是目标项目。
export const quinWorkflowsMoveParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    name: nonEmptyString,
  })
  .strict();
export type QuinWorkflowsMoveParams = z.infer<typeof quinWorkflowsMoveParamsSchema>;
export const quinWorkflowsMoveResultSchema = z.union([
  z
    .object({
      ok: z.literal(true),
      /** 源落点路径（全局根，搬走前）。 */
      from: nonEmptyString,
      /** 目标落点路径（项目根，搬到处）。 */
      to: nonEmptyString,
    })
    .strict(),
  z
    .object({
      ok: z.literal(false),
      // target_exists：目标档已有同名（move 不覆盖）；not_found：源档没有这个名字；
      // read_error / write_error：搬运时的 I/O 失败；invalid_name：名字先验没过。
      reason: z.enum(["invalid_name", "not_found", "target_exists", "read_error", "write_error"]),
      path: z.string().optional(),
      detail: z.string().optional(),
    })
    .strict(),
]);
export type QuinWorkflowsMoveResult = z.infer<typeof quinWorkflowsMoveResultSchema>;

// ── 从一次 run 保存工作流（docs/dynamic-workflow/transcript-and-notifications.md「Saving the
// run, and running it again」）──
// 完成卡的「直接保存」走这条：**不收脚本，只收 runId**——要写的那份正文是这次 run 实际执行的
// 脚本，agent 从 journal 记录（`scriptText`）里读。脚本不经 GUI 走一圈有两个后果值得写下来：
// 修订过的 run 存下的是**结算它的**那一份，而工具行入参被快照裁成预览的老对话也照样存得出
// 同样的字节。名字合法性、覆盖、遮蔽与类型检查全部复用 SaveWorkflow 的同一套实现（不变式 3）。
/** 另一档已有同名定义（遮蔽事实）；与 contracts 的 SavedWorkflowShadowing 逐字对齐。 */
export const quinSavedWorkflowShadowingSchema = z.enum(["hides_global", "hidden_by_project"]);
export type QuinSavedWorkflowShadowing = z.infer<typeof quinSavedWorkflowShadowingSchema>;

export const quinWorkflowsSaveParamsSchema = z
  .object({
    // 两用：既是载体运行时，也是这次 run 的项目——journal 在它那里，项目根也在它那里。
    // 全局档同样带它（与 list/get 的「全局只当载体」不同）：脚本必须从这个 agent 的 journal 读。
    workspace: quinWorkspaceRefSchema,
    runId: nonEmptyString,
    name: nonEmptyString,
    meta: quinSavedWorkflowMetaSchema,
    // 缺省 `project`。
    scope: quinSavedWorkflowScopeSchema.optional(),
    // 只有 GUI 已经把覆盖警告摆给用户看过时才为 true；缺省即「目标已存在就拒绝」——
    // 覆盖是用户的决定，不是一次保存的副作用（与 `workflows/move` 不覆盖同一条纪律）。
    overwrite: z.boolean().optional(),
  })
  .strict();
export type QuinWorkflowsSaveParams = z.infer<typeof quinWorkflowsSaveParamsSchema>;
export const quinWorkflowsSaveResultSchema = z.union([
  z
    .object({
      ok: z.literal(true),
      name: nonEmptyString,
      scope: quinSavedWorkflowScopeSchema,
      path: nonEmptyString,
      /** 写的那一刻重新判定，不回抄入参里的 `overwrite`（与 SaveWorkflow 的 `overwritten` 同源）。 */
      overwritten: z.boolean(),
      shadowing: quinSavedWorkflowShadowingSchema.optional(),
    })
    .strict(),
  z
    .object({
      ok: z.literal(false),
      // run_not_found：journal 里没有这条 run；script_missing：老记录没存脚本原文；
      // target_exists：目标已存在而调用方没说覆盖；compile_failed：类型检查没过，一个字节都没写。
      reason: z.enum([
        "invalid_name",
        "run_not_found",
        "script_missing",
        "target_exists",
        "compile_failed",
        "write_error",
      ]),
      path: z.string().optional(),
      detail: z.string().optional(),
    })
    .strict(),
]);
export type QuinWorkflowsSaveResult = z.infer<typeof quinWorkflowsSaveResultSchema>;

// ── 一次 run 对应哪个已保存工作流 ──
// 完成卡的「已保存」芯片与「再次运行」都问这一个问题，而答案**推导得来、不记在卡上**：重开
// 会话、换一个窗口保存、在对话里保存，都走同一条判定。判定住在 agent 一侧，因为两份事实
// （run 的 journal 记录与磁盘上的定义）都在那里；返回解析好的 entry，用户后来删掉的那一份
// 因此会自动不再算数。
/** 转写自对话的候选：模型用 `SaveWorkflow` 存过、并在入参里认领了这次 run。 */
export const quinWorkflowsForRunCandidateSchema = z
  .object({
    name: nonEmptyString,
    scope: quinSavedWorkflowScopeSchema.optional(),
  })
  .strict();
export type QuinWorkflowsForRunCandidate = z.infer<typeof quinWorkflowsForRunCandidateSchema>;
/** 候选上界：一次 run 在一段对话里被存过的次数远小于它。 */
export const QUIN_WORKFLOWS_FOR_RUN_MAX_CANDIDATES = 8;
export const quinWorkflowsForRunParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    runId: nonEmptyString,
    candidates: z
      .array(quinWorkflowsForRunCandidateSchema)
      .max(QUIN_WORKFLOWS_FOR_RUN_MAX_CANDIDATES)
      .optional(),
  })
  .strict();
export type QuinWorkflowsForRunParams = z.infer<typeof quinWorkflowsForRunParamsSchema>;
export const quinWorkflowsForRunResultSchema = z
  .object({
    /** 命中的定义；缺席即这次 run 还没有对应的已保存工作流。 */
    entry: quinSavedWorkflowEntrySchema.optional(),
    /** 命中的是哪一条规则（诊断与测试用；UI 只看 entry 在不在）。 */
    match: z.enum(["candidate", "script", "name"]).optional(),
    /** 这次 run 跑时用的实参（journal 原样），供「再次运行」预填实参窗。 */
    runArgs: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
export type QuinWorkflowsForRunResult = z.infer<typeof quinWorkflowsForRunResultSchema>;

// 推荐 Prompt 的可信插件解析：UI 不拆解 stableId，也不从旧目录快照推断可安装性。
export const quinPluginSuggestedReferenceStatusSchema = z.enum([
  "ready",
  "disabled",
  "missing",
  "conflict",
  "unavailable",
]);
export type QuinPluginSuggestedReferenceStatus = z.infer<
  typeof quinPluginSuggestedReferenceStatusSchema
>;
export const quinPluginOperationStateSchema = z.enum([
  "checking",
  "refreshing",
  "installing",
  "enabling",
  "cancelling",
  "cancelled",
  "complete",
  "failed",
]);
export type QuinPluginOperationState = z.infer<typeof quinPluginOperationStateSchema>;
export const quinPluginOperationProgressNotificationSchema = z
  .object({
    operationId: nonEmptyString,
    state: z.literal("refreshing"),
  })
  .strict();
export type QuinPluginOperationProgressNotification = z.infer<
  typeof quinPluginOperationProgressNotificationSchema
>;
export const quinPluginsResolveSuggestedReferenceParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    stableId: nonEmptyString,
    operationId: nonEmptyString,
    clientMode: quinDeliveryKindSchema,
    deliveryKind: quinDeliveryKindSchema,
  })
  .strict();
export type QuinPluginsResolveSuggestedReferenceParams = z.infer<
  typeof quinPluginsResolveSuggestedReferenceParamsSchema
>;
export const quinPluginsSetEnabledParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginId: nonEmptyString,
    enabled: z.boolean(),
    operationId: nonEmptyString.optional(),
    scope: quinPluginScopeSchema.optional(),
  })
  .strict();
export const quinPluginsSetEnabledResultSchema = z
  .object({
    plugin: quinPluginInfoSchema,
    enabled: z.boolean(),
  })
  .strict();
export type QuinPluginsSetEnabledResult = z.infer<typeof quinPluginsSetEnabledResultSchema>;

/**
 * 插件 hook 授权（FR-6.12）：`plugins/setHookTrust`。
 *
 * 不带 `scope`：授权只能写在**用户**配置里。工作区配置随仓库分发，若允许项目层写入，
 * 克隆一个仓库就等于获得"执行任意本地命令"的授权——merger 已把该字段从 project 层剪掉，
 * 协议这层干脆不提供这个自由度，免得上层传了却静默无效。
 *
 * 结果里带 `hooks`（将要执行的命令清单）而不只是布尔：界面在用户按下"授权"之前就要把
 * 命令显示出来核对，协议是它唯一的数据来源（agent 进程才知道插件声明了什么）。
 */
export const quinPluginsSetHookTrustParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginId: nonEmptyString,
    trusted: z.boolean(),
    operationId: nonEmptyString.optional(),
  })
  .strict();
/**
 * 插件 hook 信任写入被拒绝时的公开原因码。
 *
 * 与 `quinPluginsWorkspaceTrustResultSchema.reasonCode` 同一口径：拒绝必须可判别，
 * 不能靠抛底层异常让调用方去猜（异常文本还会把路径/用户名带过 Agent/Host 边界）。
 */
export const quinPluginsSetHookTrustReasonCodeSchema = z.enum([
  // 远端（手机远控 / 非本地窗口）只读：hook 授权等于授权本机执行任意命令，
  // 只能由本机桌面用户做出；读状态不受限。
  "workspace_hook_trust_remote_read_only",
]);
export type QuinPluginsSetHookTrustReasonCode = z.infer<
  typeof quinPluginsSetHookTrustReasonCodeSchema
>;
/**
 * 授权成功的回包：`hooks` 是授权后将要执行的命令清单。
 */
const quinPluginsSetHookTrustGrantedResultSchema = z
  .object({
    plugin: quinPluginInfoSchema,
    trusted: z.boolean(),
    hooks: z.array(quinPluginHookDetailSchema),
  })
  .strict();
/**
 * 被拒绝的回包：只带原因码，不回显插件详情（拒绝时没有"授权后的清单"可给）。
 */
const quinPluginsSetHookTrustRejectedResultSchema = z
  .object({
    accepted: z.literal(false),
    reasonCode: quinPluginsSetHookTrustReasonCodeSchema,
  })
  .strict();
export const quinPluginsSetHookTrustResultSchema = z.union([
  quinPluginsSetHookTrustGrantedResultSchema,
  quinPluginsSetHookTrustRejectedResultSchema,
]);
export type QuinPluginsSetHookTrustResult = z.infer<typeof quinPluginsSetHookTrustResultSchema>;
export type QuinPluginsSetHookTrustGrantedResult = z.infer<
  typeof quinPluginsSetHookTrustGrantedResultSchema
>;
export type QuinPluginsSetHookTrustRejectedResult = z.infer<
  typeof quinPluginsSetHookTrustRejectedResultSchema
>;

/**
 * 信任 / 撤销一个项目目录插件（规格：文档「项目目录插件信任」）。
 *
 * 只写目标 Host 的用户域记录，不写仓库、不写用户 config.json，对之后新建的会话生效。
 * `declarationDigest` 必须原样回传列表里展示的那份——Host 在文件锁内按磁盘当前内容重算，
 * 不一致就拒绝（`workspace_plugin_declaration_changed`），避免「批准 A、执行 B」。
 */
export const quinPluginsWorkspaceTrustParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginRoot: nonEmptyString,
    declarationDigest: z.string().regex(/^[a-f0-9]{64}$/u),
    trusted: z.boolean(),
  })
  .strict();
export const quinPluginsWorkspaceTrustResultSchema = z
  .object({
    accepted: z.boolean(),
    reasonCode: z
      .enum([
        // 磁盘上的声明已变化（批准的内容与将要执行的内容不是同一份）。
        "workspace_plugin_declaration_changed",
        // 目标 Host 无法写用户域记录。
        "workspace_plugin_trust_unavailable",
        // 远端（手机远控 / 非本地窗口）只读：信任写入是对将执行代码的授权，
        // 只能由本机桌面用户做出，远端一律拒绝（与 MCP 信任同一口径）。
        "workspace_plugin_trust_remote_read_only",
      ])
      .optional(),
  })
  .strict();
export type QuinPluginsWorkspaceTrustResult = z.infer<typeof quinPluginsWorkspaceTrustResultSchema>;

// 商店信息（Store Listing）：目录条目携带的展示性元数据（显示名/icon/分类/作者/链接/hero/
// 示例提示词），全部可选，UI 缺失时按降级矩阵处理（字母头像/隐藏区块/省略信息行）。
// i18n 采用 `<字段>I18n` map，locale 解析复用 shared 的 plugin-display-name helper。
export const quinPluginStoreListingSchema = z
  .object({
    displayName: z.string().optional(),
    displayNameI18n: z.record(z.string(), z.string()).optional(),
    descriptionI18n: z.record(z.string(), z.string()).optional(),
    icon: z.string().optional(),
    category: z.string().optional(),
    /** 官方市场内的维护归属；只用于商店分段展示，不参与执行权限和安装来源判定。 */
    publisherType: z.enum(["official", "community"]).optional(),
    author: z.string().optional(),
    authorUrl: z.string().optional(),
    homepage: z.string().optional(),
    privacyPolicy: z.string().optional(),
    termsOfService: z.string().optional(),
    heroImage: z.string().optional(),
    examplePrompts: z.array(z.string()).optional(),
    examplePromptsI18n: z.record(z.string(), z.array(z.string())).optional(),
    /**
     * 需要付费套餐才好用的插件：市场目录条目声明 `requiresPaidPlan: true`，
     * UI 在标题右侧展示提示图标。描述的是「使用条件」而非「插件是收费商品」——
     * 不参与安装门禁与计费，命名也不绑定具体套餐商品名。
     */
    requiresPaidPlan: z.boolean().optional(),
  })
  .strict();
export type QuinPluginStoreListing = z.infer<typeof quinPluginStoreListingSchema>;

export const quinPluginsResolveSuggestedReferenceResultSchema = z
  .object({
    stableId: nonEmptyString,
    status: quinPluginSuggestedReferenceStatusSchema,
    marketplace: nonEmptyString.optional(),
    pluginName: nonEmptyString.optional(),
    sourceTrust: z.literal("official").optional(),
    // 官方 Marketplace listing 的可选展示投影；不参与身份、安装或权限判断。
    icon: z.string().optional(),
    listing: quinPluginStoreListingSchema.optional(),
    diagnostics: z.array(quinPluginDiagnosticSchema),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.status !== "ready" && value.status !== "disabled" && value.status !== "missing") {
      return;
    }
    if (!value.marketplace || !value.pluginName || value.sourceTrust !== "official") {
      context.addIssue({
        code: "custom",
        message: "actionable suggested Plugin results require trusted install identity",
      });
    }
  });
export type QuinPluginsResolveSuggestedReferenceResult = z.infer<
  typeof quinPluginsResolveSuggestedReferenceResultSchema
>;

export const quinPluginMarketplaceSummarySchema = z
  .object({
    id: nonEmptyString,
    name: nonEmptyString,
    source: jsonObjectSchema,
    description: z.string().optional(),
    lastUpdated: z.string().optional(),
    pluginCount: z.number().int().nonnegative(),
    isOfficial: z.boolean().optional(),
    // 目录顶层 featured 策展名单（商店「公开」分段 Featured 区）。
    featured: z.array(z.string()).optional(),
    refreshFailure: z
      .object({
        code: z.string(),
        failedAt: z.string(),
        message: z.string(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type QuinPluginMarketplaceSummary = z.infer<typeof quinPluginMarketplaceSummarySchema>;

export const quinAvailablePluginSummarySchema = z
  .object({
    id: nonEmptyString,
    name: nonEmptyString,
    marketplace: nonEmptyString,
    description: z.string().optional(),
    version: z.string().optional(),
    installed: z.boolean(),
    componentTypes: z.array(z.string()).optional(),
    listing: quinPluginStoreListingSchema.optional(),
  })
  .strict();
export type QuinAvailablePluginSummary = z.infer<typeof quinAvailablePluginSummarySchema>;

export const quinInstalledPluginSummarySchema = z
  .object({
    id: nonEmptyString,
    name: nonEmptyString,
    marketplace: nonEmptyString,
    description: z.string().optional(),
    version: z.string().optional(),
    enabled: z.boolean(),
    scope: quinPluginScopeSchema,
    installPath: z.string().optional(),
    installedAt: z.string().optional(),
    componentTypes: z.array(z.string()).optional(),
    hookDetails: z.array(quinPluginHookDetailSchema).optional(),
    updateStatus: z.enum(["none", "update-available", "version-changed"]).optional(),
    latestVersion: z.string().optional(),
    listing: quinPluginStoreListingSchema.optional(),
    // FR-11 声明式 UI 贡献（纯数据；老客户端忽略它即可）。
    ui: quinPluginUiContributionsSchema.optional(),
  })
  .strict();
export type QuinInstalledPluginSummary = z.infer<typeof quinInstalledPluginSummarySchema>;

export const quinPluginsOverviewParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    configScope: quinPluginScopeSchema.optional(),
  })
  .strict();
export const quinPluginsOverviewResultSchema = z
  .object({
    marketplaces: z.array(quinPluginMarketplaceSummarySchema),
    availablePlugins: z.array(quinAvailablePluginSummarySchema),
    installedPlugins: z.array(quinInstalledPluginSummarySchema),
    restorableBuiltins: z.array(quinAvailablePluginSummarySchema),
    diagnostics: z.array(quinPluginDiagnosticSchema),
    capability: z
      .object({
        supported: z.boolean(),
        reason: z.string().optional(),
      })
      .strict(),
  })
  .strict();
export type QuinPluginsOverviewResult = z.infer<typeof quinPluginsOverviewResultSchema>;

export const quinPluginsMarketplaceAddParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    source: nonEmptyString,
    dryRun: z.boolean().optional(),
    operationId: nonEmptyString.optional(),
  })
  .strict();
export const quinPluginsMarketplaceRemoveParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    marketplace: nonEmptyString,
  })
  .strict();
export const quinPluginsMarketplaceUpdateParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    marketplace: nonEmptyString.optional(),
    operationId: nonEmptyString.optional(),
  })
  .strict();
export const quinPluginsMarketplaceMutationResultSchema = z
  .object({
    marketplace: quinPluginMarketplaceSummarySchema.optional(),
    marketplaces: z.array(quinPluginMarketplaceSummarySchema).optional(),
    diagnostics: z.array(quinPluginDiagnosticSchema).optional(),
  })
  .strict();
export type QuinPluginsMarketplaceMutationResult = z.infer<
  typeof quinPluginsMarketplaceMutationResultSchema
>;

export const quinPluginsInstallParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginName: nonEmptyString,
    marketplace: nonEmptyString,
    scope: quinPluginScopeSchema.optional(),
    dryRun: z.boolean().optional(),
    operationId: nonEmptyString.optional(),
  })
  .strict();
export const quinPluginsCancelOperationParamsSchema = z
  .object({
    operationId: nonEmptyString,
  })
  .strict();
export type QuinPluginsCancelOperationParams = z.infer<
  typeof quinPluginsCancelOperationParamsSchema
>;

export const quinPluginsCancelOperationResultSchema = z
  .object({
    operationId: nonEmptyString,
    cancelled: z.boolean(),
  })
  .strict();
export type QuinPluginsCancelOperationResult = z.infer<
  typeof quinPluginsCancelOperationResultSchema
>;
export const quinPluginsUninstallParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginId: nonEmptyString.optional(),
    pluginName: nonEmptyString.optional(),
    marketplace: nonEmptyString.optional(),
    removeCache: z.boolean().optional(),
  })
  .strict();
export const quinPluginsInstallResultSchema = z
  .object({
    installedPlugins: z.array(quinInstalledPluginSummarySchema),
    dependencyClosure: z.array(z.string()),
    diagnostics: z.array(quinPluginDiagnosticSchema),
  })
  .strict();
export type QuinPluginsInstallResult = z.infer<typeof quinPluginsInstallResultSchema>;

export const quinPluginsUninstallResultSchema = z
  .object({
    removedPlugin: quinInstalledPluginSummarySchema.optional(),
    diagnostics: z.array(quinPluginDiagnosticSchema),
  })
  .strict();
export type QuinPluginsUninstallResult = z.infer<typeof quinPluginsUninstallResultSchema>;

export const quinPluginsUpdateParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginId: nonEmptyString.optional(),
    marketplace: nonEmptyString.optional(),
  })
  .strict();
export const quinPluginsRestoreBuiltinParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginId: nonEmptyString,
  })
  .strict();
export const quinPluginsRestoreBuiltinResultSchema = z
  .object({
    pluginId: nonEmptyString,
    diagnostics: z.array(quinPluginDiagnosticSchema),
  })
  .strict();
export type QuinPluginsRestoreBuiltinResult = z.infer<typeof quinPluginsRestoreBuiltinResultSchema>;

export const quinPluginsConfigureParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginId: nonEmptyString,
    options: jsonObjectSchema,
    clearOptionKeys: z.array(nonEmptyString).optional(),
    scope: quinPluginScopeSchema.optional(),
    dryRun: z.boolean().optional(),
  })
  .strict();
export const quinPluginsConfigureResultSchema = z
  .object({
    pluginId: nonEmptyString,
    diagnostics: z.array(quinPluginDiagnosticSchema),
  })
  .strict();
export type QuinPluginsConfigureResult = z.infer<typeof quinPluginsConfigureResultSchema>;

export const quinPluginsResetConfigParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginId: nonEmptyString,
    scope: quinPluginScopeSchema.optional(),
  })
  .strict();
export type QuinPluginsResetConfigParams = z.infer<typeof quinPluginsResetConfigParamsSchema>;

export const quinPluginsValidateParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginName: nonEmptyString.optional(),
    marketplace: nonEmptyString.optional(),
    source: nonEmptyString.optional(),
  })
  .strict();
export const quinPluginsValidateResultSchema = z
  .object({
    ok: z.boolean(),
    diagnostics: z.array(quinPluginDiagnosticSchema),
    compatibility: z
      .object({
        runnable: z.array(z.string()),
        diagnosticOnly: z.array(z.string()),
        unsupported: z.array(z.string()),
      })
      .strict(),
  })
  .strict();
export type QuinPluginsValidateResult = z.infer<typeof quinPluginsValidateResultSchema>;

// plugins/describe：按需枚举单个插件的组件「名称 + 描述」。
// 已安装插件读本地缓存目录；未安装候选按需解析/临时 clone 源后枚举再清理。
export const quinPluginsDescribeParamsSchema = z
  .object({
    workspace: quinWorkspaceRefSchema,
    pluginName: nonEmptyString,
    marketplace: nonEmptyString,
  })
  .strict();
export const quinPluginsDescribeResultSchema = z
  .object({
    components: z.array(quinPluginComponentGroupSchema),
    diagnostics: z.array(quinPluginDiagnosticSchema).optional(),
    // 插件包内 plugin.json 的展示性回退字段；未安装候选详情页信息区在商店 listing 缺失时兜底。
    metadata: z
      .object({
        author: z.string().optional(),
        authorUrl: z.string().optional(),
        homepage: z.string().optional(),
        version: z.string().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type QuinPluginsDescribeResult = z.infer<typeof quinPluginsDescribeResultSchema>;

export const quinAutomationScheduleRuleSchema = z
  .object({
    unit: z.enum(["minute", "hourly", "daily", "weekly", "monthly", "yearly"]),
    interval: z.number().int().positive(),
    hour: z.number().int().min(0).max(23),
    minute: z.number().int().min(0).max(59),
    anchorAt: z.number().int(),
    weekdays: z.array(z.number().int().min(0).max(6)).optional(),
    monthDays: z.array(z.number().int().min(1).max(31)).optional(),
    /** yearly 用：1-12 人类月份。缺省回退 anchorAt 的月份（兼容未写该字段的旧记录）。 */
    months: z.array(z.number().int().min(1).max(12)).optional(),
    monthlyMode: z.enum(["date", "weekday"]).optional(),
  })
  .strict();
export type QuinAutomationScheduleRuleProtocol = z.infer<typeof quinAutomationScheduleRuleSchema>;

/** 会话侧长间隔周期 carrier 的 unit 枚举（与 scheduleRule.unit 同集）。 */
export const quinAutomationIntervalUnitSchema = z.enum([
  "minute",
  "hourly",
  "daily",
  "weekly",
  "monthly",
  "yearly",
]);

export const quinAutomationProtocolSchema = z
  .object({
    automationId: nonEmptyString,
    title: z.string(),
    cronExpr: nonEmptyString,
    prompt: nonEmptyString,
    modelSelection: modelSelectionSchema.optional(),
    mode: quinTaskModeSchema.optional(),
    targetTaskId: nonEmptyString.optional(),
    enabled: z.boolean(),
    lifecycleStatus: z.enum(["active", "completed", "failed", "paused"]),
    nextRunAt: timestampMsSchema.optional(),
    lastRunAt: timestampMsSchema.optional(),
    runCount: z.number().int().nonnegative(),
    recurring: z.boolean(),
    maxRuns: z.number().int().positive().optional(),
    // 自定义重复规则；缺省时调度回退到解析 cronExpr。会话卡片必须读到本字段才能展示
    // cron 无法表达的真实间隔（如每50小时、每40天，兼容 cronExpr 只是 0 * * * *）。
    scheduleRule: quinAutomationScheduleRuleSchema.optional(),
  })
  .strict();
export type QuinAutomationProtocol = z.infer<typeof quinAutomationProtocolSchema>;

export const quinAutomationCreateParamsSchema = z
  .object({
    title: z.string().optional(),
    cronExpr: nonEmptyString,
    relativeDelayMinutes: z.number().int().positive().max(525_600).optional(),
    prompt: nonEmptyString,
    modelSelection: modelSelectionSchema.optional(),
    mode: quinTaskModeSchema.optional(),
    targetTaskId: nonEmptyString.optional(),
    botDeliveryTarget: quinAutomationBotDeliveryTargetSchema.optional(),
    recurring: z.boolean().optional(),
    maxRuns: z.number().int().positive().optional(),
    // 会话侧自定义重复 carrier：每 N 分钟/小时/天/周/月/年均通过此字段归一化为权威 scheduleRule，
    // cronExpr 仅作合法兼容展示。
    intervalUnit: quinAutomationIntervalUnitSchema.optional(),
    interval: z.number().int().min(1).max(200).optional(),
  })
  .strict()
  // intervalUnit 与 interval 必须配对提交（只传一个无法确定真实间隔）。
  .refine((input) => (input.intervalUnit === undefined) === (input.interval === undefined), {
    message: "intervalUnit and interval must be set together",
    path: ["interval"],
  })
  // 周期 carrier 与一次性相对延迟语义冲突，禁止同传。
  .refine((input) => input.intervalUnit === undefined || input.relativeDelayMinutes === undefined, {
    message: "intervalUnit cannot combine with a relative delayMinutes",
    path: ["intervalUnit"],
  })
  .refine((input) => input.intervalUnit === undefined || input.recurring !== false, {
    message: "intervalUnit is a recurring carrier and cannot combine with recurring=false",
    path: ["recurring"],
  })
  .refine((input) => input.intervalUnit === undefined || input.maxRuns === undefined, {
    message: "intervalUnit is a recurring carrier and cannot combine with maxRuns",
    path: ["maxRuns"],
  });
export type QuinAutomationCreateProtocolParams = z.infer<typeof quinAutomationCreateParamsSchema>;

export const quinAutomationCreateResultSchema = z
  .object({ automation: quinAutomationProtocolSchema })
  .strict();
export type QuinAutomationCreateProtocolResult = z.infer<typeof quinAutomationCreateResultSchema>;

export const quinAutomationUpdateParamsSchema = z
  .object({
    automationId: nonEmptyString,
    title: nonEmptyString.optional(),
    cronExpr: nonEmptyString.optional(),
    prompt: nonEmptyString.optional(),
    recurring: z.boolean().optional(),
    maxRuns: z.number().int().positive().nullable().optional(),
    // 会话侧自定义重复 carrier（同 create 侧语义）。
    intervalUnit: quinAutomationIntervalUnitSchema.optional(),
    interval: z.number().int().min(1).max(200).optional(),
  })
  .strict()
  .refine(
    (input) =>
      input.title !== undefined ||
      input.cronExpr !== undefined ||
      input.prompt !== undefined ||
      input.recurring !== undefined ||
      input.maxRuns !== undefined ||
      input.intervalUnit !== undefined,
    { message: "automation update requires at least one field" },
  )
  .refine((input) => input.maxRuns !== null || input.recurring === true, {
    message: "clearing maxRuns requires recurring=true",
    path: ["maxRuns"],
  })
  .refine((input) => input.recurring !== true || typeof input.maxRuns !== "number", {
    message: "recurring=true cannot be combined with a numeric maxRuns",
    path: ["maxRuns"],
  })
  // intervalUnit 与 interval 必须配对提交（同 create 侧语义）。
  .refine((input) => (input.intervalUnit === undefined) === (input.interval === undefined), {
    message: "intervalUnit and interval must be set together",
    path: ["interval"],
  })
  .refine((input) => input.intervalUnit === undefined || input.recurring !== false, {
    message: "intervalUnit is a recurring carrier and cannot combine with recurring=false",
    path: ["recurring"],
  })
  .refine(
    (input) =>
      input.intervalUnit === undefined ||
      input.maxRuns === undefined ||
      (input.maxRuns === null && input.recurring === true),
    {
      message:
        "intervalUnit is a recurring carrier and only allows maxRuns=null with recurring=true",
      path: ["maxRuns"],
    },
  );
export type QuinAutomationUpdateProtocolParams = z.infer<typeof quinAutomationUpdateParamsSchema>;
export const quinAutomationUpdateResultSchema = z
  .object({ automation: quinAutomationProtocolSchema })
  .strict();
export type QuinAutomationUpdateProtocolResult = z.infer<typeof quinAutomationUpdateResultSchema>;

export const quinAutomationListParamsSchema = z.object({}).strict();
export type QuinAutomationListProtocolParams = z.infer<typeof quinAutomationListParamsSchema>;
export const quinAutomationListResultSchema = z
  .object({ automations: z.array(quinAutomationProtocolSchema) })
  .strict();
export type QuinAutomationListProtocolResult = z.infer<typeof quinAutomationListResultSchema>;

export const quinAutomationCheckTaskBindingParamsSchema = z
  .object({ targetTaskId: nonEmptyString })
  .strict();
export type QuinAutomationCheckTaskBindingProtocolParams = z.infer<
  typeof quinAutomationCheckTaskBindingParamsSchema
>;
export const quinAutomationCheckTaskBindingResultSchema = z.object({ bound: z.boolean() }).strict();
export type QuinAutomationCheckTaskBindingProtocolResult = z.infer<
  typeof quinAutomationCheckTaskBindingResultSchema
>;

export const quinAutomationDeleteParamsSchema = z.object({ automationId: nonEmptyString }).strict();
export const quinAutomationPauseParamsSchema = z.object({ automationId: nonEmptyString }).strict();
export type QuinAutomationDeleteProtocolParams = z.infer<typeof quinAutomationDeleteParamsSchema>;
export const quinAutomationDeleteResultSchema = z.object({ deleted: z.boolean() }).strict();
export type QuinAutomationDeleteProtocolResult = z.infer<typeof quinAutomationDeleteResultSchema>;
export const quinAutomationPauseResultSchema = z.object({ paused: z.boolean() }).strict();
export type QuinAutomationPauseProtocolResult = z.infer<typeof quinAutomationPauseResultSchema>;

// ---- Off-Peak（闲时任务）会话内创建协议----
// 与 automation 兄弟并列（独立域，禁止互相复用标记/表）。workspace 由 host 端从
// 当前 session 注入，不进协议参数（对称 automation/create）。permissionMode 只开放产品
// 四档词表（D29-4）；缺省解析在 host 端（D49-4：yolo / allowed_models 末位 / 最高推理档）。
export const quinOffPeakPermissionModeSchema = z.enum(["build", "edit", "plan", "yolo", "guarded"]);
export type QuinOffPeakProtocolPermissionMode = z.infer<typeof quinOffPeakPermissionModeSchema>;

export const quinOffPeakCreateParamsSchema = z
  .object({
    title: nonEmptyString,
    prompt: nonEmptyString,
    permissionMode: quinOffPeakPermissionModeSchema.optional(),
    model: nonEmptyString.optional(),
    thoughtLevel: nonEmptyString.optional(),
    // 会话内创建绑定当前会话（对齐 automation/create 的 targetTaskId），由 CLI 端口填入。
    boundSessionId: nonEmptyString.optional(),
  })
  .strict();
export type QuinOffPeakCreateProtocolParams = z.infer<typeof quinOffPeakCreateParamsSchema>;

// 协议侧任务快照：轮尾卡片与 OffPeakList 的最小字段面。
// 不暴露 serverTicketId（跨边界禁带）。
export const quinOffPeakTaskSnapshotSchema = z
  .object({
    offPeakTaskId: nonEmptyString,
    title: z.string(),
    status: z.enum(["queued", "paused", "running", "completed", "failed", "cancelled"]),
    queuePosition: z.number().int().positive().optional(),
    sessionId: nonEmptyString.optional(),
    createdAt: z.number().int().nonnegative(),
  })
  .strict();
export type QuinOffPeakTaskProtocolSnapshot = z.infer<typeof quinOffPeakTaskSnapshotSchema>;

// 失败分类跨协议保真（镜像 shared OffPeakTaskCreateResult 的判别联合，错误不降级为字符串）。
// model 白名单预校失败复用 client_validation 分类 + errorCode "model_not_allowed"，不扩分类枚举。
export const quinOffPeakCreateResultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), task: quinOffPeakTaskSnapshotSchema }).strict(),
  z
    .object({
      ok: z.literal(false),
      failureStage: z.enum(["client_validation", "ticket_request", "local_persist"]),
      errorCategory: z.enum([
        "client_validation",
        "eligibility_3101",
        "quota_3103",
        "network",
        "invalid_response",
        "local_persist",
        "unknown",
      ]),
      errorCode: z.string(),
    })
    .strict(),
]);
export type QuinOffPeakCreateProtocolResult = z.infer<typeof quinOffPeakCreateResultSchema>;

export const quinOffPeakListParamsSchema = z.object({}).strict();
export type QuinOffPeakListProtocolParams = z.infer<typeof quinOffPeakListParamsSchema>;
export const quinOffPeakListResultSchema = z
  .object({ tasks: z.array(quinOffPeakTaskSnapshotSchema) })
  .strict();
export type QuinOffPeakListProtocolResult = z.infer<typeof quinOffPeakListResultSchema>;

export const quinProtocolMethods = {
  runtimeCapabilities: "runtime/capabilities",
  computerUseOperationEvent: "computer-use/operation-event",
  sessionCreate: "session/create",
  sessionResume: "session/resume",
  sessionList: "session/list",
  sessionSubagents: "session/subagents",
  // Session 运行实例生命周期；不同于 session/stop（停止生成）。
  sessionLifecycleGetState: "session/lifecycle/getState",
  sessionLifecycleEnsureReady: "session/lifecycle/ensureReady",
  sessionLifecycleStop: "session/lifecycle/stop",
  sessionLifecycleRestart: "session/lifecycle/restart",
  /** 生命周期快照变更通知（服务端主动推送）。 */
  sessionLifecycleChanged: "session/lifecycle/changed",
  sessionRequestRuntimePreferences: "session/requestRuntimePreferences",
  subagentsReadRuntimeConfig: "subagents/readRuntimeConfig",
  sessionReadReplyLanguage: "session/readReplyLanguage",
  sessionRead: "session/read",
  sessionMessages: "session/messages",
  sessionEvents: "session/events",
  sessionDebug: "session/debug",
  sessionSubscribe: "session/subscribe",
  // @deprecated（部分）：send 主路径已收敛 v4 sendText；仅剩 adapter 附件
  // 回退分支消费（v4 attachmentRef 上传/寄存命令面未建模），待附件命令面落地后移除。
  sessionSend: "session/send",
  // @deprecated：host 客户端方法已删（stop 已收敛 v4 stop 命令）。
  // wire case 留兼容（transport bypass 名单仍引用），随旧词整体删除时一并移除。
  sessionStop: "session/stop",
  // @deprecated：host 客户端方法已删（已收敛 v4 cancelBackgroundWork 命令）。
  // wire case 留兼容，随旧词整体删除时一并移除。
  sessionCancelBackgroundTask: "session/cancelBackgroundTask",
  // @deprecated：host 客户端方法已删（v4 forkAssistant 原生 handler 经
  // forkSessionAtMessage 钩子直调 server-operations.forkSession op）。wire case 与
  // fork params/result schema 保留＝op 存活面；fork record 归 v4 原生重写。
  sessionFork: "session/fork",
  sessionCompact: "session/compact",
  sessionGoal: "session/goal",
  sessionClose: "session/close",
  /** 卸载指定目录下的驻留会话（Host 删除受管 worktree 前，docs/git/worktree.md §8.3）。 */
  sessionReleaseUnderDirectory: "session/releaseUnderDirectory",
  // setModel 仍被 quinSessionService 的 desktop 旧链路消费；replayable
  // switchModelConfig 已直接由目标 Environment Registry 解析 Selection。
  sessionSetModel: "session/setModel",
  // replayable facade 的思考深度/模式已收敛 v4 switchModelConfig/
  // switchCollaborationMode；剩余消费 = quinSessionService（desktop 旧链路，随
  // 桌面 v4 UI 收口清零）与 setMode 的 auto 值残留（v4 值域刻意排除 auto）。
  sessionSetThoughtLevel: "session/setThoughtLevel",
  sessionSetMode: "session/setMode",
  workspaceReadPresentation: "workspace/readPresentation",
  workspaceHookTrustGrant: "workspace/hooks/trustGrant",
  // 工作区 MCP 信任闸门的用户授权入口（2026-11-27 闸门落地后的配对方法）。
  // 声明默认 fail-closed，没有这两个方法用户就永远无法批准；inspect 只读审核列表，
  // set 同时承载授权（trusted=true）与撤销 / 拒绝（trusted=false）。
  workspaceMcpTrustInspect: "workspace/mcp/trust/inspect",
  workspaceMcpTrustSet: "workspace/mcp/trust/set",
  // 进程级 Account Provider Config 与 workspace 运行目录分离。
  providerUpdateAccountConfig: "provider/updateAccountConfig",
  workspaceUpdateInteractionPreferences: "workspace/updateInteractionPreferences",
  workspaceUpdateModelIoPreferences: "workspace/updateModelIoPreferences",
  // Off-Peak 工具面门禁是 workspace 级事实（灰度 + 本地/远程），由 host 在 agent 就绪时同步；
  // CLI 对 legacy create/resume 与 v4 冷恢复统一读取。旧 CLI method-not-found → host 降级忽略。
  workspaceUpdateOffPeakToolPolicy: "workspace/updateOffPeakToolPolicy",
  // 动态工作流灰度门禁：同 Off-Peak 的同步模式。
  workspaceUpdateDynamicWorkflowPolicy: "workspace/updateDynamicWorkflowPolicy",
  // LLM 执行面在 CLI，直连不可行；消费仅 services 内部
  // （commit message），待 v4 workspace 查询/命令面覆盖后移除。
  workspaceGenerateText: "workspace/generateText",
  workspaceCancelGenerateText: "workspace/cancelGenerateText",
  providerTestModelConnectivity: "provider/testModelConnectivity",
  // 端点模型探测（FR-3.3）：只读、无状态、超时重发安全。
  providerDiscoverModels: "provider/discoverModels",
  mcpList: "mcp/list",
  mcpReadResource: "mcp/readResource",
  mcpUiOpenInstance: "mcp/uiOpenInstance",
  mcpUiCloseInstance: "mcp/uiCloseInstance",
  mcpUiValidateInstance: "mcp/uiValidateInstance",
  mcpUiSampling: "mcp/uiSampling",
  mcpUiCancelSampling: "mcp/uiCancelSampling",
  mcpUiCallTool: "mcp/uiCallTool",
  mcpUiCancelCall: "mcp/uiCancelCall",
  mcpUiReadResource: "mcp/uiReadResource",
  mcpUiListResources: "mcp/uiListResources",
  mcpUiListResourceTemplates: "mcp/uiListResourceTemplates",
  mcpUiSubscribeResource: "mcp/uiSubscribeResource",
  mcpUiUnsubscribeResource: "mcp/uiUnsubscribeResource",
  // App-Provided Tools：页面工具登记 / 注销，与模型调用的认领 / 回传（信箱投递走 v4 live 增量）。
  mcpUiRegisterAppTools: "mcp/uiRegisterAppTools",
  mcpUiUnregisterAppTools: "mcp/uiUnregisterAppTools",
  mcpUiClaimAppToolCall: "mcp/uiClaimAppToolCall",
  mcpUiResolveAppToolCall: "mcp/uiResolveAppToolCall",
  pluginsList: "plugins/list",
  // 扩展 settings 能力读本插件 user 层有效值（含敏感值）；旧 CLI method-not-found → App 当作不支持。
  pluginsReadUserOptions: "plugins/readUserOptions",
  // 输入框 `@` 面板的 MCP 工具候选项：只在内存里的会话上调插件工具；旧 CLI method-not-found → 不显示这一组。
  pluginsMentionItems: "plugins/mentionItems",
  pluginsReferenceCatalog: "plugins/referenceCatalog",
  pluginsListUiSurfaces: "plugins/listUiSurfaces",
  pluginsReferenceCatalogWithCategory: "plugins/referenceCatalogWithCategory",
  skillsReferenceCatalog: "skills/referenceCatalog",
  // 已保存工作流的 GUI 中枢：workspace 级、无会话。
  workflowsList: "workflows/list",
  workflowsGet: "workflows/get",
  workflowsUpdateMeta: "workflows/updateMeta",
  workflowsDelete: "workflows/delete",
  workflowsRuns: "workflows/runs",
  // 在项目档 / 全局档之间移动同名文件。
  workflowsMove: "workflows/move",
  // 完成卡的「直接保存」与「已保存」判定（docs/dynamic-workflow/transcript-and-notifications.md）：
  // 前者按 runId 从 journal 取脚本落盘，后者回答「这次 run 对应哪个已保存工作流」。
  workflowsSave: "workflows/save",
  workflowsForRun: "workflows/forRun",
  pluginsResolveSuggestedReference: "plugins/resolveSuggestedReference",
  pluginsSetEnabled: "plugins/setEnabled",
  pluginsSetHookTrust: "plugins/setHookTrust",
  pluginsWorkspaceTrust: "plugins/workspaceTrust",
  pluginsOverview: "plugins/overview",
  pluginsMarketplaceAdd: "plugins/marketplace/add",
  pluginsMarketplaceRemove: "plugins/marketplace/remove",
  pluginsMarketplaceUpdate: "plugins/marketplace/update",
  pluginsInstall: "plugins/install",
  pluginsCancelOperation: "plugins/cancelOperation",
  pluginsUninstall: "plugins/uninstall",
  pluginsUpdate: "plugins/update",
  pluginsRestoreBuiltin: "plugins/restoreBuiltin",
  pluginsConfigure: "plugins/configure",
  pluginsResetConfig: "plugins/resetConfig",
  pluginsValidate: "plugins/validate",
  pluginsDescribe: "plugins/describe",
  automationCreate: "automation/create",
  topicResourceRead: "topic/resource/read",
  channelReply: "bot/channel/reply",
  topicResourceCancel: "topic/resource/cancel",
  automationUpdate: "automation/update",
  automationCheckTaskBinding: "automation/checkTaskBinding",
  automationList: "automation/list",
  automationDelete: "automation/delete",
  automationPause: "automation/pause",
  // Off-Peak 会话内创建：与 automation 兄弟并列的独立方法族。
  offPeakCreate: "offPeak/create",
  offPeakList: "offPeak/list",
  // @deprecated：host 消费已清零（quinAgentService 改走 v4/usage/stats）。
  // 仅剩 CLI server 的 wire 兼容 case；随旧词整体删除时一并移除。
  usageStats: "usage/stats",
  // Quin Protocol 对 agent 只暴露 session-first 方法；task 是 UI 投影概念，不能泄露进协议方法名。
  // @deprecated：host 已改走 v4/conversation/usage；后续与 usage/stats 一并移除。
  sessionUsage: "session/usage",
  // 资源管理器：CLI 回报其 MCP 子进程 pid 与插件归属（纯内存，无 I/O），采样在 Host 侧完成。
  processChildProcesses: "process/childProcesses",
  processNetworkCapture: "process/networkCapture",
  interactionRequestPermission: "interaction/requestPermission",
  interactionRequestUserInput: "interaction/requestUserInput",
  interactionRequestProviderRuntimeHeaders: "interaction/requestProviderRuntimeHeaders",
  interactionRequestOfficialMcpAuthHeaders: "interaction/requestOfficialMcpAuthHeaders",
  // browser-use 反向请求由 agent 发起，host 转给 main 中的 CDP executor。
  interactionBrowserList: "interaction/browserList",
  interactionBrowserExecute: "interaction/browserExecute",
} as const;

export type QuinProtocolMethod = (typeof quinProtocolMethods)[keyof typeof quinProtocolMethods];

export const quinProtocolEmptyResultSchema = z.object({}).strict();

// 最新 V4 主链已不再依赖旧版全量方法表；这里仅保留仍被兼容测试和 browser broker
// 消费的最小契约集合，避免重新引入已移除的 legacy 方法。
export const quinProtocolSessionMethodContracts = {
  [quinProtocolMethods.mcpUiOpenInstance]: {
    params: quinMcpUiOpenInstanceParamsSchema,
    result: quinMcpUiOpenInstanceResultSchema,
  },
  [quinProtocolMethods.mcpUiCloseInstance]: {
    params: quinMcpUiCloseInstanceParamsSchema,
    result: quinMcpUiCloseInstanceResultSchema,
  },
  [quinProtocolMethods.mcpUiValidateInstance]: {
    params: quinMcpUiCloseInstanceParamsSchema,
    result: quinMcpUiResourceSubscriptionResultSchema,
  },
  [quinProtocolMethods.workspaceHookTrustGrant]: {
    params: quinWorkspaceHookTrustGrantParamsSchema,
    result: quinWorkspaceHookTrustGrantResultSchema,
  },
  // 工作区 MCP 信任闸门的授权入口：workspace 级、不创建会话（与 hooks 授权同层）。
  [quinProtocolMethods.workspaceMcpTrustInspect]: {
    params: quinWorkspaceMcpTrustInspectParamsSchema,
    result: quinWorkspaceMcpTrustInspectResultSchema,
  },
  [quinProtocolMethods.workspaceMcpTrustSet]: {
    params: quinWorkspaceMcpTrustSetParamsSchema,
    result: quinWorkspaceMcpTrustSetResultSchema,
  },
  [quinProtocolMethods.mcpList]: {
    params: quinMcpListParamsSchema,
    result: quinMcpListResultSchema,
  },
  [quinProtocolMethods.mcpReadResource]: {
    params: quinMcpReadResourceParamsSchema,
    result: quinMcpReadResourceResultSchema,
  },
  [quinProtocolMethods.mcpUiSampling]: {
    params: quinMcpUiSamplingParamsSchema,
    result: quinMcpUiSamplingResultSchema,
  },
  [quinProtocolMethods.mcpUiCancelSampling]: {
    params: quinMcpUiCancelSamplingParamsSchema,
    result: quinMcpUiCancelCallResultSchema,
  },
  [quinProtocolMethods.mcpUiCallTool]: {
    params: quinMcpUiCallToolParamsSchema,
    result: quinMcpUiCallToolResultSchema,
  },
  [quinProtocolMethods.mcpUiCancelCall]: {
    params: quinMcpUiCancelCallParamsSchema,
    result: quinMcpUiCancelCallResultSchema,
  },
  [quinProtocolMethods.mcpUiReadResource]: {
    params: quinMcpUiReadResourceParamsSchema,
    result: quinMcpUiReadResourceResultSchema,
  },
  [quinProtocolMethods.mcpUiListResources]: {
    params: quinMcpUiListResourcesParamsSchema,
    result: quinMcpUiListResourcesResultSchema,
  },
  [quinProtocolMethods.mcpUiListResourceTemplates]: {
    params: quinMcpUiListResourcesParamsSchema,
    result: quinMcpUiListResourceTemplatesResultSchema,
  },
  [quinProtocolMethods.mcpUiSubscribeResource]: {
    params: quinMcpUiResourceSubscriptionParamsSchema,
    result: quinMcpUiResourceSubscriptionResultSchema,
  },
  [quinProtocolMethods.mcpUiUnsubscribeResource]: {
    params: quinMcpUiResourceSubscriptionParamsSchema,
    result: quinMcpUiResourceSubscriptionResultSchema,
  },
  [quinProtocolMethods.mcpUiRegisterAppTools]: {
    params: quinMcpUiRegisterAppToolsParamsSchema,
    result: quinMcpUiRegisterAppToolsResultSchema,
  },
  [quinProtocolMethods.mcpUiUnregisterAppTools]: {
    params: quinMcpUiUnregisterAppToolsParamsSchema,
    result: quinMcpUiUnregisterAppToolsResultSchema,
  },
  [quinProtocolMethods.mcpUiClaimAppToolCall]: {
    params: quinMcpUiClaimAppToolCallParamsSchema,
    result: quinMcpUiAppToolAcceptedResultSchema,
  },
  [quinProtocolMethods.mcpUiResolveAppToolCall]: {
    params: quinMcpUiResolveAppToolCallParamsSchema,
    result: quinMcpUiAppToolAcceptedResultSchema,
  },
  [quinProtocolMethods.interactionBrowserList]: {
    params: quinBrowserListParamsSchema,
    result: quinBrowserListResultSchema,
  },
  [quinProtocolMethods.interactionBrowserExecute]: {
    params: quinBrowserExecuteParamsSchema,
    result: quinBrowserExecuteResultSchema,
  },
} as const satisfies Partial<
  Record<QuinProtocolMethod, { params: z.ZodTypeAny; result: z.ZodTypeAny }>
>;

export type QuinProtocolSessionMethodContract =
  (typeof quinProtocolSessionMethodContracts)[keyof typeof quinProtocolSessionMethodContracts];

/** 仅存储准备子进程的私有控制帧，原始路径不进入业务事件或遥测。 */
export const quinStoragePreparationFrameSchema = z.discriminatedUnion("method", [
  z
    .object({
      method: z.literal("startup/storagePath"),
      params: z.object({ path: z.string().min(1).max(32768) }).strict(),
    })
    .strict(),
  z
    .object({
      method: z.literal("startup/storagePrepared"),
      params: z.object({}).strict(),
    })
    .strict(),
  z
    .object({
      method: z.literal("startup/storageState"),
      params: quinStorageStartupStateSchema,
    })
    .strict(),
]);
export const quinStoragePathReadySchema = z
  .object({
    method: z.literal("startup/storagePathReady"),
    reuse: z.boolean().optional(),
  })
  .strict();

// 桌面本地 TTFT 的严格事实合同；检查点不能替代实际内容帧。
export { localTtftFactsSchema } from "../localTtft.js";
// 群来源由可信 Host 注入，V4 命令与持久化输入使用相同运行时校验。
export {
  botIdentitySchema,
  botTopicInputMessageSchema,
  botGroupInputSourceSchema,
  type BotGroupInputSource,
} from "../bots.js";
export {
  botTopicContextSchema,
  botTopicMessageSchema,
  type BotTopicHistoryBatch,
  type BotTopicMessage,
} from "../bots.js";

// Session 运行实例生命周期；不同于 session/stop（停止生成）。
export const sessionLifecycleParamsSchema = z.object({ sessionId: z.string().min(1) }).strict();
export const sessionLifecycleActivationParamsSchema = sessionLifecycleParamsSchema.extend({
  workspace: quinWorkspaceRefSchema.optional(),
});
export const sessionLifecycleStateSchema = z.enum([
  "unloaded",
  "starting",
  "ready",
  "stopping",
  "faulted",
]);
export const sessionLifecycleOperationSchema = z.enum(["ensureReady", "stop", "restart"]);
export const sessionLifecycleFailureSchema = z
  .object({
    operation: sessionLifecycleOperationSchema,
    code: z.string(),
    message: z.string(),
  })
  .strict();
export const sessionLifecycleSnapshotSchema = z
  .object({
    sessionId: z.string().min(1),
    state: sessionLifecycleStateSchema,
    generation: z.number().int().nonnegative().default(0),
    revision: z.number().int().nonnegative().default(0),
    lastError: sessionLifecycleFailureSchema.nullable(),
  })
  .strict();
export const sessionLifecycleResultSchema = z.object({ completed: z.literal(true) }).strict();
export type SessionLifecycleState = z.infer<typeof sessionLifecycleStateSchema>;
export type SessionLifecycleOperation = z.infer<typeof sessionLifecycleOperationSchema>;
export type SessionLifecycleFailure = z.infer<typeof sessionLifecycleFailureSchema>;
export type SessionLifecycleSnapshot = z.infer<typeof sessionLifecycleSnapshotSchema>;

// 扩展进程的 App → CLI 只读查询契约（plugin-host-queries），与上游同构地从协议索引转出。
export * from "./plugin-host-queries/contract.js";
