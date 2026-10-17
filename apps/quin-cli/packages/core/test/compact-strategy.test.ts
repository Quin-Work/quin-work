import assert from "node:assert/strict";
import test from "node:test";
import {
  buildManualCompactBoundary,
  createCompactBoundaryId,
  estimateMessageTokens,
  getMessagesToSummarize,
  getUsageTotalTokens,
  hasEnoughMessagesToCompact,
} from "../src/compact/manual.js";
import {
  DEFAULT_MICROCOMPACT_KEEP_RECENT_TOOL_RESULTS,
  MICROCOMPACT_CLEARED_TOOL_RESULT_MESSAGE,
  buildDefaultMicrocompactThreshold,
  maybeLocalMicrocompactMessages,
} from "../src/compact/microcompact.js";
import {
  DEFAULT_AUTOCOMPACT_OUTPUT_RESERVE_TOKENS,
  DEFAULT_COMPACT_CONTEXT_WINDOW,
  KIMI_TRIGGER_RATIO,
  getAutoCompactOutputReserveTokens,
  getAutoCompactThreshold,
  getEffectiveContextWindowSize,
  shouldAutoCompact,
} from "../src/compact/policy.js";
import { groupByAssistantStartedRounds } from "../src/compact/rounds.js";

/**
 * 上下文压缩策略的契约测试（PRD-Quin-Work.md FR-13.2 的第 ③ 项）。
 *
 * 为什么这层最值得测：压缩的后果**不可逆**。判早了会丢掉还没用上的上下文，
 * 判晚了会撞上 provider 的硬窗口；microcompact 清掉工具结果后原文只在日志里，
 * 清错了就是「模型突然忘了刚读到的文件」。而且这些判定是纯函数，成本极低。
 *
 * 这里只固化经过实测确认成立的**真实不变量**。探针实测否定的假设
 * （例如「`keepRecentToolResults: 0` 可以清空全部工具结果」）不在此列。
 */

const userMessage = (content: string) => ({ role: "user", content });
const assistantMessage = (content: string) => ({ role: "assistant", content });

// -----------------------------------------------
// token 估算
// -----------------------------------------------

test("token 估算：逐条向上取整，不是对总量取整", () => {
  // 每条消息独立 ceil 会得到更大的估算值——这是刻意的保守偏向：
  // 宁可略微早压缩，也不要撞上 provider 的硬窗口。
  assert.equal(estimateMessageTokens([userMessage("hello")]), 2);
  // 口径切换：Kimi 口径（ASCII 4:1）下 7 个 ASCII = ceil(7/4) = 2（旧口径 ÷3 时为 3）。
  assert.equal(estimateMessageTokens([userMessage("hellohi")]), 2);

  // 两条 1 字符的消息：逐条 ceil 得 1 + 1 = 2，对总量 ceil 只会得 ceil(2/3) = 1。
  // 这个差值就是「按条取整」这一策略的可观测后果。
  assert.equal(
    estimateMessageTokens([userMessage("a"), assistantMessage("b")]),
    2,
    "两条短消息各自取整，不能合并成 1",
  );
});

test("token 估算：system 与 system-reminder 也计入体积", () => {
  // 它们虽然不参与「够不够压」的判定，却真实占用 provider 上下文。
  assert.ok(estimateMessageTokens([{ role: "system", content: "S" }]) > 0);
  // 口径切换：Kimi 口径（ASCII 4:1）下 38 个 ASCII = ceil(38/4) = 10（旧口径 ÷3 时为 13）。
  assert.equal(
    estimateMessageTokens([userMessage("<system-reminder>ctx</system-reminder>")]),
    10,
  );
});

