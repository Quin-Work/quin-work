import {
  CoreErrorType,
  createChildTraceContext,
  createCoreError,
  createRootTraceContext,
  getCurrentTraceContext,
  toolSearchNameForMode,
  traceContextToLogContext,
  type SessionEvent,
} from "@quin/contracts";
import {
  OFFICIAL_CUA_FRAME_MODEL_CONTENT_PROTECTION,
  attestOfficialCuaFrameContent,
} from "@quin/cua/frame-contract";
import {
  normalizeToolExecutionInput,
  prepareInitialToolExecutionInput,
} from "../input-normalization.js";
import { hasOfficialCuaFrameAuthority } from "../../mcp/image-normalization.js";
import type { SkillTelemetryMetadata } from "@quin/contracts";
import type { ToolExecutionContext, ToolExecutionResult } from "../types.js";
import type { ToolEntry } from "../types.js";
import type { BackgroundTaskTracker } from "./background-tasks.js";
import {
  createErrorResult,
  createPermissionErrorResult,
  createToolHandlerFailureError,
  isToolHandlerFailure,
  isToolHandlerFailureError,
} from "./errors.js";
import { emitToolCallError, emitToolCallResult, emitToolCallStarted } from "./events.js";
import {
  formatHookAdditionalContexts,
  runPostToolUseFailureHooks,
  runPostToolUseHooks,
  runPreToolUseHooks,
} from "./hook-flow.js";
import { resolveToolCallCapabilityFlags } from "./permission-capability.js";
import { resolveToolPermission } from "./permission-flow.js";
import { snapshotPermissionInput } from "./permission-input.js";
import { buildToolInputResolutionContext } from "./permission-input-adjustments.js";
import { createMcpToolDisplay, createToolResultDisplay } from "./result-display.js";
import { appendHookAdditionalContexts, serializeOutput } from "./result-serialization.js";
import {
  ToolDeadline,
  createInputPreemptionSlot,
  executeWithTimeout,
  linkAbortSignal,
  observeToolAdmissionClock,
  resolveTimeoutMs,
} from "./timeout.js";
import { createToolModelStatusSink, withDefaultToolModelStatusSink } from "./model-status-sink.js";
import {
  withAutomationCreateLimitTurnStop,
  withPlanExitDeniedTurnStop,
  withTerminalToolTurnStop,
  withWorkflowRefineDeniedFollowUp,
} from "./turn-control.js";
import { mergeToolExecutionTelemetry, readToolExecutionTelemetry } from "../handlers/tool-perf.js";
import type { ToolExecuteOptions, ToolExecutorDeps } from "./types.js";
import {
  createUnparsedToolInputError,
  validateHookUpdatedInput,
  validateInitialModelToolInput,
  validateOutput,
} from "./validation.js";
import type { ExecutableToolCall } from "../types.js";
import { resolveEmbeddedSearchBranchCapability } from "../../embedded-search/capability.js";
import { resolveToolEntryModelContract } from "../model-contract.js";
import { resolveDeferredToolCall } from "../deferred-call.js";

const UNDISCOVERED_TOOL_SCHEMA_EXPLANATION =
  "\n\nThis tool's schema was not sent to the API — it was not in the discovered-tool set derived from message history. " +
  "Without the schema in your prompt, typed parameters (arrays, numbers, booleans) get emitted as strings and the client-side parser rejects them. ";

export async function executeToolCall(
  deps: ToolExecutorDeps,
  backgroundTasks: BackgroundTaskTracker,
  toolCall: ExecutableToolCall,
  options?: ToolExecuteOptions,
): Promise<ToolExecutionResult> {
  // 模型调用是包装时，执行身份在此一次性解包；失败保持包装身份，不触发目标生命周期。
  const admission = resolveDeferredToolCall(toolCall, options?.toolSearch, deps.registry);
  if (admission.error) {
    const result = createErrorResult(admission.call, admission.error);
    await emitToolCallError(
      deps,
      toolCall.id,
      options?.traceContext ??
        deps.traceContext ??
        createRootTraceContext({ sessionId: deps.sessionId, turnId: deps.turnId }),
      deps.turnId,
      result.error,
    );
    return result;
  }
  // 历史只保存一份原始目标参数；执行/Hook 可修改的对象在执行入口独立复制。
  const admittedCall = admission.call.modelCallWrapper
    ? { ...admission.call, input: structuredClone(admission.call.input) }
    : admission.call;
  const totalStartedAt = Date.now();
  return executeToolCallImpl(deps, backgroundTasks, admittedCall, totalStartedAt, options);
}

