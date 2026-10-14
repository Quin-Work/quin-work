import assert from "node:assert/strict";
import test from "node:test";

import type { QuinSessionGoal } from "../src/quin-protocol/index.js";
import {
  getQuinGoalActiveIterationCount,
  getQuinGoalIterationByAssistantMessageId,
  getQuinUserVisibleMessages,
  isQuinCompactSummaryMessage,
  isQuinGoalContinuationReminderMessage,
  isQuinGoalContinuationReminderText,
  isQuinGoalModelOnlyReminderMessage,
  isQuinGoalStateReminderText,
  isQuinModelOnlySyntheticUserMessage,
  resolveQuinVisibleSessionTitle,
} from "../src/quin-session-visible-content.js";
import {
  quinMessageWithPartsSchema,
  quinSessionGoalSchema,
  type QuinMessageInfo,
  type QuinMessagePart,
  type QuinMessageWithParts,
} from "../src/quin-protocol-legacy-types.js";

/**
 * 旧协议兼容面上的「可见内容」投影（`quin-session-visible-content.ts`）。
 *
 * 这一层决定哪些持久化消息能进用户视野、goal 续跑算第几轮、会话标题显示什么。
 * 三件最容易写错、也最容易被误改的事：
 *
 * 1. **哪些用户消息不算用户输入**：goal 续跑、状态提醒、后台任务轮次、子 agent 回复、
 *    压缩摘要都是 runtime 注入给模型的上下文，漏过滤就会在恢复快照里长出假的用户气泡。
 * 2. **goal 轮次边界只来自续跑提醒**：同一轮里反复注入的状态提醒不能推进轮次号；
 *    目标停止/完成之后的普通追问也不能继承旧轮次，否则会被历史区当成「第 N 次迭代」折叠。
 * 3. **首条真实输入才是标题兜底**：标题不能是提醒文本，也不能拿合成消息当用户问题。
 */

const SESSION_ID = "sess-1";
const GOAL_CREATED_AT = 100_000;
const CONTINUATION_REMINDER =
  '<system-reminder source="goal-continuation">\nContinue working toward the active session goal.\n</system-reminder>';
const GOAL_STATE_REMINDER =
  "<system-reminder>\nCurrent session goal state: active\n</system-reminder>";