test("token 估算：toolCalls 入参与 reasoning 都必须计入", () => {
  // 旧实现只读 content，大型工具入参被完整发给 provider 却计为 0。
  const withToolCall = estimateMessageTokens([
    { role: "assistant", content: "", toolCalls: [{ name: "Read", input: { path: "a" } }] },
  ]);
  assert.ok(withToolCall > 0, "工具入参必须计入");

  // 无法序列化的入参降级为 {}，不能让本地预算估算抛错中断 compact。
  const circular: Record<string, unknown> = {};
  circular.self = circular;
  assert.equal(
    estimateMessageTokens([{ role: "assistant", content: "", toolCalls: [{ name: "X", input: undefined }] }]),
    estimateMessageTokens([{ role: "assistant", content: "", toolCalls: [{ name: "X", input: circular }] }]),
  );

  // reasoning 是可见正文投影之外的部分，漏算会让无 usage anchor 时 reasoning 全部计 0。
  assert.ok(
    estimateMessageTokens([{ role: "assistant", content: [{ type: "reasoning", text: "abc" }] }]) > 0,
  );
});

test("usage 汇总：totalTokens 优先，cache 只在缺 inputTokens 时顶替", () => {
  assert.equal(getUsageTotalTokens({ totalTokens: 10, inputTokens: 999, outputTokens: 888 }), 10);
  assert.equal(getUsageTotalTokens({ totalTokens: 0, inputTokens: 100 }), 0, "显式 0 也是有效值");
  assert.equal(getUsageTotalTokens({ inputTokens: 100, outputTokens: 10 }), 110);

  // cache 不是额外增量：有 inputTokens 时不能再叠加，否则预算会虚高。
  assert.equal(getUsageTotalTokens({ inputTokens: 100, cacheReadTokens: 50, outputTokens: 10 }), 110);
  assert.equal(getUsageTotalTokens({ cacheReadTokens: 50, cacheWriteTokens: 20, outputTokens: 10 }), 80);

  assert.equal(getUsageTotalTokens({}), 0);
  assert.equal(getUsageTotalTokens(undefined), 0);
});

// -----------------------------------------------
// 是否具备压缩条件
// -----------------------------------------------

test("压缩条件：至少两个 assistant 起始轮次，且必须存在 assistant 消息", () => {
  assert.equal(hasEnoughMessagesToCompact([]), false);
  assert.equal(hasEnoughMessagesToCompact([userMessage("a"), userMessage("b")]), false, "没有 assistant");
  assert.equal(
    hasEnoughMessagesToCompact([userMessage("a"), assistantMessage("b")]),
    true,
    "user + assistant 已经构成两轮",
  );
  assert.equal(hasEnoughMessagesToCompact([assistantMessage("a"), assistantMessage("b")]), true);
});

test("压缩条件：system 与 system-reminder 前缀消息不参与判定也不参与摘要", () => {
  const messages = [
    { role: "system", content: "S" },
    userMessage("<system-reminder>ctx</system-reminder>"),
    userMessage("real"),
    assistantMessage("reply"),
  ];

  assert.deepEqual(
    getMessagesToSummarize(messages).map((message) => message.role),
    ["user", "assistant"],
    "system 与 reminder 必须被过滤掉",
  );
  assert.equal(hasEnoughMessagesToCompact(messages), true);
});

test("轮次切分：assistant 开启新一轮，同 id 的连续 assistant 合并", () => {
  const roles = (items: readonly { role: string; id?: string }[]) =>
    groupByAssistantStartedRounds(items, (item) => item.role, (item) => item.id).map((group) =>
      group.map((item) => item.role).join(","),
    );

  assert.deepEqual(
    roles([{ role: "user" }, { role: "assistant" }, { role: "user" }, { role: "assistant" }]),
    ["user", "assistant,user", "assistant"],
  );
  assert.deepEqual(
    roles([{ role: "assistant", id: "x" }, { role: "assistant", id: "x" }]),
    ["assistant,assistant"],
    "同一 assistant turn 的多次产出不能算两轮",
  );
  assert.deepEqual(
    roles([{ role: "assistant", id: "x" }, { role: "assistant", id: "y" }]),
    ["assistant", "assistant"],
  );
  assert.deepEqual(roles([]), []);
});

// -----------------------------------------------
// 自动压缩策略
// -----------------------------------------------