async function executeToolCallImpl(
  deps: ToolExecutorDeps,
  backgroundTasks: BackgroundTaskTracker,
  toolCall: ExecutableToolCall,
  totalStartedAt: number,
  options?: ToolExecuteOptions,
): Promise<ToolExecutionResult> {
  const fileMutations: NonNullable<ToolExecutionResult["fileMutations"]> = [];
  const pendingFileIO = new Set<Promise<unknown>>();
  const parentTraceContext =
    options?.traceContext ??
    getCurrentTraceContext() ??
    deps.traceContext ??
    createRootTraceContext({ sessionId: deps.sessionId, turnId: deps.turnId });
  const emptyToolName = isEmptyToolName(toolCall.name);
  const registeredEntry = emptyToolName ? undefined : deps.registry.get(toolCall.name);
  const model = options?.model ?? deps.model;
  let entry = registeredEntry
    ? resolveToolEntryModelContract(registeredEntry, {
        model,
      })
    : undefined;
  // 本 step 没有的 MCP 工具交给 runtime 晚到解析（server 在 step 之后连上，或仍在首次连接）。
  // 解析出错只记日志、按未注册处理，不能因此中断同批的其它调用。
  if (!entry && !emptyToolName && deps.resolveUnregisteredTool) {
    try {
      const late = await deps.resolveUnregisteredTool(toolCall.name, {
        ...(options?.signal ? { signal: options.signal } : {}),
      });
      if (late) entry = resolveToolEntryModelContract(late, { model });
    } catch (error) {
      if (options?.signal?.aborted) throw error;
      deps.logger?.warn("Unregistered tool resolution failed", {
        event: "tool.call.late_resolution_failed",
        module: "core.tool.executor",
        error: error instanceof Error ? error.message : String(error),
        toolCallId: toolCall.id,
        toolName: toolCall.name,
      });
    }
  }
  const canonicalToolCall =
    entry && toolCall.name !== entry.metadata.name
      ? { ...toolCall, name: entry.metadata.name }
      : toolCall;
  const traceContext = createChildTraceContext(parentTraceContext, {
    sessionId: deps.sessionId,
    turnId: deps.turnId,
    attributes: {
      toolCallId: canonicalToolCall.id,
      toolName: canonicalToolCall.name,
    },
  });
  const traceId = traceContext.traceId;
  const turnId = traceContext.turnId ?? deps.turnId;

  if (!entry) {
    const result = createErrorResult(
      toolCall,
      createCoreError(
        CoreErrorType.ToolNotFound,
        emptyToolName
          ? "Model returned an invalid tool call: tool name is empty."
          : `Tool not found: ${toolCall.name}`,
        {
          context: { toolCallId: toolCall.id, toolName: toolCall.name },
          recoverable: false,
        },
      ),
    );
    // 空名在 admission 阶段停止会让模型永远收不到配对结果。复用
    // registry-miss 生命周期，provider 内容严格保留模型返回的原始名称（含空白名称）。
    // 非空的未知工具名只发 `Tool not found: X` 时没有 tool_use_error 包装。
    // 未注册的工具附上可行动后缀（Grep/Glob 被禁、子代理内置工具、大小写写错），
    // 模型据此换工具而不是重复同一个调用。
    const reason = deps.describeUnavailableTool?.(toolCall.name, model) ?? "";
    result.modelContent = `<tool_use_error>Error: No such tool available: ${toolCall.name}${reason}</tool_use_error>`;
    // registry miss 发生在 handler/ToolCallStarted 之前；旧代码只把失败
    // 返回给 provider，没有发布 ToolCallError，V4 tool row 因而永久停在 inputStreaming。
    await emitToolCallError(deps, toolCall.id, traceContext, turnId, result.error);
    deps.logger?.warn("Tool call rejected because the tool is not registered", {
      ...traceContextToLogContext(traceContext),
      event: "tool.call.not_found",
      module: "core.tool.executor",
      status: "failed",
      toolCallId: toolCall.id,
      toolName: toolCall.name,
    });
    return result;
  }

  let lifetime: ReturnType<NonNullable<ToolEntry["retainExecution"]>> | undefined;
  try {
    lifetime = entry.retainExecution?.(canonicalToolCall.id);
  } catch (error) {
    const result = createErrorResult(
      canonicalToolCall,
      createCoreError(
        CoreErrorType.ToolCancelled,
        error instanceof Error ? error.message : "Tool instance is unavailable",
      ),
    );
    await emitToolCallError(deps, canonicalToolCall.id, traceContext, turnId, result.error);
    return result;
  }
  if (lifetime)
    options = {
      ...options,
      signal: options?.signal
        ? AbortSignal.any([options.signal, lifetime.signal])
        : lifetime.signal,
    };
  try {
    const mode = deps.getMode();

    if (options?.signal?.aborted) {
      const result = createErrorResult(
        canonicalToolCall,
        createCoreError(CoreErrorType.ToolCancelled, "Tool execution cancelled"),
      );
      return result;
    }

    const preparedInitialInput = prepareInitialToolExecutionInput({
      entry,
      input: canonicalToolCall.input,
      logger: deps.logger,
    });
    let executionInput = preparedInitialInput.input;
    const search = options?.toolSearch;
    const inputSchema = entry.inputSchema;
    // 入参不是合法 JSON 时先返回这个错误，不再按 {} 做 schema 校验（工具存在才到这里，未知工具仍先报未知）。
    const initialInputValidation =
      createUnparsedToolInputError(canonicalToolCall.name, canonicalToolCall.input) ??
      validateInitialModelToolInput(
        executionInput,
        entry,
        preparedInitialInput.runtimeValidationIssues,
        // 延迟 schema 未加载只提供纠错提示，不增加工具执行拒绝条件；只在校验失败时生成。
        // 原提示省略了类型退化原因；完整解释与 schema 一并提供，避免只引导盲目重试。
        // 修复原因：这段提示原来接在 `</tool_use_error>` 之后，落在包装外面；它属于这次校验错误，
        // 现在作为错误正文的一部分放在包装之内。
        () =>
          search?.enabled &&
          !search.discovered.has(canonicalToolCall.name) &&
          search.catalog.some((tool) => tool.name === canonicalToolCall.name && tool.deferred)
            ? UNDISCOVERED_TOOL_SCHEMA_EXPLANATION +
              `Load the tool first: call ${toolSearchNameForMode(search.mode)} with query "select:${canonicalToolCall.name}", then retry this call. ` +
              `For reference, this tool's input schema is: ${JSON.stringify(inputSchema)}` +
              (search.mode === "local"
                ? `\nCall DeferredToolCall with {name: "${canonicalToolCall.name}", input: {...}}.`
                : "")
            : "",
      );
    if (initialInputValidation) {
      const result = createErrorResult(canonicalToolCall, initialInputValidation);
      // schema 失败与 registry miss 同属 handler/ToolCallStarted 之前的早退；旧代码
      // 只把失败回灌模型，没有发布 ToolCallError，V4 tool row 因而在整个 turn 里停在
      // inputStreaming（CreateWorkflow 卡持续显示「正在编写工作流」），模型重试后又叠一张。
      await emitToolCallError(deps, canonicalToolCall.id, traceContext, turnId, result.error);
      return result;
    }

    const toolInputValidation = entry.validateInput?.(executionInput, {
      runtimeTaskRegistry: deps.runtimeTaskRegistry,
      executionPort: deps.executionPort,
      // 与下面权限匹配复用同一个 shell 选择：Bash 的 validateInput 要按实际方言判断入参语义。
      bashShellSelection: deps.getBashShellSelection?.() ?? deps.bashShellSelection,
    });
    if (toolInputValidation && isToolHandlerFailure(toolInputValidation)) {
      // tool-specific 语义校验原先只能放在 handler，导致无效调用仍先执行
      // PreToolUse、权限和 failure hook；语义校验必须在 hook 前结束。
      const result = createErrorResult(
        canonicalToolCall,
        createToolHandlerFailureError(canonicalToolCall, toolInputValidation),
      );
      await emitToolCallError(deps, canonicalToolCall.id, traceContext, turnId, result.error);
      // 工具专属校验以普通失败结果返回，不走 handler 执行的 try/catch 失败收口。
      return result;
    }

    // 归一化：把模型发出的入参换成「将要发生的执行事实」。位置刻意在 hook **之前**——此后
    // hook、权限规则、确认窗载荷、prepareApproval 与 handler 读的都是同一份输入，于是
    // 「策略看得到真正的脚本」「跨版本可见」「确认与执行同字节」三件事一次到位。
    if (entry.resolveInput) {
      const resolution = await entry.resolveInput(
        executionInput,
        buildToolInputResolutionContext(deps),
      );
      if (isToolHandlerFailure(resolution)) {
        // 与 validateInput 同一条生命周期出口：解析不出来是模型该立刻拿回去修的东西，
        // 不该先弹一次注定失败的确认窗。
        const result = createErrorResult(
          canonicalToolCall,
          createToolHandlerFailureError(canonicalToolCall, resolution),
        );
        await emitToolCallError(deps, canonicalToolCall.id, traceContext, turnId, result.error);
        return result;
      }
      executionInput = resolution.input;
    }

    const preToolHookResult = await runPreToolUseHooks(
      deps,
      canonicalToolCall,
      executionInput,
      entry,
      mode,
      traceContext,
      options?.signal,
    );
    if (preToolHookResult.permissionBehavior === "deny" || preToolHookResult.preventContinuation) {
      const result = appendPreToolAdditionalContextsToErrorResult(
        withPlanExitDeniedTurnStop(
          createPermissionErrorResult(
            canonicalToolCall,
            preToolHookResult.hookPermissionDecisionReason ??
              preToolHookResult.stopReason ??
              "Blocked by PreToolUse hook",
            {
              decision: "deny",
              mode,
              reason:
                preToolHookResult.hookPermissionDecisionReason ?? preToolHookResult.stopReason,
              source: "hook.PreToolUse",
            },
          ),
          {
            mode,
            planEnabled: deps.sessionModePort?.isPlanEnabled?.(),
            toolName: canonicalToolCall.name,
          },
        ),
        preToolHookResult.additionalContexts,
      );
      return result;
    }
    if (preToolHookResult.updatedInput !== undefined) {
      executionInput = normalizeToolExecutionInput({
        entry,
        input: preToolHookResult.updatedInput,
        logger: deps.logger,
        source: "hook",
      });
      const hookInputValidation = validateHookUpdatedInput(executionInput, entry);
      if (hookInputValidation) {
        // Hook 修改后的输入校验失败会在 handler 前直接返回，旧分支没有走
        // PreToolUse context 的统一追加逻辑，导致模型只看到 schema error，看不到 Hook
        // 已产生的诊断上下文；与 deny、permission-deny 的提前失败契约不一致。
        const result = appendPreToolAdditionalContextsToErrorResult(
          createErrorResult(canonicalToolCall, hookInputValidation),
          preToolHookResult.additionalContexts,
        );
        return result;
      }
    }

    // Shell 已由 session owner 固定；匹配和执行复用同一选择，不为不存在的热切换再建快照。
    const bashShellSelection = deps.getBashShellSelection?.() ?? deps.bashShellSelection;
    const guardedWorkingDirectory = mode === "guarded" ? deps.getWorkingDirectory() : undefined;
    if (mode === "guarded") executionInput = snapshotPermissionInput(executionInput);
    const permissionResult = await resolveToolPermission(
      deps,
      canonicalToolCall,
      entry,
      executionInput,
      preToolHookResult,
      mode,
      traceContext,
      options?.signal,
      {
        mode,
        bashShellSelection,
        ...(guardedWorkingDirectory === undefined
          ? {}
          : { workingDirectory: guardedWorkingDirectory }),
      },
    );
    if (!permissionResult.allowed) {
      const result = appendPreToolAdditionalContextsToErrorResult(
        withWorkflowRefineDeniedFollowUp(
          withPlanExitDeniedTurnStop(permissionResult.result, {
            mode,
            planEnabled: deps.sessionModePort?.isPlanEnabled?.(),
            toolName: canonicalToolCall.name,
          }),
          { toolName: canonicalToolCall.name },
        ),
        preToolHookResult.additionalContexts,
      );
      return result;
    }
    executionInput = permissionResult.executionInput;
    const permissionWaitMs = permissionResult.permissionWaitMs;
    const inputAdjustments = permissionResult.inputAdjustments;

    const startTime = Date.now();
    // 按**执行入参**解析一次副作用旗标（Bash 的只读命令判定就在这里落定），随 ToolCallStarted 发出：
    // 事件先于 handler，所以订阅者（dynamic-workflow driver 的导入缓存关门）在第一个字节落盘前就知道。
    await emitToolCallStarted(
      deps,
      canonicalToolCall,
      traceContext,
      turnId,
      startTime,
      createMcpToolDisplay(entry.metadata.mcpPresentation),
      resolveToolCallCapabilityFlags(deps, entry, executionInput),
    );

    deps.logger?.info("Tool call started", {
      ...traceContextToLogContext(traceContext),
      event: "tool.call.started",
      module: "core.tool.executor",
      status: "started",
      toolCallId: canonicalToolCall.id,
      toolName: canonicalToolCall.name,
    });

    const timeoutMs = resolveTimeoutMs(entry, executionInput, deps.defaultTimeoutMs, {
      model,
    });
    const executionAbortController = new AbortController();
    const unlinkParentAbort = linkAbortSignal(options?.signal, executionAbortController);
    // 可暂停的 deadline：本次调用内部的模型请求在准入闸门前排队时暂停计时。排队的两端
    // 以本 toolCallId 的 ModelNetworkStatus 会话事件到达，所以在事件出口拦一层即可，handler 无感。
    const deadline = new ToolDeadline(timeoutMs);
    const emitEvent =
      deps.emitEvent === undefined
        ? undefined
        : async (event: SessionEvent): Promise<void> => {
            observeToolAdmissionClock(event, canonicalToolCall.id, deadline);
            await deps.emitEvent(event);
          };
    let readFileStateMetadata: ToolExecutionResult["readFileStateMetadata"];
    let skillTelemetryMetadata: SkillTelemetryMetadata | undefined;

    try {
      const model = options?.model ?? deps.model;
      const embeddedSearchDecision = resolveEmbeddedSearchBranchCapability({
        bashAvailable: deps.registry.has("Bash"),
      });
      // 工具只拿到 register；带 decide 的接管点留在 executor，交给 executeWithTimeout。
      const inputPreemption = createInputPreemptionSlot();
      const context: ToolExecutionContext = {
        toolCallId: canonicalToolCall.id,
        toolSearch: options?.toolSearch,
        automationTurn: options?.automationTurn,
        automationId: options?.automationId,
        offPeakTurn: options?.offPeakTurn,
        traceContext,
        traceId,
        spanId: traceContext.spanId,
        parentSpanId: traceContext.parentSpanId,
        abortSignal: executionAbortController.signal,
        inputPreemption,
        backgroundTaskControlPort: deps.backgroundTaskControlPort,
        emitEvent,
        executionPort: deps.executionPort,
        browserControlPort: deps.browserControlPort,
        browserDocumentationRoot: deps.browserDocumentationRoot,
        fileSystemPort: deps.fileSystemPort,
        trackFileMutation: (operation) => {
          // 先登记再进入 IO；取消/工具事件失败也必须等待已提交的写入结束。
          const pending = Promise.resolve().then(operation);
          pendingFileIO.add(pending);
          void pending.then(
            () => pendingFileIO.delete(pending),
            () => pendingFileIO.delete(pending),
          );
          return pending;
        },
        recordFileMutation: (mutation) => {
          fileMutations.push(mutation);
          options?.onFileMutation?.(canonicalToolCall.id, canonicalToolCall.name, mutation);
        },
        httpClientPort: deps.httpClientPort,
        imageProcessorPort: deps.imageProcessorPort,
        imageGenerationPort: deps.imageGenerationPort,
        videoGenerationPort: deps.videoGenerationPort,
        speechGenerationPort: deps.speechGenerationPort,
        transcriptionPort: deps.transcriptionPort,
        pdfDocumentPort: deps.pdfDocumentPort,
        // 工具内部的模型请求默认把状态事件发进会话：deadline 暂停与 driver 相位都靠这条流。
        model: withDefaultToolModelStatusSink(
          model,
          createToolModelStatusSink({ emitEvent, sessionId: deps.sessionId, turnId, traceId }),
        ),
        subagentModelOverride: options?.subagentModelOverride,
        embeddedSearch: {
          ...(deps.embeddedSearchBackend ? { backend: deps.embeddedSearchBackend } : {}),
          enabled: embeddedSearchDecision?.useEmbeddedSearchBranch ?? false,
          ...(deps.nativeSearchEnhancementsEnabled === false ? { findAndGrepEnabled: false } : {}),
        },
        skillPort: deps.skillPort,
        subagentPort: deps.subagentPort,
        coordinatorResponsePort: deps.coordinatorResponsePort,
        workflowSubmitPort: deps.workflowSubmitPort,
        workflowEscalatePort: deps.workflowEscalatePort,
        webSearchBudget: deps.webSearchBudget,
        artifactStore: deps.artifactStore,
        sessionControl: deps.sessionControl,
        automationPort: deps.automationPort,
        offPeakPort: deps.offPeakPort,
        topicResourcePort: deps.topicResourcePort,
        // 端口存在只表示客户端装得下插件市场；本轮没有该能力位时不下发，handler 因此 fail-closed。
        pluginDiscoveryPort: options?.pluginDiscoveryUi ? deps.pluginDiscoveryPort : undefined,
        sessionStore: deps.sessionStore,
        sessionModePort: deps.sessionModePort,
        workflowPort: deps.workflowPort,
        dynamicWorkflowRunPort: deps.dynamicWorkflowRunPort,
        dynamicWorkflowSnippetPort: deps.dynamicWorkflowSnippetPort,
        modelCatalogPort: deps.modelCatalogPort,
        runtimeTaskRegistry: deps.runtimeTaskRegistry,
        readFileState: deps.readFileState,
        recordReadFileStateMetadata: (metadata) => {
          // 修复原因：part 在工具开始前按声明顺序落盘、完成时原地更新；工具结果返回的先后也不等于
          // 写入先后（handler 写入之后还有序列化、hook、结果事件等异步步骤）。冷恢复按这两种顺序重放
          // 快照，并行工具会选错视图。工具写 live 状态后同步调用这里，此刻取号就是 live 的写入顺序。
          readFileStateMetadata = {
            ...metadata,
            snapshotIndex: deps.nextReadFileStateSnapshotIndex(),
          };
        },
        recordSkillTelemetryMetadata: (metadata) => {
          skillTelemetryMetadata = metadata;
        },
        bashShellSelection,
        setWorkingDirectory: deps.setWorkingDirectory,
        workingDirectory: guardedWorkingDirectory ?? deps.getWorkingDirectory(),
        workspaceRoot: deps.getWorkspaceRoot(),
        workspaceIdentity: deps.workspaceIdentity,
        remoteSessionId: deps.remoteSessionId,
        clientMode: deps.clientMode,
        deliveryKind: deps.deliveryKind,
        memoryRoot: deps.getMemoryRoot?.(),
        runtimeScope: deps.runtimeScope,
        providerVisibleToolNames: deps.registry
          .list()
          .filter((name) => deps.registry.getMetadata(name)?.providerVisible !== false),
        sessionId: deps.sessionId,
        turnId,
        ...(inputAdjustments === undefined ? {} : { inputAdjustments }),
      };

      const output = await executeWithTimeout(
        entry.handler,
        executionInput,
        context,
        deadline,
        executionAbortController,
        entry,
        inputPreemption,
      );
      const durationMs = Date.now() - startTime;
      if (isToolHandlerFailure(output)) {
        // handler 用返回值表达可预期业务失败；这里只转换到既有异常控制流，
        // 继续复用原来的 failure hook、事件和日志，不引入第二套执行生命周期。
        throw createToolHandlerFailureError(canonicalToolCall, output);
      }
      validateOutput(output, entry);
      // node_repl 同时承载 Browser Use 与 CUA，不能在注册时把整个 server 标成 official。
      // CUA SDK 结果带 producer integrity metadata 时，才为本次序列化临时打开原子帧保护；
      // 否则通用 resultBudget 会截断/重排 image_ref，或非 authority 路径会把引用剥掉。
      const modelOutputEntry = resolveModelOutputEntry(entry, output);
      let serialization = await serializeOutput(
        deps,
        output,
        modelOutputEntry,
        traceContext,
        canonicalToolCall.id,
        executionAbortController.signal,
      );
      const postToolHookResult = await runPostToolUseHooks(
        deps,
        canonicalToolCall,
        executionInput,
        output,
        serialization.artifactPath,
        traceContext,
        options?.signal,
      );
      serialization = appendHookAdditionalContexts(
        serialization,
        [...preToolHookResult.additionalContexts, ...postToolHookResult.additionalContexts],
        modelOutputEntry,
      );
      const display = createToolResultDisplay(canonicalToolCall.name, output, {
        mcp: entry.metadata.mcpPresentation,
        officialCua: entry.modelContentProtection === OFFICIAL_CUA_FRAME_MODEL_CONTENT_PROTECTION,
      });
      const perf = mergeToolExecutionTelemetry(readToolExecutionTelemetry(output), {
        permissionWaitMs,
        // totalMs 是用户感知的工具生命周期：registry lookup、校验、Hook、权限等待、
        // handler、序列化与 PostToolUse。durationMs 继续只表示 handler 主执行段。
        totalMs: Date.now() - totalStartedAt,
      });

      const finalModelContent = serialization.modelContent ?? serialization.content;
      const modelContentProtection = modelOutputEntry.modelContentProtection
        ? attestOfficialCuaFrameContent(finalModelContent, modelOutputEntry.modelContentProtection)
        : undefined;
      if (
        modelOutputEntry.modelContentProtection &&
        Array.isArray(finalModelContent) &&
        finalModelContent.some((block) => block.type === "image") &&
        !modelContentProtection
      ) {
        throw createCoreError(
          CoreErrorType.ToolExecutionFailed,
          "Official CUA frame failed final model-content attestation",
          { recoverable: true },
        );
      }

      const result: ToolExecutionResult = withTerminalToolTurnStop(
        {
          toolCallId: canonicalToolCall.id,
          toolName: canonicalToolCall.name,
          success: true,
          output,
          display,
          modelContent: finalModelContent,
          ...(readFileStateMetadata ? { readFileStateMetadata } : {}),
          performance: perf,
          serialization,
          durationMs,
          startedAt: new Date(startTime),
          completedAt: new Date(),
        },
        { entry },
      );

      await emitToolCallResult(
        deps,
        canonicalToolCall,
        traceContext,
        turnId,
        serialization,
        durationMs,
        display,
        perf,
        skillTelemetryMetadata,
      );

      await backgroundTasks.trackBackgroundTask(canonicalToolCall, output, traceContext, turnId);

      deps.logger?.info("Tool call completed", {
        ...traceContextToLogContext(traceContext),
        durationMs,
        event: "tool.call.completed",
        module: "core.tool.executor",
        status: "completed",
        toolCallId: canonicalToolCall.id,
        toolName: canonicalToolCall.name,
      });

      return fileMutations.length ? { ...result, fileMutations } : result;
    } catch (error) {
      // Stop 可能先于不可取消的系统写入返回；先结算在途 IO，错误结果才包含完整副作用。
      await Promise.allSettled(pendingFileIO);
      const durationMs = Date.now() - startTime;
      const failureHookResult = await runPostToolUseFailureHooks(
        deps,
        canonicalToolCall,
        executionInput,
        error,
        traceContext,
        options?.signal,
      );
      let result = createErrorResult(
        canonicalToolCall,
        error instanceof Error ? error : new Error(String(error)),
        durationMs,
      );
      const baseModelContent = result.error
        ? isToolHandlerFailureError(error) && typeof result.modelContent === "string"
          ? result.modelContent
          : result.error.message
        : undefined;
      if (failureHookResult.additionalContexts.length > 0 && baseModelContent) {
        result.modelContent = [
          baseModelContent,
          formatHookAdditionalContexts([
            ...preToolHookResult.additionalContexts,
            ...failureHookResult.additionalContexts,
          ]),
        ].join("\n\n");
      } else if (preToolHookResult.additionalContexts.length > 0 && baseModelContent) {
        result.modelContent = [
          baseModelContent,
          formatHookAdditionalContexts(preToolHookResult.additionalContexts),
        ].join("\n\n");
      }
      result = withAutomationCreateLimitTurnStop(result, {
        error,
        toolName: canonicalToolCall.name,
      });

      // Skill 已解析成功后，serialize/post_hook 仍可能失败；错误事件也要保留
      // resolved metadata，否则失败的 Skill agent_step 无法归因到具体 skill。
      await emitToolCallError(
        deps,
        canonicalToolCall.id,
        traceContext,
        turnId,
        result.error,
        skillTelemetryMetadata,
      );

      deps.logger?.error(
        "Tool call failed",
        error instanceof Error ? error : new Error(String(error)),
        {
          ...traceContextToLogContext(traceContext),
          durationMs,
          event: "tool.call.failed",
          module: "core.tool.executor",
          status: "failed",
          toolCallId: canonicalToolCall.id,
          toolName: canonicalToolCall.name,
        },
      );

      return fileMutations.length ? { ...result, fileMutations } : result;
    } finally {
      await Promise.allSettled(pendingFileIO);
      unlinkParentAbort();
    }
  } finally {
    lifetime?.release();
  }
}

