import {
  LOCAL_TOOL_SEARCH_NAME,
  TOOL_SEARCH_NAME,
  toolSearchNameForMode,
  type ResolvedToolSearchMode,
  type ToolSearchMcpDelta,
} from "@quin/contracts";
import { renderMcpStatus } from "./mcp-diagnostics.js";

function description(
  opening: string,
  callingConvention: string,
  resultNote: string,
  queryNote = "",
): string {
  return `${opening}

Deferred tools appear by name in <system-reminder> messages. Until fetched, only the name is known — there is no parameter schema, so the tool cannot be invoked. This tool takes a query, matches it against the deferred tool list, and returns the matched tools' complete JSONSchema definitions inside a <functions> block. ${callingConvention}

Result format: each matched tool appears as one <function>{"description": "...", "name": "...", "parameters": {...}}</function> line inside the <functions> block${resultNote}

Query forms:${queryNote}
- "select:Read,Edit,Grep" — fetch these exact tools by name
- "notebook jupyter" — keyword search, up to max_results best matches
- "+slack send" — require "slack" in the name, rank by remaining terms`;
}

// native 由 provider 执行：schema 展开由 provider 侧完成，模型拿到后与顶部工具表里的工具等价直调。
export const NATIVE_TOOL_SEARCH_DESCRIPTION = description(
  "Fetches full schema definitions for deferred tools so they can be called.",
  "Once a tool's schema appears in that result, it is callable exactly like any tool defined at the top of the prompt.",
  " — the same encoding as the tool list at the top of this prompt.",
  `
Regular expressions are not supported. Use space-separated keywords for broad searches, or "select:<name>[,<name>...]" for exact tool names. Characters such as "|" and ".*" are treated literally. For example, use "shell terminal execute command".`,
);

// local 由本地 handler 执行：定义通过 <functions> 教模型用 DeferredToolCall 调用。
export const LOCAL_TOOL_SEARCH_DESCRIPTION = `${description(
  "Fetches full schema definitions for deferred tools so they can be called using DeferredToolCall.",
  "Call deferred tools through DeferredToolCall with {name, input}. Call resident tools directly using their normal tool calls, even if their definitions were returned by direct selection.",
  ". For deferred tools, parameters describes the input object passed to DeferredToolCall.",
)}

// 示例原为 TodoWrite；它转为常驻后经包装调用会被拒绝，示例改用没有注册门控、未废弃的 deferred 工具 TaskStop。
// task_id 写占位符：描述是固定文本，没有真实任务 ID，虚构 ID 会被模型照抄成无效调用。
Example (TaskStop is deferred and already loaded):
<example>
DeferredToolCall({"name":"TaskStop","input":{"task_id":"<task_id returned when the task started>"}})
</example>`;

const ADDED_TOOLS_NOTICE = `The following deferred tools are now available via ${TOOL_SEARCH_NAME}. Their schemas are NOT loaded — calling them directly will fail with InputValidationError. Use ${TOOL_SEARCH_NAME} with query "select:<name>[,<name>...]" to load tool schemas before calling them:`;
const LOCAL_ADDED_TOOLS_NOTICE = `The following deferred tools are available via ${LOCAL_TOOL_SEARCH_NAME}. Use query "select:<name>[,<name>...]" to load their complete schemas, then call them through DeferredToolCall with {name, input}. Call resident tools directly:`;

/** 新工具公告按模式选文案：local 必须写本地工具名，否则模型会去找 provider 侧不存在的 ToolSearch。 */
export function addedToolsNotice(mode: ResolvedToolSearchMode): string {
  return mode === "local" ? LOCAL_ADDED_TOOLS_NOTICE : ADDED_TOOLS_NOTICE;
}

const MAX_REMOVED_NAME_LINES = 30;
const AMBIENT_CONTEXT_NOTICE =
  "This is ambient context — do not narrate it to the user unless they ask or it is directly relevant to their request.";

/**
 * 公告正文的唯一渲染入口：metadata 是唯一事实源，生成、模式切换与冷恢复回放都按同一份事实
 * 渲染出同一段文案。`hiddenNames` 是 removedNames 中仍在 registry、只因本轮限制隐藏的名称，
 * 它们随公告一起持久化，所以回放不需要重新查询 registry 就能区分「本轮隐藏」与「会话内消失」。
 */
export function renderToolSearchAnnouncement(
  {
    addedNames,
    removedNames,
    readdedNames,
  }: {
    addedNames: readonly string[];
    removedNames: readonly string[];
    readdedNames: readonly string[];
  },
  mode: ResolvedToolSearchMode,
  hiddenNames: readonly string[] = [],
  mcpDelta?: ToolSearchMcpDelta,
): string {
  const searchName = toolSearchNameForMode(mode);
  const noSearchNotice = `Do not search for them — ${searchName} will return no match`;
  const readded = new Set(readdedNames);
  const listedNames = addedNames.filter((name) => !readded.has(name));
  const paragraphs: string[] = [];
  if (listedNames.length)
    paragraphs.push(`${addedToolsNotice(mode)}\n${listedNames.join("\n")}`);
  // MCP 连接状态按本步事实追加：谁在连、谁要授权、谁连不上，措辞与 ToolSearch 未命中一致。
  if (mcpDelta?.mcp) paragraphs.push(...renderMcpStatus(mcpDelta.mcp, searchName));
  // 目录变化只证明当前可用性，不能据此推断 MCP 连接状态或其他变化原因。
  if (readdedNames.length) {
    paragraphs.push(
      `${readdedNames.length} deferred tool${readdedNames.length === 1 ? " is" : "s are"} available again (names announced earlier in this conversation): ${summarizeToolNames(readdedNames)}. Load via ${searchName} as before.`,
    );
  }
  if (removedNames.length) {
    // 仍在目录中、只因本轮限制隐藏的工具不能说成会话内不可用；名称事实仍完整保留在 metadata。
    const hiddenSet = new Set(hiddenNames);
    const departed = removedNames.filter((name) => !hiddenSet.has(name));
    const hidden = removedNames.filter((name) => hiddenSet.has(name));
    // 名称较多时按 server 分组，避免大批删除刷屏。
    const describe = (names: readonly string[], scope: string) =>
      names.length > MAX_REMOVED_NAME_LINES
        ? `${names.length} deferred tools are no longer available${scope}: ${summarizeToolNames(names)}. ${noSearchNotice}.`
        : `The following deferred tools are no longer available${scope}. ${noSearchNotice}:\n${names.join("\n")}`;
    if (departed.length) paragraphs.push(describe(departed, " in this session"));
    if (hidden.length) paragraphs.push(describe(hidden, ""));
    paragraphs.push(AMBIENT_CONTEXT_NOTICE);
  }
  return paragraphs.join("\n\n");
}

function summarizeToolNames(names: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const name of names) {
    const group = name.startsWith("mcp__") ? `${name.split("__", 2).join("__")}__*` : name;
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => (count > 1 ? `${name} (${count})` : name))
    .join(", ");
}