test("自动压缩策略：阈值先扣掉输出预留，再取 85% 触发线（Kimi 双条件口径）", () => {
  assert.equal(getEffectiveContextWindowSize({}), DEFAULT_COMPACT_CONTEXT_WINDOW - 21_000);
  // 阈值口径切换（Kimi 双条件）：floor(有效窗口 * 0.85)，bufferTokens 不再参与阈值计算。
  assert.equal(
    getAutoCompactThreshold({}),
    Math.floor((DEFAULT_COMPACT_CONTEXT_WINDOW - 21_000) * KIMI_TRIGGER_RATIO),
  );

  // provider 的 context window 是 input + output 共享的；只让出输入侧，
  // 所以输出预留有硬上限，模型声明再大的 maxOutputTokens 也不会把阈值压得过低。
  assert.equal(getAutoCompactOutputReserveTokens({}), 21_000);
  assert.equal(getAutoCompactOutputReserveTokens({ maxOutputTokens: 128_000 }), 21_000);
  assert.equal(getAutoCompactOutputReserveTokens({ maxOutputTokens: 4_000 }), 4_000);
  assert.ok(DEFAULT_AUTOCOMPACT_OUTPUT_RESERVE_TOKENS > 21_000, "默认常量本身大于实际上限");
});

test("自动压缩策略：非法窗口回退默认，阈值只随有效窗口按比例缩放", () => {
  assert.equal(getEffectiveContextWindowSize({ contextWindow: -100 }), 179_000);
  assert.equal(getEffectiveContextWindowSize({ contextWindow: Number.NaN }), 179_000);

  // 阈值口径切换（Kimi 双条件）：bufferTokens 已退出阈值计算，阈值恒为有效窗口的 85%。
  assert.equal(getAutoCompactThreshold({ bufferTokens: 0 }), Math.floor(179_000 * KIMI_TRIGGER_RATIO));
});

test("自动压缩策略：判定优先级为 disabled → 消息不足 → 熔断 → 阈值", () => {
  const large = [userMessage("x".repeat(4000)), assistantMessage("y".repeat(4000))];

  assert.equal(
    shouldAutoCompact({ messages: large, config: { enabled: false }, consecutiveFailures: 99 }).reason,
    "disabled",
  );
  assert.equal(
    shouldAutoCompact({ messages: [userMessage("x")], consecutiveFailures: 99 }).reason,
    "not_enough_messages",
    "消息不足的判断必须先于熔断，否则小会话会报出误导性的熔断原因",
  );
  assert.equal(shouldAutoCompact({ messages: large, consecutiveFailures: 3 }).reason, "circuit_breaker");
  assert.equal(shouldAutoCompact({ messages: large }).reason, "below_threshold");
});

test("自动压缩策略：provider usage 覆盖估算值，但估算值仍随判定一起上报", () => {
  const decision = shouldAutoCompact({
    messages: [userMessage("a"), assistantMessage("b")],
    tokenOverride: { source: "provider_usage", tokenCount: 999_999, baseTokenCount: 7 },
  });

  assert.equal(decision.shouldCompact, true);
  assert.equal(decision.reason, "above_threshold");
  assert.equal(decision.tokenCount, 999_999);
  assert.equal(decision.tokenSource, "provider_usage");
  assert.equal(decision.providerBaseTokenCount, 7);
  assert.ok(
    decision.estimatedTokenCount > 0 && decision.estimatedTokenCount !== 999_999,
    "估算值必须独立保留，否则无法对比 provider 计量与本地估算的偏差",
  );
});

test("自动压缩策略：阈值达到即压缩（含等于）", () => {
  const threshold = getAutoCompactThreshold({});
  const decision = shouldAutoCompact({
    messages: [userMessage("a"), assistantMessage("b")],
    tokenOverride: { source: "provider_usage", tokenCount: threshold },
  });

  assert.equal(decision.shouldCompact, true, "等于阈值必须触发，不能等到严格大于");
  assert.equal(decision.thresholdPercent, 100);
});

// -----------------------------------------------
// microcompact
// -----------------------------------------------

const toolCallAssistant = (ids: readonly string[]) => ({
  role: "assistant",
  content: "",
  toolCalls: ids.map((id) => ({ id, input: {}, name: "Read" })),
});
const toolResult = (id: string, name = "Read", content = "X".repeat(2000)) => ({
  role: "tool",
  content,
  toolCallId: id,
  toolName: name,
});
/** 每组 = 一条带 toolCalls 的 assistant + 一条大体积工具结果。 */
const toolResultGroups = (count: number) => {
  const messages: Record<string, unknown>[] = [];
  for (let index = 0; index < count; index += 1) {
    messages.push(toolCallAssistant([`c${index}`]), toolResult(`c${index}`));
  }
  return messages;
};