function resolveModelOutputEntry(entry: ToolEntry, output: unknown): ToolEntry {
  const isSharedNodeRepl =
    entry.metadata.name === "mcp__node_repl__js" ||
    entry.metadata.mcpPresentation?.serverName === "node_repl";
  if (
    entry.modelContentProtection === OFFICIAL_CUA_FRAME_MODEL_CONTENT_PROTECTION ||
    !isSharedNodeRepl ||
    !hasOfficialCuaFrameAuthority(output)
  ) {
    return entry;
  }
  return {
    ...entry,
    modelContentProtection: OFFICIAL_CUA_FRAME_MODEL_CONTENT_PROTECTION,
    resultBudget: {
      ...entry.resultBudget,
      maxInlineBytes: Math.max(entry.resultBudget.maxInlineBytes, 256 * 1024),
      maxModelBytes: Math.max(entry.resultBudget.maxModelBytes, 256 * 1024),
      strategy: "truncate",
      preview: { direction: "head" },
    },
  };
}

function isEmptyToolName(toolName: string): boolean {
  return toolName.trim().length === 0;
}

function appendPreToolAdditionalContextsToErrorResult(
  result: ToolExecutionResult,
  additionalContexts: string[],
): ToolExecutionResult {
  if (result.success || !result.error || additionalContexts.length === 0) return result;

  // PreToolUse deny 和权限拒绝会在 handler 前提前返回，旧逻辑只在 handler 的
  // 成功/异常路径追加 context，导致 Hook 明明返回了 additionalContext，模型却看不到。
  const baseModelContent =
    typeof result.modelContent === "string" ? result.modelContent : result.error.message;
  return {
    ...result,
    modelContent: [baseModelContent, formatHookAdditionalContexts(additionalContexts)].join("\n\n"),
  };
}
