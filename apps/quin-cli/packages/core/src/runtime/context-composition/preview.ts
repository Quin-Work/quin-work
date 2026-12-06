// 草稿预演：按所查模型模拟「下一个请求」，在 entries 的副本上走一遍请求准备，再用同一分类函数出数。
// 规格：apps/quin-cli/docs/design/v2/model/context-composition.md §3.5。
//
// 一致性来源：请求前公告不在这里另写一份，而是与真实请求共用
// methods/context-refresh.ts 的 buildRequestAnnouncements（agent listing → 计划退出 →
// runtime mode → todo → output style → ToolSearch），顺序与触发条件都是同一份代码。
//
// Quin 与上游 preview.ts 的唯一结构性差异：上游把环境、模型、日期、Git 会话上下文、指令文件、
// Memory 索引与技能名单都做成逐请求公告（buildRuntimeContextAnnouncements / buildRequestAnnouncements /
// collectSkillsListing / previewSessionContextAnnouncement / baselineCurrentEnvironment），
// Quin 的这些内容由 ContextBuilder 一次性烘进 context 前缀（system 段 + meta user 段），
// 真实请求里没有对应条目，所以这里也不预演它们——前缀本身由 buildPreviewContextResult 按所查模型重建，
// 与真实首个请求的前缀同源。
//
// 不做：persist 任何条目、写历史、发请求、跑 hooks、环境与 Git 的 IO 探测、消费一次性状态的提醒
// （Memory 更新 consumePendingProjectMemoryUpdate 取出即消费，预演取用会吞掉真实请求该拿的更新）。
import { countContextPrefixMessages } from "../deps.js";
import type { ContextBuildResult, Model, ModelToolContract, TraceContext } from "../deps.js";
import { buildContextHistoryEntries } from "../methods/context-history-entries.js";
import type { RuntimeMessageEntry } from "../../agent/message-history.js";
import { prepareRuntimeProviderRequest } from "../helpers/runtime-provider-request-messages.js";
import type { AgentRuntimeInternal } from "../internal.js";
import {
  buildRequestAnnouncements,
  hasPendingPlanModeExitReminder,
} from "../methods/context-refresh.js";
import { AUTOMATION_SELF_PAUSE_TOOL_NAME } from "../methods/turn-loop-state.js";
import { classifyContextComposition, type ContextCompositionBreakdown } from "./classifier.js";
import { collectContextCompositionItems } from "./items.js";

export async function previewContextComposition(
  runtime: AgentRuntimeInternal,
  input: { model: Model; traceContext: TraceContext },
): Promise<ContextCompositionBreakdown> {
  const { model, traceContext } = input;
  // 可接受的副作用：与技能面板同一条初始化路径（启动 MCP、建记忆与 gen-ui 目录、内存里装好前缀），都不落库。
  await runtime.ensureContextInitialized(traceContext, model);
  await runtime.initializeMcp(traceContext);
  const contextResult = buildPreviewContextResult(runtime, model);
  const tools = previewTools(runtime, model);
  const canonical = runtime.messageHistory.borrowReadOnlyRuntimeEntries();
  const entries = await simulateRequestEntries(runtime, {
    contextResult,
    entries: [
      ...buildContextHistoryEntries(contextResult),
      ...canonical.slice(countContextPrefixMessages(canonical)),
    ],
    model,
    tools,
    traceContext,
  });
  const prepared = prepareRuntimeProviderRequest(runtime, {
    model,
    tools,
    registry: runtime.getToolRegistry(),
    entries,
    applyCacheControl: true,
  });
  return classifyContextComposition({
    sections: contextResult.sections,
    messages: prepared.request.messages,
    originEntries: prepared.projection.originEntries,
    sourceEntries: prepared.projection.sourceEntries,
    tools: prepared.request.tools,
    ...collectContextCompositionItems(runtime),
  });
}

/**
 * 预演按普通用户轮处理：CronPauseSelf 只在自动化执行轮可见，普通轮的请求边界一律隐藏
 * （turn-tool-visibility.ts）。toolDisallowlist、闲时与自动化限制都由 turn 状态决定，
 * 循环外没有可信来源，预演不假装知道。
 */
function previewTools(runtime: AgentRuntimeInternal, model: Model): ModelToolContract[] {
  return runtime
    .getTools(model)
    .filter((tool) => tool.name !== AUTOMATION_SELF_PAUSE_TOOL_NAME);
}

/**
 * 按所查模型新建 context 前缀，不写回 runtime：不调 rebuildContextPrefix，
 * 不改 contextBuilder / latestContextBuildResult / 历史，也不把 envInfo 写回 config。
 */
function buildPreviewContextResult(
  runtime: AgentRuntimeInternal,
  model: Model,
): ContextBuildResult {
  const snapshot =
    runtime.contextSourceSnapshot ??
    runtime.createConfigOnlyContextSnapshot(runtime.workingDirectory);
  return runtime
    .createContextBuilderFromSnapshot(snapshot, runtime.memoryRoot, {
      memoryIndexContent: runtime.memoryIndexContent,
      memoryRecall: runtime.memoryRecall,
      ignoredMemoryFileNames: runtime.ignoredMemoryFileNames,
      model,
      persistEnvInfo: false,
    })
    .build();
}

/**
 * 请求前公告：与真实请求同一份 buildRequestAnnouncements。四次「与真实首个请求不同」的输入都是
 * 循环外拿不到的 turn 状态，按普通首步处理：
 * - output style 恒按每轮首个模型请求宣告（真实请求的 modelStepCount === 0 分支）；
 * - 计划退出标记只读不消费，待发就预演出来（turn-loop 消费后才发）；
 * - 预算倒数按「用户亲手输入开的新轮首」预演：真实轮首同样从零起算，读数因此逐字一致；
 *   预演拿到的是计数器的新值副本而非写入口，不会推进 runtime 的预算状态；
 * - output_token_continuation 的恢复请求不存在于草稿阶段。
 */
async function simulateRequestEntries(
  runtime: AgentRuntimeInternal,
  input: {
    contextResult: ContextBuildResult;
    entries: RuntimeMessageEntry[];
    model: Model;
    tools: readonly ModelToolContract[];
    traceContext: TraceContext;
  },
): Promise<RuntimeMessageEntry[]> {
  const { model, tools, traceContext } = input;
  const entries = input.entries;
  entries.push(
    ...(await buildRequestAnnouncements(runtime, entries, {
      model,
      tools,
      traceContext,
      outputStyle: runtime.config.outputStyle,
      planModeExit: hasPendingPlanModeExitReminder(runtime),
      // token 预算提醒默认关闭：预演与真实请求用同一个开关，两者产物才逐条一致。
      ...(runtime.config.totalTokensReminder?.enabled === true
        ? { totalTokens: { reason: "turn_input" as const, fromUser: true } }
        : {}),
    })),
  );
  return entries;
}