const compact = (
  messages: readonly Record<string, unknown>[],
  config?: Record<string, unknown>,
  extra?: Record<string, unknown>,
) => maybeLocalMicrocompactMessages({ messages: messages as never, config, ...extra });

test("microcompact：保留数下限为 1，任何配置都不能清空全部工具结果", () => {
  assert.equal(DEFAULT_MICROCOMPACT_KEEP_RECENT_TOOL_RESULTS, 5);

  const applied = compact(toolResultGroups(8), { thresholdTokens: 1 });
  assert.equal(applied.decision.reason, "applied");
  assert.equal(applied.payload?.clearedToolCallIds.length, 3);
  assert.equal(applied.payload?.keptToolCallIds.length, 5);

  // keepRecentToolResults: 0 也不能把历史工具结果全清掉。
  const zeroKeep = compact(toolResultGroups(8), { thresholdTokens: 1, keepRecentToolResults: 0 });
  assert.equal(zeroKeep.payload?.clearedToolCallIds.length, 7);
  assert.equal(zeroKeep.payload?.keptToolCallIds.length, 1);
});

test("microcompact：候选不足时给出可区分的判定原因", () => {
  assert.equal(compact(toolResultGroups(3), { enabled: false }).decision.reason, "disabled");
  assert.equal(compact(toolResultGroups(3), {}).decision.reason, "not_triggered");
  assert.equal(compact([userMessage("a"), assistantMessage("b")], { thresholdTokens: 1 }).decision.reason, "no_candidates");
  assert.equal(compact(toolResultGroups(1), { thresholdTokens: 1 }).decision.reason, "nothing_to_clear");
});

test("microcompact：触发原因要么是空闲超时，要么是 token 压力", () => {
  const idle = compact(toolResultGroups(8), { keepRecentToolResults: 8, idleThresholdMinutes: 1 }, {
    lastAssistantCompletedAtMs: 1_000_000,
    nowMs: 1_000_000 + 120_000,
  });
  assert.equal(idle.decision.trigger, "time_based");

  const pressure = compact(toolResultGroups(8), { thresholdTokens: 1 });
  assert.equal(pressure.decision.trigger, "token_pressure");

  // 未超过空闲阈值且未设 token 阈值时不触发。
  const neither = compact(toolResultGroups(8), { idleThresholdMinutes: 60 }, {
    lastAssistantCompletedAtMs: 1_000_000,
    nowMs: 1_000_000 + 1000,
  });
  assert.equal(neither.decision.reason, "not_triggered");
});

test("microcompact：受保护内容与已清理内容不得被再次清除", () => {
  // 媒体结果（含视频）被清掉后模型再也拿不到图片/视频原文，必须保护。
  for (const type of ["image", "video", "file"]) {
    const protectedResult = {
      role: "tool",
      content: [{ source: {}, type }],
      toolCallId: "c0",
      toolName: "Read",
    };
    assert.equal(
      compact([toolCallAssistant(["c0"]), protectedResult], { thresholdTokens: 1 }).decision.reason,
      "no_candidates",
      `${type} 结果必须受保护`,
    );
  }

  // 已清理的结果重复进入不能再次计入，否则会虚报节省量。
  assert.equal(
    compact(
      [toolCallAssistant(["c0"]), toolResult("c0", "Read", MICROCOMPACT_CLEARED_TOOL_RESULT_MESSAGE)],
      { thresholdTokens: 1 },
    ).decision.reason,
    "no_candidates",
  );

  // 不在可清理清单里的工具不入候选。
  assert.equal(
    compact([toolCallAssistant(["c0"]), toolResult("c0", "TodoWrite")], { thresholdTokens: 1 }).decision.reason,
    "no_candidates",
  );
});

