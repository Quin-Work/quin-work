export type SystemReminderDeliveryChannel =
  | "request_prefix"
  | "current_turn"
  | "tool_result"
  | "history_continuity"
  | "mid_turn_event"
  | "real_user";

export type SystemReminderLifecycle =
  | "request_prefix"
  | "per_current_turn"
  | "runtime_local"
  | "tool_result"
  | "resume_history"
  | "mid_turn_event"
  | "real_user";

export type SystemReminderProviderVisibility = "provider_visible" | "provider_hidden";

export const SYSTEM_REMINDER_PREFIX_SOURCES = ["context_prefix", "skills_listing"] as const;

export const SYSTEM_REMINDER_PERSISTED_SOURCES = [
  "gen_ui_state",
  "tool_search_announcement",
  "agent_listing_delta",
  "todo_reminder",
  "silent_turn_reminder",
  "language",
  "task_status",
  "tool_result_warning",
  "resume_referenced_session_context",
  "compact_file_reference",
  "plan_file_reference",
  "resume_goal_state",
  "goal_state_change",
  "plugin_reference",
  "bot_topic_context",
  "target_continuation",
  "goal_completion_verification",
  "rewind_notice",
  "conversation_fork",
  "selection_side_chat",
  "queued_system_notification",
  "shell_environment_change",
  // Kimi 复刻：压缩交接注记。elision 位于 handoff 段、随 handoffEntries 固化；
  // continuation 位于摘要之后、随 postCompactReminderEntries 固化。两者冷恢复均按原文重建。
  "compaction_elision",
  "compaction_continuation",
] as const;

export const SYSTEM_REMINDER_PER_REQUEST_SOURCES = [
  "incoming_message",
  "hook_context",
  "memory_update",
  "relevant_memory",
  "runtime_mode",
  "plan_mode_exit",
  "output_style",
  "date_change",
  "referenced_session_context",
  "model_anomaly",
  "prompt_attachment",
  "diagnostics",
  // Read 部分视图提示：紧跟在该批 tool result 之后投影，不进 tool_result。
  "read_truncation_notice",
  // token 预算倒数：收集时按 runtime 计数器现算，只属于产生它的那轮请求（见 context-refresh）。
  "total_tokens_reminder",
] as const;

export type SystemReminderPrefixSource = (typeof SYSTEM_REMINDER_PREFIX_SOURCES)[number];
export type SystemReminderPersistedSource = (typeof SYSTEM_REMINDER_PERSISTED_SOURCES)[number];
export type SystemReminderPerRequestSource = (typeof SYSTEM_REMINDER_PER_REQUEST_SOURCES)[number];

export type SystemReminderSource =
  | SystemReminderPrefixSource
  | SystemReminderPersistedSource
  | SystemReminderPerRequestSource;

export interface SystemReminderSourceDescriptor {
  source: SystemReminderSource;
  channel: SystemReminderDeliveryChannel;
  lifecycle: SystemReminderLifecycle;
  isMeta: boolean;
  providerVisibility: SystemReminderProviderVisibility;
  evidenceLabel: string;
}

type DescriptorShape = Omit<SystemReminderSourceDescriptor, "source">;

const SYSTEM_REMINDER_TAG_PATTERN = /<\/?system-reminder\b/i;
const SYSTEM_REMINDER_NESTED_TAG_PATTERN = /<\/?system-reminder\b/gi;
const SYSTEM_REMINDER_TRAILING_NEWLINE_SOURCES = new Set<SystemReminderSource>(["context_prefix"]);
const NON_MID_CONVERSATION_SYSTEM_SOURCES = new Set<SystemReminderSource>([
  // 页面状态是不可信数据，必须留在 user 侧 untrusted 包装里，不能升为 system。
  // 它在投影排序结束后才派生，到不了 MCS 合并；这里是防御性登记，顺序由派生步骤保证。
  "gen_ui_state",
  "context_prefix",
  "resume_referenced_session_context",
  // 文件恢复的引用提示与文件恢复正文同侧：两者按生成顺序相邻，冒泡会打乱顺序。
  "compact_file_reference",
  // Fork 和辅助对话边界必须位于新问题之前；走 MCS 会被移到问题之后，改变上下文顺序。
  "conversation_fork",
  "selection_side_chat",
  "plan_file_reference",
  "target_continuation",
  "tool_result_warning",
  "goal_completion_verification",
]);