let idSeq = 0;
function nextId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${idSeq}`;
}

type UserInfo = Extract<QuinMessageInfo, { role: "user" }>;
type AssistantInfo = Extract<QuinMessageInfo, { role: "assistant" }>;

function textPart(
  messageId: string,
  text: string,
  metadata?: Record<string, unknown>,
): QuinMessagePart {
  return {
    partId: nextId("part"),
    sessionId: SESSION_ID,
    messageId,
    type: "text",
    text,
    ...(metadata ? { metadata } : {}),
  };
}

function userInfo(overrides: Partial<UserInfo> = {}): UserInfo {
  return {
    messageId: nextId("user"),
    sessionId: SESSION_ID,
    role: "user",
    time: { created: 120_000 },
    agent: "quin",
    ...overrides,
  };
}

function assistantInfo(createdAt: number, overrides: Partial<AssistantInfo> = {}): AssistantInfo {
  return {
    messageId: nextId("assistant"),
    sessionId: SESSION_ID,
    role: "assistant",
    time: { created: createdAt },
    parentMessageId: "user-parent",
    agent: "quin",
    path: { cwd: "/workspace", root: "/workspace" },
    tokens: { input: 1, output: 1, reasoning: 0, cache: { read: 0, write: 0 } },
    ...overrides,
  };
}

function userMessage(
  text: string,
  infoOverrides: Partial<UserInfo> = {},
  partMetadata?: Record<string, unknown>,
): QuinMessageWithParts {
  const info = userInfo(infoOverrides);
  return { info, parts: [textPart(info.messageId, text, partMetadata)] };
}

function assistantMessage(
  createdAt: number,
  messageId: string,
  text = "回复",
): QuinMessageWithParts {
  const info = assistantInfo(createdAt, { messageId });
  return { info, parts: [textPart(info.messageId, text)] };
}

function compactionPart(
  messageId: string,
  options: { metadata?: Record<string, unknown>; summaryMessageId?: string } = {},
): QuinMessagePart {
  return {
    partId: nextId("part"),
    sessionId: SESSION_ID,
    messageId,
    type: "compaction",
    auto: true,
    ...(options.summaryMessageId ? { summaryMessageId: options.summaryMessageId } : {}),
    ...(options.metadata ? { metadata: options.metadata } : {}),
  };
}

function compactionUserMessage(
  options: { metadata?: Record<string, unknown>; summaryMessageId?: string } = {},
): QuinMessageWithParts {
  const info = userInfo();
  return { info, parts: [compactionPart(info.messageId, options)] };
}

function goal(overrides: Partial<QuinSessionGoal> = {}): QuinSessionGoal {
  return {
    sessionId: SESSION_ID,
    targetId: "target-1",
    objective: "把登录改成 OAuth",
    summaryTitle: null,
    status: "active",
    tokenBudget: null,
    tokensUsed: 0,
    timeUsedSeconds: 0,
    createdAt: GOAL_CREATED_AT,
    updatedAt: GOAL_CREATED_AT + 100_000,
    ...overrides,
  };
}

function visibleGoalInput(createdAt: number): QuinMessageWithParts {
  return userMessage("目标：把登录改成 OAuth", { time: { created: createdAt } });
}

function continuationInput(createdAt: number): QuinMessageWithParts {
  return userMessage(CONTINUATION_REMINDER, { time: { created: createdAt } });
}

function messageIds(messages: readonly QuinMessageWithParts[]): string[] {
  return messages.map((message) => message.info.messageId);
}

test("基准样本合法：下面用到的消息与目标都通过旧协议 schema 校验", () => {
  assert.equal(quinMessageWithPartsSchema.safeParse(userMessage("把登录改成 OAuth")).success, true);
  assert.equal(quinMessageWithPartsSchema.safeParse(assistantMessage(102_000, "A1")).success, true);
  assert.equal(quinMessageWithPartsSchema.safeParse(compactionUserMessage()).success, true);
  assert.equal(
    quinMessageWithPartsSchema.safeParse(
      compactionUserMessage({
        metadata: { timelineStatus: "completed" },
        summaryMessageId: "user-9",
      }),
    ).success,
    true,
  );
  assert.equal(
    quinMessageWithPartsSchema.safeParse(userMessage("子代理回复", { source: "subagent_message" }))
      .success,
    true,
  );
  assert.equal(
    quinMessageWithPartsSchema.safeParse(userMessage("注入的上下文", { synthetic: true })).success,
    true,
  );
  assert.equal(
    quinMessageWithPartsSchema.safeParse(userMessage("共享上下文", { source: "shared_context" }))
      .success,
    true,
  );
  assert.equal(
    quinMessageWithPartsSchema.safeParse(
      userMessage("普通正文", { metadata: { source: "goal-continuation" } }),
    ).success,
    true,
  );
  assert.equal(
    quinMessageWithPartsSchema.safeParse(
      userMessage("普通正文", {}, { source: "subagent_message" }),
    ).success,
    true,
  );
  assert.equal(quinSessionGoalSchema.safeParse(goal()).success, true);
  assert.equal(quinSessionGoalSchema.safeParse(goal({ status: "paused" })).success, true);
  assert.equal(quinSessionGoalSchema.safeParse(goal({ status: "complete" })).success, true);
});

test("续跑提醒文本：认 goal-continuation 前缀，或带续跑标记的 system-reminder 外壳", () => {
  assert.equal(isQuinGoalContinuationReminderText(CONTINUATION_REMINDER), true);
  assert.equal(
    isQuinGoalContinuationReminderText(`\n\n  ${CONTINUATION_REMINDER}`),
    true,
    "前导空白不影响判定",
  );
  assert.equal(
    isQuinGoalContinuationReminderText('<system-reminder source="goal-continuation">正文随意'),
    true,
    "前缀本身即成立，不要求正文标记",
  );
  assert.equal(
    isQuinGoalContinuationReminderText(
      "<system-reminder>\nContinue working toward the active session goal.\n</system-reminder>",
    ),
    true,
    "裸外壳 + 续跑标记也算（旧快照没有 source 属性）",
  );

  assert.equal(isQuinGoalContinuationReminderText(GOAL_STATE_REMINDER), false);
  assert.equal(
    isQuinGoalContinuationReminderText("Continue working toward the active session goal."),
    false,
    "没有 system-reminder 外壳就不算",
  );
  assert.equal(isQuinGoalContinuationReminderText(""), false);
  assert.equal(isQuinGoalContinuationReminderText("帮我把登录改成 OAuth"), false);
});

test("目标状态提醒文本：必须同时是 system-reminder 外壳与状态标记", () => {
  assert.equal(isQuinGoalStateReminderText(GOAL_STATE_REMINDER), true);
  assert.equal(
    isQuinGoalStateReminderText(`  \n${GOAL_STATE_REMINDER}`),
    true,
    "前导空白不影响判定",
  );

  assert.equal(
    isQuinGoalStateReminderText("Current session goal state"),
    false,
    "光有标记文字不算",
  );
  assert.equal(isQuinGoalStateReminderText(CONTINUATION_REMINDER), false);
  assert.equal(
    isQuinGoalStateReminderText(
      '<system-reminder source="goal-continuation">Current session goal state',
    ),
    false,
    "带属性的外壳不等价于裸 system-reminder",
  );
  assert.equal(isQuinGoalStateReminderText(""), false);
});

test("续跑提醒消息：source、metadata.source、正文三条路都算，普通提问不算", () => {
  assert.equal(
    isQuinGoalContinuationReminderMessage(userMessage("任意正文", { source: "goal-continuation" })),
    true,
  );
  assert.equal(
    isQuinGoalContinuationReminderMessage(
      userMessage("任意正文", { metadata: { source: "goal-continuation" } }),
    ),
    true,
    "旧快照把 source 放在 metadata 里",
  );
  assert.equal(isQuinGoalContinuationReminderMessage(userMessage(CONTINUATION_REMINDER)), true);

  assert.equal(isQuinGoalContinuationReminderMessage(userMessage("帮我把登录改成 OAuth")), false);
  assert.equal(
    isQuinGoalContinuationReminderMessage(
      userMessage("任意正文", { metadata: { source: "goal_state_change" } }),
    ),
    false,
    "同族但不同语义的 source 不冒充续跑",
  );
  assert.equal(
    isQuinGoalContinuationReminderMessage(
      assistantMessage(120_000, "A-reminder", CONTINUATION_REMINDER),
    ),
    false,
    "正文命中也要 role=user",
  );
});

test("model-only 提醒消息：续跑提醒与状态提醒都算，普通提问不算", () => {
  assert.equal(isQuinGoalModelOnlyReminderMessage(userMessage(CONTINUATION_REMINDER)), true);
  assert.equal(isQuinGoalModelOnlyReminderMessage(userMessage(GOAL_STATE_REMINDER)), true);

  assert.equal(isQuinGoalModelOnlyReminderMessage(userMessage("帮我把登录改成 OAuth")), false);
  assert.equal(
    isQuinGoalModelOnlyReminderMessage(assistantMessage(120_000, "A-state", GOAL_STATE_REMINDER)),
    false,
  );
});

test("模型专用合成消息：subagent_message 三处标记、后台任务轮次、纯 synthetic 都算模型上下文", () => {
  assert.equal(
    isQuinModelOnlySyntheticUserMessage(userMessage("子代理回复", { source: "subagent_message" })),
    true,
  );
  assert.equal(
    isQuinModelOnlySyntheticUserMessage(
      userMessage("子代理回复", { metadata: { source: "subagent_message" } }),
    ),
    true,
  );
  assert.equal(
    isQuinModelOnlySyntheticUserMessage(
      userMessage("子代理回复", {}, { source: "subagent_message" }),
    ),
    true,
    "标记落在 part 上也算",
  );
  assert.equal(
    isQuinModelOnlySyntheticUserMessage(userMessage("后台任务完成", { source: "background_task" })),
    true,
  );
  assert.equal(
    isQuinModelOnlySyntheticUserMessage(userMessage("注入的上下文", { synthetic: true })),
    true,
  );
  assert.equal(isQuinModelOnlySyntheticUserMessage(userMessage(GOAL_STATE_REMINDER)), true);
});

test("模型专用合成消息的负例：普通提问、共享上下文 source、可见 assistant 都不算", () => {
  assert.equal(isQuinModelOnlySyntheticUserMessage(userMessage("帮我把登录改成 OAuth")), false);
  assert.equal(
    isQuinModelOnlySyntheticUserMessage(userMessage("共享上下文", { source: "shared_context" })),
    false,
    "shared_context 不在 provider 上下文来源白名单里，仍算真实用户输入",
  );
  assert.equal(isQuinModelOnlySyntheticUserMessage(assistantMessage(120_000, "A-normal")), false);
});

test("compact summary：用户消息带无 timelineStatus 的 compaction part 才算压缩摘要", () => {
  assert.equal(isQuinCompactSummaryMessage(compactionUserMessage()), true);
  assert.equal(
    isQuinCompactSummaryMessage(compactionUserMessage({ summaryMessageId: "user-9" })),
    true,
    "只看 timelineStatus，summaryMessageId 单独出现仍算压缩摘要",
  );

  assert.equal(
    isQuinCompactSummaryMessage(
      compactionUserMessage({ metadata: { timelineStatus: "completed" } }),
    ),
    false,
    "带 timelineStatus 的是要渲染的 lifecycle part",
  );
  assert.equal(
    isQuinCompactSummaryMessage({
      info: assistantInfo(120_000),
      parts: [compactionPart("assistant-carrier")],
    }),
    false,
    "assistant 承载的不算压缩摘要用户消息",
  );
  assert.equal(isQuinCompactSummaryMessage(userMessage("普通正文")), false);
});

test("可见投影：过滤模型上下文与压缩摘要，保留原顺序且不改入参", () => {
  const realUser = userMessage("第一条真实问题");
  const assistant = assistantMessage(120_000, "A-visible");
  const messages = [
    realUser,
    continuationInput(121_000),
    userMessage("子代理回复", { source: "subagent_message" }),
    userMessage(GOAL_STATE_REMINDER),
    compactionUserMessage(),
    assistant,
  ];
  const orderBefore = messageIds(messages);

  const visible = getQuinUserVisibleMessages(messages);
  assert.deepEqual(messageIds(visible), [realUser.info.messageId, "A-visible"]);
  assert.notEqual(visible, messages, "返回新数组，调用方可以继续改");
  assert.deepEqual(messageIds(messages), orderBefore, "入参数组顺序不变");

  assert.deepEqual(getQuinUserVisibleMessages([]), []);
});

test("goal 迭代映射：没有目标就没有轮次；目标创建后的 assistant 归入第 1 轮", () => {
  const assistant = assistantMessage(102_000, "A1");

  assert.deepEqual([...getQuinGoalIterationByAssistantMessageId([assistant]).entries()], []);
  assert.deepEqual(
    [...getQuinGoalIterationByAssistantMessageId([assistant], { target: null }).entries()],
    [],
  );

  const map = getQuinGoalIterationByAssistantMessageId([assistant], { target: goal() });
  assert.equal(map.get("A1"), 1, "旧快照没有可见 /goal 气泡，首条回复仍要算第 1 轮");
  assert.equal(map.size, 1);
});

test("goal 迭代映射：可见 /goal 输入与续跑提醒同属一轮，不叠加成两轮", () => {
  const map = getQuinGoalIterationByAssistantMessageId(
    [visibleGoalInput(100_500), continuationInput(101_000), assistantMessage(102_000, "A1")],
    { target: goal() },
  );
  assert.equal(map.get("A1"), 1);
  assert.equal(map.size, 1);
});

test("goal 迭代映射：每次续跑提醒 +1，按创建时间而非入参顺序推进", () => {
  const firstAssistant = assistantMessage(112_000, "A1");
  const firstContinuation = continuationInput(110_000);
  const secondAssistant = assistantMessage(151_000, "A2");
  const secondContinuation = continuationInput(150_000);
  const messages = [secondAssistant, firstContinuation, firstAssistant, secondContinuation];
  const orderBefore = messageIds(messages);

  const map = getQuinGoalIterationByAssistantMessageId(messages, { target: goal() });
  assert.deepEqual(
    [...map.entries()],
    [
      ["A1", 1],
      ["A2", 2],
    ],
  );
  assert.deepEqual(messageIds(messages), orderBefore, "排序在副本上进行，不改入参顺序");
});

test("goal 迭代映射：可见输入出现在续跑提醒之后会另开一轮", () => {
  const visibleAfterContinuation = getQuinGoalIterationByAssistantMessageId(
    [continuationInput(110_000), visibleGoalInput(111_000), assistantMessage(112_000, "A2")],
    { target: goal() },
  );
  assert.equal(visibleAfterContinuation.get("A2"), 2, "可见输入本身就是补出来的轮次边界");
});

test("goal 迭代映射：maxGoalIteration 收敛上限，0 与缺省都视为不限", () => {
  const messages = [
    visibleGoalInput(100_500),
    assistantMessage(102_000, "A1"),
    continuationInput(110_000),
    assistantMessage(112_000, "A2"),
  ];

  const bounded = getQuinGoalIterationByAssistantMessageId(messages, {
    target: goal(),
    maxGoalIteration: 1,
  });
  assert.equal(bounded.get("A1"), 1);
  assert.equal(bounded.get("A2"), 1, "后面几轮被收敛到 verifier 上限");

  const zeroMax = getQuinGoalIterationByAssistantMessageId(messages, {
    target: goal(),
    maxGoalIteration: 0,
  });
  assert.equal(zeroMax.get("A2"), 2, "0 不是上限，视为不限轮次");
});

test("goal 迭代映射：目标停止/完成后创建的 assistant 不继承旧轮次，恰好在 updatedAt 上仍算", () => {
  const visibleInput = visibleGoalInput(100_500);
  const beforeCutoff = assistantMessage(199_000, "A-before");
  const exactCutoff = assistantMessage(200_000, "A-exact");
  const afterCutoff = assistantMessage(200_001, "A-after");

  const paused = getQuinGoalIterationByAssistantMessageId(
    [visibleInput, beforeCutoff, exactCutoff, afterCutoff],
    { target: goal({ status: "paused" }) },
  );
  assert.equal(paused.get("A-before"), 1);
  assert.equal(paused.get("A-exact"), 1, "截止判定是严格大于 updatedAt");
  assert.equal(paused.has("A-after"), false, "目标停止后的普通追问不算 goal 轮次");
  assert.equal(paused.size, 2);

  const complete = getQuinGoalIterationByAssistantMessageId([visibleInput, afterCutoff], {
    target: goal({ status: "complete" }),
  });
  assert.equal(complete.has("A-after"), false);
});

test("goal 迭代映射：目标创建前 30 秒内的可见输入算起点，窗口外不算", () => {
  const earlyAssistant = assistantMessage(90_000, "A-early");

  const inWindow = getQuinGoalIterationByAssistantMessageId(
    [userMessage("再补一句需求", { time: { created: GOAL_CREATED_AT - 30_000 } }), earlyAssistant],
    { target: goal() },
  );
  assert.equal(inWindow.get("A-early"), 1, "边界值本身仍在窗口内");

  const outOfWindow = getQuinGoalIterationByAssistantMessageId(
    [
      userMessage("很早以前的问题", { time: { created: GOAL_CREATED_AT - 30_001 } }),
      earlyAssistant,
    ],
    { target: goal() },
  );
  assert.equal(outOfWindow.has("A-early"), false, "差 1 毫秒就不算 goal 起点");
  assert.equal(outOfWindow.size, 0);
});

test("活跃迭代数：没有目标状态就是 0，timeline 为空时至少 1 轮", () => {
  assert.equal(getQuinGoalActiveIterationCount({ targetStatus: null, timeline: [] }), 0);
  assert.equal(getQuinGoalActiveIterationCount({ targetStatus: "", timeline: [] }), 0);
  assert.equal(getQuinGoalActiveIterationCount({ targetStatus: "active" }), 1);
  assert.equal(getQuinGoalActiveIterationCount({ targetStatus: "active", timeline: null }), 1);
  assert.equal(getQuinGoalActiveIterationCount({ targetStatus: "paused" }), 1);
});

test("活跃迭代数：started、通过验证的 completed、目标 complete 都不预投影下一轮", () => {
  assert.equal(
    getQuinGoalActiveIterationCount({
      targetStatus: "active",
      timeline: [{ status: "started", goalIteration: 3 }],
    }),
    3,
  );
  assert.equal(
    getQuinGoalActiveIterationCount({
      targetStatus: "active",
      timeline: [{ status: "completed", goalIteration: 2, verification: { passed: true } }],
    }),
    2,
  );
  assert.equal(
    getQuinGoalActiveIterationCount({
      targetStatus: "complete",
      timeline: [{ status: "cancelled", goalIteration: 4 }],
    }),
    4,
  );
});

test("活跃迭代数：active 目标下 verifier 未收口会预投影下一轮，非 active 目标不预投影", () => {
  assert.equal(
    getQuinGoalActiveIterationCount({
      targetStatus: "active",
      timeline: [{ status: "failed_closed", goalIteration: 2 }],
    }),
    3,
  );
  assert.equal(
    getQuinGoalActiveIterationCount({
      targetStatus: "active",
      timeline: [{ status: "completed", goalIteration: 2, verification: { passed: false } }],
    }),
    3,
  );
  assert.equal(
    getQuinGoalActiveIterationCount({
      targetStatus: "paused",
      timeline: [{ status: "failed_closed", goalIteration: 2 }],
    }),
    2,
    "stop 收口的 cancelled verifier 不能被预投影成下一轮",
  );
  assert.equal(
    getQuinGoalActiveIterationCount({
      targetStatus: "budget_limited",
      timeline: [{ status: "failed_closed", goalIteration: 2 }],
    }),
    2,
  );
  assert.equal(
    getQuinGoalActiveIterationCount({
      targetStatus: "active",
      timeline: [{ status: "started", goalIteration: 1 }, { status: "failed_closed" }],
    }),
    3,
    "缺少 goalIteration 时按 timeline 长度兜底",
  );
});

test("会话标题：合法标题去空白直接用，提醒文本不能当标题", () => {
  assert.equal(resolveQuinVisibleSessionTitle({ title: "  我的会话  ", messages: [] }), "我的会话");
  assert.equal(
    resolveQuinVisibleSessionTitle({
      title: "我的会话",
      messages: [userMessage("第一条真实问题")],
    }),
    "我的会话",
    "有标题就不看消息",
  );
  assert.equal(
    resolveQuinVisibleSessionTitle({
      title: CONTINUATION_REMINDER,
      messages: [userMessage("第一条真实问题")],
    }),
    "第一条真实问题",
  );
  assert.equal(
    resolveQuinVisibleSessionTitle({
      title: GOAL_STATE_REMINDER,
      messages: [userMessage("第一条真实问题")],
    }),
    "第一条真实问题",
  );
  assert.equal(
    resolveQuinVisibleSessionTitle({ title: "   ", messages: [userMessage("第一条真实问题")] }),
    "第一条真实问题",
    "只有空白的标题等于没标题",
  );
});

test("会话标题：退回首条真实用户输入，跳过合成消息与提醒，截断到 80 字", () => {
  assert.equal(
    resolveQuinVisibleSessionTitle({
      messages: [userMessage("  第一条真实问题  "), userMessage("第二条")],
    }),
    "第一条真实问题",
  );
  assert.equal(
    resolveQuinVisibleSessionTitle({
      messages: [
        userMessage("子代理回复", { source: "subagent_message" }),
        userMessage("真实问题"),
      ],
    }),
    "真实问题",
  );
  assert.equal(
    resolveQuinVisibleSessionTitle({
      messages: [userMessage(CONTINUATION_REMINDER), userMessage("真实问题")],
    }),
    "真实问题",
  );

  const longText = "很长的第一句".repeat(20);
  assert.equal(longText.length, 120);
  assert.equal(
    resolveQuinVisibleSessionTitle({ messages: [userMessage(`  ${longText}  `)] }),
    longText.slice(0, 80),
    "先 trim 再截断到 80 字",
  );
});

test("会话标题：没有可用输入时用目标 objective，最后退回 fallback 与默认标题", () => {
  assert.equal(
    resolveQuinVisibleSessionTitle({ messages: [], target: goal() }),
    "把登录改成 OAuth",
  );
  assert.equal(
    resolveQuinVisibleSessionTitle({ messages: [userMessage("   ")], target: goal() }),
    "把登录改成 OAuth",
    "只有空白的首条输入不算标题来源",
  );
  assert.equal(
    resolveQuinVisibleSessionTitle({ messages: [], fallback: "未命名会话" }),
    "未命名会话",
  );
  assert.equal(resolveQuinVisibleSessionTitle({ messages: [] }), "New session");
  assert.equal(
    resolveQuinVisibleSessionTitle({ messages: [], fallback: "   " }),
    "   ",
    "fallback 原样返回，不做空白判断",
  );

  const longObjective = `把登录改成 OAuth，${"很长的目标".repeat(20)}`;
  assert.equal(
    resolveQuinVisibleSessionTitle({ messages: [], target: goal({ objective: longObjective }) }),
    longObjective.slice(0, 80),
  );
});