test("microcompact：错误结果默认保留，显式开启后才参与清理", () => {
  const errored = { ...toolResult("c0"), isError: true };

  assert.equal(
    compact([toolCallAssistant(["c0"]), errored], { thresholdTokens: 1 }).decision.reason,
    "no_candidates",
    "默认必须保留错误结果，否则模型看不到失败原因会重复踩坑",
  );

  // 开启后仍需满足「有可清理组」：单组且保留数为 5 时不清理。
  const manyErrored: Record<string, unknown>[] = [];
  for (let index = 0; index < 8; index += 1) {
    manyErrored.push(toolCallAssistant([`e${index}`]), { ...toolResult(`e${index}`), isError: true });
  }
  const optedIn = compact(manyErrored, { thresholdTokens: 1, clearErrorResults: true });
  assert.equal(optedIn.decision.reason, "applied");
  assert.equal(optedIn.payload?.clearedToolCallIds.length, 3);
});

test("microcompact：节省不足时回退原始消息，不得泄漏部分改动", () => {
  const messages = toolResultGroups(8);
  const before = JSON.stringify(messages);
  const result = compact(messages, { thresholdTokens: 1, minTokenSavings: 10_000_000 });

  assert.equal(result.decision.reason, "below_min_savings");
  assert.equal(result.payload, undefined);
  assert.equal(JSON.stringify(result.messages), before, "判定不通过时必须原样返回，不能带回半清理状态");
});

test("microcompact：任何分支都不得修改入参数组", () => {
  for (const config of [
    { enabled: false },
    {},
    { thresholdTokens: 1 },
    { thresholdTokens: 1, keepRecentToolResults: 0 },
    { thresholdTokens: 1, minTokenSavings: 10_000_000 },
  ]) {
    const messages = toolResultGroups(8);
    const before = JSON.stringify(messages);
    compact(messages, config);
    assert.equal(JSON.stringify(messages), before, `入参被修改：${JSON.stringify(config)}`);
  }
});

test("microcompact：应用后的边界载荷必须能完整还原清除了什么", () => {
  const result = compact(toolResultGroups(8), { thresholdTokens: 1 });
  const payload = result.payload;

  assert.ok(payload);
  assert.equal(payload.strategy, "local_tool_result_clear");
  assert.equal(payload.trigger, "token_pressure");
  assert.equal(payload.clearedMessageCount, payload.clearedToolCallIds.length);
  assert.ok(payload.postMicrocompactTokenCount < payload.preMicrocompactTokenCount);
  assert.equal(
    payload.tokensSaved,
    payload.preMicrocompactTokenCount - payload.postMicrocompactTokenCount,
  );
  assert.equal(payload.tokensSaved, result.decision.estimatedTokenCount - payload.postMicrocompactTokenCount);
});

test("microcompact 阈值：取比例阈值与缓冲阈值中的较小者，且不为负", () => {
  assert.equal(buildDefaultMicrocompactThreshold(166_000), 149_400);
  assert.equal(buildDefaultMicrocompactThreshold(1_000), 0, "小窗口下不得算出负阈值");
});

// -----------------------------------------------
// 边界载荷
// -----------------------------------------------

test("压缩边界：默认值为手动触发，且自定义指令只记存在性不落原文", () => {
  const traceContext = { traceId: "t", turnId: "u" } as never;
  const base = {
    boundaryId: "b1",
    preCompactTokenCount: 5,
    summarizedMessageCount: 3,
    summaryMessageId: "m1" as never,
    traceContext,
  };

  const boundary = buildManualCompactBoundary(base);
  assert.equal(boundary.trigger, "manual");
  assert.equal(boundary.summarySource, "model");
  assert.equal(boundary.keptMessageCount, 0, "未提供时必须是 0 而不是 undefined");
  assert.deepEqual(boundary.summaryMessageIds, ["m1"]);
  assert.equal(boundary.customInstructions, false);

  // 自定义指令可能含用户隐私，边界只记录「有没有」，不记录内容。
  const withInstructions = buildManualCompactBoundary({ ...base, customInstructions: "SECRET" });
  assert.equal(withInstructions.customInstructions, true);
  assert.equal(JSON.stringify(withInstructions).includes("SECRET"), false);
});

test("压缩边界 id 带稳定前缀，便于日志检索", () => {
  assert.equal(createCompactBoundaryId(() => "0000"), "compact_0000");
});