const SYSTEM_REMINDER_DESCRIPTORS: Record<SystemReminderSource, DescriptorShape> = {
  tool_search_announcement: descriptor(
    "current_turn",
    "resume_history",
    true,
    "sr.tool_search_announcement",
  ),
  agent_listing_delta: descriptor("current_turn", "resume_history", true, "sr.agent_listing_delta"),
  // 回复语言：Host 的回复语言设置变化时宣告一次；compaction 后按最近一次重述（docs/i18n/agent-reply-language.md）。
  language: descriptor("current_turn", "resume_history", true, "sr.language"),
  incoming_message: descriptor("mid_turn_event", "mid_turn_event", true, "sr.incoming_message"),
  read_truncation_notice: descriptor(
    "current_turn",
    "resume_history",
    true,
    "sr.read_truncation_notice",
  ),
  bot_topic_context: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.bot_topic_context",
  ),
  gen_ui_state: descriptor("current_turn", "resume_history", true, "sr.gen_ui_state"),
  context_prefix: descriptor("request_prefix", "request_prefix", true, "sr.context_prefix"),
  skills_listing: descriptor("request_prefix", "request_prefix", true, "sr.skills_listing"),
  hook_context: descriptor("current_turn", "per_current_turn", true, "sr.hook_context"),
  memory_update: descriptor("current_turn", "per_current_turn", true, "sr.memory_update"),
  relevant_memory: descriptor("current_turn", "per_current_turn", true, "sr.relevant_memory"),
  runtime_mode: descriptor("current_turn", "per_current_turn", true, "sr.runtime_mode"),
  plan_mode_exit: descriptor("current_turn", "runtime_local", true, "sr.plan_mode_exit"),
  output_style: descriptor("current_turn", "per_current_turn", true, "sr.output_style"),
  date_change: descriptor("current_turn", "runtime_local", true, "sr.date_change"),
  referenced_session_context: descriptor(
    "current_turn",
    "per_current_turn",
    true,
    "sr.referenced_session_context",
  ),
  // Plugin 对话引用：当轮生成后按
  // model-only synthetic notice 固化，后续只追加、不改写；冷恢复按原文重建以保持缓存前缀。
  plugin_reference: descriptor("current_turn", "per_current_turn", true, "sr.plugin_reference"),
  todo_reminder: descriptor("current_turn", "per_current_turn", true, "sr.todo_reminder"),
  // 静默轮次提醒：收集时写库再提交，冷恢复按原文回放；它自己也是下一次计时的锚点。
  silent_turn_reminder: descriptor(
    "current_turn",
    "resume_history",
    true,
    "sr.silent_turn_reminder",
  ),
  // 预算倒数只活在本轮请求历史里（不落 session、不进 canonical 历史）：读数由内存计数器派生，
  // resume 后计数器重新起算，回放旧读数没有意义。
  total_tokens_reminder: descriptor(
    "current_turn",
    "per_current_turn",
    true,
    "sr.total_tokens_reminder",
  ),
  task_status: descriptor("mid_turn_event", "mid_turn_event", true, "sr.task_status"),
  // 只用于 Read 等 tool result 内容内联 warning，不作为 synthetic user notice 持久化。
  tool_result_warning: descriptor("tool_result", "tool_result", true, "sr.tool_result_warning"),
  resume_referenced_session_context: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.resume_referenced_session_context",
  ),
  // 压缩后补回文件时的"内容太大只给引用"注记：与文件恢复正文分开成一条，来源独立。
  compact_file_reference: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.compact_file_reference",
  ),
  plan_file_reference: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.plan_file_reference",
  ),
  resume_goal_state: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.resume_goal_state",
  ),
  goal_state_change: descriptor("mid_turn_event", "mid_turn_event", true, "sr.goal_state_change"),
  target_continuation: descriptor("real_user", "real_user", false, "sr.target_continuation"),
  goal_completion_verification: descriptor(
    "tool_result",
    "tool_result",
    true,
    "sr.goal_completion_verification",
  ),
  model_anomaly: descriptor("mid_turn_event", "mid_turn_event", true, "sr.model_anomaly"),
  rewind_notice: descriptor("history_continuity", "resume_history", true, "sr.rewind_notice"),
  conversation_fork: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.conversation_fork",
  ),
  selection_side_chat: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.selection_side_chat",
  ),
  prompt_attachment: descriptor("current_turn", "per_current_turn", true, "sr.prompt_attachment"),
  queued_system_notification: descriptor(
    "mid_turn_event",
    "mid_turn_event",
    true,
    "sr.queued_system_notification",
  ),
  shell_environment_change: descriptor(
    "mid_turn_event",
    "mid_turn_event",
    true,
    "sr.shell_environment_change",
  ),
  diagnostics: descriptor("mid_turn_event", "mid_turn_event", true, "sr.diagnostics"),
  // Kimi 复刻：压缩后用户消息中间省略注记，位于保留的 head 与 tail 用户消息之间。
  compaction_elision: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.compaction_elision",
  ),
  // Kimi 复刻：压缩完成继续提醒，位于摘要消息之后。
  compaction_continuation: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.compaction_continuation",
  ),
  // 第四批 4a-0（2026-09-12）：原 plugin_ui_state 源已删除，插件给模型的信息改走 ui/update-model-context。
};

