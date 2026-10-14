import assert from "node:assert/strict";
import test from "node:test";
import {
  getConversationMessageProjectionPolicy,
  getConversationModelOnlyTurnTriggerSource,
  isConversationHiddenSyntheticMessage,
  isConversationProviderContextOnlyMessage,
  isConversationRealUserTurnStarter,
  isConversationTimelineOnlyMessage,
  type ConversationProjectionMessage,
} from "../src/conversation-message-projection-policy.js";

/**
 * 会话消息的**投影策略**（决定一条消息在时间线里怎么出现）。
 *
 * 这个分类的每一条分支都对应一个**曾经出过的错**，所以断言按"分支 + 优先级"写，
 * 而不是只测几个顺手的例子。三条最容易写错的：
 *
 * 1. **compact_summary 压过一切**：它是 provider 上下文，不该出现在时间线里；
 * 2. **可见 assistant 不能被 `providerVisibility` 抢先归成 model-only**——
 *    否则晚订阅的 cold hydration 会丢掉正文（原文注释点名了这条）；
 * 3. **synthetic 但带通知前缀**是 provider 上下文，**synthetic 且没前缀**才是 hiddenSynthetic。
 *    两者在界面上是"看得见的系统提示"与"完全隐藏"的区别。
 */

function message(
  overrides: Partial<ConversationProjectionMessage["info"]> = {},
  parts: ConversationProjectionMessage["parts"] = [],
): ConversationProjectionMessage {
  return { info: { role: "user", ...overrides }, parts };
}

function textPart(text: string, extra: Partial<{ ignored: boolean; synthetic: boolean }> = {}) {
  return { text, type: "text", ...extra };
}

test("最高优先级：compact_summary 与 info.summary 都是 provider 上下文", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(message({ semantics: { kind: "compact_summary" } })),
    "providerContextOnly",
  );
  assert.equal(
    getConversationMessageProjectionPolicy(message({ summary: "摘要" })),
    "providerContextOnly",
  );
  // 即使其它字段暗示"可见 assistant"，压缩摘要仍然不落时间线。
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({
        role: "assistant",
        semantics: { kind: "compact_summary", uiVisibility: "visible" },
      }),
    ),
    "providerContextOnly",
  );
});

test("timeline_event 语义 → timelineOnly", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(message({ semantics: { kind: "timeline_event" } })),
    "timelineOnly",
  );
});

test("真实用户输入：origin=real_user 且非 synthetic、非 model-only", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(message({ semantics: { origin: "real_user" } })),
    "realUserInput",
  );
  // synthetic 或 model-only 都要把它挡在 realUserInput 之外。
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({ semantics: { origin: "real_user" }, synthetic: true }),
    ),
    "hiddenSynthetic",
  );
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({ semantics: { origin: "real_user" }, visibility: "model-only" }),
    ),
    "providerContextOnly",
  );
});

test("可见 assistant 不被 providerVisibility 抢先归成 model-only（cold hydration 丢正文的坑）", () => {
  const visibleAssistant = message({
    role: "assistant",
    semantics: {
      kind: "assistant_response",
      providerVisibility: "visible",
      transcriptVisibility: "visible",
      uiVisibility: "visible",
    },
  });
  assert.equal(getConversationMessageProjectionPolicy(visibleAssistant), "visibleAssistant");
});

test("providerVisibility=visible 但 ui/transcript 不都可见 → providerContextOnly", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({ role: "assistant", semantics: { providerVisibility: "visible" } }),
    ),
    "providerContextOnly",
  );
});

test("fork_notice → timelineOnly（是时间线上的提示，不是对话内容）", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(message({ semantics: { kind: "fork_notice" } })),
    "timelineOnly",
  );
});

test("agent_runtime / hidden 可见性 → hiddenSynthetic", () => {
  for (const semantics of [
    { origin: "agent_runtime" },
    { uiVisibility: "hidden" },
    { transcriptVisibility: "hidden" },
  ]) {
    assert.equal(
      getConversationMessageProjectionPolicy(message({ semantics })),
      "hiddenSynthetic",
      JSON.stringify(semantics),
    );
  }
});

test("model-only：info.visibility 或任一 part 标了 model-only 都算 provider 上下文", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(message({ visibility: "model-only" })),
    "providerContextOnly",
  );
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({}, [{ text: "x", type: "text", metadata: { visibility: "model-only" } }]),
    ),
    "providerContextOnly",
  );
});

test("fork 来源（info.source 或 metadata.source）→ timelineOnly", () => {
  assert.equal(getConversationMessageProjectionPolicy(message({ source: "fork" })), "timelineOnly");
  assert.equal(
    getConversationMessageProjectionPolicy(message({ metadata: { source: "fork" } })),
    "timelineOnly",
  );
});

test("已知的合成 source（任务通知 / 子代理 / 目标续跑等）→ providerContextOnly", () => {
  for (const source of [
    "background_task",
    "task_notification",
    "subagent",
    "goal-continuation",
    "todo_reminder",
    "rewind",
  ]) {
    assert.equal(
      getConversationMessageProjectionPolicy(message({ source })),
      "providerContextOnly",
      source,
    );
  }
});

test("legacy 无 source 标记时按文本前缀识别 system-reminder 与 rewind 提示", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({}, [textPart('<system-reminder source="goal-continuation">继续')]),
    ),
    "providerContextOnly",
  );
  assert.equal(
    getConversationMessageProjectionPolicy(message({}, [textPart("Conversation rewind applied.")])),
    "providerContextOnly",
  );
});

test("synthetic + 通知前缀 → providerContextOnly；synthetic 无前缀 → hiddenSynthetic", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({ synthetic: true }, [textPart("<task-notification>完成")]),
    ),
    "providerContextOnly",
  );
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({ synthetic: true }, [textPart("<subagent-notification>x")]),
    ),
    "providerContextOnly",
  );
  assert.equal(
    getConversationMessageProjectionPolicy(message({ synthetic: true }, [textPart("普通文本")])),
    "hiddenSynthetic",
  );
  // part 级 synthetic 同样算。
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({}, [textPart("普通文本", { synthetic: true })]),
    ),
    "hiddenSynthetic",
  );
});

test("被 ignored 的 part 不参与文本识别（否则隐藏内容会左右分类）", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(
      message({}, [textPart("<task-notification>完成", { ignored: true }), textPart("正文")]),
    ),
    "realUserInput",
  );
});

test("兜底：assistant → visibleAssistant，其余 → realUserInput", () => {
  assert.equal(
    getConversationMessageProjectionPolicy(message({ role: "assistant" })),
    "visibleAssistant",
  );
  assert.equal(getConversationMessageProjectionPolicy(message()), "realUserInput");
});

test("谓词与策略一一对应（不许出现两套口径）", () => {
  const providerContext = message({ source: "task_notification" });
  assert.equal(isConversationProviderContextOnlyMessage(providerContext), true);
  assert.equal(isConversationRealUserTurnStarter(providerContext), false);
  assert.equal(isConversationTimelineOnlyMessage(providerContext), false);
  assert.equal(isConversationHiddenSyntheticMessage(providerContext), false);

  const timeline = message({ semantics: { kind: "timeline_event" } });
  assert.equal(isConversationTimelineOnlyMessage(timeline), true);
  assert.equal(isConversationProviderContextOnlyMessage(timeline), false);

  const hidden = message({ synthetic: true });
  assert.equal(isConversationHiddenSyntheticMessage(hidden), true);
  assert.equal(isConversationProviderContextOnlyMessage(hidden), false);
});

test("realUserTurnStarter 还要求 role=user（assistant 永远不是「真实用户轮起点」）", () => {
  assert.equal(
    isConversationRealUserTurnStarter(message({ semantics: { origin: "real_user" } })),
    true,
  );
  assert.equal(
    isConversationRealUserTurnStarter(
      message({ role: "assistant", semantics: { origin: "real_user" } }),
    ),
    false,
  );
});

test("model-only turn 触发源：只有 user + providerContextOnly + 已知 source 才算", () => {
  assert.equal(
    getConversationModelOnlyTurnTriggerSource(message({ source: "background_task" })),
    "background_task",
  );
  assert.equal(
    getConversationModelOnlyTurnTriggerSource(message({ source: "subagent_message" })),
    "subagent_message",
  );
  // 非 user 角色不算（否则 assistant 的回包会被当成新的 turn 起点）。
  assert.equal(
    getConversationModelOnlyTurnTriggerSource(message({ role: "assistant", source: "subagent" })),
    null,
  );
  // user 但不是 provider 上下文（真实输入）不算。
  assert.equal(
    getConversationModelOnlyTurnTriggerSource(message({ semantics: { origin: "real_user" } })),
    null,
  );
  // 已知 source 之外（如 todo_reminder 只在 provider 上下文集合里）不算触发源。
  assert.equal(
    getConversationModelOnlyTurnTriggerSource(message({ source: "todo_reminder" })),
    null,
  );
});

test("legacy 无 source 的任务通知仍按 background wake 语义恢复触发源", () => {
  // "legacy" 的判据是**没有 source 标记**，但消息本身仍必须是 synthetic：
  // 普通用户文本即使碰巧以 `<task-notification>` 开头，也只是用户的输入，不该被当成后台唤醒。
  const legacyNotification = message({ synthetic: true }, [textPart("<task-notification>x")]);
  assert.equal(getConversationMessageProjectionPolicy(legacyNotification), "providerContextOnly");
  assert.equal(getConversationModelOnlyTurnTriggerSource(legacyNotification), "background_task");

  // 反过来：同前缀但**不是** synthetic 的消息，是真实用户输入、不触发 model-only turn。
  const plainUserText = message({}, [textPart("<task-notification>x")]);
  assert.equal(getConversationMessageProjectionPolicy(plainUserText), "realUserInput");
  assert.equal(getConversationModelOnlyTurnTriggerSource(plainUserText), null);
});