export const SYSTEM_REMINDER_SOURCES = Object.freeze([
  ...SYSTEM_REMINDER_PREFIX_SOURCES,
  ...SYSTEM_REMINDER_PERSISTED_SOURCES,
  ...SYSTEM_REMINDER_PER_REQUEST_SOURCES,
]);

const MID_CONVERSATION_SYSTEM_SOURCES = new Set<SystemReminderSource>(
  SYSTEM_REMINDER_SOURCES.filter((source) => !NON_MID_CONVERSATION_SYSTEM_SOURCES.has(source)),
);

export function getSystemReminderDescriptor(
  source: SystemReminderSource,
): SystemReminderSourceDescriptor {
  const descriptor = SYSTEM_REMINDER_DESCRIPTORS[source];
  return {
    source,
    ...descriptor,
  };
}

export function isSystemReminderMetaSource(source: SystemReminderSource): boolean {
  return getSystemReminderDescriptor(source).isMeta;
}

export function isMidConversationSystemSource(source: SystemReminderSource): boolean {
  return MID_CONVERSATION_SYSTEM_SOURCES.has(source);
}

export function wrapSystemReminderForSource(
  source: SystemReminderSource,
  body: string | readonly string[],
): string {
  const sourceDescriptor = getSystemReminderDescriptor(source);
  if (sourceDescriptor.providerVisibility !== "provider_visible") {
    throw new Error(`System reminder source ${source} is not provider-visible`);
  }
  const wrapped = wrapSystemReminder(sanitizeSystemReminderBody(body));

  return SYSTEM_REMINDER_TRAILING_NEWLINE_SOURCES.has(source) ? `${wrapped}\n` : wrapped;
}

export function wrapSystemReminder(body: string | readonly string[]): string {
  const content = typeof body === "string" ? body : body.join("\n");
  if (content.length === 0) {
    throw new Error("System reminder body cannot be empty");
  }
  if (SYSTEM_REMINDER_TAG_PATTERN.test(content)) {
    throw new Error("System reminder body must not include nested system-reminder tags");
  }
  return ["<system-reminder>", content, "</system-reminder>"].join("\n");
}

export function sanitizeSystemReminderBody(body: string | readonly string[]): string {
  return escapeNestedSystemReminderTags(body);
}

function descriptor(
  channel: SystemReminderDeliveryChannel,
  lifecycle: SystemReminderLifecycle,
  isMeta: boolean,
  evidenceLabel: string,
): DescriptorShape {
  return {
    channel,
    lifecycle,
    isMeta,
    providerVisibility: "provider_visible",
    evidenceLabel,
  };
}

function escapeNestedSystemReminderTags(body: string | readonly string[]): string {
  const content = typeof body === "string" ? body : body.join("\n");
  // 与 wrapper 的拒绝规则一致，含空格/大小写变体的关闭标签也只中和起始 <。
  return content.replace(SYSTEM_REMINDER_NESTED_TAG_PATTERN, (tag) => `&lt;${tag.slice(1)}`);
}
